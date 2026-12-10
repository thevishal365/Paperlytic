import { QueryClient } from "@tanstack/react-query";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import {
  Link,
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useMemo, type ReactNode, type ComponentProps } from "react";
import { CircleAlert, Search } from "lucide-react";
import { ApplicationShell } from "@/components/ApplicationShell";
import { PageStatus } from "@/components/PageStatus";
import { Button } from "@/components/ui/button";
import { AuthProvider } from "@/hooks/use-auth";
import { BASE_FEED_KEY, FEED_CACHE_VERSION } from "@/lib/articles";
import appCss from "../styles.css?url";
import rubik400 from "@fontsource/rubik/files/rubik-latin-400-normal.woff2?url";

function NotFoundComponent() {
  return (
    <div className="page-width">
      <h1 className="page-title mb-5">Page not found</h1>
      <PageStatus
        icon={Search}
        title="This page may have moved"
        description="You can return to the research feed to continue browsing."
        action={
          <Button asChild>
            <Link to="/">Go to feed</Link>
          </Button>
        }
      />
    </div>
  );
}

function ErrorComponent({ reset }: { reset: () => void }) {
  const router = useRouter();
  return (
    <div className="page-width" role="alert">
      <h1 className="page-title mb-5">This page didn’t load</h1>
      <PageStatus
        icon={CircleAlert}
        title="Paperlytic couldn’t open this page"
        description="Try loading it again, or return to the feed."
        action={
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => {
                reset();
                void router.invalidate();
              }}
            >
              Try again
            </Button>
            <Button asChild variant="outline">
              <a href="/">Go to feed</a>
            </Button>
          </div>
        }
      />
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { property: "og:site_name", content: "Paperlytic" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "google-site-verification", content: "RdXOiHpm2tvnH_-_hMeCGRwEVUuW5jtMvUNnIh7MGes" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preload", as: "font", type: "font/woff2", crossOrigin: "anonymous", href: rubik400 },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon", sizes: "16x16 32x32 48x48" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
    ],
  }),
  shellComponent: RootShell,
  component: () => <Outlet />,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const { queryClient } = Route.useRouteContext();
  const persistOptions = useMemo<
    ComponentProps<typeof PersistQueryClientProvider>["persistOptions"]
  >(() => {
    const persister = createSyncStoragePersister({
      storage: typeof window === "undefined" ? undefined : window.localStorage,
      key: FEED_CACHE_VERSION,
      throttleTime: 1000,
    });
    return {
      persister: {
        ...persister,
        restoreClient: async () => {
          const restored = await persister.restoreClient();
          if (!restored) return undefined;
          restored.clientState.mutations = [];
          restored.clientState.queries = restored.clientState.queries.filter(
            ({ state, queryKey }) => {
              const data = state.data as { pageParams?: number[] } | undefined;
              // Older sessions could persist a window after offset zero had been evicted.
              return isDefaultFeed(queryKey) && data?.pageParams?.[0] === 0;
            },
          );
          return restored;
        },
      },
      maxAge: 24 * 60 * 60_000,
      buster: FEED_CACHE_VERSION,
      dehydrateOptions: {
        shouldDehydrateMutation: () => false,
        shouldDehydrateQuery: ({ queryKey, state }) =>
          state.data !== undefined && isDefaultFeed(queryKey),
      },
    };
  }, []);
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
          <AuthProvider>
            <ApplicationShell>{children}</ApplicationShell>
          </AuthProvider>
        </PersistQueryClientProvider>
        <Scripts />
      </body>
    </html>
  );
}

function isDefaultFeed(queryKey: readonly unknown[]) {
  return (
    queryKey.length === BASE_FEED_KEY.length &&
    BASE_FEED_KEY.every((segment, index) => segment === queryKey[index])
  );
}
