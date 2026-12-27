import { monthStart } from "../../supabase/functions/_shared/calendar";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Bookmark, LoaderCircle } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { bookmarkKey, updateBookmark, type BookmarkRow } from "@/hooks/use-bookmarks";
import type { Article } from "@/lib/articles";

export function BookmarkButton({
  article,
  userId,
  saved,
  disabled,
  library = false,
}: {
  article: Article;
  userId?: string;
  saved: boolean;
  disabled?: boolean;
  library?: boolean;
}) {
  const month = monthStart();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pending = useRef(false);
  const mutation = useMutation({
    networkMode: "always",
    mutationFn: ({ account, wasSaved }: { account: string; wasSaved: boolean }) =>
      updateBookmark(account, article, wasSaved),
    onSuccess: async (bookmark, { account, wasSaved }) => {
      const key = bookmarkKey(account, month);
      await queryClient.cancelQueries({ queryKey: key, exact: true });
      queryClient.setQueryData<BookmarkRow[]>(key, (items) => {
        if (!items) return undefined;
        const remaining = items.filter((item) => item.doi !== article.doi);
        return bookmark ? [bookmark, ...remaining] : remaining;
      });
      if (queryClient.getQueryData(key)) {
        toast.success(wasSaved ? "Bookmark removed" : "Paper bookmarked");
      }
    },
    onError: (_error, { account, wasSaved }) => {
      if (queryClient.getQueryData(bookmarkKey(account, month))) {
        toast.error(wasSaved ? "Couldn’t remove the bookmark" : "Couldn’t bookmark the paper");
      }
    },
    onSettled: () => {
      pending.current = false;
    },
  });

  const label = !userId ? "Sign in to bookmark" : library ? "Remove bookmark" : "Bookmark paper";
  const action = saved ? "Remove bookmark" : label;
  const title = article.title?.trim() || "Untitled paper";
  return (
    <Button
      type="button"
      size={library ? "default" : "icon"}
      variant="ghost"
      className={saved ? "bookmark-action bookmark-saved" : "bookmark-action"}
      disabled={disabled || mutation.isPending}
      aria-busy={mutation.isPending}
      aria-pressed={userId && !library && !disabled ? saved : undefined}
      aria-label={`${label}: ${title}`}
      title={saved ? action : action + " until month end (IST)"}
      onClick={() => {
        if (!userId) {
          void navigate({ to: "/profile" });
          return;
        }
        if (pending.current || month !== monthStart()) return;
        pending.current = true;
        mutation.mutate({ account: userId, wasSaved: saved });
      }}
    >
      {mutation.isPending ? (
        <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" />
      ) : (
        <Bookmark className={saved ? "fill-current" : undefined} aria-hidden="true" />
      )}
      {library && <span>{mutation.isPending ? "Removing…" : "Remove"}</span>}
    </Button>
  );
}
