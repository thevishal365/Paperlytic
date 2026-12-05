# Paperlytic Phase 1 browser QA

The tests use synthetic paper metadata and a synthetic account. A loopback mock supplies both feed and Supabase responses. The Node preload redirects the exact server-side article GET to the mock and rejects non-local fetches. Playwright aborts external requests and injects a synthetic Supabase session only in signed-in test contexts. Bookmark changes affect an in-memory fixture. The OAuth check stops at the mock authorization endpoint.

## Run the browser checks

From the repository root, start with Node.js 22 and the dependencies installed.

```bash
npx playwright-core install chromium
npm run test:frontend
npm run test:frontend:screenshots
```

The runner starts Vite on `127.0.0.1:4175` and the fixture server on `127.0.0.1:4176`. It skips the Netlify dev wrapper for this local check. The regular production build still uses the Netlify plugin. Generated screenshots default to `.qa-output/captures`, which Git ignores. Set `PAPERLYTIC_QA_OUTPUT` for a different destination. To run a browser smoke check, install Firefox or WebKit with Playwright, set `PAPERLYTIC_QA_BROWSER` to `firefox` or `webkit`, and run `npm run test:frontend -- --smoke`. Set `PAPERLYTIC_QA_EXECUTABLE` if pointing to an existing compatible browser binary.

Baseline captures use the source from `4d7c290`. To reproduce them, extract `git archive 4d7c290` into a directory under `.qa-output`, set `PAPERLYTIC_QA_BASELINE_DIR` to that directory's absolute path, and run `node tests/browser-qa.mjs --baseline`. Both revisions use the same fixture file. The baseline runner asserts the original search and subject conflict so that capture can serve as a regression comparison.

## README product screenshots

```bash
npm run test:frontend -- --readme
```

The capture mode creates four PNGs in `.qa-output/captures/readme`. It opens the actual feed, enters a rainfall query, opens the mock account's bookmark library, and renders the mobile feed in a separate context. Published copies live in [the product screenshot directory](../../assets/screenshots/). The captures below document Phase 1 engineering and regression evidence.

## Representative captures

| Journey                   | Before                                                                                                        | After                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Desktop feed              | [1440px](before/feed-desktop.png)                                                                             | [1440px](after/feed-desktop.png)                                                            |
| Tablet feed               | [768px](before/feed-tablet.png)                                                                               | [768px](after/feed-tablet.png)                                                              |
| Mobile feed               | [390px](before/feed-mobile.png)                                                                               | [390px](after/feed-mobile.png)                                                              |
| Subjects                  | [Shortcut strip](before/subjects.png) and [subject overrides typed text](before/subject-overrides-search.png) | [Subject picker](after/subjects.png)                                                        |
| Search                    | [Results](before/search.png)                                                                                  | [Results](after/search.png)                                                                 |
| Loading and no results    | [Loading](before/loading.png) and [no results](before/empty.png)                                              | [Loading](after/loading.png) and [no results](after/empty.png)                              |
| Failed feed requests      | [Raw request error](before/feed-error.png)                                                                    | [Retry](after/feed-error.png) and [cached-feed warning](after/cached-feed-error.png)        |
| Bookmarks                 | [Signed out](before/bookmarks-signed-out.png) and [signed in](before/bookmarks-signed-in.png)                 | [Signed out](after/bookmarks-signed-out.png) and [signed in](after/bookmarks-signed-in.png) |
| Profile                   | [Sign-in](before/profile-sign-in.png) and [account](before/profile-account.png)                               | [Sign-in](after/profile-sign-in.png) and [account](after/profile-account.png)               |
| Reading pages             | [About](before/about.png) and [guide](before/guide.png)                                                       | [About](after/about.png) and [guide](after/guide.png)                                       |
| Long, incomplete metadata | [Original feed desktop](before/feed-desktop.png)                                                              | [320px stress case](after/long-metadata.png)                                                |

See the [implementation report](../../phase-1-uiux-report.md) for the verified browser and accessibility scope.
