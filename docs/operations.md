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

The [Edge Function example](../supabase/functions/ingest-crossref/.env.example) lists the settings for local function development. Migrations in [`supabase/migrations/`](../supabase/migrations/) add the ingestion logs, lease, subject results, and bookmark table and policies. They assume the project's public article table already exists. The SQL scheduler file is an operational reference. Reading it and running the pure unit tests below require no scheduler invocation.

```bash
deno test supabase/functions/ingest-crossref/lease_test.ts supabase/functions/ingest-crossref/subjects_test.ts
```

## Netlify

The GitHub main branch is connected to Netlify production. `netlify.toml` runs the Vite production build and publishes `dist/client`. The Netlify Vite plugin wraps the TanStack Start server entry for SSR. Supabase remains the data layer. A push to `main` can publish the site automatically.

From a local checkout, use `npm run build` followed by `npm run test:ssr` to run the generated handler against mocked public data. This covers initial paper markup, static assets, sitemap, and the 404 response.

## Legacy Google Apps Script

[`backend/`](../backend/) contains the earlier Apps Script collector and web app, including the Apps Script manifest and clasp linkage. The current Netlify frontend and Supabase schedule use the TanStack Start and Edge Function paths described above. The legacy source is retained because the repository cannot verify the retirement of the external Apps Script project or its triggers. Any deployment or trigger changes require confirmation from its operator.
