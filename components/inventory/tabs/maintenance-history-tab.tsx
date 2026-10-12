"use client";

import { useState } from "react";
import {
  ArrowUpDown,
  Wrench,
  Calendar,
  IndianRupee,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  Timer,
  CircleDashed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MaintenanceHistoryEntry, SortOrder } from "../inventory-types";
import { cn, formatCurrency } from "@/lib/utils";
import { safeLookup } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

interface MaintenanceHistoryTabProps {
  data: MaintenanceHistoryEntry[];
}

const typeConfig: Record<string, { label: string; className: string }> = {
  scheduled: {
    label: "Scheduled",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  unscheduled: {
    label: "Unscheduled",
    className: "bg-warning/10 text-warning border-warning/20",
  },
  repair: {
    label: "Repair",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  calibration: {
    label: "Calibration",
    className: "bg-success/10 text-success border-success/20",
  },
};

const statusConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  completed: {
    label: "Completed",
    icon: CheckCircle,
    className: "text-success",
  },
  "in-progress": {
    label: "In Progress",
    icon: Timer,
    className: "text-warning",
  },
  scheduled: {
    label: "Scheduled",
    icon: Clock,
    className: "text-primary",
  },
};

export function MaintenanceHistoryTab({ data }: MaintenanceHistoryTabProps) {
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const sortedData = [...data].sort((a, b) => {
    if (sortOrder === "newest") {
      return b.date.getTime() - a.date.getTime();
    }
    return a.date.getTime() - b.date.getTime();
  });

  const totalCost = data.reduce((sum, entry) => sum + (entry.cost || 0), 0);
  const completedCount = data.filter((d) => d.status === "completed").length;

  return (
    <div className="min-w-0 space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Wrench className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Maintenance</p>
                <p className="text-xl font-semibold text-foreground">{data.length}</p>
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
                <p className="text-xs text-muted-foreground">Completed</p>
                <p className="text-xl font-semibold text-foreground">{completedCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
                <IndianRupee className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Cost</p>
                <p className="text-xl font-semibold text-foreground">
                  {formatCurrency(totalCost)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sort Control */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          Maintenance Records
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

      {/* Maintenance List */}
      <ScrollableModuleContainer size="flex" mobileNatural={false}>
        <div className="space-y-4 pr-1 pb-1">
          {sortedData.map((entry) => {
            const statusInfo = safeLookup(statusConfig, entry.status, {
              label: entry.status ?? "Unknown",
              icon: CircleDashed,
              className: "text-muted-foreground",
            });
            const typeInfo = safeLookup(typeConfig, entry.type, {
              label: entry.type ?? "Unknown",
              className: "text-muted-foreground border-border bg-muted",
            });
            const StatusIcon = statusInfo.icon;
            return (
              <Card key={entry.id} className="border-border/50 overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex items-start gap-4 p-4">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                        entry.type === "repair"
                          ? "bg-destructive/10"
                          : entry.type === "calibration"
                          ? "bg-success/10"
                          : "bg-primary/10"
                      )}
                    >
                      <Wrench
                        className={cn(
                          "h-5 w-5",
                          entry.type === "repair"
                            ? "text-destructive"
                            : entry.type === "calibration"
                            ? "text-success"
                            : "text-primary"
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
                              {entry.technicianName}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {entry.date.toLocaleDateString()}
                            </span>
                            {entry.cost && (
                              <span className="flex items-center gap-1">
                                <IndianRupee className="h-3.5 w-3.5" />
                                {formatCurrency(entry.cost).replace('₹', '')}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={cn("font-medium", typeInfo.className)}
                          >
                            {typeInfo.label}
                          </Badge>
                          <div className={cn("flex items-center gap-1 text-sm", statusInfo.className)}>
                            <StatusIcon className="h-4 w-4" />
                            {statusInfo.label}
                          </div>
                        </div>
                      </div>
                      {entry.parts && entry.parts.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {entry.parts.map((part, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">
                              {part}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {entry.notes && (
                        <p className="text-sm text-muted-foreground">{entry.notes}</p>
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
          <Wrench className="mb-2 h-8 w-8" />
          <p className="text-sm">No maintenance history found</p>
        </div>
      )}
    </div>
  );
}
