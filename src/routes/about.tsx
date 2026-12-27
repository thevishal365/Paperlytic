import { createFileRoute } from "@tanstack/react-router";
import { EditorialPage } from "@/components/EditorialPage";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Paperlytic — Monthly research discovery" },
      {
        name: "description",
        content:
          "Learn how monthly Crossref discovery, bookmark resets and account retention work.",
      },
      { property: "og:title", content: "About Paperlytic" },
      {
        property: "og:description",
        content:
          "How Paperlytic collects Crossref records and resets the feed and bookmarks each month.",
      },
      { property: "og:type", content: "article" },
      { property: "og:url", content: "https://paperlytic.netlify.app/about" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://paperlytic.netlify.app/about" }],
  }),

  component: About,
});

const steps = [
  {
    title: "The data source",
    body: "Paperlytic pulls newly registered academic-paper records directly from the Crossref API, covering research across a wide range of subjects.",
  },
  {
    title: "The engine",
    body: "Eleven ingestion batches are scheduled each hour, with two subjects per batch. A Supabase Edge Function fetches, normalises, validates, and deduplicates the records before they enter the database.",
  },
  {
    title: "The store",
    body: "We keep only records registered this calendar month in India. At 12:00 AM IST on the 1st, the feed and everyone’s private bookmarks reset. Your permanent account stays active across resets.",
  },
  {
    title: "The interface",
    body: "The feed supports title and journal search, manual pagination, and DOI links where available. A paper’s date reflects when Crossref created the metadata record.",
  },
];

function About() {
  return (
    <EditorialPage
      title="About Paperlytic"
      intro="Paperlytic is a monthly research discovery tool. It does not maintain a permanent academic archive. Keep a copy of any DOI you want to revisit after the monthly reset."
      sections={steps}
    />
  );
}
