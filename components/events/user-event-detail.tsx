"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  CheckCircle2,
  Ticket,
  UserPlus,
  UserX,
  Armchair,
  CalendarClock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { toast } from "@/hooks/use-toast";
import {
  EVENT_CATEGORY_COLORS,
  EVENT_CATEGORY_LABELS,
  EVENT_STATUS_COLORS,
  EVENT_STATUS_LABELS,
} from "./event-types";
import { safeLabel } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

function formatFullDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function getInitials(name: string | null | undefined) {
  if (!name) return "U";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export function UserEventDetail({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  
  const [data, setData] = useState<{
    event: any;
    registrations: any[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadEventDetails = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}`);
      if (!res.ok) {
        if (res.status === 404) {
          setData(null);
        }
        return;
      }
      const payload = await res.json();
      if (payload.success) {
        setData({
          event: payload.event,
          registrations: payload.registrations,
        });
      }
    } catch (err) {
      console.error("Failed to load event details:", err);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadEventDetails();
  }, [loadEventDetails]);

  const isRegistered = useMemo(() => {
    return data?.event?.isRegistered ?? false;
  }, [data]);

  const registeredCount = useMemo(() => {
    if (!data) return 0;
    return data.registrations.length;
  }, [data]);

  const availableSeats = useMemo(() => {
    if (!data) return 0;
    return Math.max(0, data.event.maxAttendees - registeredCount);
  }, [data, registeredCount]);

  const handleRegister = async () => {
    if (!user || !data) return;

    if (availableSeats <= 0) {
      toast({
        title: "Registration Failed",
        description: "Event capacity reached",
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "register",
          userId: user.id,
          userName: user.name,
          email: user.email,
          department: user.department,
        }),
      });

      const result = await res.json();
      if (!result.success) {
        toast({
          title: "Registration Failed",
          description: result.error || "Could not register for this event.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Registration Confirmed",
        description: `You are now registered for "${data.event.title}".`,
      });

      loadEventDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCancelRegistration = async () => {
    if (!user || !data) return;

    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel",
          userId: user.id,
          userName: user.name,
        }),
      });

      const result = await res.json();
      if (!result.success) {
        toast({
          title: "Cancellation Failed",
          description: result.error || "Could not cancel registration.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Registration Cancelled",
        description: `Your registration for "${data.event.title}" has been cancelled.`,
      });

      loadEventDetails();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-2 text-sm text-muted-foreground">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  const { event } = data;
  const seatsPct = event.maxAttendees
    ? Math.round((registeredCount / event.maxAttendees) * 100)
    : 0;
  const isOpen = event.status === "scheduled" || event.status === "in-progress";
  const canRegister = isOpen && (availableSeats > 0 || isRegistered);

  return (
    <ScrollableModuleContainer size="flex" mobileNatural={false} className="pr-1">
      <div className="space-y-6 fade-in">
      <Button asChild variant="ghost" size="sm" className="gap-2">
        <Link href="/user/events">
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn("text-xs", safeLabel(EVENT_CATEGORY_COLORS, event.category, "border-border text-muted-foreground"))}
                >
                  {safeLabel(EVENT_CATEGORY_LABELS, event.category)}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn("text-xs", safeLabel(EVENT_STATUS_COLORS, event.status, "bg-muted text-muted-foreground"))}
                >
                  {safeLabel(EVENT_STATUS_LABELS, event.status)}
                </Badge>
              </div>
              <CardTitle className="mt-2 text-2xl text-balance">
                {event.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="leading-relaxed text-muted-foreground">
                {event.description}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">What to know</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="font-medium">
                    {new Date(event.startDate).toDateString() === new Date(event.endDate).toDateString()
                      ? formatFullDate(event.startDate)
                      : `${formatFullDate(event.startDate)} – ${formatFullDate(event.endDate)}`}
                  </p>
                  <p className="text-muted-foreground">
                    {new Date(event.startDate).toDateString() !==
                    new Date(event.endDate).toDateString()
                      ? "Multi-day event"
                      : "Single day"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <p>
                  {formatTime(event.startDate)} – {formatTime(event.endDate)}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <p>{event.location}</p>
              </div>
              <Separator />
              <div className="flex items-center gap-3">
                <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span>
                  {registeredCount} going · {event.maxAttendees} capacity
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar column — registration only */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Ticket className="h-5 w-5 text-muted-foreground" />
                Registration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Registration status */}
              {isRegistered ? (
                <div className="flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 px-3 py-2 text-sm font-medium text-success">
                  <CheckCircle2 className="h-4 w-4" />
                  You&apos;re registered for this event
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                  <CalendarClock className="h-4 w-4" />
                  {isOpen
                    ? "You haven't registered yet"
                    : "Registration is closed"}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    Capacity
                  </div>
                  <p className="mt-1 text-xl font-bold text-foreground">
                    {event.maxAttendees}
                  </p>
                </div>
                <div className="rounded-lg border p-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Armchair className="h-3.5 w-3.5" />
                    Available
                  </div>
                  <p
                    className={cn(
                      "mt-1 text-xl font-bold",
                      availableSeats === 0
                        ? "text-destructive"
                        : "text-foreground"
                    )}
                  >
                    {availableSeats}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{registeredCount} registered</span>
                  <span>{seatsPct}% full</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      availableSeats === 0 ? "bg-destructive" : "bg-primary"
                    )}
                    style={{ width: `${Math.min(100, seatsPct)}%` }}
                  />
                </div>
              </div>

              {availableSeats === 0 && !isRegistered && (
                <div className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive text-center">
                  Event capacity reached
                </div>
              )}

              {isRegistered ? (
                <Button
                  variant="outline"
                  className="w-full gap-2 text-destructive hover:bg-destructive/5 hover:text-destructive"
                  onClick={handleCancelRegistration}
                >
                  <UserX className="h-4 w-4" />
                  Cancel Registration
                </Button>
              ) : (
                <Button
                  className="w-full gap-2"
                  disabled={!canRegister}
                  onClick={handleRegister}
                >
                  <UserPlus className="h-4 w-4" />
                  {availableSeats === 0
                    ? "Event Full"
                    : isOpen
                      ? "Register"
                      : "Registration Closed"}
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Organizer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 text-primary">
                    {getInitials(event.organizer.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{event.organizer.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {event.organizer.department}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </ScrollableModuleContainer>
  );
}
