"use client";

import { useCallback, useEffect, useMemo, useState, type ElementType } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter, RotateCcw, CheckCircle2, XCircle, Clock3, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { safeLookup, safeLabel } from "@/lib/status-utils";
import { useAppData } from "@/lib/app-data-context";
import { toast } from "sonner";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

type ReturnStatus = "pending" | "approved" | "rejected";

interface ReturnRequestRecord {
  id: string;
  assignmentId: string;
  requestedById?: string | null;
  requestedByName?: string | null;
  requestedByEmail?: string | null;
  resourceName: string;
  quantity: number;
  requestedAt?: string;
  condition?: "good" | "minor-wear" | "damaged" | string;
  reason?: string;
  status: ReturnStatus;
  reviewedById?: string | null;
  approvedById?: string | null;
  approvedAt?: string;
  rejectedAt?: string;
  assignmentStatus?: string;
  dueDate?: string;
  notes?: string;
}

const STATUS_CONFIG: Record<ReturnStatus, { label: string; className: string; icon: ElementType }> = {
  pending: {
    label: "Pending",
    className: "bg-warning/10 text-warning border-warning/20",
    icon: Clock3,
  },
  approved: {
    label: "Approved",
    className: "bg-success/10 text-success border-success/20",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Rejected",
    className: "bg-destructive/10 text-destructive border-destructive/20",
    icon: XCircle,
  },
};

const CONDITION_LABELS: Record<string, string> = {
  good: "Good",
  "minor-wear": "Minor Wear",
  damaged: "Damaged",
};

function formatDate(value?: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function ReturnsModule() {
  const { user } = useAuth();
  const { fetchData } = useAppData();
  const [requests, setRequests] = useState<ReturnRequestRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ReturnStatus | "all">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetch("/api/returns?view=requests");
      const data = await res.json();
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error || "Failed to load return requests.");
      }
      setRequests(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error("Failed to load return requests:", error);
      toast.error(error.message || "Failed to load return requests.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesSearch =
        searchQuery === "" ||
        request.requestedByName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        request.resourceName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" || request.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [requests, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: requests.length,
      pending: requests.filter((request) => request.status === "pending").length,
      approved: requests.filter((request) => request.status === "approved").length,
      rejected: requests.filter((request) => request.status === "rejected").length,
    };
  }, [requests]);

  const updateRequest = async (returnId: string, action: "approve" | "reject") => {
    if (!user) return;
    setBusyId(returnId);
    try {
      const res = await fetch("/api/returns", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          returnId,
          approvedById: user.id,
          approvedByName: user.name,
        }),
      });

      const data = await res.json();
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error || "Failed to update return request.");
      }

      toast.success(action === "approve" ? "Return approved." : "Return rejected.");
      await fetchRequests();
      await fetchData();
    } catch (error: any) {
      console.error("Failed to update return request:", error);
      toast.error(error.message || "Failed to update return request.");
    } finally {
      setBusyId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-border/50 bg-card">
        <p className="animate-pulse text-muted-foreground">Loading return requests...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent space-y-6">
      {/* Required for Request-Management-style hybrid scrolling. Do not modify without validating Requests, Returns, and Projects. */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Return Requests</h1>
          <p className="mt-1 text-muted-foreground">
            Review return submissions, approve completed handbacks, or reject requests when needed.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4 shrink-0">
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <RotateCcw className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{counts.total}</p>
              <p className="text-sm text-muted-foreground">Total Requests</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
              <Clock3 className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{counts.pending}</p>
              <p className="text-sm text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
              <CheckCircle2 className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{counts.approved}</p>
              <p className="text-sm text-muted-foreground">Approved</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
              <XCircle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{counts.rejected}</p>
              <p className="text-sm text-muted-foreground">Rejected</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Required for Request-Management-style hybrid scrolling. Do not modify without validating Requests, Returns, and Projects. */}
      <Card className="border-border/50">
        <CardHeader className="space-y-4">
          <CardTitle>All Return Requests</CardTitle>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search user or resource..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as ReturnStatus | "all")}
            >
              <SelectTrigger className="w-full lg:w-[180px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                {Object.entries(STATUS_CONFIG).map(([value, config]) => (
                  <SelectItem key={value} value={value}>
                    {config.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <ScrollableModuleContainer size="hybrid" mobileNatural={true} className="p-4 pt-1">
            {filteredRequests.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/60 px-4 py-12 text-center">
                <RotateCcw className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="font-medium text-foreground">No return requests found</p>
                  <p className="text-sm text-muted-foreground">
                    {requests.length === 0
                      ? "There are no resource return requests yet."
                      : "Try adjusting your search or status filter."}
                  </p>
                </div>
              </div>
            ) : (
              filteredRequests.map((request) => {
                const statusInfo = safeLookup(STATUS_CONFIG, request.status, {
                  label: request.status ?? "Unknown",
                  className: "bg-muted text-muted-foreground",
                  icon: RotateCcw,
                });
                const StatusIcon = statusInfo.icon;
                const isPending = request.status === "pending";

                return (
                  <div key={request.id} className="rounded-xl border border-border/60 p-4 mb-3 last:mb-0">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-foreground">{request.resourceName}</h3>
                          <Badge variant="outline" className={cn("gap-1", statusInfo.className)}>
                            <StatusIcon className="h-3.5 w-3.5" />
                            {statusInfo.label}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span>User: {request.requestedByName || request.requestedById || "Unknown"}</span>
                          <span>Quantity: {request.quantity}</span>
                          <span>Requested: {formatDate(request.requestedAt)}</span>
                          <span>Due: {formatDate(request.dueDate)}</span>
                          <span>Condition: {safeLabel(CONDITION_LABELS, request.condition, "-")}</span>
                        </div>
                        <div className="grid gap-2 text-sm lg:grid-cols-2">
                          <div className="rounded-lg bg-muted/40 p-3">
                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Reason</p>
                            <p className="mt-1 text-foreground">{request.reason || "-"}</p>
                          </div>
                          <div className="rounded-lg bg-muted/40 p-3">
                            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Notes</p>
                            <p className="mt-1 text-foreground">{request.notes || "-"}</p>
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => updateRequest(request.id, "reject")}
                          disabled={!isPending || busyId === request.id}
                          className="gap-2"
                        >
                          {busyId === request.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                          Reject Return
                        </Button>
                        <Button
                          type="button"
                          onClick={() => updateRequest(request.id, "approve")}
                          disabled={!isPending || busyId === request.id}
                          className="gap-2"
                        >
                          {busyId === request.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                          Approve Return
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </ScrollableModuleContainer>
        </CardContent>
      </Card>
    </div>
  );
}
