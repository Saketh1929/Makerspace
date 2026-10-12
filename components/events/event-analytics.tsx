"use client";

import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, Users, Armchair, Boxes, Percent } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEvents } from "./events-context";
import {
  RESOURCE_TYPE_COLORS,
  RESOURCE_TYPE_LABELS,
  type EventRegistrant,
  type MakerEvent,
} from "./event-types";

interface EventAnalyticsProps {
  event: MakerEvent;
  registrants: EventRegistrant[];
}

function Stat({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: typeof Users;
  label: string;
  value: string;
  tone?: "default" | "warning" | "success";
}) {
  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p
        className={cn(
          "mt-1 text-2xl font-bold",
          tone === "warning" && "text-destructive",
          tone === "success" && "text-success",
          tone === "default" && "text-foreground"
        )}
      >
        {value}
      </p>
    </div>
  );
}

export function EventAnalytics({ event, registrants }: EventAnalyticsProps) {
  const { getResource } = useEvents();

  const confirmed = registrants.filter((r) => r.status === "confirmed").length;
  const waitlisted = registrants.length - confirmed;
  const fillPct = event.maxAttendees
    ? Math.round((confirmed / event.maxAttendees) * 100)
    : 0;
  const seatsRemaining = Math.max(0, event.maxAttendees - confirmed);

  // Registrations grouped by department for a quick breakdown.
  const byDepartment = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of registrants) {
      map.set(r.department, (map.get(r.department) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [registrants]);

  const totalUnits = event.allocations.reduce((s, a) => s + a.quantity, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="h-5 w-5 text-muted-foreground" />
          Event Analytics
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat icon={Users} label="Confirmed" value={String(confirmed)} />
          <Stat
            icon={Armchair}
            label="Seats Left"
            value={String(seatsRemaining)}
            tone={seatsRemaining === 0 ? "warning" : "default"}
          />
          <Stat
            icon={Percent}
            label="Fill Rate"
            value={`${fillPct}%`}
            tone={fillPct >= 90 ? "success" : "default"}
          />
          <Stat
            icon={Boxes}
            label="Resource Units"
            value={String(totalUnits)}
          />
        </div>

        {/* Capacity bar */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-medium text-foreground">Capacity used</span>
            <span className="text-muted-foreground">
              {confirmed}/{event.maxAttendees}
              {waitlisted > 0 ? ` · ${waitlisted} waitlisted` : ""}
            </span>
          </div>
          <Progress
            value={Math.min(100, fillPct)}
            indicatorClassName={fillPct >= 90 ? "bg-success" : "bg-primary"}
          />
        </div>

        {/* Department breakdown */}
        {byDepartment.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">
              Registrations by department
            </p>
            <div className="space-y-2">
              {byDepartment.map(([dept, count]) => {
                const pct = registrants.length
                  ? Math.round((count / registrants.length) * 100)
                  : 0;
                return (
                  <div key={dept} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 truncate text-xs text-muted-foreground">
                      {dept}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right text-xs font-medium text-foreground">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Resource utilization */}
        {event.allocations.length > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">
              Resource utilization
            </p>
            <div className="flex flex-wrap gap-2">
              {event.allocations.map((alloc) => {
                const resource = getResource(alloc.resourceId);
                if (!resource) return null;
                return (
                  <span
                    key={alloc.resourceId}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs",
                      RESOURCE_TYPE_COLORS[resource.type]
                    )}
                  >
                    {RESOURCE_TYPE_LABELS[resource.type]}: {resource.name}
                    <span className="font-semibold">×{alloc.quantity}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
