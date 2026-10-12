"use client";

import { useState } from "react";
import {
  ArrowUpDown,
  AlertTriangle,
  Calendar,
  User,
  CheckCircle,
  Clock,
  Eye,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DamageReportEntry, SortOrder } from "../inventory-types";
import { cn } from "@/lib/utils";
import { safeLookup } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

interface DamageReportsTabProps {
  data: DamageReportEntry[];
}

const severityConfig: Record<string, { label: string; className: string; bgClassName: string }> = {
  minor: {
    label: "Minor",
    className: "bg-warning/10 text-warning border-warning/20",
    bgClassName: "bg-warning/10",
  },
  moderate: {
    label: "Moderate",
    className: "bg-chart-4/10 text-chart-4 border-chart-4/20",
    bgClassName: "bg-chart-4/10",
  },
  severe: {
    label: "Severe",
    className: "bg-destructive/10 text-destructive border-destructive/20",
    bgClassName: "bg-destructive/10",
  },
};

const statusConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  open: {
    label: "Open",
    icon: AlertCircle,
    className: "text-destructive",
  },
  "in-review": {
    label: "In Review",
    icon: Eye,
    className: "text-warning",
  },
  resolved: {
    label: "Resolved",
    icon: CheckCircle,
    className: "text-success",
  },
};

export function DamageReportsTab({ data }: DamageReportsTabProps) {
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const sortedData = [...data].sort((a, b) => {
    if (sortOrder === "newest") {
      return b.reportedDate.getTime() - a.reportedDate.getTime();
    }
    return a.reportedDate.getTime() - b.reportedDate.getTime();
  });

  const openCount = data.filter((d) => d.status === "open").length;
  const resolvedCount = data.filter((d) => d.status === "resolved").length;

  return (
    <div className="min-w-0 space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-destructive/10">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Reports</p>
                <p className="text-xl font-semibold text-foreground">{data.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
                <AlertCircle className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Open Issues</p>
                <p className="text-xl font-semibold text-foreground">{openCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                <CheckCircle className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Resolved</p>
                <p className="text-xl font-semibold text-foreground">{resolvedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sort Control */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          Damage Reports
        </h3>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setSortOrder(sortOrder === "newest" ? "oldest" : "newest")}
          className="gap-2"
        >
          <ArrowUpDown className="h-4 w-4" />
          {sortOrder === "newest" ? "Newest First" : "Oldest First"}
        </Button>
      </div>

      {/* Reports List */}
      <ScrollableModuleContainer size="flex" mobileNatural={false}>
        <div className="space-y-4 pr-1 pb-1">
          {sortedData.map((entry) => {
            const statusInfo = safeLookup(statusConfig, entry.status, {
              label: entry.status ?? "Unknown",
              icon: FileText,
              className: "text-muted-foreground",
            });
            const severityInfo = safeLookup(severityConfig, entry.severity, {
              label: entry.severity ?? "Unknown",
              className: "border-border text-muted-foreground",
              bgClassName: "bg-muted",
            });
            const StatusIcon = statusInfo.icon;
            return (
              <Card
                key={entry.id}
                className={cn(
                  "border-border/50 overflow-hidden",
                  entry.status === "open" && "border-l-4 border-l-destructive"
                )}
              >
                <CardContent className="p-0">
                  <div className="flex items-start gap-4 p-4">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                        severityInfo.bgClassName
                      )}
                    >
                      <AlertTriangle
                        className={cn(
                          "h-5 w-5",
                          entry.severity === "severe"
                            ? "text-destructive"
                            : entry.severity === "moderate"
                            ? "text-chart-4"
                            : "text-warning"
                        )}
                      />
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="font-medium text-foreground">
                            {entry.description}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <User className="h-3.5 w-3.5" />
                              {entry.reportedBy}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {entry.reportedDate.toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={cn("font-medium", severityInfo.className)}
                          >
                            {severityInfo.label}
                          </Badge>
                          <div
                            className={cn(
                              "flex items-center gap-1 text-sm",
                              statusInfo.className
                            )}
                          >
                            <StatusIcon className="h-4 w-4" />
                            {statusInfo.label}
                          </div>
                        </div>
                      </div>
                      {entry.resolution && (
                        <div className="rounded-lg bg-success/5 border border-success/20 p-3">
                          <p className="text-sm text-foreground">
                            <span className="font-medium text-success">Resolution:</span>{" "}
                            {entry.resolution}
                          </p>
                          {entry.resolvedDate && (
                            <p className="mt-1 text-xs text-muted-foreground">
                              Resolved on {entry.resolvedDate.toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </ScrollableModuleContainer>

      {data.length === 0 && (
        <div className="flex h-32 flex-col items-center justify-center text-muted-foreground">
          <AlertTriangle className="mb-2 h-8 w-8" />
          <p className="text-sm">No damage reports found</p>
        </div>
      )}
    </div>
  );
}
