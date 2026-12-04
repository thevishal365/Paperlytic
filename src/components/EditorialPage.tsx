import type { ReactNode } from "react";
import { BackToFeed } from "@/components/ApplicationShell";

export function EditorialPage({
  title,
  intro,
  sections,
  children,
}: {
  title: string;
  intro: string;
  sections: { title: string; body: string }[];
  children?: ReactNode;
}) {
  return (
    <article className="page-width editorial-page">
      <header className="page-intro">
        <div className="mb-4 text-sm">
          <BackToFeed />
        </div>
        <h1 className="page-title">{title}</h1>
        <p className="editorial-intro">{intro}</p>
      </header>
      <ol className="editorial-sections">
        {sections.map((section) => (
          <li key={section.title}>
            <h2 className="section-title">{section.title}</h2>
            <p>{section.body}</p>
          </li>
        ))}
      </ol>
      {children}
    </article>
  );
}
