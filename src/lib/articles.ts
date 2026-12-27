import { monthStart } from "../../supabase/functions/_shared/calendar";
import { infiniteQueryOptions } from "@tanstack/react-query";

import { fetchArticlesPage } from "./articles.functions";

export const PAPERLYTIC_API = "https://wmdmqpttcqooqmhfprrm.supabase.co/rest/v1/articles";
export const PAPERLYTIC_KEY = "sb_publishable_EU2FR9zzKlBXBEkmpSS7YA_w1dEf5G8";

export const PAGE_SIZE = 30;

/** Bump when the persisted article shape changes to invalidate old caches. */
export const FEED_CACHE_VERSION = "paperlytic-feed-v3";

/** Cache key for the default, unsearched feed (the only persisted one). */
export const baseFeedKey = () => ["articles", "", monthStart()] as const;

/** Keep the persisted/in-memory page count bounded. */
export const MAX_PAGES = 5;
export const BATCH_SIZE = PAGE_SIZE * MAX_PAGES;

export type Article = {
  date?: string | null;
  doi?: string | null;
  title?: string | null;
  journal?: string | null;
};

export type ArticlePage = {
  articles: Article[];
  hasMore: boolean;
};

export function formatDate(value?: string | null) {
  if (!value) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const d = dateOnly ? new Date(`${value}T00:00:00Z`) : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  if (
    dateOnly &&
    (d.getUTCFullYear() !== Number(dateOnly[1]) ||
      d.getUTCMonth() !== Number(dateOnly[2]) - 1 ||
      d.getUTCDate() !== Number(dateOnly[3]))
  ) {
    return null;
  }
  const month = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ][d.getUTCMonth()];
  return `${String(d.getUTCDate()).padStart(2, "0")} ${month} ${d.getUTCFullYear()}`;
}

export function articlesInfiniteQueryOptions(search: string, start = 0) {
  const term = search.trim();
  const month = monthStart();
  const queryKey =
    start === 0
      ? (["articles", term, month] as const)
      : (["articles", term, month, start] as const);
  return infiniteQueryOptions({
    queryKey,
    queryFn: ({ pageParam, signal }) =>
      fetchArticlesPage({ data: { offset: pageParam, search: term }, signal }),
    initialPageParam: start,
    getNextPageParam: (lastPage, _pages, offset) =>
      lastPage.hasMore && offset + PAGE_SIZE < start + BATCH_SIZE ? offset + PAGE_SIZE : undefined,
    maxPages: MAX_PAGES,
    staleTime: 60_000,
    // Server query clients are request-local and need no browser cache timer.
    gcTime: import.meta.env.SSR ? Infinity : start !== 0 ? 0 : term ? 5 * 60_000 : 24 * 60 * 60_000,
    retry: 1,
  });
}
