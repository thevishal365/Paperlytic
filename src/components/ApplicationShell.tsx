import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { MobileNav } from "@/components/MobileNav";
import { Toaster } from "@/components/ui/sonner";

export function ApplicationShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="app-main">
        {children}
      </main>
      <footer className="app-footer">
        <div className="app-container flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
          <span>© 2026 Paperlytic</span>
          <p className="ms-auto">
            Created by{" "}
            <a
              className="editorial-link"
              href="https://x.com/thevishal365"
              target="_blank"
              rel="noreferrer"
            >
              Vishal
            </a>{" "}
            with LLMs
          </p>
        </div>
      </footer>
      <MobileNav />
      <Toaster position="top-center" duration={3500} />
    </div>
  );
}

export function BackToFeed() {
  return (
    <Link to="/" className="editorial-link">
      Back to research feed
    </Link>
  );
}
