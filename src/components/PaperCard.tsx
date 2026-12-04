import { ArrowUpRight, CalendarDays } from "lucide-react";
import type { ReactNode } from "react";
import { formatDate, type Article } from "@/lib/articles";
import { paperDoi } from "@/lib/doi";

export function PaperCard({
  article,
  action,
  headingLevel = 3,
}: {
  article: Article;
  action?: ReactNode;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const title = article.title?.trim() || "Untitled paper";
  const journal = article.journal?.trim() || "Journal unavailable";
  const date = formatDate(article.date);
  const doi = paperDoi(article.doi);

  return (
    <article className="paper-row">
      <div className="min-w-0">
        <Heading className="paper-title">{title}</Heading>
        <p className="mt-1 wrap-anywhere text-sm leading-relaxed text-muted-foreground">
          {journal}
        </p>
        <ul aria-label="Paper metadata" className="paper-meta">
          <li>
            <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
            {date ? (
              <span>
                Registered <time dateTime={article.date ?? undefined}>{date}</time>
              </span>
            ) : (
              "Record date unavailable"
            )}
          </li>
          <li className="wrap-anywhere">{doi ? <>DOI {doi.identifier}</> : "DOI unavailable"}</li>
        </ul>
      </div>
      {(doi || action) && (
        <div className="paper-actions">
          {doi && (
            <a
              className="paper-link"
              href={doi.href}
              target="_blank"
              rel="noreferrer"
              aria-label={`View paper: ${title} (opens in a new tab)`}
            >
              View paper <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          )}
          {action}
        </div>
      )}
    </article>
  );
}
