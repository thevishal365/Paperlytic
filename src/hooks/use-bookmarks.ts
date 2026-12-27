import { monthStart, monthBounds } from "../../supabase/functions/_shared/calendar";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Article } from "@/lib/articles";

export type BookmarkRow = Pick<
  Database["public"]["Tables"]["bookmarks"]["Row"],
  "id" | "doi" | "title" | "journal" | "published_date"
>;

export const bookmarkKey = (userId: string | undefined, month = monthStart()) =>
  ["bookmarks", userId, month] as const;

export function useBookmarks(userId: string | undefined) {
  const month = monthStart();
  const { from, until } = monthBounds(month);
  return useQuery({
    queryKey: bookmarkKey(userId, month),
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => {
      if (!userId) return [];
      const bookmarks: BookmarkRow[] = [];
      const size = 200;
      for (let offset = 0; ; offset += size) {
        const { data, error } = await supabase
          .from("bookmarks")
          .select("id, doi, title, journal, published_date")
          .eq("user_id", userId)
          .gte("created_at", new Date(from).toISOString())
          .lt("created_at", new Date(until).toISOString())
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + size - 1)
          .abortSignal(signal);
        if (error) throw new Error("Bookmark request failed");
        bookmarks.push(...data);
        if (data.length < size) return bookmarks;
      }
    },
    staleTime: 30_000,
    retry: false,
  });
}

export async function updateBookmark(userId: string, article: Article, saved: boolean) {
  const doi = article.doi;
  if (!doi) throw new Error("Missing bookmark identifier");
  if (saved) {
    const { error } = await supabase
      .from("bookmarks")
      .delete()
      .eq("user_id", userId)
      .gte("created_at", new Date(monthBounds(monthStart()).from).toISOString())
      .eq("doi", doi);
    if (error) throw new Error("Bookmark removal failed");
    return null;
  }

  const { data, error } = await supabase
    .from("bookmarks")
    .upsert(
      {
        user_id: userId,
        doi,
        title: article.title?.trim() || "Untitled paper",
        journal: article.journal?.trim() || null,
        published_date: article.date || null,
      },
      { onConflict: "user_id,doi" },
    )
    .select("id, doi, title, journal, published_date")
    .single();
  if (error) throw new Error("Bookmark save failed");
  return data;
}
