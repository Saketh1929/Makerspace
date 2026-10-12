"use client";

import { useState } from "react";
import {
  ArrowUpDown,
  Users,
  Calendar,
  User,
  Building,
  FileText,
  CheckCircle,
  Clock,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AssignmentHistoryEntry, SortOrder } from "../inventory-types";
import { cn } from "@/lib/utils";
import { safeLookup } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

interface AssignmentHistoryTabProps {
  data: AssignmentHistoryEntry[];
}

const statusConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  active: {
    label: "Active",
    icon: Clock,
    className: "bg-success/10 text-success border-success/20",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle,
    className: "bg-muted text-muted-foreground border-muted-foreground/20",
  },
  transferred: {
    label: "Transferred",
    icon: ArrowRight,
    className: "bg-primary/10 text-primary border-primary/20",
  },
};

export function AssignmentHistoryTab({ data }: AssignmentHistoryTabProps) {
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const sortedData = [...data].sort((a, b) => {
    if (sortOrder === "newest") {
      return b.startDate.getTime() - a.startDate.getTime();
    }
    return a.startDate.getTime() - b.startDate.getTime();
  });

  const activeCount = data.filter((d) => d.status === "active").length;

  return (
    <div className="min-w-0 space-y-6">
      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Assignments</p>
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
                <p className="text-xs text-muted-foreground">Active Assignments</p>
                <p className="text-xl font-semibold text-foreground">{activeCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sort Control */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          Assignment History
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

      {/* Assignments List */}
      <ScrollableModuleContainer size="flex" mobileNatural={false}>
        <div className="space-y-4 pr-1 pb-1">
          {sortedData.map((entry) => {
            const statusInfo = safeLookup(statusConfig, entry.status, {
              label: entry.status ?? "Unknown",
              icon: FileText,
              className: "text-muted-foreground",
            });
            const StatusIcon = statusInfo.icon;
            return (
              <Card
                key={entry.id}
                className={cn(
                  "border-border/50 overflow-hidden",
                  entry.status === "active" && "border-l-4 border-l-success"
                )}
              >
                <CardContent className="p-0">
                  <div className="flex items-start gap-4 p-4">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h4 className="font-medium text-foreground">
                            {entry.assignedTo}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <User className="h-3.5 w-3.5" />
                              Assigned by {entry.assignedBy}
                            </span>
                            {entry.project && (
                              <span className="flex items-center gap-1">
                                <FileText className="h-3.5 w-3.5" />
                                {entry.project}
                              </span>
                            )}
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn("font-medium gap-1", statusInfo.className)}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          {statusInfo.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="h-4 w-4" />
                        <span>
                          {entry.startDate.toLocaleDateString()}
                          {entry.endDate && (
                            <>
                              {" - "}
                              {entry.endDate.toLocaleDateString()}
                            </>
                          )}
                          {!entry.endDate && entry.status === "active" && (
                            <span className="ml-1 text-success">(Ongoing)</span>
                          )}
                        </span>
                      </div>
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
          <Users className="mb-2 h-8 w-8" />
          <p className="text-sm">No assignment history found</p>
        </div>
      )}
    </div>
  );
}
