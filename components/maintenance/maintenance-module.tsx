"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Wrench,
  Search,
  Filter,
  Plus,
  Clock,
  PlayCircle,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  User,
  MapPin,
  ChevronRight,
  MoreHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { safeLookup } from "@/lib/status-utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ImportExportDropdown } from "@/components/shared/import-export-dropdown";
import { NewMaintenanceDialog } from "./new-maintenance-dialog";
import { cn } from "@/lib/utils";
import {
  useAppData,
  type MaintenanceStatus,
  type MaintenancePriority as Priority,
} from "@/lib/app-data-context";

const priorityConfig: Record<Priority, { label: string; color: string; order: number }> = {
  critical: { label: "Critical", color: "bg-destructive text-destructive-foreground", order: 0 },
  high: { label: "High", color: "bg-warning text-warning-foreground", order: 1 },
  medium: { label: "Medium", color: "bg-primary text-primary-foreground", order: 2 },
  low: { label: "Low", color: "bg-muted text-muted-foreground", order: 3 },
};

const statusConfig: Record<MaintenanceStatus, { label: string; icon: typeof Clock; color: string }> = {
  scheduled: { label: "Scheduled", icon: Clock, color: "text-muted-foreground" },
  "in-progress": { label: "In Progress", icon: PlayCircle, color: "text-primary" },
  completed: { label: "Completed", icon: CheckCircle2, color: "text-emerald-500" },
};

export function MaintenanceModule() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    maintenanceTasks: tasks,
    addMaintenanceTask,
    updateMaintenanceTask,
  } = useAppData();
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState<MaintenanceStatus | "all">("all");
  const [isNewTaskDialogOpen, setIsNewTaskDialogOpen] = useState(false);

  // Open new task dialog if action=new in URL
  useEffect(() => {
    if (searchParams.get("action") === "new") {
      setIsNewTaskDialogOpen(true);
      router.replace("/maintenance");
    }
  }, [searchParams, router]);

  const filteredTasks = tasks
    .filter((task) => {
      const matchesSearch =
        (task.itemName || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.description || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (task.id || "").toLowerCase().includes(searchQuery.toLowerCase());
      const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
      const matchesStatus = activeTab === "all" || task.status === activeTab;
      return matchesSearch && matchesPriority && matchesStatus;
    })
    .sort((a, b) => {
      const priorityA = safeLookup(priorityConfig, a.priority, { order: 99, label: a.priority, color: "" }).order;
      const priorityB = safeLookup(priorityConfig, b.priority, { order: 99, label: b.priority, color: "" }).order;
      const priorityDiff = priorityA - priorityB;
      if (priorityDiff !== 0) return priorityDiff;
      // Then by scheduled date
      return a.scheduledDate.getTime() - b.scheduledDate.getTime();
    });

  const stats = {
    total: tasks.length,
    scheduled: tasks.filter((t) => t.status === "scheduled").length,
    inProgress: tasks.filter((t) => t.status === "in-progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
    critical: tasks.filter((t) => t.priority === "critical" && t.status !== "completed").length,
  };

  const updateTaskStatus = (taskId: string, newStatus: MaintenanceStatus) => {
    const task = tasks.find((t) => t.id === taskId);
    updateMaintenanceTask(taskId, {
      status: newStatus,
      progress:
        newStatus === "completed"
          ? 100
          : newStatus === "in-progress"
            ? task?.progress || 10
            : 0,
    });
  };

  const handleAddTask = (newTask: {
    itemName: string;
    itemId: string;
    type: "repair" | "calibration" | "inspection" | "preventive";
    priority: "critical" | "high" | "medium" | "low";
    description: string;
    assignedTo: string;
    location: string;
    scheduledDate: string;
    estimatedDuration: string;
  }) => {
    addMaintenanceTask({
      id: `MNT-${Date.now()}`,
      itemName: newTask.itemName,
      itemId: newTask.itemId,
      type: newTask.type,
      status: "scheduled",
      priority: newTask.priority,
      description: newTask.description,
      assignedTo: newTask.assignedTo,
      location: newTask.location,
      scheduledDate: new Date(newTask.scheduledDate),
      estimatedDuration: newTask.estimatedDuration,
      createdAt: new Date(),
    });
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Maintenance</h1>
          <p className="text-muted-foreground">
            Manage maintenance tasks and repair workflows
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ImportExportDropdown
            onImport={async (file, type) => {
              await new Promise((resolve) => setTimeout(resolve, 2000));
              return { total: 10, success: 10, failed: 0, errors: [] };
            }}
          />
          <Button onClick={() => setIsNewTaskDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            New Task
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Tasks</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <div className="rounded-full bg-muted p-3">
                <Wrench className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Scheduled</p>
                <p className="text-2xl font-bold">{stats.scheduled}</p>
              </div>
              <div className="rounded-full bg-muted p-3">
                <Clock className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Progress</p>
                <p className="text-2xl font-bold">{stats.inProgress}</p>
              </div>
              <div className="rounded-full bg-primary/10 p-3">
                <PlayCircle className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className={cn(stats.critical > 0 && "border-destructive/50")}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Critical</p>
                <p className="text-2xl font-bold text-destructive">{stats.critical}</p>
              </div>
              <div className="rounded-full bg-destructive/10 p-3">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-40">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priorities</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Workflow Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as MaintenanceStatus | "all")} className="space-y-6">
        <TabsList>
          <TabsTrigger value="all" className="gap-2">
            All
            <Badge variant="secondary" className="ml-1">
              {stats.total}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="scheduled" className="gap-2">
            <Clock className="h-4 w-4" />
            Scheduled
            <Badge variant="secondary" className="ml-1">
              {stats.scheduled}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="in-progress" className="gap-2">
            <PlayCircle className="h-4 w-4" />
            In Progress
            <Badge variant="secondary" className="ml-1">
              {stats.inProgress}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="completed" className="gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Completed
            <Badge variant="secondary" className="ml-1">
              {stats.completed}
            </Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {/* Maintenance Queue */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Maintenance Queue</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollableModuleContainer size="hybrid" mobileNatural={true} className="p-1">
                <div className="space-y-4">
                  {filteredTasks.length === 0 ? (
                    <div className="py-12 text-center text-muted-foreground">
                      No maintenance records
                    </div>
                  ) : (
                    filteredTasks.map((task) => {
                      const statusInfo = safeLookup(statusConfig, task.status, {
                        label: task.status ?? "Unknown",
                        icon: Wrench,
                        color: "text-muted-foreground"
                      });
                      const prioInfo = safeLookup(priorityConfig, task.priority, {
                        label: task.priority ?? "Unknown",
                        color: "bg-muted text-muted-foreground border-border",
                        order: 99
                      });
                      const StatusIcon = statusInfo.icon;
                      return (
                        <div
                          key={task.id}
                          className="flex items-start gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/30"
                        >
                          {/* Priority Indicator */}
                          <div
                            className={cn(
                              "mt-1 h-3 w-3 rounded-full shrink-0",
                              task.priority === "critical" && "bg-destructive",
                              task.priority === "high" && "bg-warning",
                              task.priority === "medium" && "bg-primary",
                              task.priority === "low" && "bg-muted-foreground"
                            )}
                          />

                          {/* Task Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="font-medium">{task.itemName}</h4>
                                  <Badge variant="outline" className="text-xs">
                                    {task.id}
                                  </Badge>
                                  <Badge className={cn("text-xs", prioInfo.color)}>
                                    {prioInfo.label}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">
                                  {task.description}
                                </p>
                              </div>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="shrink-0">
                                    <MoreHorizontal className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem>View Details</DropdownMenuItem>
                                  <DropdownMenuItem>Edit Task</DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  {task.status === "scheduled" && (
                                    <DropdownMenuItem onClick={() => updateTaskStatus(task.id, "in-progress")}>
                                      <PlayCircle className="mr-2 h-4 w-4" />
                                      Start Work
                                    </DropdownMenuItem>
                                  )}
                                  {task.status === "in-progress" && (
                                    <DropdownMenuItem onClick={() => updateTaskStatus(task.id, "completed")}>
                                      <CheckCircle2 className="mr-2 h-4 w-4" />
                                      Mark Complete
                                    </DropdownMenuItem>
                                  )}
                                  {task.status !== "scheduled" && (
                                    <DropdownMenuItem onClick={() => updateTaskStatus(task.id, "scheduled")}>
                                      <Clock className="mr-2 h-4 w-4" />
                                      Move to Scheduled
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>

                            {/* Meta Info */}
                            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <StatusIcon className={cn("h-4 w-4", statusInfo.color)} />
                                <span>{statusInfo.label}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                <span>{task.scheduledDate.toLocaleDateString()}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                <span>{task.location}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <User className="h-4 w-4" />
                                <span>{task.assignedTo}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                <span>{task.estimatedDuration}</span>
                              </div>
                            </div>

                            {/* Progress Bar */}
                            {task.status === "in-progress" && task.progress !== undefined && (
                              <div className="mt-3">
                                <div className="flex items-center justify-between text-xs mb-1">
                                  <span className="text-muted-foreground">Progress</span>
                                  <span className="font-medium">{task.progress}%</span>
                                </div>
                                <Progress value={task.progress} className="h-2" />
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
        </TabsContent>
      </Tabs>

      <NewMaintenanceDialog
        open={isNewTaskDialogOpen}
        onOpenChange={setIsNewTaskDialogOpen}
        onSubmit={handleAddTask}
      />
    </div>
  );
}
