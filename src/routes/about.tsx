import { createFileRoute, Link } from "@tanstack/react-router";
import { EditorialPage } from "@/components/EditorialPage";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Paperlytic — How the research feed is built" },
      {
        name: "description",
        content:
          "Learn how Paperlytic indexes Crossref records, makes paper titles and journals searchable, and links to research sources.",
      },
      { property: "og:title", content: "About Paperlytic" },
      {
        property: "og:description",
        content:
          "The pipeline behind Paperlytic: Crossref API, an hourly serverless worker, Postgres storage, and a minimal live frontend.",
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
    body: "Clean records are stored in PostgreSQL, with DOI-based deduplication keeping the feed consistent.",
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
      intro="Paperlytic is a searchable index of academic research registered with Crossref. Browse recent records across disciplines and keep a private library of papers you want to revisit."
      sections={steps}
    >
      <section aria-labelledby="research-guides">
        <h2 id="research-guides" className="section-title mb-3">
          Research guides
        </h2>
        <ul className="space-y-3">
          <li>
            <Link className="editorial-link" to="/guides/tracking-new-research">
              How to track new research papers
            </Link>
          </li>
          <li>
            <Link className="editorial-link" to="/guides/google-scholar-alternatives">
              Google Scholar alternatives
            </Link>
          </li>
        </ul>
      </section>
    </EditorialPage>
  );
}
