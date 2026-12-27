import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, CircleAlert, LockKeyhole } from "lucide-react";
import { BookmarkButton } from "@/components/BookmarkButton";
import { PaperCard } from "@/components/PaperCard";
import { InlineError, PageStatus, PaperSkeletons } from "@/components/PageStatus";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useBookmarks } from "@/hooks/use-bookmarks";

export const Route = createFileRoute("/bookmarks")({
  head: () => ({
    meta: [
      { title: "Monthly bookmarks — Paperlytic" },
      { name: "description", content: "Your private bookmarks for the current month (IST)." },
      { property: "og:title", content: "Monthly bookmarks — Paperlytic" },
      {
        property: "og:description",
        content: "Your private bookmarks for the current month (IST).",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookmarksPage,
});

function BookmarksPage() {
  const { user, isLoading, sessionError, retrySession } = useAuth();
  const library = useBookmarks(user?.id);

  return (
    <section className="page-width">
      <header className="page-intro">
        <h1 className="page-title">Bookmarks</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          Your private library for this month.
        </p>
        <h2 className="section-title mt-4">Monthly bookmark reset</h2>
        <p className="mt-2 text-muted-foreground">
          Your bookmarks are saved until the end of the current month and automatically cleared on
          the 1st of every month at 12:00 AM IST.
        </p>
      </header>
      {isLoading || (user && library.isPending) ? (
        <PaperSkeletons label="Loading bookmarks…" />
      ) : sessionError || (library.isError && !library.data) ? (
        <div role="alert">
          <PageStatus
            icon={CircleAlert}
            title="Couldn’t load your library"
            description={
              sessionError
                ? "Paperlytic couldn’t check your sign-in status."
                : "Your saved papers are temporarily unavailable."
            }
            action={
              <Button onClick={sessionError ? retrySession : () => void library.refetch()}>
                Try again
              </Button>
            }
          />
        </div>
      ) : !user ? (
        <PageStatus
          icon={LockKeyhole}
          title="Sign in to see your bookmarks"
          description="Access this month’s saved papers across devices."
          action={
            <Button asChild>
              <Link to="/profile">Sign in</Link>
            </Button>
          }
        />
      ) : (
        <>
          {library.isError && (
            <div className="mb-3">
              <InlineError
                action={
                  <Button variant="ghost" onClick={() => void library.refetch()}>
                    Retry
                  </Button>
                }
              >
                Couldn’t refresh. Showing previously loaded bookmarks.
              </InlineError>
            </div>
          )}
          {library.data?.length ? (
            <ol aria-label="Bookmarked papers" className="paper-list">
              {library.data.map((item) => {
                const article = {
                  title: item.title,
                  journal: item.journal,
                  doi: item.doi,
                  date: item.published_date,
                };
                return (
                  <li key={item.id}>
                    <PaperCard
                      headingLevel={2}
                      article={article}
                      action={<BookmarkButton article={article} userId={user.id} saved library />}
                    />
                  </li>
                );
              })}
            </ol>
          ) : (
            <PageStatus
              icon={Bookmark}
              title="Your library is empty"
              description="Bookmark a paper from the feed to keep it here until the end of this month."
              action={
                <Button asChild>
                  <Link to="/">Discover papers</Link>
                </Button>
              }
            />
          )}
        </>
      )}
    </section>
  );
}
