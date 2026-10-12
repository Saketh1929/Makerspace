"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  Filter,
  Calendar,
  MapPin,
  Users,
  ChevronRight,
  CalendarCheck,
  CalendarPlus,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useEvents } from "@/components/events/events-context";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import {
  EVENT_CATEGORY_COLORS,
  EVENT_CATEGORY_LABELS,
  type EventCategory,
} from "@/components/events/event-types";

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
  return `${dateFmt.format(s)} · ${timeFmt.format(s)} – ${timeFmt.format(e)}`;
}

export function UserEventsModule() {
  const { events, isRegistered, getAvailableSeats, getRegisteredEvents, getRegisteredCount } = useEvents();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | "all">("all");
  const [activeTab, setActiveTab] = useState(tabParam === "registered" ? "registered" : "browse");

  useEffect(() => {
    const currentTab = searchParams.get("tab");
    if (currentTab === "registered") {
      setActiveTab("registered");
    } else if (currentTab === "browse") {
      setActiveTab("browse");
    }
  }, [searchParams]);

  const now = Date.now();

  // Upcoming events that can be registered for
  const browseableEvents = useMemo(() => {
    return events
      .filter((event) => {
        const isUpcoming =
          (event.status === "scheduled" || event.status === "in-progress") &&
          new Date(event.endDate).getTime() >= now;
        const matchesSearch =
          searchQuery === "" ||
          event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          event.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
          event.organizer.name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory =
          categoryFilter === "all" || event.category === categoryFilter;
        return isUpcoming && matchesSearch && matchesCategory;
      })
      .sort(
        (a, b) =>
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
      );
  }, [events, searchQuery, categoryFilter, now]);

  const myRegisteredEvents = getRegisteredEvents();

  const upcomingRegistered = myRegisteredEvents.filter(
    (e) => new Date(e.endDate).getTime() >= now
  );
  const pastRegistered = myRegisteredEvents.filter(
    (e) => new Date(e.endDate).getTime() < now
  );

  return (
    <div className="flex flex-col gap-6 flex-1 min-h-0 overflow-y-auto pr-1 pb-4">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Events
          </h1>
          <p className="mt-1 text-muted-foreground">
            Browse and register for upcoming workshops, classes, and meetups.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <CalendarCheck className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {upcomingRegistered.length}
              </p>
              <p className="text-sm text-muted-foreground">My Upcoming Events</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
              <CheckCircle2 className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {pastRegistered.length}
              </p>
              <p className="text-sm text-muted-foreground">Events Attended</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-chart-5/10">
              <CalendarPlus className="h-6 w-6 text-chart-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {browseableEvents.length}
              </p>
              <p className="text-sm text-muted-foreground">Available to Join</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col gap-4">
        <TabsList>
          <TabsTrigger value="browse" className="gap-2">
            <Search className="h-4 w-4" />
            Browse Events
          </TabsTrigger>
          <TabsTrigger value="registered" className="gap-2">
            <CalendarCheck className="h-4 w-4" />
            My Registrations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="browse" className="mt-0">
          <Card className="w-full border-border/50">
            <CardHeader>
              <CardTitle>Upcoming Events</CardTitle>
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
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
                <div className="pr-1 pb-1">
                  {browseableEvents.length === 0 ? (
                    <div className="flex h-32 items-center justify-center text-muted-foreground">
                      No events found matching your criteria.
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {browseableEvents.map((event) => {
                        const registered = isRegistered(event.id);
                        const seats = getAvailableSeats(event);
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
                                      EVENT_CATEGORY_COLORS[event.category]
                                    )}
                                  >
                                    {EVENT_CATEGORY_LABELS[event.category]}
                                  </Badge>
                                  {registered ? (
                                    <Badge
                                      variant="outline"
                                      className="bg-success/10 text-success border-success/20 text-xs"
                                    >
                                      Registered
                                    </Badge>
                                  ) : seats > 0 ? (
                                    <Badge
                                      variant="outline"
                                      className="bg-primary/10 text-primary border-primary/20 text-xs"
                                    >
                                      {seats} seats left
                                    </Badge>
                                  ) : (
                                    <Badge
                                      variant="outline"
                                      className="bg-destructive/10 text-destructive border-destructive/20 text-xs"
                                    >
                                      Full
                                    </Badge>
                                  )}
                                </div>

                                <div>
                                  <h3 className="font-semibold leading-tight text-foreground text-pretty">
                                    {event.title}
                                  </h3>
                                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                                    {event.description}
                                  </p>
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
                                  <p className="flex items-center gap-2">
                                    <Users className="h-3.5 w-3.5 shrink-0" />
                                    {getRegisteredCount(event)}/{event.maxAttendees} attendees
                                  </p>
                                </div>

                                <div className="flex items-center gap-1 pt-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                                  {registered ? "View details" : "Register now"}
                                  <ChevronRight className="h-4 w-4" />
                                </div>
                              </CardContent>
                            </Card>
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  <p className="mt-4 text-sm text-muted-foreground">
                    Showing {browseableEvents.length} upcoming events
                  </p>
                </div>
              </ScrollableModuleContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="registered" className="mt-0">
          <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
            <div className="space-y-4 pr-1">
            {/* Upcoming Registrations */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Upcoming
                </CardTitle>
              </CardHeader>
              <CardContent>
                {upcomingRegistered.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border/60 px-4 py-8 text-center">
                    <p className="text-sm text-muted-foreground">
                      You haven&apos;t registered for any upcoming events.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-2"
                      onClick={() => setActiveTab("browse")}
                    >
                      <CalendarPlus className="h-4 w-4" />
                      Browse Events
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {upcomingRegistered.map((event) => (
                      <Link
                        key={event.id}
                        href={`/events/${event.id}`}
                        className="flex items-center justify-between rounded-lg border border-border/50 px-4 py-3 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                            <Calendar className="h-5 w-5 text-primary" />
                          </span>
                          <div>
                            <p className="font-medium text-foreground">
                              {event.title}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatDateRange(event.startDate, event.endDate)} · {event.location}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn("text-xs", EVENT_CATEGORY_COLORS[event.category])}
                        >
                          {EVENT_CATEGORY_LABELS[event.category]}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Past Events */}
            {pastRegistered.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-success" />
                    Past Events
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {pastRegistered.map((event) => (
                      <Link
                        key={event.id}
                        href={`/events/${event.id}`}
                        className="flex items-center justify-between rounded-lg border border-border/50 px-4 py-3 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                            <Calendar className="h-5 w-5 text-muted-foreground" />
                          </span>
                          <div>
                            <p className="font-medium text-foreground">
                              {event.title}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatDateRange(event.startDate, event.endDate)} · {event.location}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs bg-muted">
                          Attended
                        </Badge>
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
            </div>
          </ScrollableModuleContainer>
        </TabsContent>
      </Tabs>
    </div>
  );
}
