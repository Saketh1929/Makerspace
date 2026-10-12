"use client";

import { useState } from "react";
import {
  ArrowUpDown,
  Activity,
  User,
  Wrench,
  AlertTriangle,
  Users,
  RefreshCw,
  FileText,
  MessageSquare,
  CheckCircle,
  Clock,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ActivityTimelineEntry, SortOrder } from "../inventory-types";
import { cn, formatCurrency } from "@/lib/utils";
import { safeLookup } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

interface ActivityTimelineTabProps {
  data: ActivityTimelineEntry[];
}

const typeConfig: Record<
  string,
  { icon: React.ElementType; className: string; bgClassName: string; label?: string }
> = {
  usage: {
    icon: User,
    className: "text-primary",
    bgClassName: "bg-primary/10 border-primary/30",
  },
  maintenance: {
    icon: Wrench,
    className: "text-warning",
    bgClassName: "bg-warning/10 border-warning/30",
  },
  damage: {
    icon: AlertTriangle,
    className: "text-destructive",
    bgClassName: "bg-destructive/10 border-destructive/30",
  },
  assignment: {
    icon: Users,
    className: "text-success",
    bgClassName: "bg-success/10 border-success/30",
  },
  "status-change": {
    icon: RefreshCw,
    className: "text-chart-5",
    bgClassName: "bg-chart-5/10 border-chart-5/30",
  },
  document: {
    icon: FileText,
    className: "text-muted-foreground",
    bgClassName: "bg-muted border-muted-foreground/20",
  },
  note: {
    icon: MessageSquare,
    className: "text-muted-foreground",
    bgClassName: "bg-muted border-muted-foreground/20",
  },
};

export function ActivityTimelineTab({ data }: ActivityTimelineTabProps) {
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const sortedData = [...data].sort((a, b) => {
    if (sortOrder === "newest") {
      return b.timestamp.getTime() - a.timestamp.getTime();
    }
    return a.timestamp.getTime() - b.timestamp.getTime();
  });

  // Group by date
  const groupedData = sortedData.reduce(
    (acc, entry) => {
      const dateKey = entry.timestamp.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }
      acc[dateKey].push(entry);
      return acc;
    },
    {} as Record<string, ActivityTimelineEntry[]>
  );

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          Activity Timeline ({data.length} events)
        </h3>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSortOrder(sortOrder === "newest" ? "oldest" : "newest")}
          className="gap-2"
        >
          <ArrowUpDown className="h-4 w-4" />
          {sortOrder === "newest" ? "Newest First" : "Oldest First"}
        </Button>
      </div>

      {/* Timeline */}
      <ScrollableModuleContainer size="flex" mobileNatural={false}>
        <div className="space-y-8 pr-1 pb-1">
          {Object.entries(groupedData).map(([date, entries]) => (
            <div key={date}>
              <div className="sticky top-0 z-10 mb-4 flex items-center gap-3 bg-card py-2">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs font-medium text-muted-foreground">{date}</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <div className="relative space-y-0">
                {/* Vertical line */}
                <div className="absolute left-5 top-0 bottom-0 w-px bg-border" />

                {entries.map((entry, idx) => {
                  const config = safeLookup(typeConfig, entry.type, {
                    label: entry.type ?? "Unknown",
                    icon: Info,
                    className: "text-muted-foreground",
                    bgClassName: "border-border",
                  });
                  const Icon = config.icon;

                  return (
                    <div key={entry.id} className="relative flex gap-4 pb-6 last:pb-0">
                      {/* Icon */}
                      <div
                        className={cn(
                          "relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 bg-card",
                          config.bgClassName
                        )}
                      >
                        <Icon className={cn("h-4 w-4", config.className)} />
                      </div>

                      {/* Content */}
                      <div className="min-w-0 flex-1 overflow-hidden pt-1">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <h4 className="break-words font-medium text-foreground">{entry.title}</h4>
                            <p className="mt-0.5 break-words text-sm text-muted-foreground">
                              {entry.description}
                            </p>
                          </div>
                          <time className="shrink-0 text-xs text-muted-foreground">
                            {entry.timestamp.toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </time>
                        </div>

                        {entry.user && (
                          <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                            <User className="h-3 w-3" />
                            {entry.user}
                          </div>
                        )}

                        {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {Object.entries(entry.metadata).map(([key, value]) => (
                              <span
                                key={key}
                                className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
                              >
                                {key}: {typeof value === "number" && key === "cost" ? formatCurrency(value) : value}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollableModuleContainer>

      {data.length === 0 && (
        <div className="flex h-32 flex-col items-center justify-center text-muted-foreground">
          <Activity className="mb-2 h-8 w-8" />
          <p className="text-sm">No activity recorded</p>
        </div>
      )}
    </div>
  );
}
