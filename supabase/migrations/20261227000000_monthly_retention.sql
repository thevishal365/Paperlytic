-- Apply only after schema review. No cleanup or scheduling occurs here.
do $$
begin
  if not exists (select 1 from pg_attribute where attrelid = 'public.articles'::regclass
    and attname = 'date' and atttypid in ('date'::regtype,'text'::regtype) and not attisdropped) then
    raise exception 'Verify public.articles.date is date or canonical ISO text before enabling retention';
  end if;
end $$;

-- Match the feed's ordering and allow a range scan on the uncast registration day.
create index if not exists articles_retention_feed_idx
  on public.articles(date desc nulls last, created_at desc);
create index if not exists ingestion_runs_retention_started_idx on public.ingestion_runs(started_at);

-- A writer that started before midnight must finish before the sweep takes its snapshot.
create or replace function public.paperlytic_month_guard() returns trigger
language plpgsql security invoker set search_path = pg_catalog set datestyle = 'ISO, YMD' as $$
declare
  instant timestamptz;
  today date;
  registration text;
begin
  perform pg_advisory_xact_lock_shared(24127, 1);
  instant := pg_catalog.clock_timestamp();
  today := (instant at time zone 'Asia/Kolkata')::date;
  if tg_table_name = 'articles' then
    registration := new.date::text;
  else
    registration := new.published_date;
  end if;
  -- A canonical day between the first and today must be a real day this month.
  if registration is null or registration !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or registration collate "C" not between to_char(today::timestamp,'YYYY-MM-01') and today::text then
    if tg_table_name = 'articles' then return null; end if;
    raise exception 'Bookmark requires a current-month registration date';
  end if;
  if tg_table_name = 'bookmarks' then
    new.created_at := instant;
  end if;
  return new;
end $$;
revoke all on function public.paperlytic_month_guard() from public, anon, authenticated, service_role;

create or replace trigger paperlytic_article_month before insert or update of date on public.articles
for each row execute function public.paperlytic_month_guard();
create or replace trigger paperlytic_bookmark_month before insert or update on public.bookmarks
for each row execute function public.paperlytic_month_guard();

-- No caller-controlled cutoff. Run as the privileged cron owner only.
create or replace function public.cleanup_paperlytic_month() returns void
language plpgsql security invoker set search_path = pg_catalog set datestyle = 'ISO, YMD' as $$
declare
  instant timestamptz;
  boundary timestamp;
  article_start public.articles.date%type;
begin
  -- December cron ticks (and manual calls) must not prune any table.
  if pg_catalog.statement_timestamp() < timestamptz '2027-01-01 00:00:00 Asia/Kolkata' then
    return;
  end if;
  perform pg_advisory_xact_lock(24127, 1);
  instant := pg_catalog.clock_timestamp();
  boundary := date_trunc('month', instant at time zone 'Asia/Kolkata');
  delete from public.bookmarks where created_at < (boundary at time zone 'Asia/Kolkata');
  -- Match the column type so a normal date-leading B-tree remains usable.
  -- Leave malformed historical text for explicit review.
  article_start := to_char(boundary,'YYYY-MM-DD');
  delete from public.articles
  where date is null or (date < article_start and
    case when date::text ~ '^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'
             and left(date::text,4) <> '0000'
       then right(date::text,2)::int <= extract(day from
         (left(date::text,7)||'-01')::date + interval '1 month - 1 day')
       else false end);
  -- Subject rows follow their parent via ON DELETE CASCADE.
  delete from public.ingestion_runs where started_at < instant - interval '720 hours';
end $$;
revoke all on function public.cleanup_paperlytic_month() from public, anon, authenticated, service_role;
