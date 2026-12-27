import { normalizeCrossrefArticle } from "./normalize.ts";

for (const [last, first] of [
  ["2025-01-31", "2025-02-01"],
  ["2025-02-28", "2025-03-01"],
  ["2024-02-29", "2024-03-01"],
  ["2025-04-30", "2025-05-01"],
  ["2025-12-31", "2026-01-01"],
]) {
  Deno.test("IST rollover " + first, () => {
    const now = Date.parse(first + "T00:00:01+05:30");
    const normalize = (created: unknown) =>
      normalizeCrossrefArticle(
        {
          type: "journal-article",
          DOI: "10.1234/ABC",
          title: ["A study of climate"],
          created: { "date-time": created },
        },
        now,
      );
    for (const value of [
      last + "T18:29:59Z",
      undefined,
      "invalid",
      first,
      first + "T25:00:00Z",
      first.slice(0, 7) + "-31T23:59:59Z",
      "2025-02-29T18:30:00Z",
    ]) {
      if (normalize(value)) throw Error("Accepted invalid, expired or future date " + value);
    }
    const row = normalize(last + "T18:30:00Z");
    if (row?.date !== first || row.doi !== "10.1234/abc") throw Error(JSON.stringify(row));
  });
}
