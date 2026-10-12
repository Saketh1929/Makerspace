"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sun, Moon, ChevronDown, User, LogOut, Settings } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GlobalSearch } from "@/components/shared/global-search";
import { AlertsPanel } from "@/components/shared/alerts-panel";
import { useAuth, ROLE_LABELS } from "@/lib/auth/auth-context";
import { useAppData } from "@/lib/app-data-context";

export function Header() {
  const [isDark, setIsDark] = useState(false);
  const { user, logout } = useAuth();
  const { 
    notifications, 
    fetchData,
    deleteNotificationDb,
    clearReadNotificationsDb,
    markNotificationReadDb,
    markAllNotificationsReadDb
  } = useAppData();
  const router = useRouter();

  const alerts = notifications.map((n) => ({
    id: n.id,
    category: n.category === "damage-report" ? "damage" : n.category,
    priority: n.priority,
    title: n.title,
    description: n.description,
    timestamp: new Date(n.timestamp),
    read: n.read,
    actionUrl: n.actionUrl,
  }));

  const toggleTheme = () => {
    setIsDark(!isDark);
    document.documentElement.classList.toggle("dark");
  };

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/40 bg-card/90 backdrop-blur-xl px-6 transition-all duration-300 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]">
      {/* Global Search */}
      <GlobalSearch />

      {/* Right Section */}
      <div className="flex items-center gap-2">
        {/* Alerts Panel - admin roles only (users have their own in the welcome hero) */}
        {(user?.role === "admin" || user?.role === "super-admin") && (
          <AlertsPanel
            alerts={alerts}
            onMarkAsRead={markNotificationReadDb}
            onMarkAllAsRead={markAllNotificationsReadDb}
            onDeleteAlert={deleteNotificationDb}
            onClearReadAlerts={clearReadNotificationsDb}
            onViewAll={() => router.push("/procurement")}
            onAlertClick={(alert) => {
              if (alert.actionUrl) router.push(alert.actionUrl);
            }}
          />
        )}

        {/* Theme Toggle */}
        <Button variant="ghost" size="icon" onClick={toggleTheme}>
          {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        {/* Profile */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 pl-2 pr-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={user?.avatar} alt={user?.name ?? "User"} />
                <AvatarFallback>
                  {user ? getInitials(user.name) : "U"}
                </AvatarFallback>
              </Avatar>
              <div className="hidden flex-col items-start text-left md:flex">
                <span className="text-sm font-medium">
                  {user?.name ?? "Guest"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {user ? ROLE_LABELS[user.role] : ""}
                </span>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            {user && (
              <>
                <DropdownMenuLabel className="flex flex-col">
                  <span className="text-sm font-medium">{user.name}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem>
              <User className="mr-2 h-4 w-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={handleLogout}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
