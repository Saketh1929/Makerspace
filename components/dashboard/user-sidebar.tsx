"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Box,
  Calendar,
  ClipboardList,
  Package,
  FolderKanban,
  User,
  HelpCircle,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/user-dashboard" },
  { icon: Box, label: "Browse Resources", href: "/user/resources" },
  { icon: Package, label: "My Resources", href: "/user/my-resources" },
  { icon: ClipboardList, label: "My Requests", href: "/user/requests" },
  { icon: ShieldAlert, label: "Damage Reports", href: "/user/damage-reports" },
  { icon: FolderKanban, label: "My Projects", href: "/user/projects" },
  { icon: Calendar, label: "Events", href: "/user/events" },
  { icon: User, label: "Profile", href: "/user/profile" },
];

const bottomItems = [
  { icon: HelpCircle, label: "Help", href: "/help" },
];

export function UserSidebar() {
  const [isHovered, setIsHovered] = useState(false);
  const pathname = usePathname();

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "fixed left-0 top-0 z-40 flex h-screen flex-col border-r border-border/50 bg-card/98 backdrop-blur-xl shadow-sm",
        "transition-all duration-300 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]",
        isHovered ? "w-56" : "w-16"
      )}
    >
      {/* Logo */}
      <div className="flex h-16 items-center justify-center border-b border-border/50 px-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary shadow-md shadow-primary/20 transition-all duration-300 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)] hover:scale-105 hover:shadow-lg hover:shadow-primary/30">
            <Package className="h-5 w-5 text-primary-foreground" />
          </div>
          <span
            className={cn(
              "font-semibold text-foreground tracking-tight transition-all duration-300 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]",
              isHovered ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2 w-0 overflow-hidden"
            )}
          >
            MakerSpace
          </span>
        </div>
      </div>

      {/* Main Menu */}
      <nav className="flex-1 space-y-1.5 px-2.5 py-4 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/user-dashboard" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                "transition-all duration-200 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]",
                isActive
                  ? "bg-primary/10 text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              <item.icon className={cn(
                "h-5 w-5 shrink-0 transition-all duration-200 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]",
                !isActive && "group-hover:scale-110"
              )} />
              <span
                className={cn(
                  "whitespace-nowrap transition-all duration-300 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]",
                  isHovered ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2 w-0 overflow-hidden"
                )}
              >
                {item.label}
              </span>
              {isActive && (
                <span className="ml-auto h-2 w-2 rounded-full bg-primary shadow-sm shadow-primary/50 animate-in fade-in-0 duration-300" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Menu */}
      <div className="border-t border-border/50 px-2.5 py-4">
        {bottomItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-all duration-200 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)] hover:bg-muted/60 hover:text-foreground"
          >
            <item.icon className="h-5 w-5 shrink-0 transition-all duration-200 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)] group-hover:scale-110" />
            <span
              className={cn(
                "whitespace-nowrap transition-all duration-300 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]",
                isHovered ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-2 w-0 overflow-hidden"
              )}
            >
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </aside>
  );
}
