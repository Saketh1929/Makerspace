"use client";

import { useState } from "react";
import { ArrowUpDown, User, Calendar, FileText, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UsageHistoryEntry, SortOrder } from "../inventory-types";
import { cn } from "@/lib/utils";
import { safeLookup } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

interface UsageHistoryTabProps {
  data: UsageHistoryEntry[];
}

const actionConfig: Record<string, { label: string; className: string }> = {
  "checked-out": {
    label: "Checked Out",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  returned: {
    label: "Returned",
    className: "bg-success/10 text-success border-success/20",
  },
  used: {
    label: "Used",
    className: "bg-warning/10 text-warning border-warning/20",
  },
};

export function UsageHistoryTab({ data }: UsageHistoryTabProps) {
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const sortedData = [...data].sort((a, b) => {
    if (sortOrder === "newest") {
      return b.startDate.getTime() - a.startDate.getTime();
    }
    return a.startDate.getTime() - b.startDate.getTime();
  });

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          Usage History ({data.length} records)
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

      <ScrollableModuleContainer size="flex" mobileNatural={false} className="rounded-lg border border-border/50">
        <Table>
          <TableHeader className="sticky top-0 z-10 bg-card border-b">
            <TableRow className="bg-muted/30 hover:bg-muted/30">
              <TableHead className="bg-card font-semibold">User</TableHead>
              <TableHead className="bg-card font-semibold">Action</TableHead>
              <TableHead className="bg-card font-semibold">Date</TableHead>
              <TableHead className="bg-card font-semibold">Duration</TableHead>
              <TableHead className="bg-card font-semibold">Project</TableHead>
              <TableHead className="bg-card font-semibold">Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((entry) => (
              <TableRow key={entry.id} className="group">
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <User className="h-4 w-4" />
                    </div>
                    <span className="font-medium text-foreground">{entry.userName}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {(() => {
                    const actionInfo = safeLookup(actionConfig, entry.action, {
                      label: entry.action ?? "Unknown",
                      className: "bg-muted text-muted-foreground",
                    });
                    return (
                      <Badge
                        variant="outline"
                        className={cn("font-medium", actionInfo.className)}
                      >
                        {actionInfo.label}
                        {entry.quantity && ` (${entry.quantity})`}
                      </Badge>
                    );
                  })()}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {entry.startDate.toLocaleDateString()}
                  </div>
                </TableCell>
                <TableCell>
                  {entry.endDate ? (
                    <span className="text-sm text-muted-foreground">
                      {formatDuration(entry.startDate, entry.endDate)}
                    </span>
                  ) : (
                    <Badge variant="secondary" className="bg-primary/10 text-primary">
                      Ongoing
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  {entry.project ? (
                    <div className="flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-foreground">{entry.project}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">-</span>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {entry.notes || "-"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </ScrollableModuleContainer>

      {data.length === 0 && (
        <div className="flex h-32 flex-col items-center justify-center text-muted-foreground">
          <FileText className="mb-2 h-8 w-8" />
          <p className="text-sm">No usage history found</p>
        </div>
      )}
    </div>
  );
}

function formatDuration(start: Date, end: Date): string {
  const diffMs = end.getTime() - start.getTime();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) {
    const remainingHours = diffHours % 24;
    return remainingHours > 0 ? `${diffDays}d ${remainingHours}h` : `${diffDays}d`;
  }
  return `${diffHours}h`;
}
