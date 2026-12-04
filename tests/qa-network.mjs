const local = new Set(["127.0.0.1", "localhost", "[::1]"]);
const originalFetch = globalThis.fetch;

globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (
    url.hostname === "wmdmqpttcqooqmhfprrm.supabase.co" &&
    url.pathname === "/rest/v1/articles" &&
    (init?.method ?? (input instanceof Request ? input.method : "GET")) === "GET"
  ) {
    return originalFetch(`http://127.0.0.1:4176/rest/v1/articles${url.search}`, {
      redirect: "error",
    });
  }
  if (local.has(url.hostname)) return originalFetch(input, { ...init, redirect: "error" });
  throw new Error(`Unexpected non-local fetch in browser QA: ${url.hostname}`);
};
