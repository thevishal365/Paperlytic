import { createFileRoute, Link } from "@tanstack/react-router";
import { CircleAlert, LogOut, UserRound } from "lucide-react";
import { useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { InlineError, PageStatus } from "@/components/PageStatus";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Paperlytic" },
      { name: "description", content: "Manage your account and monthly bookmarks." },
      { property: "og:title", content: "Profile — Paperlytic" },
      { property: "og:description", content: "Manage your account and monthly bookmarks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function getText(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function formatAccountDate(value: string | undefined) {
  if (!value) return "Unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function ProfilePage() {
  const { user, isLoading, sessionError, retrySession, signInWithGoogle, signOut } = useAuth();
  const [pending, setPending] = useState(false);
  const [authError, setAuthError] = useState("");
  const running = useRef(false);
  const fullName = getText(user?.user_metadata.full_name) ?? getText(user?.user_metadata.name);
  const email = getText(user?.email);
  const avatarUrl = getText(user?.user_metadata.avatar_url) ?? getText(user?.user_metadata.picture);
  const initial = (fullName ?? email ?? "P").charAt(0).toUpperCase();
  const verified = Boolean(user?.email_confirmed_at);
  const provider = getText(user?.app_metadata.provider) ?? "google";
  const providerName = provider.charAt(0).toUpperCase() + provider.slice(1);

  async function handleAuth() {
    if (running.current) return;
    running.current = true;
    setAuthError("");
    setPending(true);
    try {
      if (user) await signOut();
      else await signInWithGoogle("/profile");
    } catch {
      setAuthError(
        user
          ? "Paperlytic couldn’t confirm sign-out with the service."
          : "Couldn’t start Google sign-in. Try again.",
      );
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return (
    <section className="page-width profile-width">
      <header className="page-intro">
        <h1 className="page-title">Profile</h1>
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">
          {user
            ? "Your account stays active when bookmarks reset on the 1st at midnight IST."
            : "Sign in to sync bookmarks across devices until the end of this month (IST). Your account stays active."}
        </p>
      </header>
      {isLoading ? (
        <div role="status" className="rounded-lg border bg-card p-6 text-muted-foreground">
          Checking your sign-in status…
        </div>
      ) : sessionError ? (
        <div role="alert">
          <PageStatus
            icon={CircleAlert}
            title="Couldn’t check your sign-in status"
            description="Try connecting to your account again."
            action={<Button onClick={retrySession}>Try again</Button>}
          />
        </div>
      ) : user ? (
        <section aria-labelledby="account-details" className="account-panel">
          <div className="flex items-center gap-4">
            <Avatar className="size-14">
              <AvatarImage src={avatarUrl} alt="" />
              <AvatarFallback aria-hidden="true" className="bg-accent text-xl text-primary">
                {initial}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 id="account-details" className="section-title wrap-anywhere">
                {fullName || "Your account"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">Signed in</p>
            </div>
          </div>
          <dl className="account-details">
            <div>
              <dt>Email</dt>
              <dd>
                {email || "Unavailable"}{" "}
                {verified && <span className="account-badge">Verified</span>}
              </dd>
            </div>
            <div>
              <dt>Sign-in provider</dt>
              <dd>{providerName}</dd>
            </div>
            <div>
              <dt>Account created</dt>
              <dd>{formatAccountDate(user.created_at)}</dd>
            </div>
          </dl>
          {authError && (
            <div className="mt-4">
              <InlineError>{authError}</InlineError>
            </div>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/bookmarks">View bookmarks</Link>
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => void handleAuth()}>
              <LogOut aria-hidden="true" /> {pending ? "Signing out…" : "Sign out"}
            </Button>
          </div>
        </section>
      ) : (
        <section className="account-panel" aria-labelledby="sign-in">
          <UserRound className="mb-4 size-6 text-primary" aria-hidden="true" />
          <h2 id="sign-in" className="section-title">
            Sign in to Paperlytic
          </h2>
          {authError && (
            <div className="mt-4">
              <InlineError>{authError}</InlineError>
            </div>
          )}
          <Button
            variant="outline"
            className="mt-5"
            disabled={pending}
            onClick={() => void handleAuth()}
          >
            <GoogleMark /> {pending ? "Opening Google…" : "Continue with Google"}
          </Button>
        </section>
      )}
    </section>
  );
}
