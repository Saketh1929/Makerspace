"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FolderKanban,
  Package,
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  Pause,
  ArrowRight,
  Target,
  Boxes,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { safeLookup } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

type ProjectStatus = "active" | "planning" | "on-hold" | "completed";

interface TeamMember {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  initials?: string;
}

interface ProjectResource {
  id: string;
  name: string;
  quantity: number;
  status: "in-use" | "reserved" | "returned";
}

interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  startDate: string;
  dueDate: string;
  teamMembers: TeamMember[];
  resources: ProjectResource[];
  tasks: { total: number; completed: number };
}

const PROJECT_STATUS_CONFIG: Record<
  ProjectStatus,
  { label: string; icon: React.ElementType; className: string }
> = {
  active: {
    label: "Active",
    icon: Target,
    className: "bg-success/10 text-success border-success/20",
  },
  planning: {
    label: "Planning",
    icon: Clock,
    className: "bg-chart-5/10 text-chart-5 border-chart-5/20",
  },
  "on-hold": {
    label: "On Hold",
    icon: Pause,
    className: "bg-warning/10 text-warning border-warning/20",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    className: "bg-muted text-muted-foreground border-border",
  },
};

const RESOURCE_STATUS_CONFIG: Record<
  ProjectResource["status"],
  { label: string; className: string }
> = {
  "in-use": { label: "In Use", className: "bg-primary/10 text-primary border-primary/20" },
  reserved: { label: "Reserved", className: "bg-chart-5/10 text-chart-5 border-chart-5/20" },
  returned: { label: "Returned", className: "bg-muted text-muted-foreground border-border" },
};

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
    new Date(iso)
  );

function initialsFor(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function UserProjectsModule() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    fetch("/api/projects/my")
      .then((res) => (res.ok ? res.json() : []))
      .then((payload) => {
        if (cancelled) return;
        const liveProjects = Array.isArray(payload) ? payload : [];
        setProjects(liveProjects);
        setSelectedProjectId((current) => current || liveProjects[0]?.id || null);
      })
      .catch(() => {
        if (!cancelled) setProjects([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === "active"),
    [projects]
  );
  const totalResources = useMemo(
    () =>
      projects.reduce(
        (sum, p) => sum + p.resources.filter((r) => r.status === "in-use").length,
        0
      ),
    [projects]
  );

  return (
    <div className="flex flex-col gap-6 flex-1 min-h-0 overflow-y-auto pr-1 pb-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            My Projects
          </h1>
          <p className="mt-1 text-muted-foreground">
            View your projects, team members, and assigned resources.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <FolderKanban className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {projects.length}
              </p>
              <p className="text-sm text-muted-foreground">Total Projects</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
              <Target className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {activeProjects.length}
              </p>
              <p className="text-sm text-muted-foreground">Active Projects</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-chart-5/10">
              <Package className="h-6 w-6 text-chart-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {totalResources}
              </p>
              <p className="text-sm text-muted-foreground">Resources In Use</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 w-full">
        <div className="flex flex-col">
          <Card className="w-full">
            <CardHeader>
              <CardTitle>Projects</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
                <div className="space-y-2 pr-1">
                  {isLoading ? (
                    <p className="text-sm text-muted-foreground">Loading projects...</p>
                  ) : projects.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No projects assigned</p>
                  ) : (
                    projects.map((project) => {
                      const statusInfo = safeLookup(PROJECT_STATUS_CONFIG, project.status, {
                        label: project.status ?? "Unknown",
                        className: "bg-muted text-muted-foreground",
                        icon: FolderKanban,
                      });
                      const StatusIcon = statusInfo.icon;
                      const isSelected = selectedProjectId === project.id;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => setSelectedProjectId(project.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-all",
                            isSelected
                              ? "border-primary bg-primary/5"
                              : "border-border/50 hover:bg-muted/50"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                "flex h-9 w-9 items-center justify-center rounded-lg",
                                statusInfo.className
                                  .split(" ")
                                  .find((c) => c.startsWith("bg-"))
                              )}
                            >
                              <StatusIcon
                                className={cn(
                                  "h-4 w-4",
                                  statusInfo.className
                                    .split(" ")
                                    .find((c) => c.startsWith("text-"))
                                )}
                              />
                            </span>
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {project.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {project.progress}% complete
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      );
                    })
                  )}
                </div>
              </ScrollableModuleContainer>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 flex flex-col">
          {selectedProject ? (
            <Card className="w-full">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    {(() => {
                      const detailStatusInfo = safeLookup(PROJECT_STATUS_CONFIG, selectedProject.status, {
                        label: selectedProject.status ?? "Unknown",
                        className: "bg-muted text-muted-foreground",
                        icon: FolderKanban
                      });
                      return (
                        <Badge
                          variant="outline"
                          className={cn(
                            "mb-2 text-xs",
                            detailStatusInfo.className
                          )}
                        >
                          {detailStatusInfo.label}
                        </Badge>
                      );
                    })()}
                    <CardTitle className="text-xl">
                      {selectedProject.name}
                    </CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {selectedProject.description}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium text-foreground">
                        {selectedProject.progress}%
                      </span>
                    </div>
                    <Progress value={selectedProject.progress} className="h-2" />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Started {formatDate(selectedProject.startDate)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Due {formatDate(selectedProject.dueDate)}
                      </span>
                    </div>
                  </div>

                  <Tabs defaultValue="team" className="space-y-4">
                    <TabsList>
                      <TabsTrigger value="team" className="gap-2">
                        <Users className="h-4 w-4" />
                        Team ({selectedProject.teamMembers.length})
                      </TabsTrigger>
                      <TabsTrigger value="resources" className="gap-2">
                        <Boxes className="h-4 w-4" />
                        Resources ({selectedProject.resources.length})
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="team" className="space-y-3">
                      {selectedProject.teamMembers.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No team members assigned
                        </p>
                      ) : (
                        selectedProject.teamMembers.map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center justify-between rounded-lg border border-border/50 px-4 py-3"
                          >
                            <div className="flex items-center gap-3">
                              <Avatar className="h-9 w-9">
                                <AvatarImage src={member.avatar} alt={member.name} />
                                <AvatarFallback>
                                  {member.initials || initialsFor(member.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-sm font-medium text-foreground">
                                  {member.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {member.role}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </TabsContent>

                    <TabsContent value="resources" className="space-y-3">
                      {selectedProject.resources.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          No resources allocated
                        </p>
                      ) : (
                        selectedProject.resources.map((resource) => (
                          <div
                            key={resource.id}
                            className="flex items-center justify-between rounded-lg border border-border/50 px-4 py-3"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                                <Package className="h-4 w-4 text-muted-foreground" />
                              </span>
                              <div>
                                <p className="text-sm font-medium text-foreground">
                                  {resource.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Qty: {resource.quantity}
                                </p>
                              </div>
                            </div>
                            {(() => {
                              const resStatusInfo = safeLookup(RESOURCE_STATUS_CONFIG, resource.status, {
                                label: resource.status ?? "Unknown",
                                className: "bg-muted text-muted-foreground",
                              });
                              return (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "text-xs",
                                    resStatusInfo.className
                                  )}
                                >
                                  {resStatusInfo.label}
                                </Badge>
                              );
                            })()}
                          </div>
                        ))
                      )}
                    </TabsContent>
                  </Tabs>

                  <div className="rounded-lg border border-border/50 p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-success" />
                        <span className="text-sm font-medium text-foreground">
                          Tasks Progress
                        </span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        {selectedProject.tasks.completed} / {selectedProject.tasks.total} completed
                      </span>
                    </div>
                    <Progress
                      value={
                        selectedProject.tasks.total > 0
                          ? (selectedProject.tasks.completed / selectedProject.tasks.total) * 100
                          : 0
                      }
                      className="mt-3 h-2"
                    />
                  </div>
                </ScrollableModuleContainer>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <FolderKanban className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 text-sm text-muted-foreground">
                  {isLoading ? "Loading projects..." : "No projects assigned"}
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
