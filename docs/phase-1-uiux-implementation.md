# Paperlytic Phase 1 implementation

## Confirmed problems

The feed and primary pages use a 768px shell, subject shortcuts are presented as a horizontal chip strip, and typing can leave the selected subject in control. Search can render results retained from another term. Load more fetches while local results are still waiting to be revealed. Once the query reaches its five-page cap, another fetch evicts the oldest page. Feed and library paper layouts diverge, and each signed-in feed card independently reads bookmark state. The first result is badged “Newest” and its Crossref record creation date is placed beside refresh copy. Several failure paths show raw errors or appear empty.

## Layout and design review

```text
Desktop
  Paperlytic                       Feed  About  Bookmarks  Profile
  ┌───────────────────┬──────────────────────────────────────────┐
  │ Subject shortcuts │ Discover research                        │
  │ All papers        │ Search by title or journal                │
  │ Physics …         │ Recent records or results for a term      │
  │ Show all subjects │ Paper titles, journals, dates and actions │
  └───────────────────┴──────────────────────────────────────────┘

Mobile
  Paperlytic
  Discover research
  Search by title or journal
  Browse subjects → subject dialog
  Results and actions
  Feed · About · Bookmarks · Profile
```

The discovery workspace prioritizes search, the active results context, and readable paper rows. The visual anchor is a serif discovery heading above a clearly labeled search field. A quiet blue-gray canvas and a thin blue rule establish the editorial character. One research column keeps scanning predictable. About and guides use a narrower reading column. Guide links live on About.

| Interaction          | Loading                                                | Empty or failure                                       | Success or partial data                                                              |
| -------------------- | ------------------------------------------------------ | ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Search and shortcuts | Replace the list with stable skeletons                 | Show the term and give a clear or retry action         | One active term, chosen by typing or shortcut                                        |
| Feed and pagination  | Keep current rows while loading more                   | Retry initial or next-page failures in context         | Reveal cached rows first, then fetch. Continue explicitly at the bounded batch limit |
| Bookmarks            | Resolve authentication and load a shared library query | Explain sign-in, empty library, or a failed request    | Keep feed and library in sync, announce completed saves and removals                 |
| Profile              | Show an account loading status                         | Surface session, Google initiation and sign-out errors | Show available identity details and provide a sign-out action                        |

The design review covers information hierarchy, interaction states, the discover–open–save journey, restraint in color and motion, token reuse, narrow reflow, and keyboard operation. The chosen two-column feed keeps reading width and exposes subject shortcuts at desktop sizes. A full-width search field and a modal subject list preserve those actions on smaller screens. See [DESIGN.md](../DESIGN.md).

## Implementation checkpoints

1. Establish the mock data boundary and baseline captures. Record lint, TypeScript and build results.
2. Refine shared tokens and shell in `src/styles.css`, the root route, and shared navigation. Verify landmarks, active navigation, mobile safe areas and breakpoint changes.
3. Build the paper row, status treatments and subject controls. Verify DOI and date handling, text wrapping, keyboard dialog operation and search state transitions.
4. Keep server page size, ordering, filtering and SSR seed. Reveal existing results before fetching, use bounded batches, and retain recovery controls for errors and filtered-out pages. Test ordered offsets, cache restoration and route return.
5. Share private bookmark data by account through TanStack Query. Use existing RLS-scoped table operations and cover state, failure, auth transitions and privacy. Refine the profile around the current Google provider.
6. Align About and guides with the shell and reading system. Preserve URLs, canonical links and structured data. Correct first-party claims about dates and the update schedule.
7. Capture after screenshots, inspect stress cases, run lint, TypeScript, production build and browser regression checks, and verify Netlify artifacts.

## Verification and scope

Run Chromium at 320, 375, 390, 768, 1024, 1440 and 1920 CSS pixels. Check keyboard navigation, focus restoration, reduced motion, reflow, axe findings, long metadata, missing DOI, failed requests and the mocked signed-in and signed-out journeys. Use deterministic articles and a synthetic account, enforce loopback-only browser and server fetches during QA, and keep generated artifacts ignored.

Phase 1 preserves Crossref ingestion, Supabase schemas and policies, Google OAuth configuration, the router, SSR, and Netlify integration. It uses existing article metadata and title/journal lookup. See the [implementation report](phase-1-uiux-report.md) for observed results.
