import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, firefox, webkit } from "playwright-core";
import { fixtureUser, papers, savedPaper, startFixtures } from "./qa-fixtures.mjs";

const month = papers[0].date.slice(0, 7) + "-01";
const require = createRequire(import.meta.url);
const base = "http://127.0.0.1:4175";
const mock = "http://127.0.0.1:4176";
const engine = process.env.PAPERLYTIC_QA_BROWSER ?? "chromium";
const baseline = process.argv.includes("--baseline");
const smokeOnly = process.argv.includes("--smoke");
const readme = process.argv.includes("--readme");
const screenshots = process.argv.includes("--screenshots") || baseline || readme;
const output = resolve(
  process.env.PAPERLYTIC_QA_OUTPUT ?? ".qa-output/captures",
  readme ? "readme" : baseline ? "before" : "after",
);
const fixtures = await startFixtures();
const server = spawn(
  process.execPath,
  [
    "--import",
    pathToFileURL(resolve("tests/qa-network.mjs")).href,
    resolve("node_modules/vite/bin/vite.js"),
    "--host",
    "127.0.0.1",
    "--port",
    "4175",
    "--strictPort",
  ],
  {
    cwd: baseline ? process.env.PAPERLYTIC_QA_BASELINE_DIR : undefined,
    stdio: ["ignore", "pipe", "pipe"],
    env: {
      ...process.env,
      NETLIFY_DEV: "true",
      VITE_SUPABASE_URL: mock,
      VITE_SUPABASE_PUBLISHABLE_KEY: "synthetic-browser-qa",
    },
  },
);
let serverLog = "";
for (const stream of [server.stdout, server.stderr])
  stream.on("data", (chunk) => {
    serverLog += chunk;
  });
let browser;
const hydrationErrors = [];
const pageErrors = [];
const unexpectedRequests = [];

async function waitForServer() {
  for (let i = 0; i < 90; i++) {
    if (server.exitCode !== null) break;
    try {
      if (await fetch(`${base}/@vite/client`).then((res) => res.ok)) return;
    } catch {
      // Vite is starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Mocked Vite server failed to start\n${serverLog}`);
}

async function open(width = 1440, signedIn = false, path = "/", height = width < 600 ? 844 : 960) {
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  await context.route("**/*", (route) => {
    const { origin } = new URL(route.request().url());
    if (origin === base || origin === mock) return route.continue();
    unexpectedRequests.push(origin);
    return route.abort();
  });
  if (signedIn) {
    await context.addInitScript((user) => {
      if (sessionStorage.getItem("qa-seeded")) return;
      sessionStorage.setItem("qa-seeded", "yes");
      localStorage.setItem(
        "sb-127-auth-token",
        JSON.stringify({
          user,
          access_token: "synthetic-token",
          refresh_token: "synthetic-refresh",
          token_type: "bearer",
          expires_at: 4102444800,
        }),
      );
    }, fixtureUser);
  }
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat|didn't match the client/i.test(message.text())) {
      hydrationErrors.push(message.text().slice(0, 300));
    }
  });
  await page.goto(`${base}${path}`);
  await page.waitForLoadState("networkidle");
  return page;
}

async function shot(page, name) {
  if (!screenshots) return;
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.screenshot({ path: resolve(output, `${name}.png`), animations: "disabled" });
}

async function captureReadme() {
  fixtures.state.papers = [
    ...papers.slice(0, 9),
    {
      title: "How rainfall changes the timing of river flooding in the southern United States",
      journal: "Hydrology and Watershed Research",
      doi: "10.5555/paperlytic.synthetic.rivers",
    },
    {
      title: "Long-term patterns in rainfall across river basins in the western United States",
      journal: "Journal of Regional Climate Studies",
      doi: "10.5555/paperlytic.synthetic.basins",
    },
  ].map((paper) => ({ ...paper, date: papers[0].date }));

  const desktop = await open(1440, false, "/", 1000);
  const results = desktop.getByRole("list", { name: "Research papers" });
  await results.getByRole("heading", { name: papers[0].title, exact: true }).waitFor();
  await shot(desktop, "research-feed");
  await desktop.getByRole("searchbox", { name: "Search by title or journal" }).fill("rainfall");
  await desktop.getByRole("heading", { name: "Results for “rainfall”" }).waitFor();
  await results.getByRole("heading", { name: papers[3].title, exact: true }).waitFor();
  assert.ok((await results.getByRole("heading").count()) >= 3);
  await shot(desktop, "research-search");
  await desktop.context().close();

  fixtures.state.bookmarks = [0, 1, 2, 3].map((index) => {
    const paper = fixtures.state.papers[index];
    return {
      ...savedPaper,
      id: `bookmark-demo-${index + 1}`,
      doi: paper.doi,
      title: paper.title,
      journal: paper.journal,
      published_date: paper.date,
    };
  });
  const library = await open(1440, true, "/bookmarks", 1000);
  const saved = library.getByRole("list", { name: "Bookmarked papers" });
  await saved.getByRole("heading", { name: papers[0].title, exact: true }).waitFor();
  assert.equal(await saved.getByRole("button", { name: /^Remove bookmark:/ }).count(), 4);
  await shot(library, "research-library");
  await library.context().close();

  const mobile = await open(390);
  await mobile.getByRole("heading", { name: papers[0].title, exact: true }).waitFor();
  await shot(mobile, "mobile-feed");
  await mobile.context().close();

  assert.deepEqual(unexpectedRequests, [], "Unexpected non-local requests in README captures");
  assert.deepEqual(hydrationErrors, [], "Hydration warnings in README captures");
  assert.deepEqual(pageErrors, [], "Browser errors in README captures");
}

async function captureBaseline() {
  const page = await open();
  await page.getByText(papers[0].title, { exact: true }).first().waitFor();
  await shot(page, "feed-desktop");
  for (const width of [768, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await shot(page, width === 768 ? "feed-tablet" : "feed-mobile");
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.getByRole("button", { name: "Physics", exact: true }).click();
  await page.getByRole("heading", { name: /Results for.*Physics/ }).waitFor();
  await shot(page, "subjects");
  const search = page.locator("#paper-search");
  await search.fill("machine learning");
  await page.waitForTimeout(450);
  assert.match(await page.locator("h1").textContent(), /Physics/);
  await shot(page, "subject-overrides-search");
  await page.getByRole("button", { name: "All papers" }).click();
  await search.fill("machine learning");
  await page.getByRole("heading", { name: /Results for.*machine learning/ }).waitFor();
  await shot(page, "search");
  await search.fill("slow fixture");
  await page.getByText("No papers match that search.").waitFor();
  await shot(page, "empty");
  await search.fill("fixture failure");
  await page
    .getByText(/Feed unavailable/, { exact: false })
    .first()
    .waitFor({ timeout: 20000 });
  await shot(page, "feed-error");
  fixtures.state.failFeed = true;
  const unavailable = await open();
  if (screenshots) {
    await unavailable.getByText("Loading", { exact: true }).waitFor();
    await shot(unavailable, "loading");
  }
  await unavailable.context().close();
  fixtures.state.failFeed = false;
  await page.context().close();

  for (const [path, signedIn, name, visible] of [
    ["/bookmarks", false, "bookmarks-signed-out", "No bookmarked papers yet."],
    ["/bookmarks", true, "bookmarks-signed-in", papers[0].title],
    ["/profile", false, "profile-sign-in", "Continue with Google"],
    ["/profile", true, "profile-account", "Mira Chen"],
    ["/about", false, "about", "The data source"],
  ]) {
    const route = await open(1440, signedIn, path);
    await route.getByText(visible, { exact: true }).first().waitFor();
    await shot(route, name);
    await route.context().close();
  }
  const readsBefore = bookmarkReads();
  const signedInFeed = await open(1440, true);
  await signedInFeed.getByRole("button", { name: "Remove bookmark", exact: true }).waitFor();
  console.log(`Baseline signed-in feed: ${bookmarkReads() - readsBefore} bookmark GETs`);
  await signedInFeed.context().close();
}

try {
  await waitForServer();
  browser = await { chromium, firefox, webkit }[engine].launch({
    executablePath: process.env.PAPERLYTIC_QA_EXECUTABLE,
  });
  if (screenshots) await mkdir(output, { recursive: true });
  if (readme) await captureReadme();
  else if (baseline) await captureBaseline();
  else await verifyRedesign();
  console.log(
    `${engine}: ${readme ? "README captures recorded" : baseline ? "baseline captures recorded" : "browser checks passed"}`,
  );
} catch (error) {
  console.error(serverLog.slice(-3200));
  throw error;
} finally {
  await browser?.close();
  server.kill();
  await fixtures.close();
}

async function verifyRedesign() {
  const html = await fetch(base).then((response) => response.text());
  assert.ok(html.includes(papers[0].title), "The default feed must be in the SSR HTML");
  assert.ok(html.includes('rel="canonical"'));
  const profileHtml = await fetch(`${base}/profile`).then((response) => response.text());
  assert.ok(profileHtml.includes("Checking your sign-in status"));
  assert.ok(!profileHtml.includes("Continue with Google"));

  const page = await open();
  const main = page.getByRole("main");
  const search = page.getByRole("searchbox", { name: "Search by title or journal" });
  const paperList = page.getByRole("list", { name: "Research papers" });
  await main.getByRole("heading", { name: "Discover research" }).waitFor();
  await paperList.getByRole("heading", { name: papers[0].title, exact: true }).waitFor();
  assert.equal(
    await page
      .getByRole("link", { name: /^View paper/ })
      .first()
      .getAttribute("href"),
    `https://doi.org/${papers[0].doi}`,
  );
  assert.equal(
    await page
      .getByRole("navigation", { name: "Primary navigation" })
      .getByText("Feed")
      .getAttribute("aria-current"),
    "page",
  );
  if (engine === "webkit") {
    // WebKit can skip links in its default keyboard navigation preference.
    await page.getByRole("link", { name: "Skip to content" }).focus();
  } else {
    await page.keyboard.press("Tab");
  }
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent.trim()),
    "Skip to content",
  );
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "main-content");
  await shot(page, "feed-desktop");

  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    await checkReflow(page, `feed at ${width}px`);
    assert.equal(
      await page.getByRole("navigation", { name: "Mobile navigation" }).isVisible(),
      width < 768,
    );
    assert.equal(
      await page.getByRole("button", { name: "Browse subjects" }).isVisible(),
      width < 1024,
    );
    if (width === 390) await shot(page, "feed-mobile");
    if (width === 768) await shot(page, "feed-tablet");
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const browse = page.getByRole("button", { name: "Browse subjects" });
  await browse.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Subject shortcuts" });
  await dialog.waitFor();
  assert.equal(await dialog.getByRole("button").count(), 24);
  assert.ok(await dialog.evaluate((element) => element.contains(document.activeElement)));
  await checkReflow(page, "subject dialog");
  await crawlAxe(page, "subject dialog");
  await shot(page, "subjects");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await browse.evaluate((element) => element === document.activeElement));
  await crawlAxe(page, "mobile feed");

  await browse.click();
  await dialog.getByRole("button", { name: "Physics", exact: true }).click();
  await main.getByRole("heading", { name: "Results for “Physics”" }).waitFor();
  await dialog.waitFor({ state: "hidden" });
  await paperList.getByRole("heading", { name: papers[7].title, exact: true }).waitFor();
  await page.setViewportSize({ width: 1440, height: 960 });
  const rail = page.getByRole("complementary", { name: "Subject shortcuts" });
  assert.equal(
    await rail.getByRole("button", { name: "Physics", exact: true }).getAttribute("aria-pressed"),
    "true",
  );
  await rail.getByRole("button", { name: "Show all subjects" }).click();
  assert.equal(await rail.locator(".subject-list button").count(), 23);
  assert.equal(await rail.getByRole("button", { name: "Robotics", exact: true }).isVisible(), true);

  const beforeSearch = articleRequests().length;
  await search.fill("machine");
  await search.fill("machine learning");
  assert.equal(
    await main.getByRole("heading", { name: "Results for “machine learning”" }).isVisible(),
    true,
  );
  assert.equal(
    await paperList.getByRole("heading", { name: papers[7].title, exact: true }).count(),
    0,
  );
  await paperList.getByRole("heading", { name: papers[6].title, exact: true }).waitFor();
  assert.equal(
    articleRequests()
      .slice(beforeSearch)
      .filter(({ query }) => query.or).length,
    1,
  );
  assert.equal(
    await rail.getByRole("button", { name: "Physics", exact: true }).getAttribute("aria-pressed"),
    "false",
  );
  await shot(page, "search");
  const clear = page.getByRole("button", { name: "Clear search", exact: true });
  await clear.click();
  assert.equal(await search.inputValue(), "");
  assert.ok(await search.evaluate((element) => element === document.activeElement));
  await main.getByRole("heading", { name: "Recent records" }).waitFor();
  assert.equal(
    await rail
      .getByRole("button", { name: "All papers", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );

  await rail.getByRole("button", { name: "Robotics", exact: true }).click();
  await main.getByRole("heading", { name: "Results for “Robotics”" }).waitFor();
  await rail.getByRole("button", { name: "All papers", exact: true }).click();
  await main.getByRole("heading", { name: "Recent records" }).waitFor();

  await search.fill("slow fixture");
  await search.press("Enter");
  await page.getByText("Searching for papers…", { exact: true }).waitFor({ state: "attached" });
  assert.equal(await paperList.count(), 0);
  await shot(page, "loading");
  await main.getByText("No matching papers", { exact: true }).waitFor();
  await shot(page, "empty");
  await search.fill("fixture failure");
  await main.getByText("Search is temporarily unavailable", { exact: true }).waitFor();
  assert.equal(await main.getByRole("button", { name: "Try again" }).count(), 1);
  assert.ok(!(await main.textContent()).includes("503"));
  await shot(page, "feed-error");
  await clear.click();

  const load = main.getByRole("button", { name: "Load more papers" });
  const watermark = articleRequests().length;
  await load.click();
  await paperList.getByRole("heading", { name: papers[10].title, exact: true }).waitFor();
  assert.equal(
    articleRequests().length,
    watermark,
    "Reveal the cached rows before requesting an offset",
  );
  for (const paper of [papers[9], papers[10]]) {
    const row = paperList
      .locator("article")
      .filter({ has: page.getByRole("heading", { name: paper.title, exact: true }) });
    assert.equal(await row.getByRole("link").count(), 0);
    assert.equal(await row.getByText("DOI unavailable", { exact: true }).count(), 1);
  }
  await page.setViewportSize({ width: 320, height: 844 });
  const long = paperList.getByRole("heading", { name: papers[8].title, exact: true });
  await long.scrollIntoViewIfNeeded();
  assert.ok(await long.evaluate((element) => element.scrollWidth <= element.clientWidth));
  assert.ok(
    await paperList
      .getByText(papers[8].journal, { exact: true })
      .first()
      .evaluate((element) => element.scrollWidth <= element.clientWidth),
  );
  assert.ok((await paperList.getByText("Journal unavailable", { exact: true }).count()) > 0);
  await checkReflow(page, "narrow feed with long metadata");
  await shot(page, "long-metadata");
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.evaluate(() => {
    document.documentElement.style.zoom = "2";
  });
  await checkReflow(page, "200% CSS zoom");
  await page.evaluate(() => {
    document.documentElement.style.zoom = "";
  });

  if (!smokeOnly) {
    fixtures.state.failOffset = 30;
    await load.click();
    await paperList.getByRole("heading", { name: papers[28].title, exact: true }).waitFor();
    await load.click();
    await page.getByRole("button", { name: "Retry loading more" }).waitFor();
    assert.ok(
      await paperList.getByRole("heading", { name: papers[0].title, exact: true }).isVisible(),
    );
    fixtures.state.failOffset = null;
    await page.getByRole("button", { name: "Retry loading more" }).click();
    await waitForPaging(page);
    const nextBatch = page.getByRole("button", { name: "Browse next batch" });
    for (let i = 0; i < 20 && !(await nextBatch.isVisible()); i++) {
      await load.click();
      await waitForPaging(page);
      assert.equal(
        await paperList.getByRole("heading", { name: papers[0].title, exact: true }).count(),
        1,
      );
    }
    assert.ok(
      await nextBatch.isVisible(),
      "The first batch stays present until an explicit transition",
    );
    assert.equal(articleRequests().filter(({ query }) => query.offset === "150").length, 0);
    await nextBatch.click();
    await paperList.getByRole("heading", { name: papers[150].title, exact: true }).waitFor();
    assert.equal(
      await paperList.getByRole("heading", { name: papers[0].title, exact: true }).count(),
      0,
    );
    await load.click();
    if (await load.isVisible()) await load.click();
    await main.getByText("You’ve reached the end of these results.").waitFor();
    await page.getByRole("button", { name: "Previous batch" }).click();
    await paperList.getByRole("heading", { name: papers[0].title, exact: true }).waitFor();
  }

  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  await nav.getByRole("link", { name: "About", exact: true }).click();
  await main.getByRole("heading", { name: "About Paperlytic" }).waitFor();
  await shot(page, "about");
  await main.getByRole("heading", { name: "The data source" }).waitFor();
  assert.equal(await page.locator('a[href*="/guides/"]').count(), 0);
  assert.equal(await main.getByText("Research guides", { exact: true }).count(), 0);
  await page.setViewportSize({ width: 320, height: 844 });
  await checkReflow(page, "About at 320px");
  await crawlAxe(page, "About");
  await page.setViewportSize({ width: 1440, height: 960 });
  const returns = articleRequests().length;
  await nav.getByRole("link", { name: "Feed", exact: true }).click();
  await paperList.getByRole("heading", { name: papers[0].title, exact: true }).waitFor();
  assert.equal(articleRequests().length, returns, "Route return reuses the default-feed query");
  await crawlAxe(page, "desktop feed");
  const writeCount = bookmarkWrites();
  await main
    .getByRole("button", { name: `Sign in to bookmark: ${papers[0].title}`, exact: true })
    .click();
  await main.getByRole("button", { name: "Continue with Google" }).waitFor();
  assert.equal(bookmarkWrites(), writeCount);

  await nav.getByRole("link", { name: "Bookmarks", exact: true }).click();
  await main.getByText("Sign in to see your bookmarks").waitFor();
  await main.getByText("Monthly bookmark reset").waitFor();
  await shot(page, "bookmarks-signed-out");
  await main.getByRole("link", { name: "Sign in", exact: true }).click();
  await main.getByRole("button", { name: "Continue with Google" }).waitFor();
  await shot(page, "profile-sign-in");
  await crawlAxe(page, "profile sign-in");
  await page.waitForTimeout(1200);
  assert.equal(
    await page.evaluate(() => {
      const entry = JSON.parse(localStorage.getItem("paperlytic-feed-v3"));
      return JSON.stringify(entry?.clientState.queries.map(({ queryKey }) => queryKey));
    }),
    JSON.stringify([["articles", "", month]]),
  );
  if (!smokeOnly) {
    fixtures.state.failFeed = true;
    await page.evaluate(() => {
      const entry = JSON.parse(localStorage.getItem("paperlytic-feed-v3"));
      entry.clientState.queries[0].state.dataUpdatedAt = Date.now() - 120_000;
      localStorage.setItem("paperlytic-feed-v3", JSON.stringify(entry));
    });
    await page.goto(base);
    await paperList.getByRole("heading", { name: papers[0].title, exact: true }).waitFor();
    await main.getByText("Couldn’t refresh. Showing previously loaded papers.").waitFor();
    await shot(page, "cached-feed-error");
    const fresh = await open();
    await fresh.getByText("The research feed is unavailable").waitFor();
    assert.ok(!(await fresh.getByRole("main").textContent()).includes("Synthetic upstream error"));
    fixtures.state.failFeed = false;
    await fresh.getByRole("button", { name: "Try again" }).click();
    await fresh.getByRole("heading", { name: papers[0].title, exact: true }).waitFor();
    await fresh.context().close();
  }

  await Promise.all([
    page.waitForURL((url) => url.origin === mock && url.pathname === "/auth/v1/authorize"),
    page
      .goto(`${base}/profile`)
      .then(() => page.getByRole("button", { name: "Continue with Google" }).click()),
  ]);
  assert.equal(new URL(page.url()).searchParams.get("provider"), "google");
  await page.context().close();

  await verifyLibrary();
  if (!smokeOnly) await verifyRollover();
  const missing = await open(390, false, "/missing-page");
  await missing.getByRole("heading", { name: "Page not found" }).waitFor();
  await checkReflow(missing, "not found");
  await missing.context().close();
  assert.deepEqual(hydrationErrors, [], "Hydration warnings");
  assert.deepEqual(pageErrors, [], "Uncaught browser errors");
  assert.deepEqual(unexpectedRequests, [], "Unexpected non-local browser requests");
}

function articleRequests() {
  return fixtures.state.requests.filter(({ pathname }) => pathname === "/rest/v1/articles");
}

function bookmarkReads() {
  return fixtures.state.requests.filter(
    ({ method, pathname }) => method === "GET" && pathname === "/rest/v1/bookmarks",
  ).length;
}

function bookmarkWrites() {
  return fixtures.state.requests.filter(
    ({ method, pathname }) => method !== "GET" && pathname === "/rest/v1/bookmarks",
  ).length;
}

async function waitForPaging(page) {
  await page.getByRole("button", { name: "Loading more papers…" }).waitFor({ state: "hidden" });
}

async function checkReflow(page, label) {
  const size = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  assert.ok(size.content <= size.viewport + 1, `${label} overflowed: ${JSON.stringify(size)}`);
}

async function crawlAxe(page, label) {
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const result = await page.evaluate(() =>
    window.axe.run({
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    }),
  );
  assert.deepEqual(
    result.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target),
    })),
    [],
    `axe violation in ${label}`,
  );
}

async function verifyRollover() {
  fixtures.state.bookmarks = [
    { ...savedPaper },
    {
      ...savedPaper,
      id: "expired",
      doi: "expired",
      title: "Expired bookmark",
      created_at: "2000-01-01T00:00:00Z",
    },
  ];
  for (const path of ["/", "/bookmarks"]) {
    const page = await open(390, true, path);
    const title = page.getByRole("heading", { name: papers[0].title, exact: true });
    await title.waitFor();
    if (path === "/") {
      await page.getByText(/Paperlytic displays research records/).waitFor();
      await page.waitForFunction(() => localStorage.getItem("paperlytic-feed-v3"));
      // Restore an otherwise fresh cache from the previous calendar month while the API fails.
      await page.evaluate(() => {
        const key = "paperlytic-feed-v3";
        const cache = JSON.parse(localStorage.getItem(key));
        cache.buster = key + "2000-01-01";
        cache.clientState.queries[0].queryKey[2] = "2000-01-01";
        localStorage.setItem(key, JSON.stringify(cache));
      });
      fixtures.state.failFeed = true;
      await page.reload();
      await page.getByText("The research feed is unavailable").waitFor();
      assert.equal(await title.count(), 0);
      fixtures.state.failFeed = false;
      await page.getByRole("button", { name: "Try again" }).click();
      await title.waitFor();
      await page.waitForFunction(
        (name) => localStorage.getItem("paperlytic-feed-v3")?.includes(name),
        papers[0].title,
      );
    } else {
      await page.getByText("Monthly bookmark reset").waitFor();
      assert.equal(await page.getByText("Expired bookmark").count(), 0);
    }
    await page.context().setOffline(true);
    const next = new Date(month);
    next.setUTCMonth(next.getUTCMonth() + 1);
    await page.clock.setFixedTime(new Date(next.getTime() - 19800000));
    await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    await title.waitFor({ state: "hidden", timeout: 5000 });
    assert.ok(await page.evaluate(() => localStorage.getItem("sb-127-auth-token")));
    assert.ok(
      !(await page.evaluate(
        (title) => localStorage.getItem("paperlytic-feed-v3")?.includes(title),
        papers[0].title,
      )),
    );
    await page.context().close();
  }
}

async function verifyLibrary() {
  fixtures.state.bookmarks = [{ ...savedPaper }];
  const before = bookmarkReads();
  const page = await open(1440, true);
  const main = page.getByRole("main");
  const nav = page.getByRole("navigation", { name: "Primary navigation" });
  const findAction = (action, title) =>
    main.getByRole("button", { name: `${action}: ${title}`, exact: true });
  const original = findAction("Bookmark paper", papers[0].title);
  const pressed = page.locator('[aria-pressed="true"]');
  await original.and(pressed).waitFor();
  assert.equal(bookmarkReads() - before, 1, "One library GET serves the visible feed rows");
  const add = findAction("Bookmark paper", papers[1].title);
  if (smokeOnly) fixtures.state.failMutation = true;
  else await page.context().setOffline(true);
  try {
    await add.click();
    await page.getByText("Couldn’t bookmark the paper", { exact: true }).waitFor();
  } finally {
    if (smokeOnly) fixtures.state.failMutation = false;
    else await page.context().setOffline(false);
  }
  assert.equal(await add.getAttribute("aria-pressed"), "false");
  await page.waitForFunction(() => localStorage.getItem("paperlytic-feed-v3") !== null);
  assert.deepEqual(
    await page.evaluate(() => {
      const { clientState } = JSON.parse(localStorage.getItem("paperlytic-feed-v3"));
      return {
        keys: clientState.queries.map(({ queryKey }) => queryKey),
        mutations: clientState.mutations,
      };
    }),
    { keys: [["articles", "", month]], mutations: [] },
  );
  await add.click();
  await page.getByText("Paper bookmarked", { exact: true }).waitFor();
  await add.and(pressed).waitFor();
  await nav.getByRole("link", { name: "Bookmarks", exact: true }).click();
  await main.getByRole("heading", { name: papers[1].title, exact: true }).waitFor();
  assert.equal(bookmarkReads() - before, 1, "The library and feed share their read");
  await shot(page, "bookmarks-signed-in");
  await crawlAxe(page, "signed-in library");
  const removeOriginal = findAction("Remove bookmark", papers[0].title);
  fixtures.state.failMutation = true;
  await removeOriginal.click();
  await page.getByText("Couldn’t remove the bookmark", { exact: true }).waitFor();
  await removeOriginal.waitFor();
  fixtures.state.failMutation = false;
  await removeOriginal.click();
  await removeOriginal.waitFor({ state: "hidden" });
  await page.getByText("Bookmark removed", { exact: true }).waitFor();
  await findAction("Remove bookmark", papers[1].title).click();
  await main.getByText("Your library is empty").waitFor();
  await nav.getByRole("link", { name: "Profile", exact: true }).click();
  await main.getByRole("heading", { name: "Mira Chen" }).waitFor();
  if (screenshots)
    await page.getByText("Bookmark removed", { exact: true }).first().waitFor({ state: "hidden" });
  await shot(page, "profile-account");
  await page.setViewportSize({ width: 320, height: 844 });
  await checkReflow(page, "signed-in profile at 320px");
  fixtures.state.failSignOut = true;
  await main.getByRole("button", { name: "Sign out", exact: true }).click();
  await main.getByText("Paperlytic couldn’t confirm sign-out with the service.").waitFor();
  fixtures.state.failSignOut = false;
  await main.getByRole("button", { name: "Continue with Google" }).waitFor();
  await page
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Bookmarks" })
    .click();
  await main.getByText("Sign in to see your bookmarks").waitFor();
  await page.context().close();

  fixtures.state.failBookmarks = true;
  const unavailable = await open(390, true, "/bookmarks");
  await unavailable.getByText("Couldn’t load your library").waitFor();
  fixtures.state.failBookmarks = false;
  await unavailable.getByRole("button", { name: "Try again" }).click();
  await unavailable.getByText("Your library is empty").waitFor();
  await unavailable
    .getByRole("navigation", { name: "Mobile navigation" })
    .getByRole("link", { name: "Profile" })
    .click();
  await unavailable.getByRole("button", { name: "Sign out", exact: true }).click();
  await unavailable.getByRole("button", { name: "Continue with Google" }).waitFor();
  await unavailable.context().close();
}
