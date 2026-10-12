"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  Filter,
  Plus,
  Search,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { useDamage } from "./damage-context";
import { DamageReportForm } from "./damage-report-form";
import {
  STATUS_LABELS,
  SEVERITY_LABELS,
  STATUS_FLOW,
  CATEGORY_LABELS,
  STATUS_STYLES,
  SEVERITY_STYLES,
  type DamageStatus,
  type DamageReport,
} from "./damage-types";
import { safeLabel } from "@/lib/status-utils";

const formatDate = (date: Date) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));

const formatDateTime = (date: Date) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(date));

export function UserDamageModule() {
  const { user } = useAuth();
  const { getReportsForUser } = useDamage();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<DamageStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const myReports = user ? getReportsForUser(user.id) : [];

  const filtered = useMemo(() => {
    return myReports.filter((r) => {
      const matchesSearch =
        searchQuery === "" ||
        r.equipmentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.reportNumber.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || r.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [myReports, searchQuery, statusFilter]);

  const openCount = myReports.filter((r) => r.status !== "resolved").length;
  const resolvedCount = myReports.filter((r) => r.status === "resolved").length;

  const selected: DamageReport | null = selectedId
    ? myReports.find((r) => r.id === selectedId) ?? null
    : null;

  return (
    <div className="flex flex-col gap-6 flex-1 min-h-0 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Damage Reports
          </h1>
          <p className="mt-1 text-muted-foreground">
            Report damaged equipment and track repairs through to resolution.
          </p>
        </div>
        <Button
          className="w-fit gap-2"
          onClick={() => setIsFormOpen(true)}
        >
          <AlertTriangle className="h-4 w-4" />
          Report Damage
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <ShieldAlert className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {myReports.length}
              </p>
              <p className="text-sm text-muted-foreground">Total Reports</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
              <Wrench className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{openCount}</p>
              <p className="text-sm text-muted-foreground">In Progress</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
              <CheckCircle2 className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {resolvedCount}
              </p>
              <p className="text-sm text-muted-foreground">Resolved</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 flex-1 min-h-0">
        <div className="lg:col-span-2 flex flex-col min-h-0">
          <Card className="flex flex-col min-h-0 h-full">
            <CardHeader>
              <CardTitle>My Reports</CardTitle>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search reports..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select
                  value={statusFilter}
                  onValueChange={(v) =>
                    setStatusFilter(v as DamageStatus | "all")
                  }
                >
                  <SelectTrigger className="w-[180px]">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    {STATUS_FLOW.map((status) => (
                      <SelectItem key={status} value={status}>
                        {safeLabel(STATUS_LABELS, status)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 min-h-0 flex-col pt-0">
              <ScrollableModuleContainer size="flex" mobileNatural={true}>
                {filtered.length === 0 ? (
                  <Empty className="border">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <AlertTriangle />
                      </EmptyMedia>
                      <EmptyTitle>
                        {myReports.length === 0
                          ? "No damage reports yet"
                          : "No reports match your filters"}
                      </EmptyTitle>
                      <EmptyDescription>
                        Spotted a faulty tool or broken equipment? Report it so
                        the team can schedule a repair.
                      </EmptyDescription>
                    </EmptyHeader>
                    {myReports.length === 0 && (
                      <EmptyContent>
                        <Button
                          className="gap-2"
                          onClick={() => setIsFormOpen(true)}
                        >
                          <Plus className="h-4 w-4" />
                          Report Damage
                        </Button>
                      </EmptyContent>
                    )}
                  </Empty>
                ) : (
                  <div className="space-y-2 pr-1">
                    {filtered.map((report) => {
                      const isSelected = selectedId === report.id;
                      return (
                        <button
                          key={report.id}
                          type="button"
                          onClick={() => setSelectedId(report.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-all",
                            isSelected
                              ? "border-primary bg-primary/5"
                              : "border-border/50 hover:bg-muted/50"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={cn(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                                report.status === "resolved"
                                  ? "bg-success/10"
                                  : "bg-destructive/10"
                              )}
                            >
                              {report.status === "resolved" ? (
                                <CheckCircle2 className="h-4 w-4 text-success" />
                              ) : (
                                <ShieldAlert className="h-4 w-4 text-destructive" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {report.equipmentName}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground">
                                {report.reportNumber} ·{" "}
                                {formatDate(report.reportedDate)}
                              </p>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <Badge
                              variant="outline"
                              className={cn(
                                "hidden text-xs sm:inline-flex",
                                safeLabel(SEVERITY_STYLES, report.severity, "border-border text-muted-foreground")
                              )}
                            >
                              {safeLabel(SEVERITY_LABELS, report.severity)}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs",
                                safeLabel(STATUS_STYLES, report.status, "bg-muted text-muted-foreground")
                              )}
                            >
                              {safeLabel(STATUS_LABELS, report.status)}
                            </Badge>
                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </ScrollableModuleContainer>
            </CardContent>
          </Card>
        </div>

        {/* Detail / workflow */}
        <div className="lg:col-span-1 flex flex-col min-h-0">
          <Card className="flex flex-col min-h-0 h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-primary" />
                Report Status
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 min-h-0 flex-col pt-0">
              <ScrollableModuleContainer size="flex" mobileNatural={true}>
                {selected ? (
                  <div className="space-y-4">
                    <div className="rounded-lg border border-border/50 p-4">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            safeLabel(SEVERITY_STYLES, selected.severity, "border-border text-muted-foreground")
                          )}
                        >
                          {safeLabel(SEVERITY_LABELS, selected.severity)} severity
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {safeLabel(CATEGORY_LABELS, selected.category)}
                        </span>
                      </div>
                      <h3 className="mt-2 font-semibold text-foreground">
                        {selected.equipmentName}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {selected.description}
                      </p>
                    </div>

                    {/* Workflow progress */}
                    <div className="relative space-y-4 pl-6 before:absolute before:left-[11px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-border">
                      {STATUS_FLOW.map((status) => {
                        const currentIndex = STATUS_FLOW.indexOf(selected.status);
                        const stepIndex = STATUS_FLOW.indexOf(status);
                        const done = stepIndex < currentIndex;
                        const current = stepIndex === currentIndex;
                        return (
                          <div key={status} className="relative">
                            <span
                              className={cn(
                                "absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-background",
                                done
                                  ? "border-success"
                                  : current
                                    ? "border-primary"
                                    : "border-dashed border-muted-foreground/40"
                              )}
                            >
                              {done ? (
                                <CheckCircle2 className="h-3 w-3 text-success" />
                              ) : (
                                <CircleDot
                                  className={cn(
                                    "h-3 w-3",
                                    current
                                      ? "text-primary"
                                      : "text-muted-foreground/40"
                                  )}
                                />
                              )}
                            </span>
                            <p
                              className={cn(
                                "text-sm font-medium",
                                done || current
                                  ? "text-foreground"
                                  : "text-muted-foreground"
                              )}
                            >
                              {safeLabel(STATUS_LABELS, status)}
                            </p>
                            {current && (
                              <p className="text-xs text-muted-foreground">
                                Updated {formatDateTime(selected.updatedDate)}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {selected.maintenance && (
                      <div className="rounded-lg border border-border/50 bg-muted/30 p-3 text-sm">
                        <p className="font-medium text-foreground">
                          Maintenance {selected.maintenance.id}
                        </p>
                        <p className="mt-1 text-muted-foreground">
                          Assigned to {selected.maintenance.assignedTo} ·
                          scheduled {formatDate(selected.maintenance.scheduledDate)}
                        </p>
                      </div>
                    )}

                    {selected.comments.length > 0 && (
                      <div className="space-y-2 border-t border-border/50 pt-4">
                        <p className="text-sm font-medium text-foreground">
                          Activity
                        </p>
                        {selected.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className={cn(
                              "rounded-lg p-3 text-sm",
                              comment.system
                                ? "bg-muted/40"
                                : "bg-primary/5"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-medium text-foreground">
                                {comment.author}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {formatDateTime(comment.timestamp)}
                              </p>
                            </div>
                            <p className="mt-1 text-muted-foreground">
                              {comment.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 py-8 text-center">
                    <ShieldAlert className="h-10 w-10 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      Select a report to follow its repair progress.
                    </p>
                  </div>
                )}
              </ScrollableModuleContainer>
            </CardContent>
          </Card>
        </div>
      </div>

      <DamageReportForm open={isFormOpen} onOpenChange={setIsFormOpen} />
    </div>
  );
}
