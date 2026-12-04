import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";
import { primaryNavigation } from "./navigation";

export function SiteHeader() {
  const { user } = useAuth();
  const avatar = user?.user_metadata.avatar_url ?? user?.user_metadata.picture;
  const initial = user?.email?.charAt(0).toUpperCase() || "P";

  return (
    <header className="site-header">
      <div className="app-container header-inner">
        <Link to="/" className="wordmark" aria-label="Paperlytic home">
          <img src="/favicon.svg" alt="" width={34} height={34} />
          <span>Paperlytic</span>
        </Link>
        <nav aria-label="Primary navigation" className="desktop-nav">
          {primaryNavigation.map(({ to, label }) => (
            <Link key={to} to={to} activeOptions={{ exact: true }} className="desktop-nav-link">
              {to === "/profile" && user && (
                <Avatar className="size-7">
                  <AvatarImage src={typeof avatar === "string" ? avatar : undefined} alt="" />
                  <AvatarFallback aria-hidden="true" className="bg-accent text-xs text-primary">
                    {initial}
                  </AvatarFallback>
                </Avatar>
              )}
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
