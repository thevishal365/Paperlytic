import { Link } from "@tanstack/react-router";
import { primaryNavigation } from "./navigation";

export function MobileNav() {
  return (
    <nav aria-label="Mobile navigation" className="mobile-nav">
      {primaryNavigation.map(({ to, label, icon: Icon }) => (
        <Link key={to} to={to} activeOptions={{ exact: true }} className="mobile-nav-link">
          <Icon className="size-5" aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
