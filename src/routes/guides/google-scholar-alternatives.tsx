import { createFileRoute, Link } from "@tanstack/react-router";
import { EditorialPage } from "@/components/EditorialPage";

const TITLE = "The Best Google Scholar Alternatives for Real-Time Research";
const DESCRIPTION =
  "Compare the best Google Scholar alternatives for live research — Semantic Scholar, ResearchGate, PubMed, and Paperlytic’s Crossref research feed.";
const URL = "https://paperlytic.netlify.app/guides/google-scholar-alternatives";

export const Route = createFileRoute("/guides/google-scholar-alternatives")({
  head: () => ({
    meta: [
      { title: "Google Scholar Alternatives for Research" },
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
    title: "Why researchers look beyond Google Scholar",
    body: "Google Scholar is the default for citation searches and older literature, but its index refreshes slowly and ranks by influence rather than recency. When you need to catch new papers as they appear, a dedicated alternative can close the gap.",
  },
  {
    title: "Semantic Scholar: AI summaries and citation graphs",
    body: "Semantic Scholar uses machine learning to extract key figures, methods, and influential citations. It is excellent for understanding a paper quickly and tracing its academic lineage, though its live update cycle still depends on publisher feeds.",
  },
  {
    title: "ResearchGate: access to authors and full texts",
    body: "ResearchGate excels at connecting authors and surfacing preprints or author-uploaded PDFs. Its social layer makes it useful for asking questions and finding collaborators, but the search experience is noisy and not designed for chronological monitoring.",
  },
  {
    title: "PubMed: the gold standard for biomedical depth",
    body: "For medicine and life sciences, PubMed's MeSH indexing and curated metadata are hard to beat. It is precise and authoritative, yet it is scoped to one domain and new records wait on curation before they are searchable.",
  },
  {
    title: "Paperlytic: a feed of recent Crossref records",
    body: "Paperlytic checks for Crossref records on an hourly schedule, sorts by when Crossref created those records, and links through available DOIs. Registration and publication dates can differ.",
  },
  {
    title: "Choosing the right tool for your workflow",
    body: "Use Scholar for deep citation searches, Semantic Scholar for quick paper understanding, ResearchGate for author-sourced PDFs, and PubMed for biomedical precision. Use Paperlytic to browse recent Crossref records across disciplines.",
  },
];

function Guide() {
  return (
    <EditorialPage
      title={TITLE}
      intro="Google Scholar is a familiar starting point. Compare other tools for finding new work and see where a Crossref feed fits."
      sections={sections}
    >
      <p>
        <Link to="/" className="editorial-link">
          Browse the research feed
        </Link>{" "}
        or read{" "}
        <Link to="/guides/tracking-new-research" className="editorial-link">
          how to track new research papers
        </Link>
        .
      </p>
    </EditorialPage>
  );
}
