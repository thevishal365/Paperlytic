import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DesktopSubjects, MobileSubjects } from "@/components/SubjectNavigation";
import { FeedResults } from "@/components/FeedResults";
import { baseFeedKey } from "@/lib/articles";
import { getInitialFeed } from "@/lib/articles.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Paperlytic — Monthly research feed" },
      {
        name: "description",
        content: "Search Crossref records registered this month by title or journal.",
      },
      { property: "og:title", content: "Paperlytic — Monthly research feed" },
      {
        property: "og:description",
        content: "Browse this month’s Crossref records and bookmark papers until month end (IST).",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://paperlytic.netlify.app/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://paperlytic.netlify.app/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify([
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Paperlytic",
            url: "https://paperlytic.netlify.app/",
            description: "Search Crossref records registered this month by title or journal.",
          },
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Paperlytic",
            url: "https://paperlytic.netlify.app/",
            logo: "https://paperlytic.netlify.app/apple-touch-icon.png",
          },
        ]),
      },
    ],
  }),

  // Server-render page 1 of the default feed so first-time visitors see
  // papers in the initial HTML. Skipped when the cache already has the feed
  // (client navigations), and never fatal if Supabase is unavailable.
  loader: async ({ context }) => {
    const cached = context.queryClient.getQueryData(baseFeedKey());
    if (cached) return { initialFeed: null };
    return { initialFeed: await getInitialFeed() };
  },

  errorComponent: ({ error }) => (
    <div role="alert" className="p-10 font-mono text-sm">
      {error instanceof Error ? error.message : String(error)}
    </div>
  ),

  component: Index,
});

function Index() {
  const { initialFeed } = Route.useLoaderData();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [subject, setSubject] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const trimmed = search.trim();
  const settling = !subject && trimmed !== query;
  const term = subject || trimmed;

  useEffect(() => {
    if (!settling) return;
    const timer = window.setTimeout(() => setQuery(trimmed), 350);
    return () => window.clearTimeout(timer);
  }, [settling, trimmed]);

  function selectSubject(value: string | null) {
    setSearch("");
    setQuery("");
    setSubject(value);
  }

  function clearSearch() {
    selectSubject(null);
    input.current?.focus();
  }

  const subjects = { selected: subject, allPapers: term === "", onSelect: selectSubject };

  return (
    <div className="app-container discovery-layout">
      <header className="discovery-intro">
        <h1 className="page-title">Discover research</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Paperlytic displays research records from the current calendar month. The feed resets
          automatically on the 1st of every month.
        </p>
        <form
          className="research-search mt-6"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (!subject) setQuery(trimmed);
          }}
        >
          <label htmlFor="paper-search" className="block text-sm font-medium">
            Search by title or journal
          </label>
          <div className="search-controls mt-2">
            <div className="search-field">
              <Search className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                ref={input}
                id="paper-search"
                name="search"
                type="search"
                autoComplete="off"
                enterKeyHint="search"
                placeholder="Try machine learning"
                value={search}
                onChange={(event) => {
                  const value = event.target.value;
                  setSearch(value);
                  setSubject(null);
                  if (!value.trim()) setQuery("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape" && (search || subject)) {
                    event.preventDefault();
                    clearSearch();
                  }
                }}
              />
              {search && (
                <Button
                  variant="ghost"
                  size="icon"
                  type="button"
                  onClick={clearSearch}
                  aria-label="Clear search"
                >
                  <X aria-hidden="true" />
                </Button>
              )}
            </div>
            <Button type="submit">Search</Button>
          </div>
        </form>
        <div className="mt-3 lg:hidden">
          <MobileSubjects {...subjects} />
        </div>
      </header>
      <DesktopSubjects {...subjects} />
      <FeedResults
        key={term}
        term={term}
        subject={subject}
        settling={settling}
        initialFeed={initialFeed}
        onClear={clearSearch}
      />
    </div>
  );
}
