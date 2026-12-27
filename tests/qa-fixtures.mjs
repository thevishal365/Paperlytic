import { createServer } from "node:http";

export const fixtureUser = {
  id: "4379c1ef-88ad-4086-9986-c3335b02947c",
  aud: "authenticated",
  role: "authenticated",
  email: "mira.chen@example.test",
  email_confirmed_at: "2025-01-14T10:00:00Z",
  created_at: "2025-01-14T10:00:00Z",
  app_metadata: { provider: "google" },
  user_metadata: { full_name: "Mira Chen" },
};

const titles = [
  [
    "Tracing the resilience of coastal wetlands under compound flooding",
    "Journal of Environmental Systems",
  ],
  [
    "Learning reliable representations from small and noisy scientific datasets",
    "Computational Research Methods",
  ],
  ["How sleep rhythms shape memory across the human lifespan", "Journal of Cognitive Neuroscience"],
  [
    "Atmospheric circulation and the changing geography of extreme rainfall",
    "Earth and Climate Review",
  ],
  [
    "A longitudinal study of social connectedness and wellbeing in rural communities",
    "Social Research Quarterly",
  ],
  [
    "Designing new materials that use less energy and change their appearance in sunlight",
    "Advances in Materials Science",
  ],
  [
    "Using machine learning to study how rainfall changes over time in different parts of the world",
    "Journal of Applied Data Science",
  ],
  [
    "Physics of the transition from steady flow to turbulence in shallow channels",
    "Journal of Experimental Physics",
  ],
  [
    "Estimating regional ecosystem responses to changing seasonal precipitation with long-term field observations across temperate landscapes",
    "International Journal of Interdisciplinary Environmental Observation and Long-Term Ecosystem Research",
  ],
  ["Tracking the changing patterns of urban mobility with open transport data", null],
  [
    "Measuring how soil moisture changes over time in restored grasslands across the United States",
    "Journal of Field Research",
  ],
  ["Understanding seasonal variability in childhood reading development", "Education Studies"],
];
export const papers = Array.from({ length: 174 }, (_, index) => {
  const [title, journal] = titles[index % titles.length];
  return {
    title: index < titles.length ? title : `${title} (study ${index + 1})`,
    journal,
    doi:
      index === 9
        ? null
        : index === 10
          ? "invalid-doi"
          : `10.5555/paperlytic.synthetic.${index + 1}`,
    date: new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(new Date()),
  };
});
export const savedPaper = {
  id: "bookmark-1",
  created_at: new Date().toISOString(),
  user_id: fixtureUser.id,
  doi: papers[0].doi,
  title: papers[0].title,
  journal: papers[0].journal,
  published_date: papers[0].date,
};

export async function startFixtures() {
  const state = {
    papers,
    requests: [],
    bookmarks: [{ ...savedPaper }],
    failFeed: false,
    failOffset: null,
    failBookmarks: false,
    failMutation: false,
    failSignOut: false,
  };

  const server = createServer(async (request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    const method = request.method;
    const { pathname, searchParams } = url;
    const send = (status, body) => {
      response.writeHead(status, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
        "Access-Control-Expose-Headers": "Content-Range",
      });
      response.end(body === undefined ? undefined : JSON.stringify(body));
    };
    if (method === "OPTIONS") return send(204);
    state.requests.push({ method, pathname, query: Object.fromEntries(searchParams) });
    if (pathname === "/rest/v1/articles" && method === "GET") {
      const offset = Number(searchParams.get("offset") ?? 0);
      const limit = Number(searchParams.get("limit") ?? 30);
      const term = /title\.ilike\.\*(.*?)\*,journal/i.exec(searchParams.get("or") ?? "")?.[1];
      if (state.failFeed || offset === state.failOffset || term === "fixture failure") {
        return send(503, { message: "Synthetic upstream error" });
      }
      if (term === "slow fixture") await new Promise((resolve) => setTimeout(resolve, 1100));
      const matches = term
        ? state.papers.filter((paper) =>
            [paper.title, paper.journal].some((value) =>
              value?.toLowerCase().includes(term.toLowerCase()),
            ),
          )
        : state.papers;
      return send(200, matches.slice(offset, offset + limit));
    }

    if (pathname === "/auth/v1/user") return send(200, fixtureUser);
    if (pathname === "/auth/v1/logout") return send(state.failSignOut ? 503 : 204);
    if (pathname === "/auth/v1/authorize") return send(200, { provider: "mock-google" });
    if (pathname !== "/rest/v1/bookmarks") return send(404, { message: "Fixture route missing" });
    if (method === "GET" && state.failBookmarks)
      return send(503, { message: "Synthetic read error" });
    if (method !== "GET" && state.failMutation)
      return send(503, { message: "Synthetic write error" });
    const equal = (field, value) =>
      !searchParams.has(field) || searchParams.get(field) === `eq.${value}`;
    const matches = (row) =>
      equal("user_id", row.user_id) && equal("doi", row.doi) && equal("id", row.id);
    if (method === "GET") {
      const bounds = searchParams.getAll("created_at");
      const rows = state.bookmarks
        .filter(matches)
        .filter((row) =>
          bounds.every((value) =>
            value.startsWith("gte.")
              ? Date.parse(row.created_at) >= Date.parse(value.slice(4))
              : Date.parse(row.created_at) < Date.parse(value.slice(3)),
          ),
        )
        .slice()
        .reverse();
      const from = Number(searchParams.get("offset") ?? 0);
      const limit = Number(searchParams.get("limit") ?? rows.length);
      return send(200, rows.slice(from, from + limit));
    }
    if (method === "DELETE") {
      state.bookmarks = state.bookmarks.filter((row) => !matches(row));
      return send(204);
    }
    if (method === "POST") {
      let body = "";
      for await (const chunk of request) body += chunk;
      const values = JSON.parse(body);
      const existing = state.bookmarks.find(
        (row) => row.user_id === values.user_id && row.doi === values.doi,
      );
      const row = {
        ...values,
        created_at: new Date().toISOString(),
        id: existing?.id ?? `bookmark-${state.requests.length}`,
      };
      state.bookmarks = [...state.bookmarks.filter((item) => item.id !== row.id), row];
      return send(201, request.headers.accept?.includes("object+json") ? row : [row]);
    }
    return send(405);
  });

  await new Promise((resolve) => server.listen(4176, "127.0.0.1", resolve));
  return { state, close: () => new Promise((resolve) => server.close(resolve)) };
}
