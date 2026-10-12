"use client";

import Link from "next/link";
import {
  Rocket,
  ArrowRight,
  Boxes,
  Target,
  Plus,
  FolderPlus,
  Users,
  Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { cn } from "@/lib/utils";

import { useAppData } from "@/lib/app-data-context";
import { useAuth } from "@/lib/auth/auth-context";
import type { ProjectStatus } from "@/lib/app-data-context";

const PROJECT_STATUS: Record<
  ProjectStatus,
  { label: string; className: string; bar: string }
> = {
  active: {
    label: "Active",
    className: "bg-success/10 text-success border-success/20",
    bar: "bg-success",
  },
  planning: {
    label: "Planning",
    className: "bg-chart-5/10 text-chart-5 border-chart-5/20",
    bar: "bg-chart-5",
  },
  "on-hold": {
    label: "On Hold",
    className: "bg-warning/10 text-warning border-warning/20",
    bar: "bg-warning",
  },
  completed: {
    label: "Completed",
    className: "bg-slate-500/10 text-slate-600 border-slate-500/20",
    bar: "bg-slate-500",
  },
};

export function ProjectHighlights() {
  const { projects } = useAppData();
  const { user } = useAuth();

  const myProjects = projects.filter(
    (p) => p.leadUserId === user?.id || p.memberIds?.includes(user?.id || "")
  ).slice(0, 3); // show up to 3 on dashboard

  return (
    <Card className="border-border/50">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Rocket className="h-5 w-5 text-primary" />
          Project Highlights
        </CardTitle>
        <Button asChild variant="ghost" size="sm" className="gap-1">
          <Link href="/user/projects">
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {myProjects.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderPlus />
              </EmptyMedia>
              <EmptyTitle>Start your first project</EmptyTitle>
              <EmptyDescription>
                Group your reserved tools and track progress toward your build
                goals.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild className="gap-2">
                <Link href="/user/projects">
                  <Plus className="h-4 w-4" />
                  Create Project
                </Link>
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="stagger-children grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myProjects.map((project) => {
              const status = PROJECT_STATUS[project.status] || PROJECT_STATUS.active;
              return (
                <Link
                  key={project.id}
                  href="/user/projects"
                  className="group flex flex-col gap-3 rounded-xl border border-border/50 p-4 transition-all hover:-translate-y-0.5 hover:border-border/80 hover:bg-muted/30 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground text-pretty">
                      {project.name}
                    </p>
                    <Badge
                      variant="outline"
                      className={cn("shrink-0 text-xs", status.className)}
                    >
                      {status.label}
                    </Badge>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium text-foreground">
                        {project.progress}%
                      </span>
                    </div>
                    <Progress
                      value={project.progress}
                      className="h-2"
                      indicatorClassName={status.bar}
                    />
                  </div>

                  <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Target className="h-3.5 w-3.5 shrink-0 text-primary" />
                      <span className="truncate">Lead: {project.lead || "Unassigned"}</span>
                    </div>
                  </div>
                  
                  {project.startDate && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>{new Date(project.startDate).toLocaleDateString()} {project.endDate && `- ${new Date(project.endDate).toLocaleDateString()}`}</span>
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-border/50 pt-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Boxes className="h-3.5 w-3.5" />
                      {project.resources || 0} {(project.resources || 0) === 1 ? "resource" : "resources"}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" />
                      {project.teamMembers || 1} team
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
