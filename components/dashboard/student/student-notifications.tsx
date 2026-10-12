"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  CalendarCheck,
  CalendarX,
  Package,
  Megaphone,
  Clock,
  BellOff,
  X,
  MoreVertical,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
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
import { safeLookup } from "@/lib/status-utils";
import { cn } from "@/lib/utils";
import { useEvents } from "@/components/events/events-context";
import { useAuth } from "@/lib/auth/auth-context";
import { useAppData } from "@/lib/app-data-context";
import { useToast } from "@/hooks/use-toast";

type StudentNotificationType =
  | "approval"
  | "event"
  | "event-cancelled"
  | "resource"
  | "announcement"
  | "reminder";

interface StudentNotification {
  id: string;
  type: StudentNotificationType;
  title: string;
  description: string;
  time: string;
  href: string;
  read: boolean;
}

const TYPE_CONFIG: Record<
  StudentNotificationType,
  { icon: typeof Bell; className: string; label?: string }
> = {
  approval: { icon: CheckCircle2, className: "bg-success/10 text-success" },
  event: { icon: CalendarCheck, className: "bg-chart-5/10 text-chart-5" },
  "event-cancelled": { icon: CalendarX, className: "bg-destructive/10 text-destructive" },
  resource: { icon: Package, className: "bg-primary/10 text-primary" },
  announcement: { icon: Megaphone, className: "bg-warning/10 text-warning" },
  reminder: { icon: Clock, className: "bg-muted text-muted-foreground" },
};

const STATIC_NOTIFICATIONS: StudentNotification[] = [
  {
    id: "n1",
    type: "approval",
    title: "Request approved",
    description: "Your Prusa MK4 3D Printer request is ready for pickup.",
    time: "12m ago",
    href: "/user/requests",
    read: false,
  },
  {
    id: "n3",
    type: "reminder",
    title: "Return reminder",
    description: "Digital Calipers are overdue — please return them today.",
    time: "3h ago",
    href: "/user/resources",
    read: false,
  },
  {
    id: "n4",
    type: "announcement",
    title: "New maker space hours",
    description: "The lab is now open until 10 PM on weekdays.",
    time: "Yesterday",
    href: "/user-dashboard",
    read: true,
  },
  {
    id: "n5",
    type: "resource",
    title: "New equipment available",
    description: "A second Laser Cutter is now available to book.",
    time: "2d ago",
    href: "/user/resources",
    read: true,
  },
];

function formatTimeAgo(date: Date): string {
  const now = Date.now();
  const diff = now - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

export function StudentNotifications() {
  const [open, setOpen] = useState(false);
  const { registrationActivities } = useEvents();
  const { user } = useAuth();
  const { 
    notifications: dbNotifications, 
    fetchData,
    deleteNotificationDb,
    clearReadNotificationsDb,
    markNotificationReadDb,
    markAllNotificationsReadDb
  } = useAppData();
  
  const { toast } = useToast();

  const [deletedIds, setDeletedIds] = useState<Set<string>>(new Set());
  const [dismissingIds, setDismissingIds] = useState<Set<string>>(new Set());
  const [readNotifications, setReadNotifications] = useState<Set<string>>(new Set());
  const [dismissingId, setDismissingId] = useState<string | null>(null);

  // Build notifications from dbNotifications + registration activities + static ones
  const notifications = useMemo<StudentNotification[]>(() => {
    // 1. Filter and map database notifications
    const mappedDbNotifications: StudentNotification[] = dbNotifications
      .filter((n) => !n.userId || n.userId === user?.id)
      .map((n) => {
        let type: StudentNotificationType = "announcement";
        if (n.category === "event") {
          type = "event";
        } else if (n.category === "request") {
          type = "approval";
        } else if (n.category === "damage" || n.category === "maintenance") {
          type = "reminder";
        } else if (n.category === "project") {
          type = "announcement";
        }

        // Adjust href for student role
        let href = n.actionUrl || "/user-dashboard";
        if (href.startsWith("/requests")) {
          href = href.replace("/requests", "/user/requests");
        } else if (href.startsWith("/resources")) {
          href = href.replace("/resources", "/user/resources");
        }

        return {
          id: n.id,
          type,
          title: n.title,
          description: n.description,
          time: formatTimeAgo(new Date(n.timestamp)),
          href,
          read: n.read || readNotifications.has(n.id),
        };
      });

    // 2. Map registration activities
    const dynamicNotifications: StudentNotification[] = registrationActivities.map((activity) => ({
      id: activity.id,
      type: activity.action === "registered" ? "event" : "event-cancelled",
      title: activity.action === "registered" ? "Event registration confirmed" : "Registration cancelled",
      description: activity.action === "registered" 
        ? `You're registered for ${activity.eventTitle}. See you there!`
        : `Your registration for ${activity.eventTitle} has been cancelled.`,
      time: formatTimeAgo(activity.timestamp),
      href: `/events/${activity.eventId}`,
      read: readNotifications.has(activity.id),
    }));

    return [...mappedDbNotifications, ...dynamicNotifications, ...STATIC_NOTIFICATIONS]
      .filter((n) => !deletedIds.has(n.id));
  }, [dbNotifications, user, registrationActivities, readNotifications, deletedIds]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const hasRead = notifications.some((n) => n.read);

  const markAllRead = async () => {
    setReadNotifications(new Set(notifications.map((n) => n.id)));
    try {
      await markAllNotificationsReadDb();
    } catch (err) {
      console.error("Failed to mark all notifications as read:", err);
    }
  };

  const markRead = async (id: string) => {
    setReadNotifications((prev) => new Set([...prev, id]));
    if (dbNotifications.some((dn) => dn.id === id)) {
      try {
        await markNotificationReadDb(id);
      } catch (err) {
        console.error("Failed to mark notification as read:", err);
      }
    }
  };

  const handleDismiss = async (id: string) => {
    try {
      // Trigger smooth fade-out and collapse
      setDismissingIds((prev) => new Set([...prev, id]));
      
      // Wait for collapse transition to finish
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      if (dbNotifications.some((dn) => dn.id === id)) {
        await deleteNotificationDb(id);
      } else {
        setDeletedIds((prev) => new Set([...prev, id]));
      }
      
      toast({
        title: "Success",
        description: "Notification dismissed",
      });
    } catch (err: any) {
      console.error("Failed to dismiss notification:", err);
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
      const readIds = notifications.filter((n) => n.read).map((n) => n.id);
      
      // Trigger collapse animation for read notifications
      setDismissingIds((prev) => new Set([...prev, ...readIds]));
      await new Promise((resolve) => setTimeout(resolve, 300));

      await clearReadNotificationsDb();

      toast({
        title: "Success",
        description: "Notifications dismissed",
      });
    } catch (err: any) {
      console.error("Failed to clear read notifications:", err);
      toast({
        title: "Error",
        description: err.message || "Failed to dismiss notification",
        variant: "destructive",
      });
      fetchData();
    }
  };

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="relative bg-card"
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="pulse-subtle absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent className="flex w-full flex-col p-0 sm:max-w-md [&>button:last-child]:hidden">
          <SheetHeader className="border-b border-border px-4 py-4">
            <div className="flex items-center justify-between gap-2">
              <SheetTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Notifications
                {unreadCount > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {unreadCount} new
                  </Badge>
                )}
              </SheetTitle>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1 text-xs text-primary"
                    onClick={markAllRead}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark all read
                  </Button>
                )}
                {hasRead && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1 text-xs text-muted-foreground hover:text-foreground"
                    onClick={handleClearRead}
                  >
                    Clear Read
                  </Button>
                )}
                <SheetClose asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    aria-label="Close notifications"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </SheetClose>
              </div>
            </div>
          </SheetHeader>

          <ScrollableModuleContainer size="flex" mobileNatural={false} className="flex-1 max-h-[calc(100vh-80px)]">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <BellOff className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="font-medium text-foreground">You&apos;re all caught up</p>
                <p className="text-sm text-muted-foreground">
                  New updates will appear here.
                </p>
              </div>
            ) : (
              <ul className="stagger-children divide-y divide-border/40">
                {notifications.map((n) => {
                  const config = safeLookup(TYPE_CONFIG, n.type, {
                    label: n.type ?? "Unknown",
                    icon: Bell,
                    className: "bg-muted text-muted-foreground",
                  });
                  const Icon = config.icon;
                  const isDismissing = dismissingIds.has(n.id);
                  return (
                    <li 
                      key={n.id} 
                      className={cn(
                        "group relative flex items-center justify-between transition-all duration-300 ease-in-out overflow-hidden border-b border-border/40",
                        isDismissing ? "opacity-0 max-h-0 py-0 border-b-0" : "opacity-100 max-h-[150px] py-0"
                      )}
                    >
                      <Link
                        href={n.href}
                        onClick={() => {
                          markRead(n.id);
                          setOpen(false);
                        }}
                        className={cn(
                          "flex flex-1 gap-3 pl-4 pr-12 py-3 min-w-0 transition-colors hover:bg-muted/40",
                          !n.read && "bg-primary/[0.02]"
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                            config.className
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p
                              className={cn(
                                "truncate text-sm text-foreground",
                                !n.read ? "font-bold text-foreground" : "font-medium text-muted-foreground"
                              )}
                            >
                              {n.title}
                            </p>
                            {!n.read && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-primary animate-pulse" />
                            )}
                          </div>
                          <p className={cn(
                            "mt-0.5 line-clamp-2 text-xs",
                            !n.read ? "text-muted-foreground" : "text-muted-foreground/75"
                          )}>
                            {n.description}
                          </p>
                          <p className="mt-1 text-[10px] text-muted-foreground/60">
                            {n.time}
                          </p>
                        </div>
                      </Link>
                      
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
                            {!n.read && (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  markRead(n.id);
                                }}
                              >
                                <CheckCircle2 className="mr-2 h-4 w-4 text-primary" />
                                Mark Read
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="text-destructive focus:text-destructive"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDismissingId(n.id);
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
                    </li>
                  );
                })}
              </ul>
            )}
          </ScrollableModuleContainer>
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
