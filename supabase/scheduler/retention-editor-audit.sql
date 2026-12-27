-- SQL Editor companion to retention-audit.sql. One SELECT, one snapshot, one result.
-- Use the production primary with an authorized owner role. No raw job SQL or user rows.
with limits as (
  select date_trunc('month', now() at time zone 'Asia/Kolkata') as boundary,
         now() - interval '720 hours' as cutoff
), article_days as (
  -- JSON renders native dates as ISO even under non-ISO session DateStyle.
  select to_jsonb(date) #>> '{}' as raw_day from public.articles
), checked_days as (
  select raw_day, case when raw_day ~ '^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'
             and left(raw_day,4) <> '0000'
       then right(raw_day,2)::int <= extract(day from
         (left(raw_day,7)||'-01')::date + interval '1 month - 1 day')
       else false end as valid_day
  from article_days
), counts(relation, total, eligible) as (
  select 'articles', count(*), count(*) filter (where raw_day is null or (valid_day and raw_day collate "C" < to_char(boundary,'YYYY-MM-DD')))
    from checked_days cross join limits
  union all
  select 'bookmarks', count(*), count(*) filter (where b.created_at < (boundary at time zone 'Asia/Kolkata'))
    from public.bookmarks b cross join limits
  union all
  select 'ingestion_runs', count(*), count(*) filter (where r.started_at < cutoff)
    from public.ingestion_runs r cross join limits
  union all
  select 'ingestion_subject_results', count(*), count(*) filter (where r.started_at < cutoff)
    from public.ingestion_subject_results s left join public.ingestion_runs r on r.id=s.run_id
    cross join limits
), targets as (
  select c.oid, c.relname, c.relrowsecurity, c.relforcerowsecurity, c.relowner
  from pg_class c where c.relnamespace='public'::regnamespace
    and c.relname in ('articles','bookmarks','ingestion_runs','ingestion_subject_results','ingestion_lease')
), storage as (
  select t.relname, pg_table_size(t.oid) table_bytes, pg_indexes_size(t.oid) index_bytes,
    pg_total_relation_size(t.oid) total_bytes, s.n_dead_tup, s.last_autovacuum,
    t.relrowsecurity, t.relforcerowsecurity, row_security_active(t.oid) as reads_filtered,
    pg_has_role(t.relowner,'USAGE') as owner_rights,
    has_table_privilege(t.oid,'DELETE') as sweep_privilege
  from targets t join pg_stat_user_tables s on s.relid=t.oid
), jobs as (
  select jobid,jobname,schedule,active,username=current_user as same_owner,
    database=current_database() as same_database,
    command ~* '(prune|cleanup|retention|delete[[:space:]]+from|truncate)' as review_privately,
    command = 'select public.cleanup_paperlytic_month();' as matches_proposed_task,
    case when jobname='prune_articles_job' then md5(command) end as reviewed_command_id
  from cron.job order by jobid
)
select jsonb_build_object(
  'snapshot',now(), 'month_start_ist',boundary, 'log_cutoff',cutoff,
  'server_version',current_setting('server_version'), 'database_bytes',pg_database_size(current_database()),
  'autovacuum',current_setting('autovacuum'),
  'counts',(select jsonb_object_agg(relation,jsonb_build_object(
    'total',total,'eligible',eligible,'retained',total-eligible)) from counts),
  'article_date_type',(select format_type(atttypid,atttypmod) from pg_attribute where attrelid='public.articles'::regclass and attname='date' and not attisdropped),
  'article_date_collation',(select nullif(attcollation,0)::regcollation::text from pg_attribute
    where attrelid='public.articles'::regclass and attname='date' and not attisdropped),
  'article_date_range_indexes',(select jsonb_agg(i.indexrelid::regclass::text)
    from pg_index i join pg_attribute a on a.attrelid=i.indrelid and a.attnum=i.indkey[0]
    join pg_opclass op on op.oid=i.indclass[0] join pg_am am on am.oid=op.opcmethod
    where a.attrelid='public.articles'::regclass and a.attname='date'
      and i.indisvalid and i.indisready and i.indpred is null
      and am.amname='btree' and op.opcdefault and i.indcollation[0]=a.attcollation),
  'article_exceptions',(select jsonb_build_object(
    'undated',count(*) filter (where raw_day is null),
    'malformed',count(*) filter (where raw_day is not null and not valid_day),
    'future',count(*) filter (where valid_day and raw_day collate "C" > to_char(now() at time zone 'Asia/Kolkata','YYYY-MM-DD')),
    'last_day_before_month',count(*) filter (where raw_day=to_char(limits.boundary-interval '1 day','YYYY-MM-DD'))) from checked_days),
  'storage',(select jsonb_agg(to_jsonb(s)) from storage s),
  'columns',(select jsonb_agg(jsonb_build_array(t.relname,a.attname,format_type(a.atttypid,a.atttypmod),a.attnotnull)
    order by t.relname,a.attnum) from targets t join pg_attribute a on a.attrelid=t.oid
    where a.attnum>0 and not a.attisdropped),
  'indexes',(select jsonb_agg(jsonb_build_array(t.relname,pg_get_indexdef(i.indexrelid),i.indisvalid,i.indisready))
    from pg_index i join targets t on t.oid=i.indrelid),
  'keys',(select jsonb_agg(jsonb_build_array(k.conrelid::regclass::text,k.conname,pg_get_constraintdef(k.oid),k.convalidated))
    from pg_constraint k where k.contype in ('p','u','f') and
    (k.conrelid in (select oid from targets) or k.confrelid in (select oid from targets))),
  'triggers',(select jsonb_agg(jsonb_build_array(t.relname,g.tgname,g.tgenabled,g.tgfoid::regprocedure::text))
    from pg_trigger g join targets t on t.oid=g.tgrelid where not g.tgisinternal),
  'policies',(select jsonb_agg(jsonb_build_array(tablename,policyname,cmd,roles))
    from pg_policies where schemaname='public' and tablename in (select relname from targets)),
  'cron_version',(select extversion from pg_extension where extname='pg_cron'),
  'cron_timezone',current_setting('cron.timezone',true),
  'cron_rows_filtered',row_security_active('cron.job'::regclass),
  'cron_api',(select jsonb_agg(jsonb_build_array(p.oid::regprocedure::text,p.proargnames,
    has_function_privilege(p.oid,'EXECUTE'))) from pg_proc p
    where p.pronamespace='cron'::regnamespace and p.proname in ('schedule','alter_job')),
  'jobs',(select jsonb_agg(to_jsonb(j)) from jobs j)
) as retention_audit from limits;
