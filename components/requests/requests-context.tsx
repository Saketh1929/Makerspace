"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useAppData } from "@/lib/app-data-context";
import type {
  Request,
  RequestComment,
  RequestStatus,
  RequestType,
  RequestUser,
  RequestItem,
  RequestAssociation,
  RequestPriority,
} from "./request-types";
export interface NewRequestInput {
  type: RequestType;
  title: string;
  description: string;
  priority: RequestPriority;
  requestedBy: RequestUser;
  department: string;
  estimatedCost?: number;
  items?: RequestItem[];
  notes?: string;
  quantity?: number;
  association?: RequestAssociation;
}

interface RequestsContextValue {
  requests: Request[];
  addRequest: (input: NewRequestInput) => Request;
  updateStatus: (
    requestId: string,
    status: RequestStatus,
    comment?: RequestComment
  ) => void;
  addComment: (requestId: string, comment: RequestComment) => void;
  getRequest: (id: string) => Request | undefined;
  /** Requests owned by a specific user, newest first. */
  getRequestsForUser: (userId: string) => Request[];
}

const RequestsContext = createContext<RequestsContextValue | undefined>(undefined);

export function RequestsProvider({ children }: { children: ReactNode }) {
  const { requests, updateRequestStatusDb, fetchData } = useAppData();

  const addRequest = useCallback((input: NewRequestInput): Request => {
    const now = new Date();
    const created: Request = {
      id: `REQ-${Date.now()}`,
      requestNumber: `REQ-${now.getFullYear()}-${String(Date.now()).slice(-4)}`,
      type: input.type,
      title: input.title,
      description: input.description,
      status: "pending",
      priority: input.priority,
      requestedBy: input.requestedBy,
      createdDate: now,
      updatedDate: now,
      department: input.department,
      estimatedCost: input.estimatedCost,
      items: input.items,
      notes: input.notes,
      quantity: input.quantity,
      association: input.association,
    };

    // Trigger async backend posting
    fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input)
    }).then(() => fetchData());

    return created;
  }, [fetchData]);

  const updateStatus = useCallback(
    async (requestId: string, status: RequestStatus, comment?: RequestComment, dueDate?: string) => {
      await updateRequestStatusDb(requestId, status, comment, dueDate);
    },
    [updateRequestStatusDb]
  );

  const addComment = useCallback(async (requestId: string, comment: RequestComment) => {
    const res = await fetch(`/api/requests/${requestId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        author: comment.author,
        authorRole: comment.authorRole,
        message: comment.message
      })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to add comment.");
    }
    await fetchData();
  }, [fetchData]);

  const value = useMemo<RequestsContextValue>(() => {
    return {
      requests,
      addRequest,
      updateStatus,
      addComment,
      getRequest: (id: string) => requests.find((r) => r.id === id),
      getRequestsForUser: (userId: string) =>
        requests
          .filter((r) => r.requestedBy.id === userId)
          .sort(
            (a, b) =>
              new Date(b.createdDate).getTime() -
              new Date(a.createdDate).getTime()
          ),
    };
  }, [requests, addRequest, updateStatus, addComment]);

  return (
    <RequestsContext.Provider value={value}>{children}</RequestsContext.Provider>
  );
}

export function useRequests() {
  const ctx = useContext(RequestsContext);
  if (ctx === undefined) {
    throw new Error("useRequests must be used within a RequestsProvider");
  }
  return ctx;
}
