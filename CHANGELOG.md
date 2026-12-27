# Changelog

## Unreleased

- Scoped research and private bookmarks to the IST calendar month, including Crossref validation, browser cache rollover, and visible reset notices.
- Activated hourly PostgreSQL cleanup for expired articles, bookmarks and 30-day ingestion logs, with the first sweep scheduled for 1 January 2027 at midnight IST. Accounts and leases remain intact.
- Removed the legacy Google Apps Script source and its ESLint exception. Supabase continues to run Crossref ingestion.
- Removed both research guides, their About links, and their sitemap entries. The former URLs return the standard 404 page.
- Removed unreferenced UI primitives, their unused hook, and redundant direct dependencies.
- Rewrote the README with four screenshots from the running app, a contributor quick start, and an architecture overview.
- Consolidated current documentation and kept the Phase 1 engineering and QA records accessible.
- Applied compatible dependency security updates, including patched TanStack Start and cross-spawn releases. [Dependency security report](docs/dependency-security-report.md)

## Historical milestones

| Date       | Change                                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-04 | Phase 1 introduced academic editorial styling, desktop subject shortcuts, a mobile subject picker, clearer search state, and shared paper rows. It corrected the record date label, made pagination more predictable, and replaced per-row bookmark reads with a shared library query. [Phase 1 commit](https://github.com/thevishal365/Paperlytic/commit/3aa24bb) |
| 2026-10-06 | Integrated Google authentication, private bookmarks, account views, and the earlier responsive discovery interface. [Integration merge](https://github.com/thevishal365/Paperlytic/commit/00334c5)                                                                                                                                                                 |
| 2026-09-21 | Completed the move to Supabase-native ingestion with database lease and run logging, and updated the frontend feed. [Ingestion migration](https://github.com/thevishal365/Paperlytic/commit/9f8825a)                                                                                                                                                               |
| 2026-08-19 | The earliest frontend replacement recorded in this repository established its research discovery feed. [Frontend baseline](https://github.com/thevishal365/Paperlytic/commit/caf83d5)                                                                                                                                                                              |
