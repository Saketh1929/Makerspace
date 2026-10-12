"use client";

import { useState } from "react";
import {
  Bell,
  AlertTriangle,
  Clock,
  Package,
  Wrench,
  FileWarning,
  CheckCircle,
  Filter,
  X,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { safeLookup } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type NotificationPriority = "critical" | "high" | "medium" | "low";
export type NotificationCategory =
  | "pending-approval"
  | "overdue-return"
  | "low-stock"
  | "maintenance"
  | "damage-report";

export interface Notification {
  id: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  title: string;
  description: string;
  timestamp: Date;
  read: boolean;
  actionUrl?: string;
  metadata?: Record<string, string | number>;
}

interface NotificationsPanelProps {
  notifications?: Notification[];
  onMarkAsRead?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onViewAll?: () => void;
  onNotificationClick?: (notification: Notification) => void;
}

const mockNotifications: Notification[] = [
  {
    id: "1",
    category: "pending-approval",
    priority: "high",
    title: "5 Pending Checkout Requests",
    description: "Tool checkout requests awaiting your approval",
    timestamp: new Date(Date.now() - 1000 * 60 * 15),
    read: false,
    actionUrl: "/requests",
  },
  {
    id: "2",
    category: "low-stock",
    priority: "critical",
    title: "PLA Filament Critical Stock",
    description: "Only 2 units remaining. Minimum threshold: 10",
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    read: false,
    actionUrl: "/procurement",
    metadata: { currentStock: 2, threshold: 10 },
  },
  {
    id: "3",
    category: "overdue-return",
    priority: "high",
    title: "Overdue: Oscilloscope #OSC-001",
    description: "Checked out by John Smith, due 3 days ago",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
    read: false,
    actionUrl: "/inventory/OSC-001",
    metadata: { daysOverdue: 3, user: "John Smith" },
  },
  {
    id: "4",
    category: "maintenance",
    priority: "medium",
    title: "Scheduled Maintenance: Laser Cutter",
    description: "Maintenance scheduled for tomorrow at 9:00 AM",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
    read: false,
    actionUrl: "/inventory/LC-001",
  },
  {
    id: "5",
    category: "damage-report",
    priority: "high",
    title: "New Damage Report: Drill Press",
    description: "Reported by Sarah Chen - Motor making unusual noise",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6),
    read: true,
    actionUrl: "/inventory/DP-001",
  },
  {
    id: "6",
    category: "low-stock",
    priority: "medium",
    title: "ABS Filament Low Stock",
    description: "15 units remaining. Minimum threshold: 20",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8),
    read: true,
    metadata: { currentStock: 15, threshold: 20 },
  },
  {
    id: "7",
    category: "pending-approval",
    priority: "medium",
    title: "Access Request: Lab B",
    description: "Mike Johnson requested access to Lab B workspace",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12),
    read: true,
  },
  {
    id: "8",
    category: "maintenance",
    priority: "low",
    title: "Maintenance Complete: CNC Router",
    description: "Regular maintenance completed successfully",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
    read: true,
  },
];

const categoryConfig: Record<
  NotificationCategory,
  { label: string; icon: typeof Bell; color: string }
> = {
  "pending-approval": {
    label: "Pending Approvals",
    icon: Clock,
    color: "text-primary",
  },
  "overdue-return": {
    label: "Overdue Returns",
    icon: AlertTriangle,
    color: "text-destructive",
  },
  "low-stock": {
    label: "Low Stock Alerts",
    icon: Package,
    color: "text-warning",
  },
  maintenance: {
    label: "Maintenance Alerts",
    icon: Wrench,
    color: "text-info",
  },
  "damage-report": {
    label: "Damage Reports",
    icon: FileWarning,
    color: "text-destructive",
  },
};

const priorityConfig: Record<
  NotificationPriority,
  { label: string; className: string; icon?: React.ElementType }
> = {
  critical: {
    label: "Critical",
    className: "bg-destructive text-destructive-foreground",
  },
  high: {
    label: "High",
    className: "bg-warning text-warning-foreground",
  },
  medium: {
    label: "Medium",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  low: {
    label: "Low",
    className: "bg-muted text-muted-foreground",
  },
};

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  return `${diffDays}d ago`;
}

export function NotificationsPanel({
  notifications = mockNotifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onViewAll,
  onNotificationClick,
}: NotificationsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<NotificationCategory | "all">("all");

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filteredNotifications =
    filter === "all"
      ? notifications
      : notifications.filter((n) => n.category === filter);

  // Group notifications by category
  const groupedNotifications = filteredNotifications.reduce(
    (acc, notification) => {
      const category = notification.category;
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(notification);
      return acc;
    },
    {} as Record<NotificationCategory, Notification[]>
  );

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      onMarkAsRead?.(notification.id);
    }
    onNotificationClick?.(notification);
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center bg-destructive p-0 text-xs">
              {unreadCount > 9 ? "9+" : unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="px-4 py-4 border-b border-border">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {unreadCount} unread
                </Badge>
              )}
            </SheetTitle>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="text-primary text-xs"
                onClick={onMarkAllAsRead}
              >
                <CheckCircle className="mr-1 h-3 w-3" />
                Mark all read
              </Button>
            )}
          </div>

          {/* Filter */}
          <div className="flex items-center gap-2 mt-3">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select
              value={filter}
              onValueChange={(v) => setFilter(v as NotificationCategory | "all")}
            >
              <SelectTrigger className="h-8 w-full text-sm">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Notifications</SelectItem>
                {Object.entries(categoryConfig).map(([key, config]) => (
                  <SelectItem key={key} value={key}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </SheetHeader>

        <ScrollableModuleContainer size="flex" mobileNatural={false} className="flex-1 min-h-0">
          <div className="p-2">
            {Object.entries(groupedNotifications).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Bell className="h-12 w-12 text-muted-foreground/30 mb-3" />
                <p className="font-medium text-muted-foreground">No notifications</p>
                <p className="text-sm text-muted-foreground/70">
                  You&apos;re all caught up!
                </p>
              </div>
            ) : (
              Object.entries(groupedNotifications).map(([category, items]) => {
                const config = categoryConfig[category as NotificationCategory];
                const Icon = config.icon;

                return (
                  <div key={category} className="mb-4">
                    {/* Category Header */}
                    <div className="flex items-center gap-2 px-2 py-2">
                      <Icon className={cn("h-4 w-4", config.color)} />
                      <span className="text-sm font-medium">{config.label}</span>
                      <Badge variant="secondary" className="text-xs ml-auto">
                        {items.length}
                      </Badge>
                    </div>

                    {/* Notification Items */}
                    <div className="space-y-1">
                      {items.map((notification) => (
                        <div key={notification.id} className="group relative flex items-center justify-between">
                          <button
                            onClick={() => handleNotificationClick(notification)}
                            className={cn(
                              "flex-1 text-left pl-3 pr-10 py-3 rounded-lg transition-colors hover:bg-muted/50",
                              !notification.read && "bg-primary/5"
                            )}
                          >
                            <div className="flex items-start gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  {(() => {
                                    const prioInfo = safeLookup(priorityConfig, notification.priority, {
                                      label: notification.priority ?? "Unknown",
                                      className: "bg-muted text-muted-foreground",
                                      icon: Bell
                                    });
                                    return (
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-xs h-5",
                                          prioInfo.className
                                        )}
                                      >
                                        {prioInfo.label}
                                      </Badge>
                                    );
                                  })()}
                                  <span className="text-xs text-muted-foreground">
                                    {formatRelativeTime(notification.timestamp)}
                                  </span>
                                  {!notification.read && (
                                    <span className="h-2 w-2 rounded-full bg-primary ml-auto shrink-0" />
                                  )}
                                </div>
                                <p
                                  className={cn(
                                    "text-sm font-medium truncate",
                                    notification.read && "text-muted-foreground"
                                  )}
                                >
                                  {notification.title}
                                </p>
                                <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                                  {notification.description}
                                </p>
                              </div>
                            </div>
                          </button>

                          {/* Top-Right Action Menu: Permanent on Mobile, Hover Slide-in on Desktop */}
                          <div className="absolute right-2 top-2 flex items-center justify-center shrink-0 transition-all duration-200 opacity-100 translate-x-0 md:opacity-0 md:translate-x-1 md:group-hover:opacity-100 md:group-hover:translate-x-0">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-muted-foreground hover:text-foreground bg-background/95 backdrop-blur-xs shadow-xs border rounded-md"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                >
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-36">
                                {!notification.read && (
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      onMarkAsRead?.(notification.id);
                                    }}
                                  >
                                    <CheckCircle className="mr-2 h-4 w-4 text-primary" />
                                    Mark Read
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem disabled>
                                  Dismiss
                                </DropdownMenuItem>
                                <DropdownMenuItem disabled>
                                  View Details
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      ))}
                    </div>

                    <Separator className="mt-3" />
                  </div>
                );
              })
            )}
          </div>
        </ScrollableModuleContainer>

        {/* Footer */}
        <div className="border-t border-border p-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              onViewAll?.();
              setIsOpen(false);
            }}
          >
            View All Notifications
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
