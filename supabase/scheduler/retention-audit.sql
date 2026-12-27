-- Run with the database owner. Returns aggregate counts and metadata only.
begin transaction isolation level repeatable read read only;
select table_name,column_name,data_type,is_nullable,column_default
from information_schema.columns where table_schema='public'
and table_name in ('articles','bookmarks','ingestion_runs','ingestion_subject_results','ingestion_lease')
order by table_name,ordinal_position;

select c.relname,c.relrowsecurity,c.relforcerowsecurity,c.reloptions,
  pg_table_size(c.oid) as table_bytes,pg_indexes_size(c.oid) as index_bytes,
  s.n_live_tup,s.n_dead_tup,s.last_autovacuum,s.last_autoanalyze
from pg_class c join pg_stat_user_tables s on s.relid=c.oid
where s.schemaname='public' and c.relname in
('articles','bookmarks','ingestion_runs','ingestion_subject_results','ingestion_lease');
select pg_database_size(current_database()) as database_bytes, current_setting('autovacuum') as autovacuum;

select conrelid::regclass,conname,pg_get_constraintdef(oid)
from pg_constraint where conrelid in ('public.articles'::regclass,'public.bookmarks'::regclass,
'public.ingestion_runs'::regclass,'public.ingestion_subject_results'::regclass,'public.ingestion_lease'::regclass)
or confrelid in ('public.articles'::regclass,'public.bookmarks'::regclass,
'public.ingestion_runs'::regclass,'public.ingestion_subject_results'::regclass,'public.ingestion_lease'::regclass);
select indexdef from pg_indexes where schemaname='public' and tablename in
('articles','bookmarks','ingestion_runs','ingestion_subject_results','ingestion_lease');
select tgrelid::regclass,tgname,tgenabled,tgfoid::regprocedure from pg_trigger where not tgisinternal and tgrelid in
('public.articles'::regclass,'public.bookmarks'::regclass,'public.ingestion_runs'::regclass,
'public.ingestion_subject_results'::regclass,'public.ingestion_lease'::regclass);
select tablename,policyname,roles,cmd,qual,with_check from pg_policies where schemaname='public'
and tablename in ('articles','bookmarks','ingestion_runs','ingestion_subject_results','ingestion_lease');

-- Never print job commands (may contain credentials). Review privately in the dashboard.
select current_setting('cron.timezone',true) as cron_timezone;
select jobid,jobname,schedule,active,database,username,
  case when jobname='prune_articles_job' then md5(command) end as reviewed_command_id
from cron.job order by jobid;
with limits as (
  select date_trunc('month',now() at time zone 'Asia/Kolkata') as boundary,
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
)
select (select format_type(atttypid,atttypmod) from pg_attribute where attrelid='public.articles'::regclass and attname='date' and not attisdropped) as article_date_type,
  (select count(*) from checked_days where not valid_day and raw_day is not null) as malformed_dates,
  boundary at time zone 'Asia/Kolkata' as month_start,cutoff,
  (select count(*) from checked_days where raw_day is null or (valid_day and raw_day collate "C" < to_char(boundary,'YYYY-MM-DD'))) as articles,
  (select count(*) from public.bookmarks where created_at < (boundary at time zone 'Asia/Kolkata')) as bookmarks,
  (select count(*) from public.ingestion_runs where started_at < cutoff) as ingestion_runs,
  (select count(*) from public.ingestion_subject_results s join public.ingestion_runs r on r.id=s.run_id
   where r.started_at < cutoff) as ingestion_subject_results
from limits;
rollback;
