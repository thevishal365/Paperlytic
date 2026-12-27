# Architecture

Paperlytic is a root-level TanStack Start application. Vite builds the client assets and the Netlify server entry. The application uses React, TypeScript, Tailwind CSS, and a small set of shared UI primitives. The system assumes an existing Supabase project and an `articles` table.

## Research feed

The hourly Supabase schedule invokes the `ingest-crossref` Edge Function. It retrieves Crossref journal-article metadata, normalizes and validates records, and inserts new DOI records into PostgreSQL.

The default feed loader server-renders the first page. TanStack Start server functions read the public article endpoint. The feed orders rows by Crossref record creation date and applies title and journal matching with offset pagination. The server removes titles that fail the frontend visibility checks before returning each page. TanStack Query manages a bounded cache and persists the unfiltered first batch in browser storage. The search and subject controls use the same lookup.

## Monthly boundaries

The shared calendar module uses Asia/Kolkata. Ingestion parses the Crossref registration instant, rejects invalid, future and previous-month records, then stores its IST day. The feed applies an inclusive month-start through today filter before pagination. A database trigger checks writes again at insertion. Bookmark queries use an inclusive IST start and exclusive next start on the save timestamp.

The default feed, searches, pagination and per-user bookmark queries include the month in their keys. The persisted default feed also carries a month-specific cache version. An open tab checks the next boundary with a capped timer and rechecks on focus, visibility and page restoration. On rollover it removes expired queries and storage, remounts the content below the auth provider and ignores old SSR seeds. A network failure can leave the new month empty. The app never needs to sign out to expire papers.

[Retention operations](operations.md#monthly-retention) covers the separate cleanup job. The frontend relies on an accurate device clock for offline expiry. Server and database clocks enforce their own bounds.

## Authentication and bookmarks

The Supabase browser client handles Google OAuth and account sessions. Bookmark queries use the signed-in user ID and share in-memory results between the feed and library. Inserts and removals go through Supabase, where Row Level Security enforces ownership. The feed cache only persists public article queries. DOI links resolve to external publisher destinations.

## Source organization

| Path                                              | Responsibility                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------------------ |
| `src/routes/`                                     | File-based pages, shared shell, and sitemap                                    |
| `src/components/`                                 | Navigation, feed, paper rows, and presentation                                 |
| `src/components/ui/`                              | Avatar, button, sheet, and toast primitives used by the app                    |
| `src/hooks/`                                      | Authentication and bookmark state                                              |
| `src/lib/`                                        | Feed query helpers, server functions, DOI resolution, and error handling       |
| `src/integrations/supabase/`                      | Browser client configuration and database types                                |
| `src/start.ts`, `src/server.ts`, `src/router.tsx` | Middleware, server entry, and router setup                                     |
| `supabase/`                                       | Ingestion, scheduler reference SQL, and follow-up migrations                   |
| `tests/`                                          | Loopback fixture servers, browser regressions, and a production SSR smoke test |

## Routes

| File under `src/routes/` | URL            |
| ------------------------ | -------------- |
| `index.tsx`              | `/`            |
| `about.tsx`              | `/about`       |
| `bookmarks.tsx`          | `/bookmarks`   |
| `profile.tsx`            | `/profile`     |
| `sitemap[.]xml.ts`       | `/sitemap.xml` |

`src/routes/__root.tsx` provides the shared shell, route outlet, and client providers. TanStack Router regenerates `src/routeTree.gen.ts` through Vite. Make route changes in `src/routes/` and let the tooling update the generated file.

See [configuration and operations](operations.md) for environment boundaries and deployment.
