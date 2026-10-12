"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Filter,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Plus,
  ArrowRight,
  FileText,
  CalendarClock,
  CircleDot,
  Loader2,
  HelpCircle,
  CornerDownLeft,
  Package,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { useAuth } from "@/lib/auth/auth-context";
import { useRequests } from "@/components/requests/requests-context";
import { ResourceRequestDialog } from "@/components/requests/resource-request-dialog";
import {
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_COLORS,
  REQUEST_TYPE_LABELS,
  REQUEST_TYPE_COLORS,
  type RequestStatus,
  type RequestType,
} from "@/components/requests/request-types";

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

const STATUS_ICONS: Record<RequestStatus, React.ElementType> = {
  pending: Clock,
  "under-review": Loader2,
  approved: CheckCircle2,
  rejected: XCircle,
  completed: CheckCircle2,
  returned: CornerDownLeft,
};

export function UserRequestsModule() {
  const { user } = useAuth();
  const { getRequestsForUser } = useRequests();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "all">("all");
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [isRequestOpen, setIsRequestOpen] = useState(false);

  const myRequests = user ? getRequestsForUser(user.id) : [];

  const filteredRequests = useMemo(() => {
    return myRequests.filter((req) => {
      const queryStr = searchQuery.toLowerCase();
      const matchesSearch =
        searchQuery === "" ||
        (req.title || "").toLowerCase().includes(queryStr) ||
        (req.requestNumber || "").toLowerCase().includes(queryStr);
      const matchesStatus =
        statusFilter === "all" || req.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [myRequests, searchQuery, statusFilter]);

  const pendingCount = myRequests.filter(
    (r) => r.status === "pending" || r.status === "under-review"
  ).length;
  const approvedCount = myRequests.filter(
    (r) => r.status === "approved" || r.status === "completed"
  ).length;
  const rejectedCount = myRequests.filter((r) => r.status === "rejected").length;

  const selectedRequest = selectedRequestId
    ? myRequests.find((r) => r.id === selectedRequestId)
    : null;

  return (
    <div className="flex flex-col gap-6 flex-1 min-h-0 overflow-y-auto pr-1 pb-4">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            My Requests
          </h1>
          <p className="mt-1 text-muted-foreground">
            Track and manage your resource, equipment, and material requests.
          </p>
        </div>
        <Button className="w-fit gap-2" onClick={() => setIsRequestOpen(true)}>
          <Plus className="h-4 w-4" />
          New Request
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <Package className="h-6 w-6 text-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {myRequests.length}
              </p>
              <p className="text-sm text-muted-foreground">Total Requests</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
              <Clock className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{pendingCount}</p>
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
              <p className="text-2xl font-bold text-foreground">{approvedCount}</p>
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
              <p className="text-2xl font-bold text-foreground">{rejectedCount}</p>
              <p className="text-sm text-muted-foreground">Rejected</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Request List */}
        <div className="lg:col-span-2">
          <Card className="border-border/50">
            <CardHeader>
              <CardTitle>All Requests</CardTitle>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search requests..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select
                  value={statusFilter}
                  onValueChange={(v) => setStatusFilter(v as RequestStatus | "all")}
                >
                  <SelectTrigger className="w-[150px]">
                    <Filter className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    {Object.entries(REQUEST_STATUS_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
                {filteredRequests.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border/60 px-4 py-12 text-center">
                    <AlertCircle className="h-8 w-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      {myRequests.length === 0
                        ? "You haven't submitted any requests yet."
                        : "No requests match your filters."}
                    </p>
                    {myRequests.length === 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        onClick={() => setIsRequestOpen(true)}
                      >
                        <Plus className="h-4 w-4" />
                        Create Your First Request
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2 pr-1">
                    {filteredRequests.map((req) => {
                      const StatusIcon = STATUS_ICONS[req.status] || HelpCircle;
                      const isSelected = selectedRequestId === req.id;
                      return (
                        <button
                          key={req.id}
                          type="button"
                          onClick={() => setSelectedRequestId(req.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition-all",
                            isSelected
                              ? "border-primary bg-primary/5"
                              : "border-border/50 hover:bg-muted/50"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                "flex h-9 w-9 items-center justify-center rounded-lg",
                                req.status === "approved" || req.status === "completed"
                                  ? "bg-success/10"
                                  : req.status === "rejected"
                                    ? "bg-destructive/10"
                                    : req.status === "under-review"
                                      ? "bg-blue-500/10"
                                      : req.status === "returned"
                                        ? "bg-indigo-500/10"
                                        : "bg-warning/10"
                              )}
                            >
                              <StatusIcon
                                className={cn(
                                  "h-4 w-4",
                                  req.status === "approved" || req.status === "completed"
                                    ? "text-success"
                                    : req.status === "rejected"
                                      ? "text-destructive"
                                      : req.status === "under-review"
                                        ? "text-blue-600 animate-spin"
                                        : req.status === "returned"
                                          ? "text-indigo-600"
                                          : "text-warning"
                                )}
                              />
                            </span>
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {req.title}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground">
                                {req.requestNumber} · {formatDate(req.createdDate)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className={cn("text-xs", REQUEST_STATUS_COLORS[req.status] || "bg-muted text-muted-foreground border-border")}
                            >
                              {REQUEST_STATUS_LABELS[req.status] || req.status || "Unknown"}
                            </Badge>
                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              <p className="mt-4 px-1 text-sm text-muted-foreground">
                Showing {filteredRequests.length} of {myRequests.length} requests
              </p>
            </ScrollableModuleContainer>
          </CardContent>
        </Card>
      </div>

      {/* Request Timeline */}
      <div className="lg:col-span-1">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-primary" />
              Request Timeline
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
                {selectedRequest ? (
                  <div className="space-y-4">
                    {/* Request Info */}
                    <div className="rounded-lg border border-border/50 p-4">
                      <Badge
                        variant="outline"
                        className={cn(
                          "mb-3 text-xs",
                          REQUEST_TYPE_COLORS[selectedRequest.type]
                        )}
                      >
                        {REQUEST_TYPE_LABELS[selectedRequest.type]}
                      </Badge>
                      <h3 className="font-semibold text-foreground">
                        {selectedRequest.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground line-clamp-3">
                        {selectedRequest.description}
                      </p>
                    </div>

                    {/* Timeline */}
                    <div className="relative space-y-4 pl-6 before:absolute before:left-[11px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-border">
                      {/* Created */}
                      <div className="relative">
                        <span className="absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border-2 border-primary bg-background">
                          <CircleDot className="h-3 w-3 text-primary" />
                        </span>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            Request Submitted
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(selectedRequest.createdDate)}
                          </p>
                        </div>
                      </div>

                      {/* Under Review */}
                      {selectedRequest.reviewedDate && (
                        <div className="relative">
                          <span className="absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border-2 border-blue-500 bg-background">
                            <Loader2 className="h-3 w-3 text-blue-500" />
                          </span>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              Under Review
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDateTime(selectedRequest.reviewedDate)}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Approved/Rejected */}
                      {(selectedRequest.status === "approved" ||
                        selectedRequest.status === "rejected") && (
                        <div className="relative">
                          <span
                            className={cn(
                              "absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border-2 bg-background",
                              selectedRequest.status === "approved"
                                ? "border-success"
                                : "border-destructive"
                            )}
                          >
                            {selectedRequest.status === "approved" ? (
                              <CheckCircle2 className="h-3 w-3 text-success" />
                            ) : (
                              <XCircle className="h-3 w-3 text-destructive" />
                            )}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {selectedRequest.status === "approved"
                                ? "Request Approved"
                                : "Request Rejected"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDateTime(selectedRequest.updatedDate)}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Completed */}
                      {selectedRequest.completedDate && (
                        <div className="relative">
                          <span className="absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border-2 border-success bg-success">
                            <CheckCircle2 className="h-3 w-3 text-success-foreground" />
                          </span>
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              Completed
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatDateTime(selectedRequest.completedDate)}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Pending State */}
                      {(selectedRequest.status === "pending" ||
                        selectedRequest.status === "under-review") && (
                        <div className="relative">
                          <span className="absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground bg-background">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                          </span>
                          <div>
                            <p className="text-sm font-medium text-muted-foreground">
                              Awaiting Decision
                            </p>
                            <p className="text-xs text-muted-foreground">
                              In progress...
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Comments */}
                    {selectedRequest.comments && selectedRequest.comments.length > 0 && (
                      <div className="space-y-2 border-t border-border/50 pt-4">
                        <p className="text-sm font-medium text-foreground">
                          Comments
                        </p>
                        {selectedRequest.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="rounded-lg bg-muted/50 p-3 text-sm"
                          >
                            <p className="font-medium text-foreground">
                              {comment.author}
                            </p>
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
                    <FileText className="h-10 w-10 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      Select a request to view its timeline and details.
                    </p>
                  </div>
                )}
              </ScrollableModuleContainer>
            </CardContent>
          </Card>
        </div>
      </div>

      <ResourceRequestDialog
        open={isRequestOpen}
        onOpenChange={setIsRequestOpen}
      />
    </div>
  );
}
