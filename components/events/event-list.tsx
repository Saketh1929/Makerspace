"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Filter,
  Plus,
  Calendar,
  MapPin,
  Users,
  Boxes,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { safeLabel } from "@/lib/status-utils";
import { useEvents } from "./events-context";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import {
  EVENT_CATEGORY_COLORS,
  EVENT_CATEGORY_LABELS,
  EVENT_STATUS_COLORS,
  EVENT_STATUS_LABELS,
  type EventCategory,
  type EventStatus,
} from "./event-types";

function formatDateRange(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const dateFmt = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  });
  const timeFmt = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  if (s.toDateString() === e.toDateString()) {
    return `${dateFmt.format(s)} · ${timeFmt.format(s)} – ${timeFmt.format(e)}`;
  } else {
    return `${dateFmt.format(s)} · ${timeFmt.format(s)} – ${dateFmt.format(e)} · ${timeFmt.format(e)}`;
  }
}

export function EventList() {
  const { events, getRegisteredCount } = useEvents();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<EventStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | "all">(
    "all"
  );

  const isAdmin = user?.role === "admin" || user?.role === "super-admin";

  const filtered = useMemo(() => {
    return events
      .filter((event) => {
        const matchesSearch =
          searchQuery === "" ||
          event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          event.eventNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          event.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
          event.organizer.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus =
          statusFilter === "all" || event.status === statusFilter;
        const matchesCategory =
          categoryFilter === "all" || event.category === categoryFilter;
        return matchesSearch && matchesStatus && matchesCategory;
      })
      .sort(
        (a, b) =>
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
      );
  }, [events, searchQuery, statusFilter, categoryFilter]);

  return (
    <div className="flex-grow flex flex-col min-h-0 overflow-hidden space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Events
          </h1>
          <p className="mt-1 text-muted-foreground">
            {isAdmin
              ? "Plan workshops and classes, and allocate makerspace resources."
              : "Browse and register for upcoming workshops, classes, and meetups."}
          </p>
        </div>
        {isAdmin && (
          <Button asChild className="w-fit gap-2">
            <Link href="/events/create">
              <Plus className="h-4 w-4" />
              Create Event
            </Link>
          </Button>
        )}
      </div>

      <Card className="flex-grow flex flex-col min-h-0 overflow-hidden">
        <CardHeader>
          <CardTitle>All Events</CardTitle>
          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search events, locations, organizers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select
                value={categoryFilter}
                onValueChange={(v) =>
                  setCategoryFilter(v as EventCategory | "all")
                }
              >
                <SelectTrigger className="w-[160px]">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {Object.entries(EVENT_CATEGORY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as EventStatus | "all")}
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(EVENT_STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-grow flex flex-col min-h-0 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-muted-foreground">
              No events created
            </div>
          ) : (
            <ScrollableModuleContainer size="flex" mobileNatural={false} className="p-1">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((event) => {
                  const totalUnits = event.allocations.reduce(
                    (sum, a) => sum + a.quantity,
                    0
                  );
                  return (
                    <Link
                      key={event.id}
                      href={`/events/${event.id}`}
                      className="group block"
                    >
                      <Card className="h-full border-border/60 transition-all hover:border-border hover:shadow-md">
                        <CardContent className="flex h-full flex-col gap-3 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs",
                                safeLabel(EVENT_CATEGORY_COLORS, event.category, "border-border text-muted-foreground")
                              )}
                            >
                              {safeLabel(EVENT_CATEGORY_LABELS, event.category)}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs",
                                safeLabel(EVENT_STATUS_COLORS, event.status, "bg-muted text-muted-foreground")
                              )}
                            >
                              {safeLabel(EVENT_STATUS_LABELS, event.status)}
                            </Badge>
                          </div>

                          <div>
                            {isAdmin && (
                              <p className="font-mono text-xs text-muted-foreground">
                                {event.eventNumber}
                              </p>
                            )}
                            <h3 className="mt-0.5 font-semibold leading-tight text-foreground text-pretty">
                              {event.title}
                            </h3>
                          </div>

                          <div className="mt-auto space-y-1.5 text-sm text-muted-foreground">
                            <p className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 shrink-0" />
                              {formatDateRange(event.startDate, event.endDate)}
                            </p>
                            <p className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              {event.location}
                            </p>
                            <div className="flex items-center justify-between pt-1">
                              <span className="flex items-center gap-2">
                                <Users className="h-3.5 w-3.5 shrink-0" />
                                {getRegisteredCount(event)}/{event.maxAttendees}
                              </span>
                              {isAdmin && (
                                <span className="flex items-center gap-2">
                                  <Boxes className="h-3.5 w-3.5 shrink-0" />
                                  {event.allocations.length} resources
                                  {totalUnits > 0 ? ` (${totalUnits})` : ""}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 pt-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                            {isAdmin ? "Manage event" : "View details"}
                            <ChevronRight className="h-4 w-4" />
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </ScrollableModuleContainer>
          )}

          <p className="mt-4 text-sm text-muted-foreground">
            Showing {filtered.length} of {events.length} events
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
