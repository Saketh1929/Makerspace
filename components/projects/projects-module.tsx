"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  FolderKanban,
  Activity,
  CheckCircle2,
  Boxes,
  Search,
  Filter,
  Users,
  Calendar,
  Eye,
  Pencil,
  Settings2,
  AlertTriangle,
  X,
  Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppData, type ProjectStatus } from "@/lib/app-data-context";
import { EditProjectModal } from "@/components/projects/edit-project-modal";
import { CreateProjectModal } from "@/components/projects/create-project-modal";
import { useAuth } from "@/lib/auth/auth-context";
import { safeLookup } from "@/lib/status-utils";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import type { Project } from "@/lib/app-data-context";

const statusConfig: Record<
  ProjectStatus,
  { label: string; className: string }
> = {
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

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function ProjectsModule() {
  const { projects } = useAppData();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set(projects.map((p) => p.category))).sort(),
    [projects],
  );

  const stats = useMemo(
    () => ({
      total: projects.length,
      active: projects.filter((p) => p.status === "active").length,
      completed: projects.filter((p) => p.status === "completed").length,
      resources: projects.reduce((sum, p) => sum + p.resources, 0),
    }),
    [projects],
  );

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      // Search across name, description, lead, category, and status
      const matchesSearch =
        !query ||
        project.name.toLowerCase().includes(query) ||
        project.description.toLowerCase().includes(query) ||
        project.lead.toLowerCase().includes(query) ||
        project.category.toLowerCase().includes(query) ||
        safeLookup(statusConfig, project.status, { label: project.status ?? "Unknown", className: "" }).label.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || project.status === statusFilter;
      const matchesCategory =
        categoryFilter === "all" || project.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [projects, searchQuery, statusFilter, categoryFilter]);

  const metricCards = [
    { label: "Total Projects", value: stats.total, icon: FolderKanban, accent: "bg-muted text-muted-foreground" },
    { label: "Active Projects", value: stats.active, icon: Activity, accent: "bg-primary/10 text-primary" },
    { label: "Completed Projects", value: stats.completed, icon: CheckCircle2, accent: "bg-emerald-500/10 text-emerald-600" },
    { label: "Resources Assigned", value: stats.resources, icon: Boxes, accent: "bg-muted text-muted-foreground" },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent space-y-6">
      {/* Required for Request-Management-style hybrid scrolling. Do not modify without validating Requests, Returns, and Projects. */}
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">
            Track project progress, teams, and assigned resources
          </p>
        </div>
        {user?.role !== "user" && (
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Create Project
          </Button>
        )}
      </div>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 shrink-0">
        {metricCards.map((metric) => (
          <Card key={metric.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{metric.label}</p>
                  <p className="text-2xl font-bold">{metric.value}</p>
                </div>
                <div className={`rounded-full p-3 ${metric.accent}`}>
                  <metric.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name, description, team member, or status..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="sm"
              className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 p-0 hover:bg-muted"
              onClick={() => setSearchQuery("")}
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Clear search</span>
            </Button>
          )}
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="planning">Planning</SelectItem>
            <SelectItem value="on-hold">On Hold</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-52">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category} value={category}>
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Project Cards */}
      <ScrollableModuleContainer size="hybrid" mobileNatural={true} className="p-1">
        {filteredProjects.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <div className="rounded-full bg-muted p-3">
                <FolderKanban className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="font-medium">No projects found</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {searchQuery
                    ? `No projects match "${searchQuery}". Try a different search term or adjust your filters.`
                    : "No projects match the selected filters. Try changing the status or category filter."}
                </p>
              </div>
              {(searchQuery || statusFilter !== "all" || categoryFilter !== "all") && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setCategoryFilter("all");
                  }}
                >
                  Clear all filters
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {filteredProjects.map((project) => {
              const statusInfo = safeLookup(statusConfig, project.status, {
                label: project.status ?? "Unknown",
                className: "bg-muted text-muted-foreground",
              });
              return (
                <Card key={project.id} className="flex flex-col">
                  <CardHeader className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <Badge variant="outline" className="text-xs font-normal">
                          {project.category}
                        </Badge>
                        <h3 className="text-lg font-semibold leading-tight text-balance">
                          {project.name}
                        </h3>
                      </div>
                      <Badge
                        variant="secondary"
                        className={cn(
                          "border-transparent font-medium",
                          statusInfo.className,
                        )}
                      >
                        {statusInfo.label}
                      </Badge>
                    </div>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {project.description}
                    </p>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col gap-4">
                    {/* Progress */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{project.progress}%</span>
                      </div>
                      <Progress value={project.progress} />
                    </div>

                    {/* Meta grid */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span>
                          <span className="font-medium">{project.teamMembers}</span>{" "}
                          <span className="text-muted-foreground">members</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Boxes className="h-4 w-4 text-muted-foreground" />
                        <span>
                          <span className="font-medium">{project.resources}</span>{" "}
                          <span className="text-muted-foreground">resources</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {formatDate(project.startDate)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {formatDate(project.endDate)}
                        </span>
                      </div>
                    </div>

                    {project.alerts > 0 && (
                      <div className="flex items-center gap-2 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <span>
                          {project.alerts} active{" "}
                          {project.alerts === 1 ? "alert" : "alerts"}
                        </span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      <Button size="sm" variant="default" className="flex-1" asChild>
                        <Link href={`/projects/${project.id}`}>
                          <Eye className="mr-1.5 h-4 w-4" />
                          View
                        </Link>
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => setEditingProject(project)}>
                        <Pencil className="mr-1.5 h-4 w-4" />
                        Edit
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1">
                        <Settings2 className="mr-1.5 h-4 w-4" />
                        Resources
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollableModuleContainer>

      {/* Edit Project Modal */}
      {editingProject && (
        <EditProjectModal
          project={editingProject}
          open={!!editingProject}
          onOpenChange={(open) => !open && setEditingProject(null)}
        />
      )}

      {/* Create Project Modal */}
      <CreateProjectModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
      />
    </div>
  );
}
