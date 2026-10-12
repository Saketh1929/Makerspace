export type UserRole = "super-admin" | "admin" | "faculty" | "user";

export type UserStatus = "active" | "inactive" | "suspended";

export interface Permission {
  id: string;
  name: string;
  description: string;
  category: PermissionCategory;
}

export type PermissionCategory =
  | "assets"
  | "inventory"
  | "procurement"
  | "events"
  | "maintenance"
  | "requests"
  | "users"
  | "reports"
  | "settings";

export interface UserPermissions {
  [key: string]: boolean;
}

export interface ActivityLog {
  id: string;
  action: string;
  description: string;
  timestamp: Date;
  module: string;
  details?: string;
}

export interface AssignedResource {
  id: string;
  name: string;
  type: "asset" | "consumable" | "equipment";
  assignedDate: Date;
  returnDate?: Date;
  status: "in-use" | "returned" | "overdue";
}

export interface EventParticipation {
  id: string;
  eventName: string;
  eventDate: Date;
  role: "organizer" | "participant" | "volunteer";
  status: "registered" | "attended" | "cancelled";
}

export interface UserProject {
  id: string;
  name: string;
  role: "lead" | "member" | "contributor";
  status: "active" | "completed" | "on-hold";
  startDate: Date;
  endDate?: Date;
}

export interface TimelineEvent {
  id: string;
  type: "registration" | "role-change" | "activity" | "request" | "event" | "project";
  title: string;
  description: string;
  timestamp: Date;
  metadata?: Record<string, string>;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
  status: UserStatus;
  department: string;
  phone?: string;
  joinDate: Date;
  lastActive: Date;
  permissions: UserPermissions;
  activityLogs: ActivityLog[];
  assignedResources: AssignedResource[];
  eventParticipations: EventParticipation[];
  projects: UserProject[];
  timeline: TimelineEvent[];
  totalRequests: number;
  approvedRequests: number;
  bio?: string;
  skills?: string[];
}

export interface UserStats {
  totalUsers: number;
  activeUsers: number;
  newRegistrations: number;
  superAdmins: number;
  admins: number;
  regularUsers: number;
}

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  "super-admin": "Super Admin",
  admin: "Admin",
  faculty: "Faculty",
  user: "User",
};

export const USER_ROLE_COLORS: Record<UserRole, string> = {
  "super-admin": "bg-purple-500/10 text-purple-600 border-purple-500/20",
  admin: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  faculty: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  user: "bg-slate-500/10 text-slate-600 border-slate-500/20",
};

export const USER_STATUS_COLORS: Record<UserStatus, string> = {
  active: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  inactive: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  suspended: "bg-red-500/10 text-red-600 border-red-500/20",
};

export const PERMISSION_CATEGORIES: Record<PermissionCategory, string> = {
  assets: "Assets Management",
  inventory: "Inventory Management",
  procurement: "Procurement",
  events: "Events",
  maintenance: "Maintenance",
  requests: "Request Management",
  users: "User Management",
  reports: "Reports & Analytics",
  settings: "System Settings",
};
