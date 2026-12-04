import { Bookmark, Info, LibraryBig, UserRound } from "lucide-react";

export const primaryNavigation = [
  { label: "Feed", to: "/", icon: LibraryBig },
  { label: "About", to: "/about", icon: Info },
  { label: "Bookmarks", to: "/bookmarks", icon: Bookmark },
  { label: "Profile", to: "/profile", icon: UserRound },
] as const;
