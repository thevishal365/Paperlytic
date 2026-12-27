-- Separate activation step for the audited job only. See docs/operations.md for the live configuration.
do $$
declare
  existing cron.job%rowtype;
  task constant text := 'select public.cleanup_paperlytic_month();';
  cadence constant text := '30 * * * *';
begin
  perform pg_advisory_xact_lock(24127, 2);
  if current_setting('cron.timezone',true) is null
     or current_setting('cron.timezone',true) not in ('GMT','UTC','Etc/UTC') then
    raise exception 'Verify cron timezone before activation';
  end if;
  if to_regprocedure('public.cleanup_paperlytic_month()') is null then
    raise exception 'Missing cleanup function';
  end if;
  if exists (select 1 from cron.job where jobname is distinct from 'prune_articles_job'
    and command ~* '(cleanup_paperlytic_month|prune_old_articles|prune_articles|delete[[:space:]]+from[[:space:]]+(public\.)?(articles|bookmarks|ingestion_runs))')
    or (select count(*) from cron.job where jobname='prune_articles_job') > 1 then
    raise exception 'Review competing jobs';
  end if;
  select * into existing from cron.job where jobname='prune_articles_job';
  if not found then raise exception 'Missing audited pruning job'; end if;
  if existing.jobid <> 1 or existing.database <> current_database() or existing.username <> current_user
     or existing.active is not true then
    raise exception 'Audited job configuration changed';
  end if;
  if existing.command = task and existing.schedule = cadence then return; end if;
  if existing.schedule is distinct from '0 3 * * *' then raise exception 'Audited job configuration changed'; end if;
  if btrim(existing.command) is distinct from 'select public.prune_old_articles();' then
    raise exception 'Review existing pruning job first';
  end if;
  perform cron.alter_job(existing.jobid, schedule := cadence, command := task, active := true);
end $$;
