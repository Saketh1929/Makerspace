"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Calendar,
  Package,
  Boxes,
  Plus,
  ArrowRight,
  Clock,
  CheckCircle2,
  AlertTriangle,
  CalendarPlus,
  Search,
  CircleDot,
  XCircle,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { useRequests } from "@/components/requests/requests-context";
import { useEvents } from "@/components/events/events-context";
import { useAppData } from "@/lib/app-data-context";
import { safeLookup } from "@/lib/status-utils";
import { ResourceRequestDialog } from "@/components/requests/resource-request-dialog";
import {
  REQUEST_STATUS_LABELS,
  type RequestStatus as FullRequestStatus,
} from "@/components/requests/request-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import { WelcomeHero } from "@/components/dashboard/student/welcome-hero";
import { ActivityFeed } from "@/components/dashboard/student/activity-feed";
import { Recommendations } from "@/components/dashboard/student/recommendations";
import { ProjectHighlights } from "@/components/dashboard/student/project-highlights";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { SystemActivityFeed } from "@/components/activity/system-activity-feed";

/* -------------------------------------------------------------------------- */
/*                                  Mock data                                 */
/* -------------------------------------------------------------------------- */

type ResourceStatus = "active" | "in-use" | "due-soon" | "overdue" | "returned" | "return_requested" | string;

const formatDateShort = (dateStr?: string) => {
  if (!dateStr) return "N/A";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

/* -------------------------------------------------------------------------- */
/*                               Status styles                                */
/* -------------------------------------------------------------------------- */

const REQUEST_STATUS: Record<FullRequestStatus, { className: string; label?: string }> = {
  pending: { className: "bg-warning/10 text-warning border-warning/20" },
  "under-review": { className: "bg-chart-5/10 text-chart-5 border-chart-5/20" },
  approved: { className: "bg-success/10 text-success border-success/20" },
  rejected: { className: "bg-destructive/10 text-destructive border-destructive/20" },
  completed: { className: "bg-muted text-muted-foreground border-border" },
};

const formatShortDate = (date: Date) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
    new Date(date)
  );

const formatEventDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));

const RESOURCE_STATUS: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-primary/10 text-primary border-primary/20" },
  "in-use": { label: "In Use", className: "bg-primary/10 text-primary border-primary/20" },
  "due-soon": { label: "Due Soon", className: "bg-warning/10 text-warning border-warning/20" },
  overdue: { label: "Overdue", className: "bg-destructive/10 text-destructive border-destructive/20" },
  returned: { label: "Returned", className: "bg-success/10 text-success border-success/20" },
  "return_requested": { label: "Return Requested", className: "bg-muted text-muted-foreground border-muted-foreground/20" },
};

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function UserDashboardContent() {
  const { user } = useAuth();
  const { getRequestsForUser } = useRequests();
  const { assignments, stats } = useAppData();
  const myResources = assignments.filter((a) => a.assignedToId === user?.id && a.status !== "returned");
  const { events, isRegistered, getRegisteredEvents, getAvailableSeats, registrationActivities } =
    useEvents();
  const [isRequestOpen, setIsRequestOpen] = useState(false);

  const myRequests = user ? getRequestsForUser(user.id) : [];
  const pendingCount = myRequests.filter(
    (r) => r.status === "pending" || r.status === "under-review"
  ).length;
  const approvedCount = myRequests.filter(
    (r) => r.status === "approved" || r.status === "completed"
  ).length;

  const registeredEvents = getRegisteredEvents();
  const now = Date.now();

  // Upcoming, registerable events sorted by date — registered ones first.
  const upcomingEvents = events
    .filter(
      (e) =>
        (e.status === "scheduled" || e.status === "in-progress") &&
        new Date(e.endDate).getTime() >= now
    )
    .sort((a, b) => {
      const aReg = isRegistered(a.id) ? 0 : 1;
      const bReg = isRegistered(b.id) ? 0 : 1;
      if (aReg !== bReg) return aReg - bReg;
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    })
    .slice(0, 5);

  // Events the student hasn't joined yet — used for recommendations.
  const recommendedEvents = events
    .filter(
      (e) =>
        (e.status === "scheduled" || e.status === "in-progress") &&
        new Date(e.endDate).getTime() >= now &&
        !isRegistered(e.id)
    )
    .sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    )
    .slice(0, 4);

  const metrics = [
    {
      title: "Pending Requests",
      value: String(pendingCount),
      hint: "Awaiting review",
      icon: Clock,
      color: "text-warning",
      bgColor: "bg-warning/10",
      href: "/user/requests",
    },
    {
      title: "Approved Requests",
      value: String(approvedCount),
      hint: "This quarter",
      icon: CheckCircle2,
      color: "text-success",
      bgColor: "bg-success/10",
      href: "/user/requests",
    },
    {
      title: "Assigned Resources",
      value: String(stats.userAssignedResources || myResources.length),
      hint: "Currently in use",
      icon: Package,
      color: "text-primary",
      bgColor: "bg-primary/10",
      href: "/user/my-resources",
    },
    {
      title: "Pending Returns",
      value: String(stats.userPendingReturnRequests),
      hint: "Awaiting admin review",
      icon: RotateCcw,
      color: "text-warning",
      bgColor: "bg-warning/10",
      href: "/user/my-resources",
    },
    {
      title: "Registered Events",
      value: String(registeredEvents.length),
      hint: "Upcoming",
      icon: Calendar,
      color: "text-chart-5",
      bgColor: "bg-chart-5/10",
      href: "/user/events?tab=registered",
    },
  ];

  const quickActions = [
    {
      label: "Request Resource",
      description: "Reserve tools or materials",
      icon: Plus,
      color: "text-primary",
      bgColor: "bg-primary/10",
      onClick: () => setIsRequestOpen(true),
    },
    {
      label: "Register for Event",
      description: "Join a workshop or session",
      icon: CalendarPlus,
      color: "text-chart-5",
      bgColor: "bg-chart-5/10",
      href: "/user/events",
    },
    {
      label: "Report Damage",
      description: "Flag a faulty resource",
      icon: AlertTriangle,
      color: "text-destructive",
      bgColor: "bg-destructive/10",
      href: "/user/damage-reports",
    },
    {
      label: "View Resources",
      description: "Browse available assets",
      icon: Search,
      color: "text-success",
      bgColor: "bg-success/10",
      href: "/user/resources",
    },
  ];

  const renderQuickActionInner = (action: (typeof quickActions)[number]) => (
    <>
      <div
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110",
          action.bgColor
        )}
      >
        <action.icon className={cn("h-5 w-5", action.color)} />
      </div>
      <div>
        <p className="text-sm font-semibold text-foreground">{action.label}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {action.description}
        </p>
      </div>
    </>
  );

  const quickActionClasses =
    "group flex h-full w-full flex-col gap-3 rounded-xl border border-border/50 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-border/80 hover:bg-muted/40 hover:shadow-md";

  return (
    <ScrollableModuleContainer size="flex" mobileNatural={false} className="pr-1">
      <div className="space-y-6">
      {/* Personalized welcome */}
      <WelcomeHero
        user={user}
        pendingCount={pendingCount}
        registeredCount={registeredEvents.length}
        onRequestResource={() => setIsRequestOpen(true)}
      />

      {/* Top metrics */}
      <div className="grid grid-cols-2 gap-5 lg:grid-cols-5 stagger-children">
        {metrics.map((metric) => (
          <Link href={metric.href} key={metric.title}>
            <Card className="group relative overflow-hidden border-border/50 bg-card transition-all hover:-translate-y-0.5 hover:border-border/80 hover:shadow-lg hover:shadow-primary/[0.03]">
              <CardContent className="p-5">
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                    metric.bgColor
                  )}
                >
                  <metric.icon className={cn("h-5 w-5", metric.color)} />
                </div>
                <p className="mt-4 text-3xl font-bold tracking-tight text-foreground">
                  {metric.value}
                </p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {metric.title}
                </p>
                <p className="text-xs text-muted-foreground">{metric.hint}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle className="text-lg">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {quickActions.map((action) =>
            action.href ? (
              <Link href={action.href} key={action.label}>
                <div className={quickActionClasses}>
                  {renderQuickActionInner(action)}
                </div>
              </Link>
            ) : (
              <button
                type="button"
                key={action.label}
                onClick={action.onClick}
                className={quickActionClasses}
              >
                {renderQuickActionInner(action)}
              </button>
            )
          )}
        </CardContent>
      </Card>

      {/* Recent activity + My Requests */}
      <div className="grid gap-6 lg:grid-cols-3">
        <ActivityFeed requests={myRequests} registeredEvents={registeredEvents} registrationActivities={registrationActivities} />

        <SystemActivityFeed limit={10} compact />

        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">My Requests</CardTitle>
            <Button asChild variant="ghost" size="sm" className="gap-1">
              <Link href="/user/requests">
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ScrollableModuleContainer size="dashboard">
              {myRequests.length === 0 ? (
                <Empty className="border">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Plus />
                    </EmptyMedia>
                    <EmptyTitle>No requests yet</EmptyTitle>
                    <EmptyDescription>
                      Reserve a tool, kit, or material and it will appear here so
                      you can track its status.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      className="gap-2"
                      onClick={() => setIsRequestOpen(true)}
                    >
                      <Plus className="h-4 w-4" />
                      Request Resource
                    </Button>
                  </EmptyContent>
                </Empty>
              ) : (
                <div className="stagger-children space-y-2">
                  {myRequests.slice(0, 5).map((req) => (
                    <Link
                      key={req.id}
                      href="/user/requests"
                      className="flex items-center justify-between rounded-lg border border-border/50 px-4 py-3 transition-colors hover:bg-muted/50 cursor-pointer active:scale-[0.99] select-none"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                          {req.status === "completed" || req.status === "approved" ? (
                            <CheckCircle2 className="h-4 w-4 text-success" />
                          ) : req.status === "rejected" ? (
                            <XCircle className="h-4 w-4 text-destructive" />
                          ) : (
                            <Clock className="h-4 w-4 text-muted-foreground" />
                          )}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {req.title}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {req.requestNumber} · {formatShortDate(req.createdDate)}
                          </p>
                        </div>
                      </div>
                      {(() => {
                        const reqStatusInfo = safeLookup(REQUEST_STATUS, req.status, {
                          label: req.status ?? "Unknown",
                          className: "bg-muted text-muted-foreground border-border",
                        });
                        return (
                          <Badge
                            variant="outline"
                            className={cn("text-xs", reqStatusInfo.className)}
                          >
                            {reqStatusInfo.label || safeLookup(REQUEST_STATUS_LABELS, req.status, "Unknown")}
                          </Badge>
                        );
                      })()}
                    </Link>
                  ))}
                </div>
              )}
            </ScrollableModuleContainer>
          </CardContent>
        </Card>
      </div>

      {/* Project highlights */}
      <ProjectHighlights />

      {/* Recommendations: resources + events */}
      <Recommendations
        events={recommendedEvents}
        getAvailableSeats={getAvailableSeats}
      />

      {/* My Resources + Upcoming Events */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">My Resources</CardTitle>
            <Button asChild variant="ghost" size="sm" className="gap-1">
              <Link href="/user/my-resources">
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ScrollableModuleContainer size="dashboard">
              <div className="stagger-children space-y-2">
                {myResources.map((res) => (
                  <Link
                    key={res.id}
                    href="/user/my-resources"
                    className="flex items-center justify-between rounded-lg border border-border/50 px-4 py-3 transition-colors hover:bg-muted/50 cursor-pointer active:scale-[0.99] select-none"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                        <Boxes className="h-4 w-4 text-muted-foreground" />
                      </span>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {res.itemName}
                        </p>
                        <p className="text-xs text-muted-foreground">Issued {formatDateShort(res.startDate)}</p>
                      </div>
                    </div>
                    {(() => {
                      const statusObj = RESOURCE_STATUS[res.status] ?? {
                        label: res.status ?? "Unknown",
                        className: "bg-muted text-muted-foreground border-border",
                      };
                      return (
                        <Badge
                          variant="outline"
                          className={cn("text-xs", statusObj.className)}
                        >
                          {statusObj.label}
                        </Badge>
                      );
                    })()}
                  </Link>
                ))}
              </div>
            </ScrollableModuleContainer>
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Upcoming Events</CardTitle>
            <Button asChild variant="ghost" size="sm" className="gap-1">
              <Link href="/user/events">
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <ScrollableModuleContainer size="dashboard">
              {upcomingEvents.length === 0 ? (
                <Empty className="border">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CalendarPlus />
                    </EmptyMedia>
                    <EmptyTitle>Nothing on your calendar</EmptyTitle>
                    <EmptyDescription>
                      Browse workshops and sessions to find your next hands-on
                      learning opportunity.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button asChild variant="outline" className="gap-2">
                      <Link href="/user/events">
                        <CalendarPlus className="h-4 w-4" />
                        Browse Events
                      </Link>
                    </Button>
                  </EmptyContent>
                </Empty>
              ) : (
                <div className="stagger-children space-y-2">
                  {upcomingEvents.map((event) => {
                    const registered = isRegistered(event.id);
                    return (
                      <Link
                        key={event.id}
                        href={`/events/${event.id}`}
                        className="flex items-center justify-between rounded-lg border border-border/50 px-4 py-3 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                            <CircleDot className="h-4 w-4 text-muted-foreground" />
                          </span>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {event.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatEventDate(event.startDate)}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            registered
                              ? "bg-success/10 text-success border-success/20"
                              : "bg-muted text-muted-foreground border-border"
                          )}
                        >
                          {registered ? "Registered" : "Open"}
                        </Badge>
                      </Link>
                    );
                  })}
                </div>
              )}
            </ScrollableModuleContainer>
          </CardContent>
        </Card>
      </div>

      <ResourceRequestDialog
        open={isRequestOpen}
        onOpenChange={setIsRequestOpen}
      />
      </div>
    </ScrollableModuleContainer>
  );
}
