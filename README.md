# Paperlytic

Paperlytic is a monthly research index for exploring Crossref records, searching paper titles and journals, and saving papers to a private library with Google sign-in. Full-text access depends on the publisher and your access rights.

**[Open Paperlytic](https://paperlytic.netlify.app/)** · [Project documentation](docs/README.md) · [Deployment guide](docs/operations.md#netlify)

![React 19](https://img.shields.io/badge/React-19-324db5)
![TanStack Start](https://img.shields.io/badge/TanStack-Start-324db5)
![Supabase](https://img.shields.io/badge/Database-Supabase-324db5)

## Screenshots

![Paperlytic desktop research feed with subject shortcuts, title and journal search, and paper rows](docs/assets/screenshots/research-feed.png)

_Screenshots use synthetic records and predate the monthly notices._

<details>
<summary>Search results, bookmark library, and mobile feed</summary>

![Desktop results for rainfall with the subject shortcut rail in view](docs/assets/screenshots/research-search.png)

![Four saved demonstration papers on the signed-in Bookmarks page](docs/assets/screenshots/research-library.png)

<img src="docs/assets/screenshots/mobile-feed.png" alt="Mobile feed with search, a subject picker, paper rows, and bottom navigation" width="310">

</details>

## Key features

- Browse a server-rendered feed of recent Crossref records with bounded query caching and manual pagination.
- Search paper titles and journal names. The 22 subject shortcuts run the same text search.
- Use the subject rail on desktop or the subject picker on mobile.
- Open original publisher destinations through available DOI links.
- Save papers to a private research library with Google sign-in.

### Monthly retention

At midnight on the 1st (Asia/Kolkata), the feed starts a new calendar month and private bookmarks expire across all devices. Copy important DOIs elsewhere before then. Google accounts and sign-in sessions survive the reset. Run and subject logs expire after 30 days. The [database cleanup job](docs/operations.md#monthly-retention) is active and first becomes eligible to delete records on 1 January 2027 at 00:00 IST. The policy limits accumulation without guaranteeing a free-tier fit.

### Privacy and limitations

- Research metadata is public. Supabase Row Level Security restricts bookmark reads and writes to the account owner.
- The browser caches a bounded copy of the public default feed. Private bookmark data stays in browser memory during the session.
- Metadata completeness depends on Crossref. The feed uses the date Crossref created the metadata record, which can differ from the publication date.

## Technology stack

| Area                | Tools                                                                |
| ------------------- | -------------------------------------------------------------------- |
| Frontend            | React, TypeScript, Tailwind CSS, Radix UI, Lucide                    |
| Framework and build | TanStack Start, TanStack Router, Vite                                |
| Data                | TanStack Query, Supabase PostgreSQL                                  |
| Ingestion           | Crossref REST API, Supabase Edge Functions, pg_cron, pg_net          |
| Authentication      | Supabase Auth with Google OAuth                                      |
| Hosting             | Netlify                                                              |
| Testing             | Playwright, axe-core, Deno unit tests, mocked Netlify SSR smoke test |

## Architecture

The ingestion schedule defines eleven staggered hourly jobs that fetch Crossref metadata in small subject batches. A Supabase Edge Function acquires a database lease, retrieves and validates records, and inserts new DOIs with conflict handling in PostgreSQL. Run logs track ingestion outcomes separately from the schedule. [Ingestion and scheduler reference](docs/operations.md#supabase-ingestion)

```mermaid
flowchart LR
    Schedule["Supabase cron"] --> Ingest["Ingestion Edge Function"]
    Ingest -->|Fetches metadata| Crossref["Crossref REST API"]
    Ingest -->|Validated DOI records| Articles["PostgreSQL articles"]
    Web["React app served by Netlify"] --> Feed["TanStack Start SSR and server functions"]
    Feed -->|Public metadata reads| Articles
    Web -->|Google sign-in| Auth["Supabase Auth"]
    Web -->|Authenticated reads and writes| Library["PostgreSQL bookmarks with RLS"]
```

[Application structure and data boundaries](docs/architecture.md)

### Project structure

```text
src/              TanStack routes, components, styles, and server entry
  routes/         Research feed, bookmarks, profile, About, and sitemap
  components/     Application UI and shared primitives
  integrations/   Supabase browser client and database types
  lib/            Article server functions and feed utilities
supabase/         Ingestion function, follow-up migrations, and scheduler reference
public/           Paperlytic logo, favicon variants, and crawler configuration
tests/            Browser fixtures, regression checks, and SSR verification
docs/             Maintainer guides, product screenshots, and engineering records
netlify.toml      Netlify build command and publish directory
```

## Getting started

Use Node.js 22 LTS (22.13 or later) with npm.

```bash
git clone https://github.com/thevishal365/Paperlytic.git
cd Paperlytic
npm ci
npm run dev
```

Open the URL printed by Vite. The default development environment can reach real services. To work with synthetic records, use the [fixture-based QA runner](docs/qa/phase-1/README.md#run-the-browser-checks).

```bash
npm run build
npm run preview
```

`preview` serves the compiled app locally. Use `npm run test:ssr` after a build to check the generated Netlify handler with fixtures.

## Configuration

| Browser variable                | Purpose                                                        |
| ------------------------------- | -------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Optional Supabase URL for browser authentication and bookmarks |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Optional public key for the browser client                     |

Set both variables together in `.env.local` when using a different Supabase project for authentication and bookmarks. The server functions that serve public articles use their existing endpoint. Supabase Edge Function settings, Vault credentials, and Google provider settings belong to the backend environment. [Configuration reference](docs/operations.md#frontend-environment)

## Testing and quality checks

```bash
npm run typecheck
npm run lint
npm run build
npm run test:ssr
npx playwright-core install chromium
npm run test:frontend
```

The browser tests use local fixtures for articles, authentication, and bookmark operations. They cover search, subject selection, pagination, account state, responsive navigation, and automated accessibility checks. Production OAuth and bookmark interactions require separate live-account verification. [Browser QA and screenshots](docs/qa/phase-1/README.md)

Run the ingestion unit tests with Deno. These tests cover subject resolution, lease handling and IST month boundaries.

```bash
deno test supabase/functions/ingest-crossref/
```

See [local retention tests](docs/operations.md#local-retention-tests) for the isolated PostgreSQL checks.

## Deployment

Netlify is connected to GitHub `main`. It publishes Vite's client output from `dist/client` and runs the generated TanStack Start server entry for server-side rendering. Supabase hosts the database, Google OAuth integration, and research ingestion jobs. [Deployment guide](docs/operations.md#netlify)

## Documentation

- [Project documentation index](docs/README.md)
- [Design system](DESIGN.md)
- [Changelog](CHANGELOG.md)

### Roadmap

Future work includes better search matching, verified subject classifications, richer bibliographic metadata, and library organization.

## License and attribution

© 2026 Paperlytic. Created by [Vishal](https://x.com/thevishal365) with LLMs.

The repository currently has no license file.

Paperlytic uses scholarly metadata from Crossref and links to publisher pages through DOIs. [Crossref](https://www.crossref.org/)

Third-party libraries, services, and content are subject to their respective licenses and terms of use.
