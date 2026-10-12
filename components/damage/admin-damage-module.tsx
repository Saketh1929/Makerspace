"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  CircleDot,
  Filter,
  Loader2,
  Search,
  ShieldAlert,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useDamage } from "./damage-context";
import { CreateMaintenanceDialog } from "./create-maintenance-dialog";
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_STYLES,
  STATUS_FLOW,
  STATUS_LABELS,
  STATUS_STYLES,
  type DamageReport,
  type DamageSeverity,
  type DamageStatus,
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

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function AdminDamageModule() {
  const {
    reports,
    unreadCount,
    markNotificationsRead,
    markUnderReview,
    markInProgress,
    markResolved,
  } = useDamage();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<DamageStatus | "all">("all");
  const [severityFilter, setSeverityFilter] = useState<DamageSeverity | "all">(
    "all"
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isMaintenanceOpen, setIsMaintenanceOpen] = useState(false);

  const selected: DamageReport | null = selectedId
    ? reports.find((r) => r.id === selectedId) ?? null
    : null;

  const filtered = useMemo(() => {
    return reports
      .filter((r) => {
        const matchesSearch =
          searchQuery === "" ||
          r.equipmentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          r.reportNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (r.reportedBy?.name ?? "Unknown User").toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus =
          statusFilter === "all" || r.status === statusFilter;
        const matchesSeverity =
          severityFilter === "all" || r.severity === severityFilter;
        return matchesSearch && matchesStatus && matchesSeverity;
      })
      .sort(
        (a, b) =>
          new Date(b.reportedDate).getTime() -
          new Date(a.reportedDate).getTime()
      );
  }, [reports, searchQuery, statusFilter, severityFilter]);

  const stats = useMemo(() => {
    return {
      reported: reports.filter((r) => r.status === "reported").length,
      active: reports.filter(
        (r) => r.status !== "reported" && r.status !== "resolved"
      ).length,
      resolved: reports.filter((r) => r.status === "resolved").length,
    };
  }, [reports]);

  const openDetail = (id: string) => {
    setSelectedId(id);
    if (unreadCount > 0) markNotificationsRead();
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-6 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Damage Reports Queue
          </h1>
          <p className="mt-1 text-muted-foreground">
            Review reported equipment damage, schedule repairs, and resolve
            issues.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            className="w-fit gap-2"
            onClick={markNotificationsRead}
          >
            <Bell className="h-4 w-4 text-destructive" />
            {unreadCount} new {unreadCount === 1 ? "report" : "reports"}
          </Button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <ShieldAlert className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {reports.length}
              </p>
              <p className="text-sm text-muted-foreground">Total Reports</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {stats.reported}
              </p>
              <p className="text-sm text-muted-foreground">Awaiting Review</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
              <Wrench className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {stats.active}
              </p>
              <p className="text-sm text-muted-foreground">In Workflow</p>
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
                {stats.resolved}
              </p>
              <p className="text-sm text-muted-foreground">Resolved</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Queue table */}
      <Card className="flex flex-1 min-h-0 flex-col">
        <CardContent className="flex flex-1 min-h-0 flex-col p-4 sm:p-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by equipment, reporter, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={severityFilter}
              onValueChange={(v) =>
                setSeverityFilter(v as DamageSeverity | "all")
              }
            >
              <SelectTrigger className="w-[150px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severity</SelectItem>
                {(
                  Object.entries(SEVERITY_LABELS) as [DamageSeverity, string][]
                ).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(v) => setStatusFilter(v as DamageStatus | "all")}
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

          <ScrollableModuleContainer size="flex" mobileNatural={false} className="rounded-md border">
            <Table>
              <TableHeader className="sticky top-0 z-10 bg-card border-b">
                <TableRow>
                  <TableHead className="bg-card">Equipment Name</TableHead>
                  <TableHead className="bg-card">Reported By</TableHead>
                  <TableHead className="bg-card">Severity</TableHead>
                  <TableHead className="bg-card">Date Reported</TableHead>
                  <TableHead className="bg-card">Status</TableHead>
                  <TableHead className="bg-card text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-10 text-center text-sm text-muted-foreground"
                    >
                      No damage reports match your filters.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((report) => (
                    <TableRow
                      key={report.id}
                      className="cursor-pointer"
                      onClick={() => openDetail(report.id)}
                    >
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {report.equipmentName}
                        </div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {report.reportNumber} ·{" "}
                          {safeLabel(CATEGORY_LABELS, report.category)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-7 w-7">
                            <AvatarFallback className="bg-muted text-xs text-muted-foreground">
                              {getInitials(report.reportedBy?.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {report.reportedBy?.name ?? "Unknown User"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {report.reportedBy?.department ?? "Unknown Department"}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            safeLabel(SEVERITY_STYLES, report.severity, "border-border text-muted-foreground")
                          )}
                        >
                          {safeLabel(SEVERITY_LABELS, report.severity)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(report.reportedDate)}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs",
                            safeLabel(STATUS_STYLES, report.status, "bg-muted text-muted-foreground")
                          )}
                        >
                          {safeLabel(STATUS_LABELS, report.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDetail(report.id);
                          }}
                        >
                          Review
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollableModuleContainer>
        </CardContent>
      </Card>

      {/* Detail sheet */}
      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelectedId(null)}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {selected && (
            <>
              <SheetHeader>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn("text-xs", safeLabel(SEVERITY_STYLES, selected.severity, "border-border text-muted-foreground"))}
                  >
                    {safeLabel(SEVERITY_LABELS, selected.severity)}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={cn("text-xs", safeLabel(STATUS_STYLES, selected.status, "bg-muted text-muted-foreground"))}
                  >
                    {safeLabel(STATUS_LABELS, selected.status)}
                  </Badge>
                </div>
                <SheetTitle className="mt-2">
                  {selected.equipmentName}
                </SheetTitle>
                <SheetDescription className="font-mono">
                  {selected.reportNumber} · {safeLabel(CATEGORY_LABELS, selected.category)}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-6 p-4">
                {/* Reporter */}
                <div className="flex items-center gap-3 rounded-lg border border-border/50 p-3">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-muted text-xs text-muted-foreground">
                      {getInitials(selected.reportedBy?.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {selected.reportedBy?.name ?? "Unknown User"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selected.reportedBy?.department ?? "Unknown Department"} ·{" "}
                      {formatDate(selected.reportedDate)}
                    </p>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Description
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {selected.description}
                  </p>
                  {selected.additionalComments && (
                    <p className="mt-2 rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">
                      {selected.additionalComments}
                    </p>
                  )}
                </div>

                {/* Images */}
                {selected.images.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-medium text-foreground">
                      Attached Images
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selected.images.map((img) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={img.id}
                          src={img.url || "/placeholder.svg"}
                          alt={img.name}
                          className="h-20 w-20 rounded-lg border border-border/60 object-cover"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Workflow */}
                <div>
                  <p className="mb-3 text-sm font-medium text-foreground">
                    Workflow
                  </p>
                  <div className="relative space-y-3 pl-6 before:absolute before:left-[11px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-border">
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
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Maintenance */}
                {selected.maintenance && (
                  <div className="rounded-lg border border-border/50 bg-muted/30 p-3 text-sm">
                    <p className="font-medium text-foreground">
                      Maintenance {selected.maintenance.id}
                    </p>
                    <p className="mt-1 capitalize text-muted-foreground">
                      {selected.maintenance.type} · {selected.maintenance.priority}{" "}
                      priority
                    </p>
                    <p className="text-muted-foreground">
                      {selected.maintenance.assignedTo} · scheduled{" "}
                      {formatDate(selected.maintenance.scheduledDate)}
                    </p>
                  </div>
                )}

                {/* Activity log */}
                {selected.comments.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      Activity
                    </p>
                    {selected.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className={cn(
                          "rounded-lg p-3 text-sm",
                          comment.system ? "bg-muted/40" : "bg-primary/5"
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

                {/* Admin actions */}
                <div className="space-y-2 border-t border-border/50 pt-4">
                  <p className="text-sm font-medium text-foreground">
                    Admin Actions
                  </p>
                  {selected.status === "reported" && (
                    <Button
                      className="w-full gap-2"
                      onClick={() => markUnderReview(selected.id)}
                    >
                      <Loader2 className="h-4 w-4" />
                      Mark Under Review
                    </Button>
                  )}
                  {(selected.status === "reported" ||
                    selected.status === "under-review") && (
                    <Button
                      variant={
                        selected.status === "under-review"
                          ? "default"
                          : "outline"
                      }
                      className="w-full gap-2"
                      onClick={() => setIsMaintenanceOpen(true)}
                    >
                      <Wrench className="h-4 w-4" />
                      Create Maintenance Request
                    </Button>
                  )}
                  {selected.status === "maintenance-scheduled" && (
                    <Button
                      className="w-full gap-2"
                      onClick={() => markInProgress(selected.id)}
                    >
                      <CircleDot className="h-4 w-4" />
                      Mark In Progress
                    </Button>
                  )}
                  {selected.status === "in-progress" && (
                    <Button
                      className="w-full gap-2"
                      onClick={() => markResolved(selected.id)}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Resolved
                    </Button>
                  )}
                  {selected.status === "resolved" && (
                    <div className="flex items-center gap-2 rounded-lg border border-success/20 bg-success/5 p-3 text-sm text-success">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      This report is resolved and the equipment is back in
                      service.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <CreateMaintenanceDialog
        open={isMaintenanceOpen}
        onOpenChange={setIsMaintenanceOpen}
        reportId={selected?.id ?? null}
        equipmentName={selected?.equipmentName}
      />
    </div>
  );
}
