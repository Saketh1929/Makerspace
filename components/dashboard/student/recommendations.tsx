"use client";

import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  Cpu,
  Printer,
  Wrench,
  Box,
  CalendarPlus,
  MapPin,
  Users,
  CompassIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { EVENT_CATEGORY_LABELS, type MakerEvent } from "@/components/events/event-types";
import { cn } from "@/lib/utils";

interface RecommendationsProps {
  events: MakerEvent[];
  getAvailableSeats: (event: MakerEvent) => number;
}

const RECOMMENDED_RESOURCES: {
  name: string;
  reason: string;
  icon: typeof Cpu;
  className: string;
  available: number;
}[] = [
  {
    name: "Raspberry Pi 5 Kit",
    reason: "Pairs with your Arduino projects",
    icon: Cpu,
    className: "bg-primary/10 text-primary",
    available: 8,
  },
  {
    name: "Prusa MK4 3D Printer",
    reason: "Popular in Robotics Lab",
    icon: Printer,
    className: "bg-chart-5/10 text-chart-5",
    available: 4,
  },
  {
    name: "Precision Soldering Kit",
    reason: "Great for your electronics build",
    icon: Wrench,
    className: "bg-warning/10 text-warning",
    available: 12,
  },
  {
    name: "Filament Sample Pack",
    reason: "Trending with makers this week",
    icon: Box,
    className: "bg-success/10 text-success",
    available: 20,
  },
];

function formatEventDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function Recommendations({
  events,
  getAvailableSeats,
}: RecommendationsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Resource recommendations */}
      <Card className="border-border/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="h-5 w-5 text-primary" />
            Recommended for You
          </CardTitle>
          <Button asChild variant="ghost" size="sm" className="gap-1">
            <Link href="/user/resources">
              Browse all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="stagger-children space-y-2">
          {RECOMMENDED_RESOURCES.map((res) => (
            <Link
              key={res.name}
              href="/user/resources"
              className="group flex items-center justify-between rounded-lg border border-border/50 px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-border/80 hover:bg-muted/40 hover:shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110",
                    res.className
                  )}
                >
                  <res.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {res.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <Sparkles className="h-3 w-3 text-chart-5" />
                    {res.reason}
                  </p>
                </div>
              </div>
              <Badge
                variant="outline"
                className="shrink-0 bg-success/10 text-success border-success/20"
              >
                {res.available} available
              </Badge>
            </Link>
          ))}
        </CardContent>
      </Card>

      {/* Event recommendations */}
      <Card className="border-border/50">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <CompassIcon className="h-5 w-5 text-chart-5" />
            Events You Might Like
          </CardTitle>
          <Button asChild variant="ghost" size="sm" className="gap-1">
            <Link href="/user/events">
              View all
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="stagger-children space-y-2">
          {events.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <CalendarPlus />
                </EmptyMedia>
                <EmptyTitle>No new events to suggest</EmptyTitle>
                <EmptyDescription>
                  You&apos;re registered for everything coming up. Check back
                  soon for fresh workshops.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            events.map((event) => {
              const seats = getAvailableSeats(event);
              return (
                <Link
                  key={event.id}
                  href={`/events/${event.id}`}
                  className="group block rounded-lg border border-border/50 px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-border/80 hover:bg-muted/40 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-foreground text-pretty">
                      {event.title}
                    </p>
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {EVENT_CATEGORY_LABELS[event.category]}
                    </Badge>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <CalendarPlus className="h-3.5 w-3.5" />
                      {formatEventDate(event.startDate)}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {event.location}
                    </span>
                    <span
                      className={cn(
                        "flex items-center gap-1 font-medium",
                        seats <= 3 ? "text-warning" : "text-success"
                      )}
                    >
                      <Users className="h-3.5 w-3.5" />
                      {seats > 0 ? `${seats} seats left` : "Full"}
                    </span>
                  </div>
                </Link>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
