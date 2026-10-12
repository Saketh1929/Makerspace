"use client";

import { useMemo } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  FileText,
  Clock,
  CheckCircle2,
  Timer,
  Calendar,
  Users,
  Percent,
  FolderOpen,
  Boxes,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRequests } from "@/components/requests/requests-context";
import { useEvents } from "@/components/events/events-context";
import { useAppData } from "@/lib/app-data-context";

interface Metric {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
}

function MetricCard({ metric }: { metric: Metric }) {
  const Icon = metric.icon;
  return (
    <Card className="border-border/60 transition-all duration-200 hover:shadow-md hover:shadow-primary/5">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {metric.title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight text-foreground">
          {metric.value}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {metric.description}
        </p>
      </CardContent>
    </Card>
  );
}

function Section({
  title,
  description,
  metrics,
  children,
}: {
  title: string;
  description: string;
  metrics: Metric[];
  children?: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div
        className={cn(
          "grid gap-4 sm:grid-cols-2",
          metrics.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
        )}
      >
        {metrics.map((metric) => (
          <MetricCard key={metric.title} metric={metric} />
        ))}
      </div>
      {children}
    </section>
  );
}

export function ReportsAnalytics() {
  const { requests } = useRequests();
  const { events, getEventRegistrations } = useEvents();
  const { projects } = useAppData();

  // ---- Requests analytics (computed live from request data) ----
  const requestMetrics = useMemo<Metric[]>(() => {
    const total = requests.length;
    const pending = requests.filter((r) => r.status === "pending").length;
    const approved = requests.filter(
      (r) => r.status === "approved" || r.status === "completed"
    ).length;
    const rejected = requests.filter((r) => r.status === "rejected").length;

    const decided = approved + rejected;
    const approvalRate = decided > 0 ? Math.round((approved / decided) * 100) : 0;

    // Average time from creation to first review decision.
    const reviewed = requests.filter((r) => r.reviewedDate);
    let avgApprovalTime = 0;
    if (reviewed.length > 0) {
      const totalHours = reviewed.reduce((sum, r) => {
        const created = new Date(r.createdDate).getTime();
        const reviewedAt = new Date(r.reviewedDate as Date).getTime();
        return sum + Math.max(0, reviewedAt - created) / (1000 * 60 * 60);
      }, 0);
      avgApprovalTime = totalHours / reviewed.length;
    }
    const avgLabel =
      avgApprovalTime >= 24
        ? `${(avgApprovalTime / 24).toFixed(1)}d`
        : `${avgApprovalTime.toFixed(1)}h`;

    return [
      {
        title: "Total Requests",
        value: total.toLocaleString(),
        description: "All requests on record",
        icon: FileText,
      },
      {
        title: "Pending Requests",
        value: pending.toLocaleString(),
        description: "Awaiting a decision",
        icon: Clock,
      },
      {
        title: "Approval Rate",
        value: `${approvalRate}%`,
        description: `${approved} approved of ${decided} decided`,
        icon: CheckCircle2,
      },
      {
        title: "Avg. Approval Time",
        value: reviewed.length > 0 ? avgLabel : "—",
        description: "Creation to decision",
        icon: Timer,
      },
    ];
  }, [requests]);

  // ---- Events analytics (computed live from event data) ----
  const { eventMetrics, capacityUtilization, confirmed, capacity } = useMemo(() => {
    const totalEvents = events.length;

    let totalRegistrations = 0;
    let confirmedCount = 0;
    let totalCapacity = 0;

    for (const event of events) {
      const registrants = getEventRegistrations(event);
      totalRegistrations += registrants.length;
      confirmedCount += registrants.filter(
        (r) => r.status === "confirmed"
      ).length;
      totalCapacity += event.maxAttendees;
    }

    const utilization =
      totalCapacity > 0
        ? Math.round((confirmedCount / totalCapacity) * 100)
        : 0;

    const metrics: Metric[] = [
      {
        title: "Total Events",
        value: totalEvents.toLocaleString(),
        description: "Events in the system",
        icon: Calendar,
      },
      {
        title: "Total Registrations",
        value: totalRegistrations.toLocaleString(),
        description: "Across all events",
        icon: Users,
      },
      {
        title: "Capacity Utilization",
        value: `${utilization}%`,
        description: `${confirmedCount} confirmed of ${totalCapacity} seats`,
        icon: Percent,
      },
    ];

    return {
      eventMetrics: metrics,
      capacityUtilization: utilization,
      confirmed: confirmedCount,
      capacity: totalCapacity,
    };
  }, [events, getEventRegistrations]);

  // ---- Projects analytics (computed live from project data) ----
  const projectMetrics = useMemo<Metric[]>(() => {
    const active = projects.filter((p) => p.status === "active").length;
    const resourcesAssigned = projects.reduce((sum, p) => sum + p.resources, 0);

    return [
      {
        title: "Active Projects",
        value: active.toLocaleString(),
        description: `${projects.length} projects total`,
        icon: FolderOpen,
      },
      {
        title: "Resources Assigned",
        value: resourcesAssigned.toLocaleString(),
        description: "Across all projects",
        icon: Boxes,
      },
    ];
  }, [projects]);

  return (
    <div className="space-y-8">
      <Section
        title="Requests Analytics"
        description="Live metrics derived from current request activity."
        metrics={requestMetrics}
      />

      <Section
        title="Events Analytics"
        description="Live metrics derived from current events and registrations."
        metrics={eventMetrics}
      >
        <Card className="border-border/60">
          <CardContent className="pt-6">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">
                Overall capacity utilization
              </span>
              <span className="text-muted-foreground">
                {confirmed}/{capacity} seats
              </span>
            </div>
            <Progress
              value={Math.min(100, capacityUtilization)}
              indicatorClassName={
                capacityUtilization >= 90 ? "bg-success" : "bg-primary"
              }
            />
          </CardContent>
        </Card>
      </Section>

      <Section
        title="Projects Analytics"
        description="Live metrics derived from current project allocations."
        metrics={projectMetrics}
      />
    </div>
  );
}
