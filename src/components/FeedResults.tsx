import { monthStart } from "../../supabase/functions/_shared/calendar";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { CircleAlert, FileSearch } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BookmarkButton } from "@/components/BookmarkButton";
import { PaperCard } from "@/components/PaperCard";
import { InlineError, PageStatus, PaperSkeletons } from "@/components/PageStatus";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useBookmarks } from "@/hooks/use-bookmarks";
import { articlesInfiniteQueryOptions, BATCH_SIZE, MAX_PAGES } from "@/lib/articles";
import type { InitialFeed } from "@/lib/articles.functions";
import { paperDoi } from "@/lib/doi";

const revealSize = 10;

type FeedResultsProps = {
  term: string;
  subject: string | null;
  settling: boolean;
  initialFeed: InitialFeed | null;
  onClear: () => void;
};

export function FeedResults({ term, subject, settling, initialFeed, onClear }: FeedResultsProps) {
  const [start, setStart] = useState(0);
  const [reveal, setReveal] = useState(revealSize);
  const paging = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const focusNext = useRef<number | null>(null);
  const hydrated = useHydrated();
  const { user, isLoading: authLoading, sessionError, retrySession } = useAuth();
  const library = useBookmarks(user?.id);
  const saved = new Set(library.data?.map((item) => item.doi));

  const seed =
    !term && start === 0 && initialFeed && monthStart(initialFeed.fetchedAt) === monthStart()
      ? initialFeed
      : null;
  const seedData = seed
    ? {
        pages: [{ articles: seed.articles, hasMore: seed.hasMore }],
        pageParams: [0],
      }
    : undefined;
  const feed = useInfiniteQuery({
    ...articlesInfiniteQueryOptions(term, start),
    enabled: hydrated && !settling,
    initialData: seedData,
    initialDataUpdatedAt: seed?.fetchedAt,
  });
  // A persisted response can arrive before a lazy route finishes hydrating.
  const data = hydrated ? feed.data : seedData;
  const seen = new Set<string>();
  const articles =
    data?.pages
      .flatMap((page) => page.articles)
      .filter((article) => {
        if (!article.doi) return true;
        if (seen.has(article.doi)) return false;
        seen.add(article.doi);
        return true;
      }) ?? [];
  const shown = articles.slice(0, reveal);
  const hasMore = Boolean(data?.pages.at(-1)?.hasMore);
  const canReveal = shown.length < articles.length;
  const atBatchLimit = hasMore && !canReveal && data?.pages.length === MAX_PAGES;
  const loading = settling || (hydrated ? feed.isPending : !seedData);
  const failed = hydrated && feed.isError && !data;
  const noMatches = !loading && !failed && shown.length === 0 && !hasMore;
  const title = term ? `Results for “${term}”` : "Recent records";

  useEffect(() => {
    if (focusNext.current === null) return;
    const next = list.current?.querySelectorAll("li.paper-list-item")[focusNext.current];
    if (next instanceof HTMLElement) {
      next.focus();
      focusNext.current = null;
    }
  }, [shown.length]);

  async function loadMore() {
    if (paging.current || feed.isFetching) return;
    if (atBatchLimit) {
      moveBatch(start + BATCH_SIZE);
      return;
    }
    if (canReveal) {
      focusNext.current = shown.length;
      setReveal((value) => value + revealSize);
      return;
    }
    if (!feed.hasNextPage) return;
    paging.current = true;
    try {
      const result = await feed.fetchNextPage({ cancelRefetch: false });
      if (!result.isFetchNextPageError) {
        focusNext.current = shown.length;
        setReveal((value) => value + revealSize);
      }
    } finally {
      paging.current = false;
    }
  }

  function moveBatch(offset: number) {
    focusNext.current = null;
    setReveal(revealSize);
    setStart(offset);
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section aria-labelledby="results-heading" className="results-section">
      <div className="results-header">
        <div className="min-w-0">
          <h2
            ref={heading}
            tabIndex={-1}
            id="results-heading"
            className="section-title wrap-anywhere"
          >
            {title}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {subject
              ? "Subject shortcut matches in titles or journals"
              : term
                ? "Matches in titles or journals"
                : "Ordered by Crossref record creation date"}
          </p>
        </div>
        {term && (
          <Button variant="ghost" className="text-primary" onClick={onClear}>
            All papers
          </Button>
        )}
      </div>

      {loading ? (
        <PaperSkeletons label={term ? "Searching for papers…" : "Loading papers…"} />
      ) : failed ? (
        <div role="alert">
          <PageStatus
            icon={CircleAlert}
            title={term ? "Search is temporarily unavailable" : "The research feed is unavailable"}
            description="Try loading the papers again."
            action={<Button onClick={() => void feed.refetch()}>Try again</Button>}
          />
        </div>
      ) : noMatches ? (
        <PageStatus
          icon={FileSearch}
          title={term ? "No matching papers" : "No papers to display"}
          description={
            term
              ? "Try a different title or journal, or return to all papers."
              : "Try refreshing the research feed."
          }
          action={
            <Button variant="outline" onClick={term ? onClear : () => void feed.refetch()}>
              {term ? "Clear and browse all papers" : "Refresh feed"}
            </Button>
          }
        />
      ) : (
        <>
          {feed.isRefetchError && !feed.isFetchNextPageError && (
            <div className="mb-3">
              <InlineError
                action={
                  <Button variant="ghost" onClick={() => void feed.refetch()}>
                    Retry refresh
                  </Button>
                }
              >
                Couldn’t refresh. Showing previously loaded papers.
              </InlineError>
            </div>
          )}
          {library.isError && (
            <div className="mb-3">
              <InlineError
                action={
                  <Button variant="ghost" onClick={() => void library.refetch()}>
                    Retry bookmarks
                  </Button>
                }
              >
                Couldn’t refresh your bookmarks.
              </InlineError>
            </div>
          )}
          {sessionError && (
            <div className="mb-3">
              <InlineError
                action={
                  <Button variant="ghost" onClick={retrySession}>
                    Retry sign-in check
                  </Button>
                }
              >
                Couldn’t check your sign-in status for bookmarks.
              </InlineError>
            </div>
          )}
          {shown.length ? (
            <ol ref={list} aria-label="Research papers" className="paper-list">
              {shown.map((article, index) => (
                <li
                  className="paper-list-item"
                  tabIndex={-1}
                  key={article.doi || `${article.title}-${index}`}
                >
                  <PaperCard
                    article={article}
                    action={
                      article.doi &&
                      paperDoi(article.doi) && (
                        <BookmarkButton
                          article={article}
                          userId={user?.id}
                          saved={saved.has(article.doi)}
                          disabled={authLoading || sessionError || Boolean(user && !library.data)}
                        />
                      )
                    }
                  />
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-lg border bg-card p-5 text-muted-foreground">
              No displayable papers in these records. Load more to keep browsing.
            </p>
          )}
        </>
      )}

      <p role="status" className="sr-only">
        {loading || failed
          ? ""
          : feed.isFetchingNextPage
            ? "Loading more papers…"
            : `${shown.length} papers shown`}
      </p>
      {!loading && (
        <div className="pagination-footer">
          {feed.isFetchNextPageError && (
            <p role="alert" className="text-sm text-destructive">
              Couldn’t load more papers. Try again.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {start > 0 && (
              <Button variant="outline" onClick={() => moveBatch(Math.max(0, start - BATCH_SIZE))}>
                Previous batch
              </Button>
            )}
            {(canReveal || hasMore) && (
              <Button variant="outline" onClick={() => void loadMore()} disabled={feed.isFetching}>
                {feed.isFetchingNextPage
                  ? "Loading more papers…"
                  : feed.isFetchNextPageError
                    ? "Retry loading more"
                    : atBatchLimit
                      ? "Browse next batch"
                      : "Load more papers"}
              </Button>
            )}
          </div>
          {!failed && !noMatches && !canReveal && !hasMore && shown.length > 0 && (
            <p className="text-sm text-muted-foreground">
              You’ve reached the end of these results.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
