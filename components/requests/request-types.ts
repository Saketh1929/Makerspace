export type RequestType =
  | "resource"
  | "asset"
  | "consumable"
  | "procurement"
  | "maintenance"
  | "event-resource"
  | "project-resource";

export type RequestStatus = "pending" | "under-review" | "approved" | "rejected" | "completed" | "returned" | string;

export type RequestPriority = "low" | "medium" | "high" | "urgent";

export interface RequestUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  department: string;
}

export interface Request {
  id: string;
  requestNumber: string;
  type: RequestType;
  title: string;
  description: string;
  status: RequestStatus;
  priority: RequestPriority;
  requestedBy: RequestUser;
  assignedTo?: RequestUser;
  createdDate: Date;
  updatedDate: Date;
  reviewedDate?: Date;
  completedDate?: Date;
  items?: RequestItem[];
  notes?: string;
  estimatedCost?: number;
  department: string;
  comments?: RequestComment[];
  /** Quantity requested, used primarily for resource requests. */
  quantity?: number;
  /** Optional project or event this request is associated with. */
  association?: RequestAssociation;
}

export interface RequestItem {
  id: string;
  itemId?: string;
  name: string;
  quantity: number;
  unit: string;
  estimatedCost?: number;
}

export interface RequestAssociation {
  kind: "project" | "event" | "none";
  name: string;
}

export interface RequestComment {
  id: string;
  author: string;
  authorRole?: string;
  message: string;
  createdDate: Date;
  /** Optional status this comment is associated with (e.g. the action taken). */
  statusChange?: RequestStatus;
}

export interface RequestStats {
  totalRequests: number;
  pendingRequests: number;
  approvalRate: number;
  avgApprovalTime: number; // in hours
  completedThisMonth: number;
  rejectedThisMonth: number;
}

export interface RequestsByType {
  type: RequestType;
  count: number;
  percentage: number;
}

export interface RequestsByStatus {
  status: RequestStatus;
  count: number;
}

export interface MonthlyRequests {
  month: string;
  approved: number;
  rejected: number;
  pending: number;
}

export const REQUEST_TYPE_LABELS: Record<RequestType, string> = {
  resource: "Resource Request",
  asset: "Asset Request",
  consumable: "Consumable Request",
  procurement: "Procurement Request",
  maintenance: "Maintenance Request",
  "event-resource": "Event Resource Request",
  "project-resource": "Project Resource Request",
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  "under-review": "Under Review",
  approved: "Approved",
  rejected: "Rejected",
  completed: "Completed",
  returned: "Returned",
};

export const REQUEST_TYPE_COLORS: Record<RequestType, string> = {
  resource: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  asset: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  consumable: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  procurement: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  maintenance: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  "event-resource": "bg-pink-500/10 text-pink-600 border-pink-500/20",
  "project-resource": "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
};

export const REQUEST_STATUS_COLORS: Record<RequestStatus, string> = {
  pending: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "under-review": "bg-blue-500/10 text-blue-600 border-blue-500/20",
  approved: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  rejected: "bg-red-500/10 text-red-600 border-red-500/20",
  completed: "bg-slate-500/10 text-slate-600 border-slate-500/20",
  returned: "bg-indigo-500/10 text-indigo-600 border-indigo-500/20",
};
