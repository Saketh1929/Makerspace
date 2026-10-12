"use client";

import { useRouter } from "next/navigation";
import { Calendar, ChevronRight, AlertCircle, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useEvents } from "@/components/events/events-context";
import { useMemo } from "react";
import { safeLookup, normalizeKey } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

type EventDisplayStatus = "confirmed" | "pending" | "at-risk";

const statusConfig: Record<EventDisplayStatus, { label: string; className: string }> = {
  confirmed: { label: "Confirmed", className: "bg-success/10 text-success" },
  pending: { label: "Pending", className: "bg-warning/10 text-warning" },
  "at-risk": { label: "At Risk", className: "bg-destructive/10 text-destructive" },
};

function formatDate(dateString: string): { month: string; day: string } {
  const date = new Date(dateString);
  const month = date.toLocaleDateString("en-US", { month: "short" });
  const day = date.getDate().toString();
  return { month, day };
}

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

function mapEventStatus(status: string): EventDisplayStatus {
  const norm = normalizeKey(status);
  switch (norm) {
    case "scheduled":
      return "confirmed";
    case "draft":
      return "pending";
    case "in-progress":
      return "confirmed";
    case "cancelled":
      return "at-risk";
    case "completed":
      return "confirmed";
    default:
      return "pending";
  }
}

export function UpcomingEvents() {
  const router = useRouter();
  const { events, getRegisteredCount } = useEvents();

  // Get upcoming events sorted by start date
  const upcomingEvents = useMemo(() => {
    const now = new Date();
    return events
      .filter((e) => {
        const startDate = new Date(e.startDate);
        return startDate > now && e.status !== "cancelled" && e.status !== "completed";
      })
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 3);
  }, [events]);

  return (
    <Card className="h-full min-h-0 border border-border bg-card">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-lg font-semibold text-foreground">Upcoming Events</CardTitle>
        <Button 
          variant="ghost" 
          size="sm" 
          className="text-primary hover:bg-primary/5 transition-colors"
          onClick={() => router.push("/events")}
        >
          View All
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col">
        <ScrollableModuleContainer size="flex" mobileNatural={false}>
          <div className="space-y-4 pr-1">
            {upcomingEvents.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No upcoming events
              </div>
            ) : (
              upcomingEvents.map((event) => {
                const { month, day } = formatDate(event.startDate);
                const time = formatTime(event.startDate);
                const displayStatus = mapEventStatus(event.status);
                const attendees = getRegisteredCount(event);
                // Check if event has resource allocation issues
                const resourceAlerts = event.allocations?.filter(
                  (a) => a.quantity > 0
                ).length > 3 ? 1 : 0;

                return (
                  <div
                    key={event.id}
                    onClick={() => router.push(`/events?id=${event.id}`)}
                    className="group rounded-lg border border-border bg-card p-4 transition-all duration-200 hover:bg-muted/50 hover:shadow-sm cursor-pointer active:scale-[0.99] select-none"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="flex flex-col items-center rounded-lg bg-primary/10 px-3 py-2 text-center">
                          <span className="text-xs font-medium text-primary">{month}</span>
                          <span className="text-lg font-bold text-primary">{day}</span>
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-medium text-foreground">{event.title}</h4>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>{time}</span>
                          </div>
                        </div>
                      </div>
                      {(() => {
                        const statusInfo = safeLookup(statusConfig, displayStatus, {
                          label: displayStatus ?? "Unknown",
                          className: "bg-muted/10 text-muted-foreground",
                        });
                        return (
                          <Badge className={cn("text-xs", statusInfo.className)}>
                            {statusInfo.label}
                          </Badge>
                        );
                      })()}
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        <span>{attendees} attendees</span>
                      </div>
                      {resourceAlerts > 0 && (
                        <div className="flex items-center gap-1 text-destructive">
                          <AlertCircle className="h-3.5 w-3.5" />
                          <span>{resourceAlerts} resource alerts</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </ScrollableModuleContainer>
      </CardContent>
    </Card>
  );
}
