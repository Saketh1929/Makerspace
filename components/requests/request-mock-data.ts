import type {
  Request,
  RequestUser,
  RequestStats,
  RequestsByType,
  RequestsByStatus,
  MonthlyRequests,
} from "./request-types";

/**
 * Demo user that matches the authenticated "user" role account (Jamie Rivera, u-3).
 * Requests owned by this user surface on the User Dashboard.
 */
export const currentDemoUser: RequestUser = {
  id: "u-3",
  name: "Jamie Rivera",
  email: "user@makerspace.io",
  department: "Robotics Lab",
};

export const users: RequestUser[] = [
  { id: "USR-001", name: "Sarah Chen", email: "sarah.chen@maker.space", department: "Beta", avatar: undefined },
  { id: "USR-002", name: "Michael Torres", email: "m.torres@maker.space", department: "Woodworking", avatar: undefined },
  { id: "USR-003", name: "Emily Johnson", email: "e.johnson@maker.space", department: "3D Printing", avatar: undefined },
  { id: "USR-004", name: "David Kim", email: "d.kim@maker.space", department: "Metal Shop", avatar: undefined },
  { id: "USR-005", name: "Lisa Wang", email: "l.wang@maker.space", department: "Administration", avatar: undefined },
  { id: "USR-006", name: "James Miller", email: "j.miller@maker.space", department: "CNC Lab", avatar: undefined },
  { id: "USR-007", name: "Anna Rodriguez", email: "a.rodriguez@maker.space", department: "Textile Lab", avatar: undefined },
];

export const requests: Request[] = [];

export const requestStats: RequestStats = {
  totalRequests: 0,
  pendingRequests: 0,
  approvalRate: 0,
  avgApprovalTime: 0,
  completedThisMonth: 0,
  rejectedThisMonth: 0,
};

export const requestsByType: RequestsByType[] = [
  { type: "resource", count: 0, percentage: 0 },
  { type: "asset", count: 0, percentage: 0 },
  { type: "consumable", count: 0, percentage: 0 },
  { type: "procurement", count: 0, percentage: 0 },
  { type: "maintenance", count: 0, percentage: 0 },
  { type: "event-resource", count: 0, percentage: 0 },
  { type: "project-resource", count: 0, percentage: 0 },
];

export const requestsByStatus: RequestsByStatus[] = [
  { status: "pending", count: 0 },
  { status: "under-review", count: 0 },
  { status: "approved", count: 0 },
  { status: "rejected", count: 0 },
  { status: "completed", count: 0 },
];

export const monthlyRequestsData: MonthlyRequests[] = [
  { month: "Aug", approved: 0, rejected: 0, pending: 0 },
  { month: "Sep", approved: 0, rejected: 0, pending: 0 },
  { month: "Oct", approved: 0, rejected: 0, pending: 0 },
  { month: "Nov", approved: 0, rejected: 0, pending: 0 },
  { month: "Dec", approved: 0, rejected: 0, pending: 0 },
  { month: "Jan", approved: 0, rejected: 0, pending: 0 },
];
