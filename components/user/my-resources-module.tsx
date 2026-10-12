"use client";

import { useCallback, useEffect, useMemo, useState, type ElementType } from "react";
import { useRouter } from "next/navigation";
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
import {
  Search,
  Filter,
  Package,
  AlertTriangle,
  Clock3,
  RotateCcw,
  CheckCircle2,
  Loader2,
  Eye,
  HelpCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { useAppData } from "@/lib/app-data-context";
import { safeLookup } from "@/lib/status-utils";
import { toast } from "sonner";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type AssignmentStatus = "assigned" | "due-soon" | "overdue" | "return_requested";

interface ResourceAssignmentRecord {
  id: string;
  itemId?: string;
  itemName: string;
  itemType?: string;
  quantity: number;
  assignedToId?: string | null;
  assignedToName?: string;
  assignedToEmail?: string;
  assignedToDept?: string;
  assignedById?: string;
  assignedByName?: string;
  assignedDate?: string;
  dueDate?: string;
  startDate?: string;
  endDate?: string;
  status: string;
  displayStatus?: AssignmentStatus;
  notes?: string;
  returnRequest?: {
    id: string;
    status: string;
    requestedAt?: string;
    verifiedBy?: string;
    verifiedAt?: string;
  } | null;
}

const STATUS_CONFIG: Record<AssignmentStatus, { label: string; className: string; icon: ElementType }> = {
  assigned: {
    label: "Assigned",
    className: "bg-primary/10 text-primary border-primary/20",
    icon: Package,
  },
  "due-soon": {
    label: "Due Soon",
    className: "bg-warning/10 text-warning border-warning/20",
    icon: Clock3,
  },
  overdue: {
    label: "Overdue",
    className: "bg-destructive/10 text-destructive border-destructive/20",
    icon: AlertTriangle,
  },
  return_requested: {
    label: "Return Requested",
    className: "bg-muted text-muted-foreground border-muted-foreground/20",
    icon: RotateCcw,
  },
};

function formatDate(value?: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function getDisplayStatus(record: ResourceAssignmentRecord): AssignmentStatus {
  if (record.returnRequest?.status === "pending" || record.status === "return_requested") {
    return "return_requested";
  }

  if (!record.dueDate) return "assigned";

  const dueDate = new Date(record.dueDate).getTime();
  const now = Date.now();

  if (dueDate < now) return "overdue";

  const threeDays = 3 * 24 * 60 * 60 * 1000;
  if (dueDate - now <= threeDays) return "due-soon";

  return "assigned";
}

export function MyResourcesModule() {
  const { user } = useAuth();
  const { returnResourceDb } = useAppData();
  const router = useRouter();
  const [assignments, setAssignments] = useState<ResourceAssignmentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AssignmentStatus | "all">("all");
  const [pendingAssignmentId, setPendingAssignmentId] = useState<string | null>(null);
  
  // Return Dialog State
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<ResourceAssignmentRecord | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [resourceCondition, setResourceCondition] = useState("good");
  const [returnNotes, setReturnNotes] = useState("");

  // Details Dialog State
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedDetailsAssignment, setSelectedDetailsAssignment] = useState<ResourceAssignmentRecord | null>(null);

  const fetchAssignments = useCallback(async () => {
    if (!user?.id) return;

    try {
      setIsLoading(true);
      const res = await fetch(`/api/returns?userId=${encodeURIComponent(user.id)}`);
      const data = await res.json();
      if (!res.ok || data?.success === false) {
        throw new Error(data?.error || "Failed to load resources.");
      }
      setAssignments(Array.isArray(data) ? data : []);
    } catch (error: any) {
      console.error("Failed to load user resources:", error);
      toast.error(error.message || "Failed to load resources.");
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchAssignments();
  }, [fetchAssignments]);

  const displayAssignments = useMemo(() => {
    return assignments
      .map((assignment) => ({ ...assignment, displayStatus: getDisplayStatus(assignment) }))
      .filter((assignment) => {
        const queryStr = searchQuery.toLowerCase();
        const matchesSearch =
          searchQuery === "" ||
          (assignment.itemName || "").toLowerCase().includes(queryStr) ||
          (assignment.assignedToDept || "").toLowerCase().includes(queryStr) ||
          (assignment.notes || "").toLowerCase().includes(queryStr);
        const matchesStatus = statusFilter === "all" || assignment.displayStatus === statusFilter;
        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const order: Record<AssignmentStatus, number> = {
          overdue: 0,
          "due-soon": 1,
          return_requested: 2,
          assigned: 3,
        };
        return order[a.displayStatus as AssignmentStatus] - order[b.displayStatus as AssignmentStatus];
      });
  }, [assignments, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    const statuses = assignments.map((assignment) => getDisplayStatus(assignment));
    return {
      total: assignments.length,
      assigned: statuses.filter((status) => status === "assigned").length,
      dueSoon: statuses.filter((status) => status === "due-soon").length,
      overdue: statuses.filter((status) => status === "overdue").length,
      returnRequested: statuses.filter((status) => status === "return_requested").length,
    };
  }, [assignments]);

  const openReturnDialog = (assignment: ResourceAssignmentRecord) => {
    setSelectedAssignment(assignment);
    setReturnReason("");
    setResourceCondition("good");
    setReturnNotes("");
    setReturnDialogOpen(true);
  };

  const openDetailsDialog = (assignment: ResourceAssignmentRecord) => {
    setSelectedDetailsAssignment(assignment);
    setDetailsDialogOpen(true);
  };

  const requestReturn = async () => {
    if (!user?.id || !selectedAssignment) return;
    if (!returnReason.trim()) {
      toast.error("Return reason is required.");
      return;
    }

    setPendingAssignmentId(selectedAssignment.id);
    try {
      await returnResourceDb(selectedAssignment.id, {
        returnReason: returnReason.trim(),
        resourceCondition,
        notes: returnNotes.trim() || undefined,
      });

      toast.success("Return request submitted.");
      setReturnDialogOpen(false);
      setSelectedAssignment(null);
      await fetchAssignments();
      router.refresh();
    } catch (error: any) {
      console.error("Failed to submit return request:", error);
      toast.error(error.message || "Failed to submit return request.");
    } finally {
      setPendingAssignmentId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-border/50 bg-card">
        <p className="animate-pulse text-muted-foreground">Loading your resources...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 flex-1 min-h-0 overflow-y-auto pr-1 pb-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">My Resources</h1>
          <p className="mt-1 text-muted-foreground">
            Review the equipment assigned to you and submit return requests when you are done.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-5">
        <Card className="border-border/50 sm:col-span-2">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{counts.total}</p>
              <p className="text-sm text-muted-foreground">Active Assignments</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
              <CheckCircle2 className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{counts.assigned}</p>
              <p className="text-sm text-muted-foreground">Assigned</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
              <Clock3 className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{counts.dueSoon}</p>
              <p className="text-sm text-muted-foreground">Due Soon</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{counts.overdue}</p>
              <p className="text-sm text-muted-foreground">Overdue</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/50">
        <CardHeader className="space-y-4">
          <CardTitle>Assigned Resources</CardTitle>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by resource name or notes..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as AssignmentStatus | "all")}
            >
              <SelectTrigger className="w-full lg:w-[200px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Filter status" />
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
        <CardContent className="pt-0">
          <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
            <div className="space-y-3 pr-1 pb-1">
              {displayAssignments.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border/60 px-4 py-12 text-center">
                  <Package className="h-8 w-8 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-foreground">No resources found</p>
                    <p className="text-sm text-muted-foreground">
                      {assignments.length === 0
                        ? "You do not have any active assignments yet."
                        : "Try adjusting your search or status filter."}
                    </p>
                  </div>
                </div>
              ) : (
                displayAssignments.map((assignment) => {
                  const statusKey = assignment.displayStatus as AssignmentStatus;
                  const isOverdue = statusKey === "overdue";
                  const isRequested = statusKey === "return_requested";
                  const statusInfo = safeLookup(STATUS_CONFIG, statusKey, {
                    label: statusKey ?? "Unknown",
                    icon: HelpCircle,
                    className: "bg-muted text-muted-foreground border-border",
                  });
                  const StatusIcon = statusInfo.icon;

                  return (
                    <div
                      key={assignment.id}
                      className={cn(
                        "flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center",
                        isOverdue
                          ? "border-destructive/30 bg-destructive/5"
                          : "border-border/60 bg-card hover:bg-muted/40"
                      )}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {assignment.itemName?.trim() || assignment.notes?.trim() || `Assigned Equipment #${assignment.id.slice(-4)}`}
                          </span>
                          <Badge variant="outline" className={cn("gap-1 text-xs", statusInfo.className)}>
                            <StatusIcon className="h-3 w-3" />
                            {statusInfo.label}
                          </Badge>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>Quantity: {assignment.quantity}</span>
                          <span>Assigned: {formatDate(assignment.assignedDate || assignment.startDate)}</span>
                          <span>Due: {formatDate(assignment.dueDate)}</span>
                          {assignment.assignedByName && <span>Assigned By: {assignment.assignedByName}</span>}
                        </div>

                        {assignment.notes && (
                          <p className="text-xs text-muted-foreground line-clamp-1">{assignment.notes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetailsDialog(assignment)}
                          className="gap-1 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Details
                        </Button>

                        {isRequested ? (
                          <Badge variant="secondary" className="text-xs">
                            Return Pending
                          </Badge>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => openReturnDialog(assignment)}
                            className="gap-1 text-xs"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Return Resource
                          </Button>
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

      <Dialog open={returnDialogOpen} onOpenChange={setReturnDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Return Request</DialogTitle>
            <DialogDescription>
              {selectedAssignment
                ? `Tell the team why you are returning ${selectedAssignment.itemName}.`
                : "Submit a resource return request."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="return-reason">Return Reason</Label>
              <Textarea
                id="return-reason"
                value={returnReason}
                onChange={(event) => setReturnReason(event.target.value)}
                placeholder="Example: Project completed, no longer needed, due date reached..."
                className="min-h-24"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="resource-condition">Resource Condition</Label>
              <Select value={resourceCondition} onValueChange={setResourceCondition}>
                <SelectTrigger id="resource-condition">
                  <SelectValue placeholder="Select condition" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="good">Good</SelectItem>
                  <SelectItem value="minor-wear">Minor Wear</SelectItem>
                  <SelectItem value="damaged">Damaged</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="return-notes">Additional Notes</Label>
              <Textarea
                id="return-notes"
                value={returnNotes}
                onChange={(event) => setReturnNotes(event.target.value)}
                placeholder="Add any handoff notes for the admin team."
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setReturnDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={requestReturn}
              disabled={!returnReason.trim() || pendingAssignmentId !== null}
              className="gap-2"
            >
              {pendingAssignmentId ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
              Submit Return Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resource Details</DialogTitle>
            <DialogDescription>
              View assignment information and details for {selectedDetailsAssignment?.itemName}.
            </DialogDescription>
          </DialogHeader>
          
          {selectedDetailsAssignment && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Resource Name</p>
                  <p className="text-sm text-foreground">{selectedDetailsAssignment.itemName}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Category</p>
                  <p className="text-sm text-foreground capitalize">
                    {selectedDetailsAssignment.itemType ? selectedDetailsAssignment.itemType.replace("-", " ") : "Resource"}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Quantity</p>
                  <p className="text-sm text-foreground">{selectedDetailsAssignment.quantity}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Status</p>
                  <div className="flex">
                    {(() => {
                      const detailStatusInfo = safeLookup(STATUS_CONFIG, selectedDetailsAssignment.displayStatus, {
                        label: selectedDetailsAssignment.displayStatus ?? "Unknown",
                        icon: HelpCircle,
                        className: "bg-muted text-muted-foreground border-border",
                      });
                      return (
                        <Badge variant="outline" className={cn("gap-1", detailStatusInfo.className)}>
                          {detailStatusInfo.label}
                        </Badge>
                      );
                    })()}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Assigned Date</p>
                  <p className="text-sm text-foreground">{formatDate(selectedDetailsAssignment.assignedDate || selectedDetailsAssignment.startDate)}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Due Date</p>
                  <p className="text-sm text-foreground">{formatDate(selectedDetailsAssignment.dueDate)}</p>
                </div>
                <div className="space-y-1 col-span-2">
                  <p className="text-sm font-medium text-muted-foreground">Assigned By</p>
                  <p className="text-sm text-foreground">{selectedDetailsAssignment.assignedByName || "Admin"}</p>
                </div>
                {selectedDetailsAssignment.notes && (
                  <div className="space-y-1 col-span-2">
                    <p className="text-sm font-medium text-muted-foreground">Notes</p>
                    <p className="text-sm text-foreground whitespace-pre-wrap">{selectedDetailsAssignment.notes}</p>
                  </div>
                )}
                <div className="space-y-1 col-span-2 mt-2 border-t pt-4">
                  <p className="text-sm font-medium text-muted-foreground">Return Eligibility</p>
                  <p className="text-sm text-foreground">
                    {selectedDetailsAssignment.displayStatus === "return_requested" 
                      ? "A return request is currently pending for this resource."
                      : "This resource is eligible to be returned. Click 'Return Resource' below to begin the process."}
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDetailsDialogOpen(false)}
            >
              Close
            </Button>
            {selectedDetailsAssignment && (selectedDetailsAssignment.displayStatus !== "return_requested") && (
              <Button
                type="button"
                onClick={() => {
                  setDetailsDialogOpen(false);
                  openReturnDialog(selectedDetailsAssignment);
                }}
              >
                Return Resource
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
