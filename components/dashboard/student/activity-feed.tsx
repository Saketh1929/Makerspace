"use client";

import { useMemo } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  CalendarCheck,
  CalendarX,
  Package,
  History,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { safeLookup } from "@/lib/status-utils";
import type { Request } from "@/components/requests/request-types";
import type { MakerEvent } from "@/components/events/event-types";
import type { RegistrationActivity } from "@/components/events/events-context";

interface ActivityEntry {
  id: string;
  kind: ActivityKind;
  title: string;
  detail: string;
  date: number;
}

interface ActivityFeedProps {
  requests: Request[];
  registeredEvents: MakerEvent[];
  registrationActivities?: RegistrationActivity[];
}

type ActivityKind = "approved" | "rejected" | "submitted" | "event" | "resource" | "cancelled";

const KIND_CONFIG: Record<
  ActivityKind,
  { icon: typeof Clock; className: string; ring: string; label?: string }
> = {
  approved: {
    icon: CheckCircle2,
    className: "bg-success/10 text-success",
    ring: "ring-success/20",
  },
  rejected: {
    icon: XCircle,
    className: "bg-destructive/10 text-destructive",
    ring: "ring-destructive/20",
  },
  submitted: {
    icon: FileText,
    className: "bg-primary/10 text-primary",
    ring: "ring-primary/20",
  },
  event: {
    icon: CalendarCheck,
    className: "bg-chart-5/10 text-chart-5",
    ring: "ring-chart-5/20",
  },
  cancelled: {
    icon: CalendarX,
    className: "bg-destructive/10 text-destructive",
    ring: "ring-destructive/20",
  },
  resource: {
    icon: Package,
    className: "bg-warning/10 text-warning",
    ring: "ring-warning/20",
  },
};

function relativeTime(timestamp: number) {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function ActivityFeed({ requests, registeredEvents, registrationActivities = [] }: ActivityFeedProps) {
  const entries = useMemo<ActivityEntry[]>(() => {
    const items: ActivityEntry[] = [];

    for (const req of requests) {
      const created = new Date(req.createdDate).getTime();
      if (req.status === "approved" || req.status === "completed") {
        items.push({
          id: `${req.id}-status`,
          kind: "approved",
          title: `${req.title} approved`,
          detail: req.requestNumber,
          date: created + 3600000,
        });
      } else if (req.status === "rejected") {
        items.push({
          id: `${req.id}-status`,
          kind: "rejected",
          title: `${req.title} was declined`,
          detail: req.requestNumber,
          date: created + 3600000,
        });
      }
      items.push({
        id: `${req.id}-created`,
        kind: "submitted",
        title: `You requested ${req.title}`,
        detail: req.requestNumber,
        date: created,
      });
    }

    // Add registration activities from shared state
    for (const activity of registrationActivities) {
      items.push({
        id: activity.id,
        kind: activity.action === "registered" ? "event" : "cancelled",
        title: activity.action === "registered" 
          ? `Registered for ${activity.eventTitle}` 
          : `Cancelled registration for ${activity.eventTitle}`,
        detail: activity.eventTitle,
        date: activity.timestamp.getTime(),
      });
    }

    // Only add registered events if no registration activities for them
    const activityEventIds = new Set(registrationActivities.map(a => a.eventId));
    for (const event of registeredEvents) {
      if (!activityEventIds.has(event.id)) {
        items.push({
          id: `${event.id}-reg`,
          kind: "event",
          title: `Registered for ${event.title}`,
          detail: event.location,
          date: new Date(event.startDate).getTime() - 86400000 * 2,
        });
      }
    }

    return items.sort((a, b) => b.date - a.date).slice(0, 7);
  }, [requests, registeredEvents, registrationActivities]);

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <History className="h-5 w-5 text-muted-foreground" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollableModuleContainer size="dashboard">
          {entries.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <History />
                </EmptyMedia>
                <EmptyTitle>No activity yet</EmptyTitle>
                <EmptyDescription>
                  Your requests, registrations, and resource updates will show up
                  here as you get started.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent />
            </Empty>
          ) : (
            <ol className="stagger-children relative space-y-1 pr-1">
              {entries.map((entry, index) => {
                const config = safeLookup(KIND_CONFIG, entry.kind, {
                  label: entry.kind ?? "Unknown",
                  icon: History,
                  className: "bg-muted text-muted-foreground",
                  ring: "ring-border",
                });
                const Icon = config.icon;
                const isLast = index === entries.length - 1;
                return (
                  <li key={entry.id} className="relative flex gap-3 pb-1">
                    {!isLast && (
                      <span
                        aria-hidden
                        className="absolute left-[18px] top-10 bottom-0 w-px bg-border"
                      />
                    )}
                    <span
                      className={cn(
                        "z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-4 ring-background",
                        config.className
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1 rounded-lg px-2 py-1.5 transition-colors hover:bg-muted/40">
                      <p className="text-sm font-medium text-foreground text-pretty">
                        {entry.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-mono">{entry.detail}</span>
                        <span aria-hidden>·</span>
                        <span>{relativeTime(entry.date)}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </ScrollableModuleContainer>
      </CardContent>
    </Card>
  );
}
