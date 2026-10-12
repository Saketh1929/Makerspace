"use client";

import { useState } from "react";
import {
  CheckCircle,
  XCircle,
  PlayCircle,
  Flag,
  MessageSquare,
  Send,
  Building2,
  CalendarDays,
  IndianRupee,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn, formatCurrency } from "@/lib/utils";
import { useAuth, ROLE_LABELS } from "@/lib/auth/auth-context";
import { RequestWorkflow } from "./request-workflow";
import { safeLabel } from "@/lib/status-utils";
import {
  REQUEST_TYPE_LABELS,
  REQUEST_STATUS_LABELS,
  REQUEST_TYPE_COLORS,
  REQUEST_STATUS_COLORS,
  type Request,
  type RequestStatus,
  type RequestComment,
} from "./request-types";

interface RequestDetailDialogProps {
  request: Request | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStatusChange: (
    requestId: string,
    status: RequestStatus,
    comment?: RequestComment,
    dueDate?: string
  ) => void;
  onAddComment: (requestId: string, comment: RequestComment) => void;
  /** Whether the current user can approve/reject requests. */
  canReview: boolean;
}

const getInitials = (name?: string) =>
  (name ?? "Unknown")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const formatDateTime = (date: Date) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));

export function RequestDetailDialog({
  request,
  open,
  onOpenChange,
  onStatusChange,
  onAddComment,
  canReview,
}: RequestDetailDialogProps) {
  const { user } = useAuth();
  const [comment, setComment] = useState("");

  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [approvalDueDate, setApprovalDueDate] = useState("");
  const [approvalNotes, setApprovalNotes] = useState("");

  if (!request) return null;

  const buildComment = (statusChange?: RequestStatus): RequestComment => ({
    id: `cmt-${Date.now()}`,
    author: user?.name ?? "Reviewer",
    authorRole: user ? ROLE_LABELS[user.role] : undefined,
    message: comment.trim(),
    createdDate: new Date(),
    statusChange,
  });

  const handleStatusChange = (status: RequestStatus, customDueDate?: string, customNotes?: string) => {
    const notesToUse = customNotes !== undefined ? customNotes : comment;
    const trimmed = (notesToUse ?? "").trim();
    const attachedComment = trimmed ? { ...buildComment(status), message: trimmed } : undefined;
    onStatusChange(request.id, status, attachedComment, customDueDate);
    setComment("");
    if (status === "approved") {
      setIsApprovalModalOpen(false);
      setApprovalDueDate("");
      setApprovalNotes("");
    }
  };

  const handleAddComment = () => {
    if (!comment.trim()) return;
    onAddComment(request.id, buildComment());
    setComment("");
  };

  const isClosed =
    request.status === "approved" ||
    request.status === "rejected" ||
    request.status === "completed";

  const comments = request.comments ?? [];

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-hidden p-0">
        <ScrollableModuleContainer size="flex" mobileNatural={false} className="max-h-[90vh]">
          <div className="p-6">
            <DialogHeader className="space-y-3 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn("text-xs", safeLabel(REQUEST_TYPE_COLORS as Record<string, string>, request.type, "bg-muted text-muted-foreground"))}
                >
                  {safeLabel(REQUEST_TYPE_LABELS, request.type)}
                </Badge>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs",
                    safeLabel(REQUEST_STATUS_COLORS as Record<string, string>, request.status, "bg-muted text-muted-foreground")
                  )}
                >
                  {safeLabel(REQUEST_STATUS_LABELS, request.status)}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  {request.requestNumber}
                </span>
              </div>
              <DialogTitle className="text-xl">{request.title}</DialogTitle>
              <DialogDescription className="text-sm">
                {request.description}
              </DialogDescription>
            </DialogHeader>

            {/* Workflow progress */}
            <div className="mt-5 rounded-lg border border-border/60 bg-muted/30 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">
                  Workflow Status
                </span>
                <span className="text-xs text-muted-foreground">
                  {safeLabel(REQUEST_STATUS_LABELS, request.status)}
                </span>
              </div>
              <RequestWorkflow currentStatus={request.status} />
            </div>

            {/* Meta */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  <AvatarFallback className="bg-primary/10 text-xs">
                    {getInitials(request.requestedBy.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-xs text-muted-foreground">Requested by</p>
                  <p className="text-sm font-medium">
                    {request.requestedBy.name}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                </span>
                <div>
                  <p className="text-xs text-muted-foreground">Department</p>
                  <p className="text-sm font-medium">{request.department}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                </span>
                <div>
                  <p className="text-xs text-muted-foreground">Created</p>
                  <p className="text-sm font-medium">
                    {formatDateTime(request.createdDate)}
                  </p>
                </div>
              </div>
              {request.estimatedCost != null && (
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                    <IndianRupee className="h-4 w-4 text-muted-foreground" />
                  </span>
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Estimated cost
                    </p>
                    <p className="text-sm font-medium">
                      {formatCurrency(request.estimatedCost)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Items */}
            {request.items && request.items.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-sm font-medium">Requested Items</p>
                <div className="overflow-hidden rounded-lg border border-border/60">
                  {request.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-center justify-between px-4 py-2.5 text-sm",
                        idx !== request.items!.length - 1 &&
                          "border-b border-border/60"
                      )}
                    >
                      <span>{item.name}</span>
                      <span className="text-muted-foreground">
                        {item.quantity} {item.unit}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Separator className="my-6" />

            {/* Comments / Review log */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm font-medium">
                  Review Comments
                  {comments.length > 0 && (
                    <span className="ml-1 text-muted-foreground">
                      ({comments.length})
                    </span>
                  )}
                </p>
              </div>

              {comments.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border/60 px-4 py-6 text-center text-sm text-muted-foreground">
                  No comments yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {comments.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-border/60 bg-card p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarFallback className="bg-primary/10 text-[10px]">
                              {getInitials(c.author)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium">
                            {c.author}
                          </span>
                          {c.authorRole && (
                            <span className="text-xs text-muted-foreground">
                              · {c.authorRole}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(c.createdDate)}
                        </span>
                      </div>
                      {c.statusChange && (
                        <Badge
                          variant="outline"
                          className={cn(
                            "mt-2 text-xs",
                            safeLabel(REQUEST_STATUS_COLORS as Record<string, string>, c.statusChange, "bg-muted text-muted-foreground")
                          )}
                        >
                          Marked {safeLabel(REQUEST_STATUS_LABELS, c.statusChange)}
                        </Badge>
                      )}
                      <p className="mt-2 text-sm text-foreground">
                        {c.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Add comment */}
              {canReview && (
                <div className="mt-4">
                  <Textarea
                    placeholder="Add a comment for this request…"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={3}
                  />
                  <div className="mt-2 flex justify-end">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={handleAddComment}
                      disabled={!comment.trim()}
                    >
                      <Send className="h-4 w-4" />
                      Add Comment
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action bar */}
          {canReview && (
            <div className="sticky bottom-0 border-t border-border/60 bg-card/95 px-6 py-4 backdrop-blur">
              <div className="flex flex-wrap items-center justify-end gap-2">
                {request.status === "pending" && (
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => handleStatusChange("under-review")}
                  >
                    <PlayCircle className="h-4 w-4" />
                    Start Review
                  </Button>
                )}
                {request.status === "approved" && (
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() => handleStatusChange("completed")}
                  >
                    <Flag className="h-4 w-4" />
                    Mark Completed
                  </Button>
                )}
                {!isClosed && (
                  <>
                    <Button
                      className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
                      onClick={() => setIsApprovalModalOpen(true)}
                    >
                      <CheckCircle className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      className="gap-2"
                      onClick={() => handleStatusChange("rejected")}
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </Button>
                  </>
                )}
                {isClosed && (
                  <p className="text-sm text-muted-foreground">
                    This request is {safeLabel(REQUEST_STATUS_LABELS, request.status).toLowerCase()}.
                  </p>
                )}
              </div>
            </div>
          )}
        </ScrollableModuleContainer>
      </DialogContent>
    </Dialog>
    
    <Dialog open={isApprovalModalOpen} onOpenChange={setIsApprovalModalOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Approve Resource Request</DialogTitle>
          <DialogDescription>
            Please set a required return due date for the assigned resources.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="dueDate">Return Due Date <span className="text-destructive">*</span></Label>
            <Input
              id="dueDate"
              type="date"
              value={approvalDueDate}
              onChange={(e) => setApprovalDueDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Optional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes for the user..."
              value={approvalNotes}
              onChange={(e) => setApprovalNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setIsApprovalModalOpen(false)}>
            Cancel
          </Button>
          <Button 
            className="bg-emerald-600 text-white hover:bg-emerald-700 gap-2"
            disabled={!approvalDueDate}
            onClick={() => handleStatusChange("approved", approvalDueDate, approvalNotes)}
          >
            <CheckCircle className="h-4 w-4" />
            Approve
          </Button>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
