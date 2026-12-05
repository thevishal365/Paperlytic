# Repository cleanup report

## Summary

The cleanup removed 42 UI primitives and an unused sidebar hook from the verified Phase 1 tree. It also removed 35 direct dependencies while retaining the resolved versions at that stage. The README now shows four actual browser captures, and the documentation index connects the development, architecture, operations, design, and QA material. This report records the cleanup snapshot before the later [dependency security remediation](dependency-security-report.md).

The work started from a clean `main` at `3aa24bb3bb6a468b9dfcdc6e9fa8fb2e3410bf5a`. GitHub returned the same main revision and zero configured Actions workflows. The application and Netlify handler were tested locally using synthetic data.

## Original inventory and decisions

| Area                     | Baseline                                                                                                                            | Outcome                                                                                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Application and server   | 81 source files in `src/`, including the generated route tree, integration code, shared primitives, and three framework entry files | Pruned the unreachable UI subtree and its hook. Kept the active routes, source layout, framework entries, and generated routing.                                         |
| Supabase                 | 14 files spanning the Edge Function, its tests and example settings, four migrations, and scheduler SQL                             | Preserved the whole subtree.                                                                                                                                             |
| Legacy Apps Script       | Nine files with the collector, Sheets integration, web handler, manifest, and clasp linkage                                         | Retained and documented.                                                                                                                                                 |
| Static assets            | Six files in `public/`                                                                                                              | Preserved the referenced brand and crawler files. Icon variants are used in page metadata and platform fallbacks.                                                        |
| Tests and fixtures       | Four files under `tests/`                                                                                                           | Preserved regression assertions and added a product capture mode to the existing loopback harness.                                                                       |
| Documentation            | Six Markdown files including the route conventions note                                                                             | Rewrote the root README, consolidated the route note into architecture documentation, and added a changelog, documentation index, operations reference, and this report. |
| Historical QA            | 31 PNGs indexed by the Phase 1 QA chapter                                                                                           | Preserved the complete set. Their contents are distinct and the index still resolves.                                                                                    |
| Repository configuration | Eleven root files for dependencies, ignore rules, formatting, linting, build, routing integration, and deployment                   | Pruned the dependency manifests and extended ignore patterns for local test artifacts. Preserved deployment, Vite, TypeScript, and shadcn tooling configuration.         |

The ignored inventory included `node_modules/`, `dist/`, `.netlify/`, `.output/`, `.wrangler/`, `.qa-output/`, and an existing debug log. These are local installs, outputs, or user artifacts. Browser captures, installation checks, and diagnostic reports generated during this work stayed outside the tracked file set. The four product screenshots are intentional documentation assets.

## Final structure

```text
src/                           TanStack Start application and server
  routes/                      Pages and sitemap
  components/ui/               Avatar, button, sheet, and toast primitives
  hooks/                       Authentication and bookmarks
  integrations/supabase/       Supabase client and types
  lib/                         Query, DOI, and server helpers
supabase/                      Edge Function, migrations, and scheduler SQL
backend/                       Legacy Apps Script implementation and linkage
public/                        Icons and robots.txt
tests/                         Fixture-based browser and SSR checks
docs/
  assets/screenshots/          Four product screenshots
  qa/phase-1/                  Historical QA evidence and reproduction
  README.md                    Documentation index
  architecture.md              System and route layout
  operations.md                Configuration, ingestion, and deployment
  repository-cleanup-report.md This report
DESIGN.md                      Phase 1 visual system
CHANGELOG.md                   Milestones and Unreleased notes
README.md                      Product overview and setup
```

## Removed files and kept boundaries

The review followed static and dynamic imports from TanStack's server, router, routes, CSS, tooling, tests, and fixtures. It cross-checked package declarations, JSX use, docs, public asset paths, and tool configuration. The live Radix sheet still provides the subject dialog. The private bookmark flow still uses the Supabase client and existing RLS policies.

| Change                                                                      | Evidence and reason                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Removed UI layout and display primitives                                    | `accordion`, `alert`, `aspect-ratio`, `badge`, `breadcrumb`, `card`, `chart`, `collapsible`, `pagination`, `progress`, `scroll-area`, `separator`, `sidebar`, `skeleton`, `table`, `tabs`. These names refer to removed `src/components/ui/*.tsx` files. The routes use app-specific feed rows, statuses, and navigation. |
| Removed UI inputs and selection primitives                                  | `calendar`, `checkbox`, `form`, `input-otp`, `input`, `label`, `radio-group`, `resizable`, `select`, `slider`, `switch`, `textarea`, `toggle-group`, `toggle`. The current forms and subject selection have no production or test path into these files.                                                                  |
| Removed UI overlay and navigation primitives                                | `alert-dialog`, `carousel`, `command`, `context-menu`, `dialog`, `drawer`, `dropdown-menu`, `hover-card`, `menubar`, `navigation-menu`, `popover`, `tooltip`. The active sheet imports Radix Dialog directly and stays in place.                                                                                          |
| Removed `src/hooks/use-mobile.tsx`                                          | Its only consumer was the removed sidebar. The active shell uses CSS breakpoints.                                                                                                                                                                                                                                         |
| Removed the Button `feed` variant                                           | This project-specific variant had no call sites after Phase 1. Standard Button and Sheet exports remain available to the shared UI tooling.                                                                                                                                                                               |
| Consolidated `src/routes/README.md` into [architecture.md](architecture.md) | Current route conventions, active routes, and generated-file ownership now sit alongside the system architecture. No runtime source files moved.                                                                                                                                                                          |

The Supabase-native schedule and code establish that the current research pipeline uses the Edge Function. The old Apps Script project has its own manifest and linkage. Its external deployment and triggers could not be verified from the repository. Keeping it preserves historical context and any externally managed workflow. [Legacy implementation notes](operations.md#legacy-google-apps-script)

## Dependencies and advisories

The pruned dependencies were the unused Radix packages, Space Mono, cmdk, Embla, input-otp, React Day Picker, React Hook Form, React Resizable Panels, Recharts, Vaul, the redundant direct TanStack Router plugin declaration, the older Vite path aliases plugin, and the unused Nitro development dependency. The active TanStack plugin still brings in its router plugin transitively, Vite's built-in aliases remain configured, and Netlify remains the deployment adapter. `react-dom` is required by TanStack and React tooling and stays declared.

The lockfile kept identical version, registry resolution, and integrity fields for every retained entry. A fresh `npm ci` installed 907 packages for this Windows environment and the verification suite ran with that isolated install. An earlier offline install attempt reached an uncached package, so the successful install used the npm registry.

Both cleanup-stage `npm audit --json` runs returned 40 affected package entries, including 6 critical, 21 high, and 13 moderate. These counts include transitive propagation and differ from the count of distinct advisories. npm classified direct entries for TanStack Start as critical, Vite and the Netlify Vite plugin as high, and TypeScript ESLint as moderate. The [dependency security report](dependency-security-report.md) records the subsequent updates and release audit.

## Screenshots and README

Playwright opened the actual application on loopback addresses. The capture run used varied fictional Crossref records, a rainfall query, and four saved items in the synthetic library. Chromium waited for fixture results and fonts to settle, then captured the viewport without browser chrome. The QA harness blocked external requests during the run. The four images were visually checked and losslessly recompressed where size improved. [Capture instructions](qa/phase-1/README.md#readme-product-screenshots)

| File                                                            | Viewport    | Bytes   |
| --------------------------------------------------------------- | ----------- | ------- |
| [research-feed.png](assets/screenshots/research-feed.png)       | 1440 × 1000 | 152,764 |
| [research-search.png](assets/screenshots/research-search.png)   | 1440 × 1000 | 161,514 |
| [research-library.png](assets/screenshots/research-library.png) | 1440 × 1000 | 111,051 |
| [mobile-feed.png](assets/screenshots/mobile-feed.png)           | 390 × 844   | 66,106  |

The root README labels the images as demonstration data, opens with the desktop feed, and includes the search, library, and mobile views. The architecture diagram distinguishes the public feed and private bookmark paths. Retained technical details moved to the architecture and operations references. The GitHub repository has no license file. [README](../README.md)

## Before and after

Counts cover files tracked at the baseline and the cleanup snapshot before dependency remediation, including files added for review. Checkout bytes exclude Git history, dependencies, build output, and this report.

| Metric                                                        |  Baseline | Cleaned checkout |
| ------------------------------------------------------------- | --------: | ---------------: |
| Repository files                                              |       161 |              126 |
| Source files under `src/`, including the generated route tree |        81 |               38 |
| Markdown documentation                                        |         6 |               10 |
| Shared UI primitive files                                     |        46 |                4 |
| Direct runtime dependencies                                   |        55 |               21 |
| Direct development dependencies                               |        19 |               18 |
| Lockfile package entries, including root                      |     1,173 |            1,006 |
| Duplicate file contents detected by SHA-256                   |         0 |                0 |
| Historical QA captures                                        |        31 |               31 |
| Product screenshots                                           |         0 |                4 |
| Checkout bytes                                                | 3,399,851 |        3,641,198 |
| Vite client output bytes                                      |   959,678 |          910,739 |
| Vite server output bytes                                      |   160,132 |          160,494 |
| Compiled CSS, gzip                                            |  14.78 kB |          7.87 kB |

In total, 43 source files were removed and one route note was consolidated into the architecture guide. No runtime source files were moved and no duplicate artifacts were removed. The four product images add 491,435 bytes. The smaller compiled CSS reflects Tailwind's smaller source set. The authored Phase 1 stylesheet remains unchanged.

## Verification

| Command or inspection                                         | Baseline                              | Cleaned checkout                                                                                                                                              |
| ------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                                           | Passed                                | Passed on the fresh install                                                                                                                                   |
| `npm run lint`                                                | Passed with 7 Fast Refresh warnings   | Passed with 2 existing warnings in Button and the auth hook                                                                                                   |
| `npm run build`                                               | Client and SSR passed                 | Client and SSR passed with Netlify's generated entry                                                                                                          |
| `npm run test:ssr`                                            | Passed                                | Passed with first-page paper markup, 8 asset references, sitemap, and 404                                                                                     |
| `npm run test:frontend` / `npm run test:frontend:screenshots` | Full Chromium suite passed            | Full Chromium suite passed, including mocked auth, bookmarks, search, subjects, pagination, keyboard interaction, reflow, and sampled axe checks              |
| Firefox and WebKit smoke checks                               | Phase 1 results preserved             | Both passed with the installed matching Playwright driver and browser binaries. Firefox used a process-local sandbox workaround for the loopback fixture run. |
| `npm run test:frontend -- --readme`                           | Product mode added during cleanup     | Generated the four inspected images                                                                                                                           |
| `deno test` for lease and subject tests                       | Function and tests match the baseline | 14 passed with no network permissions                                                                                                                         |
| `npm audit --json`                                            | 40 affected package entries           | 40 affected package entries                                                                                                                                   |
| Vite preview                                                  | Preview script present                | Served fixture-backed SSR paper HTML and compiled CSS over loopback. Both responses returned HTTP 200.                                                        |

Fifteen of the sixteen regenerated Chromium regression captures used identical pixels to the Phase 1 screenshots. The subject picker differed by four pixels along the focus outline, with a maximum channel difference of five. The picker, shell, search controls, paper layout, and navigation were visually checked.

The route tree, Tailwind tokens, Supabase integration, Edge Function, migrations, and scheduler files match the baseline. Netlify and Vite configuration also match. Local fixture verification covers the generated Netlify SSR artifact. Production Google sign-in, live database operations, and the legacy Apps Script deployment remain outside this verification. A pattern scan of the changed text and the PNG metadata found no new credential or private user data. Local paths, Markdown anchors, and README image references also passed validation.

**Recommended commit message:** `chore: finalize repository cleanup and project documentation`
