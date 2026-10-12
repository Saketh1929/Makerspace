"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Users,
  Boxes,
  Calendar,
  Activity as ActivityIcon,
  Target,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  FolderKanban,
  TrendingUp,
  UserPlus,
  PackagePlus,
  Pencil,
  Flag,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { useAppData, type Project, type ProjectStatus } from "@/lib/app-data-context";
import {
  getProjectDetail,
  type ActivityType,
  type AssignedResource,
  type MilestoneStatus,
  type ProjectTeamMember,
  type ResourceStatus,
} from "@/lib/project-details";
import { cn } from "@/lib/utils";
import { EditProjectModal } from "@/components/projects/edit-project-modal";
import { safeLookup } from "@/lib/status-utils";

const statusConfig: Record<ProjectStatus, { label: string; className: string }> =
  {
    active: {
      label: "Active",
      className: "bg-primary/10 text-primary border-primary/20",
    },
    planning: {
      label: "Planning",
      className: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    },
    "on-hold": {
      label: "On Hold",
      className: "bg-muted text-muted-foreground border-border",
    },
    completed: {
      label: "Completed",
      className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
    },
  };

const resourceStatusConfig: Record<
  ResourceStatus,
  { label: string; className: string }
> = {
  "in-use": {
    label: "In Use",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  available: {
    label: "Available",
    className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  },
  low: {
    label: "High Usage",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

const activityIcons: Record<ActivityType, typeof ActivityIcon> = {
  created: FolderKanban,
  milestone: Flag,
  resource: PackagePlus,
  team: UserPlus,
  update: TrendingUp,
  alert: AlertTriangle,
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface ProjectDetailPayload {
  project: Project;
  lead: {
    id: string;
    name: string;
    email: string;
    initials: string;
  } | null;
  members: ProjectTeamMember[];
  allocations: AssignedResource[];
}

export function ProjectDetail({ projectId }: { projectId: string }) {
  const { projects, isLoaded } = useAppData();
  const fallbackProject = projects.find((p) => p.id === projectId);
  const [detailPayload, setDetailPayload] = useState<ProjectDetailPayload | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsDetailLoading(true);

    fetch(`/api/projects/${projectId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled) return;
        setDetailPayload(payload);
      })
      .catch(() => {
        if (!cancelled) setDetailPayload(null);
      })
      .finally(() => {
        if (!cancelled) setIsDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const project = detailPayload?.project || fallbackProject;
  const members = detailPayload?.members || [];
  const resources = detailPayload?.allocations || [];
  const leadName = detailPayload?.lead?.name || project?.lead;

  const detail = useMemo(
    () => (project ? getProjectDetail(project) : null),
    [project],
  );

  if (!isLoaded || isDetailLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-2 text-sm text-muted-foreground">Loading project details...</p>
        </div>
      </div>
    );
  }

  if (!project || !detail) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/projects">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to Projects
          </Link>
        </Button>
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-2 py-16 text-center">
            <FolderKanban className="h-10 w-10 text-muted-foreground" />
            <p className="font-medium">Project not found</p>
            <p className="text-sm text-muted-foreground">
              The project you are looking for does not exist.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const status = safeLookup(statusConfig, project.status, {
    label: project.status ?? "Unknown",
    className: "bg-muted text-muted-foreground",
  });
  const completedMilestones = detail.milestones.filter(
    (m) => m.status === "completed",
  ).length;
  const avgUsage =
    resources.length > 0
      ? Math.round(resources.reduce((sum, r) => sum + r.usage, 0) / resources.length)
      : 0;

  const summaryCards = [
    {
      label: "Progress",
      value: `${project.progress}%`,
      icon: TrendingUp,
      accent: "bg-primary/10 text-primary",
    },
    {
      label: "Team Members",
      value: members.length,
      icon: Users,
      accent: "bg-muted text-muted-foreground",
    },
    {
      label: "Assigned Resources",
      value: resources.length,
      icon: Boxes,
      accent: "bg-muted text-muted-foreground",
    },
    {
      label: "Milestones",
      value: `${completedMilestones}/${detail.milestones.length}`,
      icon: Target,
      accent: "bg-emerald-500/10 text-emerald-600",
    },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent space-y-6">
      {/* Required for Request-Management-style hybrid scrolling. Do not modify without validating Requests, Returns, and Projects. */}
      {/* Back nav */}
      <Button asChild variant="ghost" size="sm" className="-ml-2 shrink-0">
        <Link href="/projects">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Projects
        </Link>
      </Button>

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between shrink-0">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="text-xs font-normal">
              {project.category}
            </Badge>
            <Badge variant="outline" className={status.className}>
              {status.label}
            </Badge>
            {project.alerts > 0 && (
              <Badge
                variant="outline"
                className="border-destructive/20 bg-destructive/10 text-destructive"
              >
                <AlertTriangle className="mr-1 h-3 w-3" />
                {project.alerts} alert{project.alerts > 1 ? "s" : ""}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-balance">
            {project.name}
          </h1>
          <p className="max-w-2xl text-muted-foreground leading-relaxed">
            {project.description}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              Led by {leadName}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {formatDate(project.startDate)} – {formatDate(project.endDate)}
            </span>
          </div>
        </div>
        <Button variant="outline" onClick={() => setIsEditModalOpen(true)}>
          <Pencil className="mr-1.5 h-4 w-4" />
          Edit Project
        </Button>
      </div>

      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 shrink-0">
        {summaryCards.map((card) => (
          <Card key={card.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{card.label}</p>
                  <p className="text-2xl font-bold">{card.value}</p>
                </div>
                <div className={cn("rounded-full p-3", card.accent)}>
                  <card.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 shrink-0">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="team">Team Members</TabsTrigger>
          <TabsTrigger value="resources">Resources Assigned</TabsTrigger>
          <TabsTrigger value="activity">Activity Timeline</TabsTrigger>
          <TabsTrigger value="progress">Progress Tracking</TabsTrigger>
        </TabsList>

        <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
          {/* Overview */}
          <TabsContent value="overview" className="space-y-6 mt-0">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Project Description</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {project.description}
                </p>
                <Separator />
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">Status</dt>
                    <dd className="mt-1">
                      <Badge variant="outline" className={status.className}>
                        {status.label}
                      </Badge>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Category</dt>
                    <dd className="mt-1 text-sm font-medium">
                      {project.category}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Project Lead
                    </dt>
                    <dd className="mt-1 text-sm font-medium">{leadName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Timeline</dt>
                    <dd className="mt-1 text-sm font-medium">
                      {formatDate(project.startDate)} –{" "}
                      {formatDate(project.endDate)}
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Project Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      Overall Progress
                    </span>
                    <span className="font-medium">{project.progress}%</span>
                  </div>
                  <Progress value={project.progress} />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      Avg. Resource Usage
                    </span>
                    <span className="font-medium">{avgUsage}%</span>
                  </div>
                  <Progress value={avgUsage} />
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                      <span>
                      <span className="font-medium">{members.length}</span>{" "}
                      <span className="text-muted-foreground">members</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Boxes className="h-4 w-4 text-muted-foreground" />
                    <span>
                      <span className="font-medium">
                        {resources.length}
                      </span>{" "}
                      <span className="text-muted-foreground">resources</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    <span>
                      <span className="font-medium">{completedMilestones}</span>{" "}
                      <span className="text-muted-foreground">
                        / {detail.milestones.length} milestones
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    <span>
                      <span className="font-medium">{project.alerts}</span>{" "}
                      <span className="text-muted-foreground">alerts</span>
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Milestones preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Milestones</CardTitle>
            </CardHeader>
            <CardContent>
              <MilestoneList milestones={detail.milestones} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Team Members */}
        <TabsContent value="team">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Team Members ({members.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {members.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No team members assigned
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center gap-3 rounded-lg border border-border p-4"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {member.initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-medium">{member.name}</p>
                        {member.isLead && (
                          <Badge
                            variant="outline"
                            className="border-primary/20 bg-primary/10 text-xs text-primary"
                          >
                            Lead
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {member.role}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member.email}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Resources Assigned */}
        <TabsContent value="resources">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Assigned Resources ({resources.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {resources.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No resources allocated
                </p>
              ) : (
                resources.map((resource) => {
                const rStatus = safeLookup(resourceStatusConfig, resource.status, {
                  label: resource.status ?? "Unknown",
                  className: "bg-muted text-muted-foreground",
                });
                return (
                  <div
                    key={resource.id}
                    className="space-y-2 rounded-lg border border-border p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="rounded-md bg-muted p-2">
                          <Boxes className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium">{resource.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {resource.category} · Qty {resource.quantity}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline" className={rStatus.className}>
                        {rStatus.label}
                      </Badge>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          Resource Usage
                        </span>
                        <span className="font-medium">{resource.usage}%</span>
                      </div>
                      <Progress value={resource.usage} />
                    </div>
                  </div>
                );
              }))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Timeline */}
        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="relative space-y-6 border-l border-border pl-6">
                {detail.activity.map((entry) => {
                  const Icon = safeLookup(activityIcons as Record<string, any>, entry.type, ActivityIcon);
                  return (
                    <li key={entry.id} className="relative">
                      <span
                        className={cn(
                          "absolute -left-[31px] flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background",
                          entry.type === "alert"
                            ? "text-destructive"
                            : entry.type === "milestone"
                              ? "text-emerald-600"
                              : "text-primary",
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium">{entry.title}</p>
                          <time className="text-xs text-muted-foreground">
                            {formatDateTime(entry.timestamp)}
                          </time>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {entry.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          by {entry.actor}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Progress Tracking */}
        <TabsContent value="progress" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Overall Progress</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-end justify-between">
                <span className="text-3xl font-bold">{project.progress}%</span>
                <span className="text-sm text-muted-foreground">
                  {completedMilestones} of {detail.milestones.length} milestones
                  complete
                </span>
              </div>
              <Progress value={project.progress} className="h-3" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Milestone Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <MilestoneList milestones={detail.milestones} />
            </CardContent>
          </Card>
          </TabsContent>
        </ScrollableModuleContainer>
      </Tabs>

      {/* Edit Project Modal */}
      <EditProjectModal
        project={project}
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
      />
    </div>
  );
}

const milestoneStatusConfig: Record<
  MilestoneStatus,
  { icon: typeof CheckCircle2; className: string; label: string }
> = {
  completed: {
    icon: CheckCircle2,
    className: "text-emerald-600",
    label: "Completed",
  },
  "in-progress": { icon: Clock, className: "text-primary", label: "In Progress" },
  upcoming: { icon: Circle, className: "text-muted-foreground", label: "Upcoming" },
};

function MilestoneList({
  milestones,
}: {
  milestones: ReturnType<typeof getProjectDetail>["milestones"];
}) {
  return (
    <ol className="space-y-4">
      {milestones.map((milestone, i) => {
        const config = safeLookup(milestoneStatusConfig, milestone.status, {
          icon: Circle,
          className: "text-muted-foreground",
          label: milestone.status ?? "Unknown",
        });
        const Icon = config.icon;
        const isLast = i === milestones.length - 1;
        return (
          <li key={milestone.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <Icon className={cn("h-5 w-5 shrink-0", config.className)} />
              {!isLast && <span className="mt-1 h-full w-px bg-border" />}
            </div>
            <div className="flex-1 pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{milestone.title}</p>
                <Badge
                  variant="outline"
                  className={cn("text-xs", config.className)}
                >
                  {config.label}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {milestone.description}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Due {formatDate(milestone.dueDate)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
