import {
  LayoutDashboard, UserRound, Search, Mail, SendHorizontal, KanbanSquare, Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Single source of truth for sidebar links. Add a page here and it shows up in the nav. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/onboarding", label: "My background", icon: UserRound },
  { href: "/discover", label: "Discover", icon: Search },
  { href: "/drafts", label: "Email drafts", icon: Mail },
  { href: "/review", label: "Review email", icon: SendHorizontal },
  { href: "/tracker", label: "Outreach tracker", icon: KanbanSquare },
  { href: "/settings", label: "Settings", icon: Settings },
];
