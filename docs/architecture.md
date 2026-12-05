# Architecture

Paperlytic is a root-level TanStack Start application. Vite builds the client assets and the Netlify server entry. The application uses React, TypeScript, Tailwind CSS, and a small set of shared UI primitives. The system assumes an existing Supabase project and an `articles` table.

## Research feed

The hourly Supabase schedule invokes the `ingest-crossref` Edge Function. It retrieves Crossref journal-article metadata, normalizes and validates records, and inserts new DOI records into PostgreSQL.

The default feed loader server-renders the first page. TanStack Start server functions read the public article endpoint. The feed orders rows by Crossref record creation date and applies title and journal matching with offset pagination. The server removes titles that fail the frontend visibility checks before returning each page. TanStack Query manages a bounded cache and persists the unfiltered first batch in browser storage. The search and subject controls use the same lookup.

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

| File under `src/routes/`                 | URL                                   |
| ---------------------------------------- | ------------------------------------- |
| `index.tsx`                              | `/`                                   |
| `about.tsx`                              | `/about`                              |
| `bookmarks.tsx`                          | `/bookmarks`                          |
| `profile.tsx`                            | `/profile`                            |
| `guides/google-scholar-alternatives.tsx` | `/guides/google-scholar-alternatives` |
| `guides/tracking-new-research.tsx`       | `/guides/tracking-new-research`       |
| `sitemap[.]xml.ts`                       | `/sitemap.xml`                        |

`src/routes/__root.tsx` provides the shared shell, route outlet, and client providers. TanStack Router regenerates `src/routeTree.gen.ts` through Vite. Make route changes in `src/routes/` and let the tooling update the generated file.

See [configuration and operations](operations.md) for environment boundaries and deployment.
