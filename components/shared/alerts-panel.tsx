"use client";

import { useState, useMemo } from "react";
import {
  Bell,
  AlertTriangle,
  Clock,
  Package,
  Wrench,
  FileWarning,
  RotateCcw,
  Filter,
  CheckCircle,
  Calendar,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { safeLookup } from "@/lib/status-utils";
import { cn } from "@/lib/utils";

// Types
export type AlertPriority = "critical" | "high" | "medium" | "low";
export type AlertCategory =
  | "pending-approval"
  | "low-stock"
  | "maintenance"
  | "damage"
  | "overdue-return"
  | "event";

export interface Alert {
  id: string;
  category: AlertCategory;
  priority: AlertPriority;
  title: string;
  description: string;
  timestamp: Date;
  read: boolean;
  actionUrl?: string;
  metadata?: Record<string, string | number>;
}

interface AlertsPanelProps {
  alerts?: Alert[];
  onMarkAsRead?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onDeleteAlert?: (id: string) => Promise<void>;
  onClearReadAlerts?: () => Promise<void>;
  onViewAll?: () => void;
  onAlertClick?: (alert: Alert) => void;
}

// Mock alerts data
const mockAlerts: Alert[] = [
  // Pending Approvals
  {
    id: "alert-1",
    category: "pending-approval",
    priority: "high",
    title: "Tool Checkout Request",
    description: "John Smith - 3D Printer #2",
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    read: false,
    actionUrl: "/requests",
  },
  {
    id: "alert-2",
    category: "pending-approval",
    priority: "medium",
    title: "Membership Extension",
    description: "Sarah Connor - 3 months",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
    read: false,
    actionUrl: "/requests",
  },
  {
    id: "alert-3",
    category: "pending-approval",
    priority: "low",
    title: "Space Reservation",
    description: "Alpha Space - Dec 15",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
    read: false,
    actionUrl: "/requests",
  },
  {
    id: "alert-4",
    category: "pending-approval",
    priority: "critical",
    title: "Budget Approval Required",
    description: "Equipment purchase - ₹5,000",
    timestamp: new Date(Date.now() - 1000 * 60 * 15),
    read: false,
    actionUrl: "/requests",
  },

  // Low Stock
  {
    id: "alert-5",
    category: "low-stock",
    priority: "critical",
    title: "PLA Filament (Black)",
    description: "Only 2 rolls remaining",
    timestamp: new Date(Date.now() - 1000 * 60 * 45),
    read: false,
    actionUrl: "/procurement",
    metadata: { currentStock: 2, threshold: 10 },
  },
  {
    id: "alert-6",
    category: "low-stock",
    priority: "high",
    title: "Safety Goggles",
    description: "3 pairs remaining",
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    read: false,
    actionUrl: "/procurement",
    metadata: { currentStock: 3, threshold: 15 },
  },
  {
    id: "alert-7",
    category: "low-stock",
    priority: "medium",
    title: "Sandpaper 220 Grit",
    description: "5 sheets remaining",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
    read: true,
    actionUrl: "/procurement",
    metadata: { currentStock: 5, threshold: 20 },
  },

  // Maintenance
  {
    id: "alert-8",
    category: "maintenance",
    priority: "critical",
    title: "Laser Cutter",
    description: "Monthly calibration overdue by 3 days",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 72),
    read: false,
    actionUrl: "/maintenance",
  },
  {
    id: "alert-9",
    category: "maintenance",
    priority: "high",
    title: "CNC Router",
    description: "Scheduled service tomorrow",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
    read: false,
    actionUrl: "/maintenance",
  },
  {
    id: "alert-10",
    category: "maintenance",
    priority: "medium",
    title: "3D Printer #1",
    description: "Routine cleaning due in 5 days",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6),
    read: true,
    actionUrl: "/maintenance",
  },

  // Damage Reports
  {
    id: "alert-11",
    category: "damage",
    priority: "high",
    title: "3D Printer #4",
    description: "Extruder jam reported by Mike Chen",
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    read: false,
    actionUrl: "/inventory/AST-001",
  },
  {
    id: "alert-12",
    category: "damage",
    priority: "medium",
    title: "Drill Press #2",
    description: "Chuck alignment issue",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
    read: false,
    actionUrl: "/inventory/TLP-001",
  },
  {
    id: "alert-13",
    category: "damage",
    priority: "critical",
    title: "Vinyl Cutter",
    description: "Blade assembly broken - needs replacement",
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    read: false,
    actionUrl: "/inventory/AST-005",
  },

  // Overdue Returns
  {
    id: "alert-14",
    category: "overdue-return",
    priority: "critical",
    title: "Multimeter #3",
    description: "Mike Johnson - 5 days overdue",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 120),
    read: false,
    actionUrl: "/inventory",
    metadata: { daysOverdue: 5, user: "Mike Johnson" },
  },
  {
    id: "alert-15",
    category: "overdue-return",
    priority: "high",
    title: "Soldering Station",
    description: "Emily Chen - 2 days overdue",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48),
    read: false,
    actionUrl: "/inventory",
    metadata: { daysOverdue: 2, user: "Emily Chen" },
  },
  {
    id: "alert-16",
    category: "overdue-return",
    priority: "medium",
    title: "Oscilloscope",
    description: "David Kim - Due today",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12),
    read: true,
    actionUrl: "/inventory",
    metadata: { daysOverdue: 0, user: "David Kim" },
  },
];

// Category configuration
const categoryConfig: Record<
  AlertCategory,
  { label: string; icon: typeof Bell; color: string; bgColor: string }
> = {
  "pending-approval": {
    label: "Pending Approvals",
    icon: Clock,
    color: "text-primary",
    bgColor: "bg-primary/10",
  },
  "low-stock": {
    label: "Low Stock",
    icon: Package,
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
  },
  maintenance: {
    label: "Maintenance",
    icon: Wrench,
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
  },
  damage: {
    label: "Damage Reports",
    icon: FileWarning,
    color: "text-destructive",
    bgColor: "bg-destructive/10",
  },
  "overdue-return": {
    label: "Overdue Returns",
    icon: RotateCcw,
    color: "text-orange-500",
    bgColor: "bg-orange-500/10",
  },
  event: {
    label: "Events",
    icon: Calendar,
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/10",
  },
};

// Priority configuration
const priorityConfig: Record<
  AlertPriority,
  { label: string; className: string; dotColor: string; order?: number }
> = {
  critical: {
    label: "Critical",
    className: "bg-destructive text-destructive-foreground border-destructive/20",
    dotColor: "bg-destructive",
  },
  high: {
    label: "High",
    className: "bg-warning text-warning-foreground border-warning/20",
    dotColor: "bg-warning",
  },
  medium: {
    label: "Medium",
    className: "bg-primary/10 text-primary border-primary/20",
    dotColor: "bg-primary",
  },
  low: {
    label: "Low",
    className: "bg-muted text-muted-foreground border-muted-foreground/20",
    dotColor: "bg-muted-foreground",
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

export function AlertsPanel({
  alerts = mockAlerts,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteAlert,
  onClearReadAlerts,
  onViewAll,
  onAlertClick,
}: AlertsPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AlertCategory | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<AlertPriority | "all">("all");

  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [dismissingIds, setDismissingIds] = useState<Set<string>>(new Set());
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const { toast } = useToast();

  // Filter alerts based on activeTab, priorityFilter, and deletedIds
  const filteredAlerts = useMemo(() => {
    let result = alerts.filter((a) => !deletedIds.has(a.id));

    if (activeTab !== "all") {
      result = result.filter((a) => a.category === activeTab);
    }

    if (priorityFilter !== "all") {
      result = result.filter((a) => a.priority === priorityFilter);
    }

    // Sort by priority (critical first) and then by timestamp
    const priorityOrder: AlertPriority[] = ["critical", "high", "medium", "low"];
    return result.sort((a, b) => {
      const priorityDiff = priorityOrder.indexOf(a.priority) - priorityOrder.indexOf(b.priority);
      if (priorityDiff !== 0) return priorityDiff;
      return b.timestamp.getTime() - a.timestamp.getTime();
    });
  }, [alerts, activeTab, priorityFilter, deletedIds]);

  // Group by category for display
  const groupedAlerts = useMemo(() => {
    if (activeTab !== "all") {
      return { [activeTab]: filteredAlerts };
    }

    const groups: Partial<Record<AlertCategory, Alert[]>> = {};
    filteredAlerts.forEach((alert) => {
      if (!groups[alert.category]) {
        groups[alert.category] = [];
      }
      groups[alert.category]!.push(alert);
    });
    return groups;
  }, [filteredAlerts, activeTab]);

  // Count unread alerts remaining
  const unreadCount = useMemo(() => {
    return alerts.filter((a) => !a.read && !deletedIds.has(a.id)).length;
  }, [alerts, deletedIds]);

  const criticalCount = useMemo(() => {
    return alerts.filter((a) => a.priority === "critical" && !a.read && !deletedIds.has(a.id)).length;
  }, [alerts, deletedIds]);

  // Count alerts per category
  const categoryCounts = useMemo(() => {
    const counts: Record<AlertCategory, number> = {
      "pending-approval": 0,
      "low-stock": 0,
      maintenance: 0,
      damage: 0,
      "overdue-return": 0,
      event: 0,
    };
    alerts.forEach((alert) => {
      if (!alert.read && !deletedIds.has(alert.id) && counts[alert.category] !== undefined) {
        counts[alert.category]++;
      }
    });
    return counts;
  }, [alerts, deletedIds]);

  const hasRead = useMemo(() => {
    return alerts.some((a) => a.read && !deletedIds.has(a.id));
  }, [alerts, deletedIds]);

  const handleAlertClick = (alert: Alert) => {
    if (!alert.read) {
      onMarkAsRead?.(alert.id);
    }
    onAlertClick?.(alert);
  };

  const handleDismiss = async (id: string) => {
    try {
      setDismissingIds((prev) => new Set([...prev, id]));
      
      // Wait for collapse transition
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      if (onDeleteAlert) {
        await onDeleteAlert(id);
      } else {
        setDeletedIds((prev) => new Set([...prev, id]));
      }
      
      toast({
        title: "Success",
        description: "Notification dismissed",
      });
    } catch (err: any) {
      console.error("Failed to dismiss alert:", err);
      setDismissingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      toast({
        title: "Error",
        description: err.message || "Failed to dismiss notification",
        variant: "destructive",
      });
    } finally {
      setDismissingId(null);
    }
  };

  const handleClearRead = async () => {
    try {
      const readIds = alerts.filter((a) => a.read).map((a) => a.id);
      
      setDismissingIds((prev) => new Set([...prev, ...readIds]));
      await new Promise((resolve) => setTimeout(resolve, 300));

      if (onClearReadAlerts) {
        await onClearReadAlerts();
      }

      toast({
        title: "Success",
        description: "Notifications dismissed",
      });
    } catch (err: any) {
      console.error("Failed to clear read alerts:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to dismiss notification",
        variant: "destructive",
      });
    }
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="relative">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <Badge 
                className={cn(
                  "absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center p-0 text-xs",
                  criticalCount > 0 ? "bg-destructive" : "bg-primary"
                )}
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </Badge>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent className="w-full sm:max-w-lg p-0 flex flex-col">
          <SheetHeader className="px-4 py-4 border-b border-border">
            <div className="flex items-center justify-between pr-10">
              <SheetTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-warning" />
                Alerts
                {unreadCount > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {unreadCount} unread
                  </Badge>
                )}
              </SheetTitle>
              <div className="flex items-center gap-1">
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
                {hasRead && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground text-xs hover:text-foreground"
                    onClick={handleClearRead}
                  >
                    Clear Read
                  </Button>
                )}
              </div>
            </div>

            {/* Priority Filter */}
            <div className="flex items-center gap-2 mt-3">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select
                value={priorityFilter}
                onValueChange={(v) => setPriorityFilter(v as AlertPriority | "all")}
              >
                <SelectTrigger className="h-8 w-full text-sm">
                  <SelectValue placeholder="Filter by priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="critical">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-destructive" />
                      Critical
                    </span>
                  </SelectItem>
                  <SelectItem value="high">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-warning" />
                      High
                    </span>
                  </SelectItem>
                  <SelectItem value="medium">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                      Medium
                    </span>
                  </SelectItem>
                  <SelectItem value="low">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-muted-foreground" />
                      Low
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Category Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as AlertCategory | "all")}
              className="mt-3"
            >
              <TabsList className="w-full grid grid-cols-7 h-auto p-1">
                <TabsTrigger value="all" className="text-xs px-2 py-1.5">
                  All
                  <Badge variant="secondary" className="ml-1 h-4 px-1 text-xs">
                    {unreadCount}
                  </Badge>
                </TabsTrigger>
                {Object.entries(categoryConfig)
                  .map(([key, config]) => {
                    const Icon = config.icon;
                    const count = categoryCounts[key as AlertCategory];
                    return (
                      <TabsTrigger
                        key={key}
                        value={key}
                        className="text-xs px-1.5 py-1.5"
                        title={config.label}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {count > 0 && (
                          <Badge variant="secondary" className="ml-0.5 h-4 px-1 text-xs">
                            {count}
                          </Badge>
                        )}
                      </TabsTrigger>
                    );
                  })}
              </TabsList>
            </Tabs>
          </SheetHeader>

          <ScrollableModuleContainer size="flex" mobileNatural={false} className="flex-1 max-h-[calc(100vh-220px)] min-h-0">
            <div className="p-2">
              {Object.keys(groupedAlerts).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Bell className="h-12 w-12 text-muted-foreground/30 mb-3" />
                  <p className="font-medium text-muted-foreground">No alerts</p>
                  <p className="text-sm text-muted-foreground/70">
                    All clear! No alerts match your filters.
                  </p>
                </div>
              ) : (
                Object.entries(groupedAlerts).map(([category, items]) => {
                  const config = categoryConfig[category as AlertCategory] || {
                    label: "General",
                    icon: Bell,
                    color: "text-muted-foreground",
                    bgColor: "bg-muted",
                  };
                  const Icon = config.icon;

                  return (
                    <div key={category} className="mb-4">
                      {/* Category Header */}
                      <div className="flex items-center gap-2 px-2 py-2">
                        <div
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded",
                            config.bgColor
                          )}
                        >
                          <Icon className={cn("h-3.5 w-3.5", config.color)} />
                        </div>
                        <span className="text-sm font-medium">{config.label}</span>
                        <Badge variant="secondary" className="text-xs ml-auto">
                          {items.length}
                        </Badge>
                      </div>

                      {/* Alert Items */}
                      <div className="space-y-1">
                        {items.map((alert) => {
                          const isDismissing = dismissingIds.has(alert.id);
                          return (
                            <div
                              key={alert.id}
                              className={cn(
                                "group relative flex items-center justify-between transition-all duration-300 ease-in-out overflow-hidden border-b border-border/40",
                                isDismissing ? "opacity-0 max-h-0 py-0 border-b-0" : "opacity-100 max-h-[150px] py-0"
                              )}
                            >
                              <button
                                onClick={() => handleAlertClick(alert)}
                                className={cn(
                                  "flex-1 text-left pl-4 pr-12 py-3 min-w-0 transition-colors hover:bg-muted/40",
                                  !alert.read && "bg-primary/[0.02]"
                                )}
                              >
                                <div className="flex items-start gap-3">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                                      {(() => {
                                        const prioInfo = safeLookup(priorityConfig, alert.priority, {
                                          label: alert.priority ?? "Unknown",
                                          className: "bg-muted text-muted-foreground border-border",
                                          dotColor: "bg-muted-foreground",
                                          order: 4
                                        });
                                        return (
                                          <Badge
                                            variant="outline"
                                            className={cn(
                                              "text-xs h-5 font-medium",
                                              prioInfo.className
                                            )}
                                          >
                                            <span
                                              className={cn(
                                                "h-1.5 w-1.5 rounded-full mr-1",
                                                prioInfo.dotColor
                                              )}
                                            />
                                            {prioInfo.label}
                                          </Badge>
                                        );
                                      })()}
                                      <span className="text-xs text-muted-foreground">
                                        {formatRelativeTime(alert.timestamp)}
                                      </span>
                                      {!alert.read && (
                                        <span className="h-2 w-2 rounded-full bg-primary ml-auto shrink-0 animate-pulse" />
                                      )}
                                    </div>
                                    <p
                                      className={cn(
                                        "text-sm truncate",
                                        !alert.read ? "font-bold text-foreground" : "font-medium text-muted-foreground"
                                      )}
                                    >
                                      {alert.title}
                                    </p>
                                    <p className={cn(
                                      "text-xs line-clamp-2 mt-0.5",
                                      !alert.read ? "text-muted-foreground" : "text-muted-foreground/75"
                                    )}>
                                      {alert.description}
                                    </p>
                                  </div>
                                </div>
                              </button>
                              
                              {/* Top-Right Action Menu: Permanent on Mobile, Hover Slide-in on Desktop */}
                              <div className="absolute right-3 top-3 flex items-center justify-center shrink-0 transition-all duration-200 opacity-100 translate-x-0 md:opacity-0 md:translate-x-1 md:group-hover:opacity-100 md:group-hover:translate-x-0">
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
                                    {!alert.read && (
                                      <DropdownMenuItem
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          onMarkAsRead?.(alert.id);
                                        }}
                                      >
                                        <CheckCircle className="mr-2 h-4 w-4 text-primary" />
                                        Mark Read
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setDismissingId(alert.id);
                                      }}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Dismiss
                                    </DropdownMenuItem>
                                    <DropdownMenuItem disabled>
                                      View Details
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <Separator className="mt-3" />
                    </div>
                  );
                })
              )}
            </div>
          </ScrollableModuleContainer>

          {/* Footer with Priority Legend */}
          <div className="border-t border-border p-4 space-y-3">
            {/* Priority Legend */}
            <div className="flex items-center justify-center gap-4 text-xs">
              {Object.entries(priorityConfig).map(([key, config]) => (
                <div key={key} className="flex items-center gap-1.5">
                  <span className={cn("h-2 w-2 rounded-full", config.dotColor)} />
                  <span className="text-muted-foreground">{config.label}</span>
                </div>
              ))}
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                onViewAll?.();
                setIsOpen(false);
              }}
            >
              View All Alerts
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <AlertDialog open={dismissingId !== null} onOpenChange={(isOpen) => !isOpen && setDismissingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Dismiss Notification</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this notification?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDismissingId(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              onClick={async () => {
                if (dismissingId) {
                  await handleDismiss(dismissingId);
                }
              }}
            >
              Dismiss
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
