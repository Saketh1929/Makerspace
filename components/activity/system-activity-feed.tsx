"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ElementType } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Package,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Wrench,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { cn } from "@/lib/utils";

interface SystemActivity {
  id: string;
  entityType: string;
  entityId: string;
  entityName: string;
  action: string;
  performedBy?: string | null;
  performedByName: string;
  createdAt?: string;
  description: string;
  metadata?: Record<string, unknown>;
}

interface ActivityFeedResponse {
  records: SystemActivity[];
  nextCursor: string | null;
  hasMore: boolean;
}

interface SystemActivityFeedProps {
  title?: string;
  limit?: number;
  className?: string;
  compact?: boolean;
}

const actionConfig: Record<string, { icon: ElementType; className: string }> = {
  created: { icon: ClipboardList, className: "bg-primary/10 text-primary" },
  submitted: { icon: RotateCcw, className: "bg-warning/10 text-warning" },
  approved: { icon: CheckCircle2, className: "bg-success/10 text-success" },
  rejected: { icon: XCircle, className: "bg-destructive/10 text-destructive" },
  assigned: { icon: Package, className: "bg-primary/10 text-primary" },
  returned: { icon: RotateCcw, className: "bg-success/10 text-success" },
  updated: { icon: Wrench, className: "bg-chart-5/10 text-chart-5" },
  deleted: { icon: Trash2, className: "bg-destructive/10 text-destructive" },
  "low-stock": { icon: AlertTriangle, className: "bg-warning/10 text-warning" },
};

function formatTime(value?: string) {
  if (!value) return "";

  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function getInitials(name: string | null | undefined) {
  if (!name || name === "System") return "S";
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function SystemActivityFeed({
  title = "Recent System Activity",
  limit = 20,
  className,
  compact = false,
}: SystemActivityFeedProps) {
  const [records, setRecords] = useState<SystemActivity[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const fetchRecords = useCallback(
    async (cursor?: string | null) => {
      const params = new URLSearchParams({ limit: String(limit) });
      if (cursor) params.set("cursor", cursor);

      const res = await fetch(`/api/activity-feed?${params.toString()}`);
      const data = (await res.json()) as ActivityFeedResponse & { error?: string };

      if (!res.ok || data?.error) {
        throw new Error(data?.error || "Failed to load activity.");
      }

      setRecords((prev) => (cursor ? [...prev, ...data.records] : data.records));
      setNextCursor(data.nextCursor);
      setHasMore(data.hasMore);
    },
    [limit]
  );

  useEffect(() => {
    let mounted = true;

    setIsLoading(true);
    setError(null);
    fetchRecords()
      .catch((err: any) => {
        if (mounted) setError(err.message || "Failed to load activity.");
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [fetchRecords]);

  const loadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      await fetchRecords(nextCursor);
    } catch (err: any) {
      setError(err.message || "Failed to load more activity.");
    } finally {
      setIsLoadingMore(false);
    }
  }, [fetchRecords, hasMore, isLoadingMore, nextCursor]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        loadMore();
      }
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadMore]);

  const content = useMemo(() => {
    if (isLoading) {
      return (
        <div className="space-y-3">
          {Array.from({ length: compact ? 4 : 6 }).map((_, index) => (
            <div key={index} className="flex items-start gap-3 rounded-xl px-2 py-3">
              <div className="h-9 w-9 animate-pulse rounded-xl bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (error) {
      return <div className="py-8 text-center text-sm text-destructive">{error}</div>;
    }

    if (records.length === 0) {
      return <div className="py-8 text-center text-sm text-muted-foreground">No activity available</div>;
    }

    return (
      <div className="space-y-1">
        {records.map((activity, index) => {
          const config = actionConfig[activity.action] ?? {
            icon: ShieldCheck,
            className: "bg-muted text-muted-foreground",
          };
          const Icon = config.icon;

          return (
            <div
              key={activity.id}
              className={cn(
                "group flex items-start gap-3 rounded-xl px-3 py-3 -mx-3 transition-colors hover:bg-muted/40",
                index !== records.length - 1 && "border-b border-border/40"
              )}
            >
              <div className={cn("rounded-xl p-2.5", config.className)}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold leading-snug text-foreground">
                    {activity.description}
                  </p>
                  <span className="shrink-0 whitespace-nowrap text-xs font-medium text-muted-foreground">
                    {formatTime(activity.createdAt)}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {activity.entityType} / {activity.entityName}
                </p>
                <div className="flex items-center gap-2">
                  <Avatar className="h-5 w-5 ring-2 ring-background">
                    <AvatarFallback className="text-[10px] font-medium">
                      {getInitials(activity.performedByName)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate text-xs font-medium text-muted-foreground">
                    {activity.performedByName}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={sentinelRef} />
        {hasMore && (
          <div className="pt-3 text-center">
            <Button variant="ghost" size="sm" onClick={loadMore} disabled={isLoadingMore}>
              {isLoadingMore ? "Loading..." : "Load more"}
            </Button>
          </div>
        )}
      </div>
    );
  }, [compact, error, hasMore, isLoading, isLoadingMore, loadMore, records]);

  return (
    <Card className={cn("flex h-full min-h-0 flex-col border-border/50 bg-card", className)}>
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold tracking-tight text-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col">
        <ScrollableModuleContainer size="flex" mobileNatural={false}>
          {content}
        </ScrollableModuleContainer>
      </CardContent>
    </Card>
  );
}
