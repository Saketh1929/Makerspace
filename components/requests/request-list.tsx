"use client";

import { useMemo, useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Search,
  Filter,
  ChevronRight,
  ArrowUpDown,
  Eye,
  CheckCircle,
  XCircle,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { useRequests } from "./requests-context";
import { useToast } from "@/hooks/use-toast";
import { safeLabel } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import {
  REQUEST_TYPE_LABELS,
  REQUEST_STATUS_LABELS,
  REQUEST_TYPE_COLORS,
  REQUEST_STATUS_COLORS,
  type Request,
  type RequestType,
  type RequestStatus,
  type RequestPriority,
  type RequestComment,
} from "./request-types";
import { NewRequestDialog, type NewRequestFormData } from "./new-request-dialog";
import { RequestDetailDialog } from "./request-detail-dialog";

const PRIORITY_COLORS: Record<RequestPriority, string> = {
  low: "bg-slate-500/10 text-slate-600 border-slate-500/20",
  medium: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  high: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  urgent: "bg-red-500/10 text-red-600 border-red-500/20",
};

type SortField = "createdDate" | "priority" | "status" | "type";
type SortOrder = "asc" | "desc";

export function RequestList() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<RequestType | "all">("all");
  const [statusFilter, setStatusFilter] = useState<RequestStatus | "all">("all");
  const [priorityFilter, setPriorityFilter] = useState<RequestPriority | "all">("all");
  const [sortField, setSortField] = useState<SortField>("createdDate");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [isNewRequestOpen, setIsNewRequestOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Handle URL params for initial filter state
  useEffect(() => {
    const statusParam = searchParams.get("status");
    if (statusParam === "pending") {
      setStatusFilter("pending");
      router.replace("/requests");
    }
  }, [searchParams, router]);

  const { user } = useAuth();
  const { requests, addRequest, updateStatus, addComment } = useRequests();
  const canReview = user?.role === "admin" || user?.role === "super-admin";

  const selectedRequest =
    requests.find((r) => r.id === selectedRequestId) ?? null;

  const openDetail = (request: Request) => {
    setSelectedRequestId(request.id);
    setIsDetailOpen(true);
  };

  const handleStatusChange = async (
    requestId: string,
    status: RequestStatus,
    comment?: RequestComment
  ) => {
    try {
      await updateStatus(requestId, status, comment);
      toast({
        title: "Success",
        description: `Request status updated to ${status}.`,
      });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to update request status.",
        variant: "destructive",
      });
    }
  };

  const handleAddComment = async (requestId: string, comment: RequestComment) => {
    try {
      await addComment(requestId, comment);
      toast({
        title: "Success",
        description: "Comment added successfully.",
      });
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message || "Failed to add comment.",
        variant: "destructive",
      });
    }
  };

  const handleNewRequest = (data: NewRequestFormData) => {
    addRequest({
      type: data.type,
      title: data.title,
      description: data.description,
      priority: data.priority,
      department: data.department,
      estimatedCost: data.estimatedCost,
      items: data.items,
      notes: data.notes,
      requestedBy: {
        id: user?.id ?? "current-user",
        name: user?.name ?? "Current User",
        email: user?.email ?? "user@example.com",
        department: user?.department ?? data.department,
      },
    });
  };

  const filteredAndSortedRequests = useMemo(() => {
    let filtered = requests.filter((request) => {
      const matchesSearch =
        searchQuery === "" ||
        (request.title ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (request.requestNumber ?? "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (request.requestedBy?.name ?? "Unknown User").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (request.department ?? "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = typeFilter === "all" || request.type === typeFilter;
      const matchesStatus = statusFilter === "all" || request.status === statusFilter;
      const matchesPriority = priorityFilter === "all" || request.priority === priorityFilter;

      return matchesSearch && matchesType && matchesStatus && matchesPriority;
    });

    // Sort
    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "createdDate":
          comparison = new Date(a.createdDate).getTime() - new Date(b.createdDate).getTime();
          break;
        case "priority": {
          const priorityOrder: Record<string, number> = { urgent: 4, high: 3, medium: 2, low: 1 };
          comparison = (priorityOrder[a.priority ?? "low"] ?? 1) - (priorityOrder[b.priority ?? "low"] ?? 1);
          break;
        }
        case "status": {
          const statusOrder: Record<string, number> = {
            pending: 1,
            "under-review": 2,
            approved: 3,
            rejected: 4,
            completed: 5,
          };
          comparison = (statusOrder[a.status ?? "pending"] ?? 1) - (statusOrder[b.status ?? "pending"] ?? 1);
          break;
        }
        case "type":
          comparison = (a.type ?? "").localeCompare(b.type ?? "");
          break;
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return filtered;
  }, [requests, searchQuery, typeFilter, statusFilter, priorityFilter, sortField, sortOrder]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  };

  const getInitials = (name?: string | null) => {
    return (name ?? "Unknown")
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>All Requests</CardTitle>
          <Button size="sm" className="w-fit gap-2" onClick={() => setIsNewRequestOpen(true)}>
            <Plus className="h-4 w-4" />
            New Request
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center w-full">
          <div className="relative flex-grow lg:flex-[3] min-w-0 w-full">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search requests, users, departments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2 flex-shrink-0 lg:flex-[1] lg:justify-end w-full lg:w-auto">
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as RequestType | "all")}>
              <SelectTrigger className="w-[160px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {Object.entries(REQUEST_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as RequestStatus | "all")}>
              <SelectTrigger className="w-[140px]">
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

            <Select value={priorityFilter} onValueChange={(v) => setPriorityFilter(v as RequestPriority | "all")}>
              <SelectTrigger className="w-[130px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <ScrollableModuleContainer size="hybrid" mobileNatural={true} className="rounded-md border">
          <Table>
            <TableHeader className="sticky top-0 bg-card z-10 border-b">
              <TableRow className="bg-muted/50">
                <TableHead className="w-[140px] bg-card">Request #</TableHead>
                <TableHead
                  className="cursor-pointer bg-card"
                  onClick={() => toggleSort("type")}
                >
                  <div className="flex items-center gap-1">
                    Type
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Requested By</TableHead>
                <TableHead
                  className="cursor-pointer"
                  onClick={() => toggleSort("status")}
                >
                  <div className="flex items-center gap-1">
                    Status
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer"
                  onClick={() => toggleSort("priority")}
                >
                  <div className="flex items-center gap-1">
                    Priority
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead
                  className="cursor-pointer"
                  onClick={() => toggleSort("createdDate")}
                >
                  <div className="flex items-center gap-1">
                    Date
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </TableHead>
                <TableHead className="text-right bg-card">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedRequests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                    No requests found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAndSortedRequests.map((request) => (
                  <TableRow
                    key={request.id}
                    className="group cursor-pointer"
                    onClick={() => openDetail(request)}
                  >
                    <TableCell className="font-mono text-sm">
                      {request.requestNumber}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("text-xs", safeLabel(REQUEST_TYPE_COLORS as Record<string, string>, request.type, "bg-muted text-muted-foreground"))}
                      >
                        {safeLabel(REQUEST_TYPE_LABELS, request.type).replace(" Request", "")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[200px]">
                        <p className="truncate font-medium">{request.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {request.department}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="bg-primary/10 text-xs">
                            {getInitials(request.requestedBy?.name)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm">{request.requestedBy?.name ?? "Unknown User"}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("text-xs", safeLabel(REQUEST_STATUS_COLORS as Record<string, string>, request.status, "bg-muted text-muted-foreground"))}
                      >
                        {safeLabel(REQUEST_STATUS_LABELS, request.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn("text-xs capitalize", safeLabel(PRIORITY_COLORS as Record<string, string>, request.priority, "bg-muted text-muted-foreground"))}
                      >
                        {request.priority ?? "Normal"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(request.createdDate)}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openDetail(request)}
                          aria-label="View request"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {canReview &&
                          (request.status === "pending" ||
                            request.status === "under-review") && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-emerald-600 hover:text-emerald-700"
                                onClick={() =>
                                  handleStatusChange(request.id, "approved")
                                }
                                aria-label="Approve request"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-500 hover:text-red-600"
                                onClick={() =>
                                  handleStatusChange(request.id, "rejected")
                                }
                                aria-label="Reject request"
                              >
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => openDetail(request)}
                          aria-label="Open request details"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </ScrollableModuleContainer>

        <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
          <p>
            Showing {filteredAndSortedRequests.length} of {requests.length} requests
          </p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          </div>
        </div>
      </CardContent>

      <NewRequestDialog
        open={isNewRequestOpen}
        onOpenChange={setIsNewRequestOpen}
        onSubmit={handleNewRequest}
      />

      <RequestDetailDialog
        request={selectedRequest}
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        onStatusChange={handleStatusChange}
        onAddComment={handleAddComment}
        canReview={canReview}
      />
    </Card>
  );
}
