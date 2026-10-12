"use client";

import { useRouter } from "next/navigation";
import { AlertCircle, ChevronRight, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { useAppData } from "@/lib/app-data-context";
import { safeLookup } from "@/lib/status-utils";

type ProjectStatus = "active" | "on-hold" | "completed" | "planning";

const statusConfig: Record<ProjectStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-success/10 text-success" },
  "on-hold": { label: "On Hold", className: "bg-warning/10 text-warning" },
  completed: { label: "Completed", className: "bg-primary/10 text-primary" },
  planning: { label: "Planning", className: "bg-chart-5/10 text-chart-5" },
};

export function ProjectsOverview() {
  const router = useRouter();
  const { projects } = useAppData();
  
  // Show only non-completed projects, limited to 3 for the dashboard view
  const displayProjects = projects
    .filter((p) => p.status !== "completed")
    .slice(0, 3);

  return (
    <Card className="h-full min-h-0 border border-border bg-card">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-lg font-semibold text-foreground">Projects Overview</CardTitle>
        <Button 
          variant="ghost" 
          size="sm" 
          className="text-primary hover:bg-primary/5 transition-colors"
          onClick={() => router.push("/projects")}
        >
          View All
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col">
        <ScrollableModuleContainer size="flex" mobileNatural={false}>
          <div className="space-y-4 pr-1">
            {displayProjects.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No active projects
              </div>
            ) : (
              displayProjects.map((project) => (
                <div
                  key={project.id}
                  onClick={() => router.push(`/projects?id=${project.id}`)}
                  className="group rounded-lg border border-border bg-card p-4 transition-all duration-200 hover:bg-muted/50 hover:shadow-sm cursor-pointer active:scale-[0.99] select-none"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium text-foreground">{project.name}</h4>
                        {(() => {
                          const statusInfo = safeLookup(statusConfig, project.status, {
                            label: project.status ?? "Unknown",
                            className: "bg-muted/10 text-muted-foreground",
                          });
                          return (
                            <Badge className={cn("text-xs", statusInfo.className)}>
                              {statusInfo.label}
                            </Badge>
                          );
                        })()}
                      </div>
                      <p className="text-xs text-muted-foreground">Lead: {project.lead}</p>
                    </div>
                    {project.alerts > 0 && (
                      <div className="flex items-center gap-1 text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-xs font-medium">{project.alerts}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium text-foreground">{project.progress}%</span>
                    </div>
                    <Progress value={project.progress} className="h-1.5" />
                  </div>

                  <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      <span>{project.resources} resources</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollableModuleContainer>
      </CardContent>
    </Card>
  );
}
