import { createFileRoute, Link } from "@tanstack/react-router";
import { EditorialPage } from "@/components/EditorialPage";

const TITLE = "How to Track New Research Papers in Real Time";
const DESCRIPTION =
  "Automated research feeds vs. manual Google Scholar and PubMed searches — how to combine a scheduled research feed with traditional search tools.";
const URL = "https://paperlytic.netlify.app/guides/tracking-new-research";

export const Route = createFileRoute("/guides/tracking-new-research")({
  head: () => ({
    meta: [
      { title: "Track New Research Papers in Real Time — Paperlytic" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: TITLE,
          description: DESCRIPTION,
          mainEntityOfPage: URL,
          datePublished: "2026-08-10",
          dateModified: "2026-08-10",
          image: "https://paperlytic.netlify.app/apple-touch-icon.png",
          author: { "@type": "Organization", name: "Paperlytic" },
          publisher: {
            "@type": "Organization",
            name: "Paperlytic",
            logo: {
              "@type": "ImageObject",
              url: "https://paperlytic.netlify.app/apple-touch-icon.png",
            },
          },
        }),
      },
    ],
  }),
  component: Guide,
});

const sections = [
  {
    title: "Why manual searching lags behind",
    body: "Running the same query on a research paper search engine every morning means you only see what has already been indexed, ranked and surfaced. Between registration at the publisher and appearance in a general index, days can pass — and relevance ranking quietly buries anything published in the last few hours.",
  },
  {
    title: "Google Scholar: broad, but slow to refresh",
    body: "Scholar is unbeatable for citation chasing and finding older, highly cited work. It is not built for recency: results are ordered by influence, alerts arrive irregularly, and brand-new records often show up only after they accumulate signals elsewhere.",
  },
  {
    title: "PubMed: precise, but domain-bound",
    body: "PubMed's indexing and MeSH terms are excellent for biomedical literature, and its saved searches work well. But it covers one field, and records wait on curation before they are searchable — which is the opposite of what you want when you're monitoring a fast-moving topic.",
  },
  {
    title: "Automated feeds: hourly, source-level indexing",
    body: "Paperlytic checks Crossref for new records on an hourly schedule and deduplicates them by DOI. The feed lists papers by when Crossref created the record. That date can differ from publication, and the timing depends on registration and ingestion.",
  },
  {
    title: "A practical monitoring routine",
    body: "Keep one broad alert on a traditional index for citation depth, and use a research feed for the daily sweep: scan recently registered records, search by title or journal keyword, and open relevant papers through their DOIs.",
  },
];

function Guide() {
  return (
    <EditorialPage
      title={TITLE}
      intro="Learn how automated feeds compare with manual searches on Google Scholar and PubMed, and how to combine them."
      sections={sections}
    >
      <p>
        <Link to="/" className="editorial-link">
          Browse recent Crossref records
        </Link>{" "}
        or compare{" "}
        <Link to="/guides/google-scholar-alternatives" className="editorial-link">
          Google Scholar alternatives
        </Link>{" "}
        for your workflow.
      </p>
    </EditorialPage>
  );
}
