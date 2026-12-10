<img src="public/favicon.svg" alt="" width="48" height="48">

# Paperlytic

Discover academic papers, search titles and journals, and save useful finds to a private research library.

**[Open Paperlytic](https://paperlytic.netlify.app/)** · [Project documentation](docs/README.md)

![React 19](https://img.shields.io/badge/React-19-2563eb)
![TanStack Start](https://img.shields.io/badge/TanStack-Start-2563eb)
![Supabase](https://img.shields.io/badge/Database-Supabase-15803d)

![Paperlytic desktop research feed with subject shortcuts, title and journal search, and paper rows](docs/assets/screenshots/research-feed.png)

_Product screenshots show the running application with synthetic demonstration records._

## Overview

Paperlytic gives researchers, students, and curious readers a place to scan recent Crossref records. Browse the feed, search scholarly metadata, or open a DOI to continue at the publisher. Sign in with Google to build a personal library of bookmarks.

## Key features

- Browse an SSR research feed with bounded query caching and manual pagination.
- Search paper titles and journal names. The 22 subject shortcuts run the same text search.
- Use a desktop subject rail or a compact mobile picker in the responsive editorial interface.
- Open original publisher destinations through available DOI links.
- Save papers to a private research library with Google sign-in.
- Read guides on following new research and comparing scholarly search tools.

## Product screenshots

| Search and subject discovery                                                                                        | Personal research library                                                                                        |
| ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| ![Desktop results for rainfall with the subject shortcut rail in view](docs/assets/screenshots/research-search.png) | ![Four saved demonstration papers on the signed-in Bookmarks page](docs/assets/screenshots/research-library.png) |

**Mobile research feed**

<img src="docs/assets/screenshots/mobile-feed.png" alt="Mobile feed with search, a subject picker, paper rows, and bottom navigation" width="310">

## How Paperlytic works

Eleven staggered jobs are scheduled each hour to fetch Crossref metadata in small subject batches. A Supabase Edge Function acquires a database lease, retrieves and validates records, and inserts new DOIs using conflict handling in PostgreSQL. The feed uses the date Crossref created the metadata record. Ingestion outcomes are tracked separately from the schedule. [Ingestion and configuration details](docs/operations.md)

## Architecture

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

## Project structure

```text
src/              TanStack routes, components, styles, and server entry
  routes/         Research feed, bookmarks, profile, guides, and sitemap
  components/     Application UI and shared primitives
  integrations/   Supabase browser client and database types
  lib/            Article server functions and feed utilities
supabase/         Ingestion function, follow-up migrations, and scheduler reference
backend/          Legacy Google Apps Script source
public/           Paperlytic logo, favicon variants, and crawler configuration
tests/            Browser fixtures, regression checks, and SSR verification
docs/             Maintainer guides, product screenshots, and engineering records
netlify.toml      Netlify build command and publish directory
```

## Local development

Use Node.js 22 LTS (22.13 or later) with npm.

```bash
git clone https://github.com/thevishal365/Paperlytic.git
cd Paperlytic
npm ci
npm run dev
```

Open the URL printed by Vite. The default development environment can use real services. For isolated work with synthetic records, use the [fixture-based QA runner](docs/qa/phase-1/README.md).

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

Set both variables together in `.env.local` when using a different Supabase Auth and bookmarks project. The public article server functions use their existing endpoint. Supabase Edge Function settings, Vault credentials, and Google provider settings belong to the backend environment. [Configuration reference](docs/operations.md)

## Testing

```bash
npm run typecheck
npm run lint
npm run build
npm run test:ssr
npx playwright-core install chromium
npm run test:frontend
```

The browser tests use local fixtures for articles, authentication, and bookmark operations. They cover search, subject selection, pagination, account state, responsive navigation, and automated accessibility checks. [Browser QA and screenshots](docs/qa/phase-1/README.md)

Run the ingestion unit tests with Deno. These tests exercise subject resolution and lease logic.

```bash
deno test supabase/functions/ingest-crossref/lease_test.ts supabase/functions/ingest-crossref/subjects_test.ts
```

## Deployment

Netlify is connected to GitHub `main`. It publishes Vite's client output and runs the generated TanStack Start server entry for SSR. Supabase hosts the database, Google OAuth integration, and research ingestion jobs. [Deployment and operations](docs/operations.md)

## Privacy and limitations

- Research metadata is public. Supabase Row Level Security restricts bookmark reads and writes to their account owner.
- The browser keeps a bounded copy of the public default feed. Private library data stays in memory during the session.
- Metadata completeness depends on Crossref. Record creation and publication dates can differ.
- Subject shortcuts look for terms in titles and journals. Full-text access depends on the publisher and the reader's access rights.
- Production OAuth and bookmark interactions require separate live-account verification.

## Roadmap

Future work includes better search matching, verified subject classifications, richer bibliographic metadata, and library organization.

## License and attribution

The repository currently has no license file. Paperlytic uses scholarly metadata from Crossref and links to publisher pages through DOIs. [Crossref](https://www.crossref.org/)
