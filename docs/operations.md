# Configuration and operations

## Frontend environment

Vite reads the optional settings below from the environment or a local `.env.local` file. Both `VITE_` settings are public browser configuration.

| Name                            | Purpose                                                     | Requirement                                      |
| ------------------------------- | ----------------------------------------------------------- | ------------------------------------------------ |
| `VITE_SUPABASE_URL`             | Supabase project URL for the browser client                 | Optional. Falls back to the existing project.    |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public key for browser authentication and bookmark requests | Optional. Falls back to the existing public key. |

For another Supabase project, set both values together. Its Auth configuration must enable Google and allow the return URL for the app's origin. Private Google provider settings belong in that project's Supabase Auth configuration. The server-side public feed uses its existing article endpoint independently of these browser settings.

Use the [loopback QA runner](qa/phase-1/README.md) for local work that requires synthetic articles and accounts. Normal frontend development follows the configured environment and can reach real services.

## Supabase ingestion

The [scheduler reference](../supabase/scheduler/ingest-crossref-cron.sql) documents eleven staggered hourly jobs with two subjects per job. Jobs use `pg_cron` and `pg_net` to send a batch request to the Edge Function. The scheduler reads the shared ingestion credential from Vault.

The function acquires a database-backed lease, fetches each subject from Crossref with bounded retries, normalizes DOI and date metadata, validates records, and inserts batches with DOI conflict handling. A run records per-subject results and counters, then releases its lease. Lease expiry permits stale-lock recovery. The schedule describes the intended cadence. Run records provide evidence of actual outcomes.

| Name                        | Scope                                                     | Source                                                                        |
| --------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `SUPABASE_URL`              | Edge Function project URL                                 | Supabase platform. Required at runtime.                                       |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged Edge Function database access                  | Supabase platform. Required at runtime. Keep it out of browser configuration. |
| `CROSSREF_MAILTO`           | Crossref contact address                                  | Function environment. Required at runtime.                                    |
| `INGEST_CRON_SECRET`        | Credential shared by the scheduler and ingestion function | Function environment and scheduler Vault. Required at runtime.                |

The [Edge Function example](../supabase/functions/ingest-crossref/.env.example) lists the settings for local function development. Migrations in [`supabase/migrations/`](../supabase/migrations/) define ingestion logs, lease, subject results, bookmarks, policies and retention guards. They assume the project's public article table already exists. The SQL scheduler file is an operational reference. Reading it and running the pure unit tests below require no scheduler invocation.

```bash
deno test supabase/functions/ingest-crossref/
```

## Netlify

The GitHub main branch is connected to Netlify production. `netlify.toml` runs the Vite production build and publishes `dist/client`. The Netlify Vite plugin wraps the TanStack Start server entry for SSR. Supabase remains the data layer. A push to `main` can publish the site automatically.

From a local checkout, use `npm run build` followed by `npm run test:ssr` to run the generated handler against mocked public data. This covers initial paper markup, static assets, About, the feed and About sitemap entries, and 404 responses for missing pages including both retired guide URLs.

## Monthly retention

The logical reset is 00:00 on day 1 in Asia/Kolkata. At 18:30 UTC on the preceding day the hourly sweep reaches that boundary. A late or missed run uses the actual current month at execution. Expired rows can remain physically present until a successful sweep. The application filters reads independently. Existing RLS continues to enforce ownership, so direct API access under those policies can still see unpurged rows.

| Relation | Time basis and action |
| --- | --- |
| articles | Crossref created instant converted to an IST date. Delete valid dates before this month and null dates. Preserve malformed text for manual review. Reject new invalid, future and stale registrations. The insertion timestamp only breaks feed ordering ties. |
| bookmarks | Database save time in created_at (timestamptz). Delete earlier saves for all users, including users who never sign in again. published_date is a text snapshot of the article registration day, not the save time. |
| ingestion_runs | Delete when started_at (timestamptz) is strictly older than 720 hours, with up to one sweep interval of lag. finished_at records completion only. |
| ingestion_subject_results | No independent clock. The indexed run_id foreign key cascades deletion from its parent. |
| auth.users and ingestion_lease | No retention writes. Lease expires_at and updated_at are timestamptz fields for lock expiry and maintenance. |

See the [December production assessment and activation sequence](retention-readiness.md) before proceeding.

### Activation

See the [production record](retention-readiness.md#production-activation). Job 1 calls public.cleanup_paperlytic_month() at minute 30 GMT each hour. The [function](../supabase/migrations/20261227000000_monthly_retention.sql) returns immediately before 1 January 2027 at midnight IST. The [scheduler script](../supabase/scheduler/retention-cron.sql) replaced the old daily pruning command. No manual purge is required.

### Verification, recovery and capacity

After activation inspect cron.job_run_details for status and elapsed time by job ID without exporting commands. Repeat the audit after the first tick and first rollover. Compare against the new cutoff, confirm new-month saves, article ingestion, unchanged accounts and lease, and investigate failures before changing schedules.

For rollback, disable the reviewed job with `select cron.alter_job(<jobid>, active := false);` and check for any already-running transaction. Restore the recorded schedule, command and active flag with cron.alter_job using the saved private job definition. To revert write restrictions after approval, disable triggers paperlytic_article_month on public.articles and paperlytic_bookmark_month on public.bookmarks using ALTER TABLE ... DISABLE TRIGGER with those exact names. Redeploy the previous application and function together. The unused indexes and functions can remain inert. Configuration rollback cannot restore deleted data. Recovery requires an appropriate backup.

Monitor table and index bytes, database size, dead tuples, last autovacuum and analyze times and available storage before and after a reset. Check the provider dashboard for storage and transfer usage. DELETE creates WAL and dead tuples. Ordinary vacuum makes space reusable without reliably shrinking files. Allow headroom for indexes, temporary growth and logs. Avoid routine VACUUM FULL. At the observed order of 100,000 public rows the design uses a single atomic sweep. Monitor the first sweep for write waits, WAL growth and timeouts. If these become excessive, pause the job before reviewing the cleanup strategy. No free-tier capacity is guaranteed.

### Local retention tests

Run `npm run typecheck`, `npm run lint`, `npm run build`, `npm run test:ssr` and `npm run test:frontend`. The browser suite uses synthetic sessions and checks offline expiry, cache restoration, notices and responsive layouts. Run `deno test supabase/functions/ingest-crossref/` and `deno check supabase/functions/ingest-crossref/index.ts` without production secrets.

Run `node tests/retention.cjs` with @electric-sql/pglite available locally or via NODE_PATH from a temporary npm prefix. It uses in-memory PostgreSQL, synthetic article and auth tables, the repository migrations, an injected clock and a simulated cron catalog. It verifies dates, preview counts, repeated cleanup, grants, cascades, lease and account survival, and job replacement. It cannot verify live privileges, concurrent sessions, physical storage or the actual cron worker.
