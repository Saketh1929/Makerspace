"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import type { InventoryItem } from "@/components/inventory/inventory-types";
import type { ProcurementOrder } from "@/components/procurement/procurement-types";
import type { Request } from "@/components/requests/request-types";
import type { MakerEvent } from "@/components/events/event-types";
import type { DamageReport } from "@/components/damage/damage-types";
import { useAuth } from "@/lib/auth/auth-context";

// ============================================================================
// Types
// ============================================================================

export type ProjectStatus = "active" | "planning" | "on-hold" | "completed";

export interface Project {
  id: string;
  name: string;
  description: string;
  category: string;
  status: ProjectStatus;
  progress: number;
  resources: number;
  teamMembers: number;
  alerts: number;
  lead: string;
  leadUserId?: string;
  memberIds?: string[];
  allocations?: ProjectAllocationInput[];
  startDate: string;
  endDate: string;
}

export interface ProjectAllocationInput {
  resourceId: string;
  resourceName?: string;
  quantity: number;
}

export type MaintenanceStatus = "scheduled" | "in-progress" | "completed";
export type MaintenancePriority = "critical" | "high" | "medium" | "low";

export interface MaintenanceTask {
  id: string;
  itemName: string;
  itemId: string;
  type: "repair" | "calibration" | "inspection" | "preventive";
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  description: string;
  assignedTo: string;
  location: string;
  scheduledDate: Date;
  estimatedDuration: string;
  progress?: number;
  createdAt: Date;
}

export interface ResourceAssignment {
  id: string;
  itemId: string;
  itemName: string;
  itemType: "asset" | "consumable" | "tool-pool";
  quantity: number;
  assignedToId: string;
  assignedToName: string;
  assignedToEmail: string;
  assignedToDept: string;
  startDate: string;
  endDate?: string;
  returnedAt?: string;
  status: "in-use" | "due-soon" | "overdue" | "returned" | "return_requested";
  notes?: string;
  associationKind?: string;
  associationId?: string;
  associationName?: string;
  returnRequest?: {
    id: string;
    status: string;
    requestedAt?: string;
    verifiedBy?: string;
    verifiedAt?: string;
  } | null;
}

export interface ResourceReturn {
  id: string;
  assignmentId: string;
  requestedById?: string | null;
  requestedByName?: string | null;
  resourceName: string;
  quantity: number;
  requestedAt?: string;
  condition?: string;
  reason?: string;
  status: "pending" | "approved" | "rejected";
  approvedAt?: string;
  rejectedAt?: string;
}

export interface DashboardStats {
  pendingRequests: number;
  pendingRequestsTrendPercentage: number | null;
  totalRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  activeProjects: number;
  activeProjectsTrendPercentage: number | null;
  totalProjects: number;
  upcomingEvents: number;
  upcomingEventsTrendPercentage: number | null;
  registeredEvents: number;
  registeredEventsTrendPercentage: number | null;
  totalEvents: number;
  maintenanceDue: number;
  maintenanceInProgress: number;
  maintenanceScheduled: number;
  procurementOrders: number;
  pendingProcurement: number;
  totalAssets: number;
  totalAssetsTrendPercentage: number | null;
  availableAssets: number;
  inUseAssets: number;
  maintenanceAssets: number;
  damagedAssets: number;
  activeAssignments: number;
  pendingReturns: number;
  returnedThisMonth: number;
  userAssignedResources: number;
  userPendingReturnRequests: number;
}

interface AppDataContextValue {
  // Database Fallback Status
  dbAvailable: boolean;
  isLoaded: boolean;
  
  // Dynamic Lists
  inventory: InventoryItem[];
  projects: Project[];
  maintenanceTasks: MaintenanceTask[];
  procurement: ProcurementOrder[];
  requests: Request[];
  events: MakerEvent[];
  damageReports: DamageReport[];
  assignments: ResourceAssignment[];
  returns: ResourceReturn[];
  notifications: any[];
  activityLogs: any[];
  
  // Operations & Sync triggers
  fetchData: () => Promise<void>;
  
  // Direct Mutators (triggers backend fetch and refresh)
  addInventoryItem: (item: InventoryItem) => void;
  updateInventoryItem: (id: string, updates: Partial<InventoryItem>) => void;
  removeInventoryItem: (id: string) => void;
  
  addProject: (project: Project) => void;
  updateProject: (id: string, updates: Partial<Project>) => void;
  completeProject: (id: string) => void;
  removeProject: (id: string) => void;
  
  addMaintenanceTask: (task: MaintenanceTask) => void;
  updateMaintenanceTask: (id: string, updates: Partial<MaintenanceTask>) => void;
  removeMaintenanceTask: (id: string) => void;
  
  addProcurementOrder: (order: ProcurementOrder) => void;
  updateProcurementOrder: (id: string, updates: Partial<ProcurementOrder>) => void;
  removeProcurementOrder: (id: string) => void;

  // Global Context Interceptors
  updateRequestStatusDb: (requestId: string, status: string, comment?: any, dueDate?: string) => Promise<void>;
  returnResourceDb: (
    assignmentId: string,
    input: { returnReason: string; resourceCondition: string; notes?: string }
  ) => Promise<void>;
  registerEventDb: (eventId: string, user: any) => Promise<void>;
  cancelEventRegistrationDb: (eventId: string, user: any) => Promise<void>;
  createMaintenanceFromDamageDb: (reportId: string, input: any) => Promise<void>;
  completeMaintenanceDb: (taskId: string, status: string, progress: number) => Promise<void>;
  advanceProcurementDb: (orderId: string, status: string) => Promise<void>;
  
  // Notification Actions
  deleteNotificationDb: (id: string) => Promise<void>;
  clearReadNotificationsDb: () => Promise<void>;
  markNotificationReadDb: (id: string) => Promise<void>;
  markAllNotificationsReadDb: () => Promise<void>;
  
  // Computed Stats
  stats: DashboardStats;
}

export const initialProjects: Project[] = [];
export const initialMaintenanceTasks: MaintenanceTask[] = [];

function normalizeProcurementOrder(order: any): ProcurementOrder {
  const dates = order?.dates ?? {};
  const estimatedCost = Number(order?.estimatedCost ?? order?.totalAmount ?? 0);
  return {
    ...order,
    estimatedCost,
    totalAmount: Number(order?.totalAmount ?? estimatedCost),
    items: Array.isArray(order?.items) ? order.items : [],
    createdDate: order?.createdDate ? new Date(order.createdDate) : dates.created ? new Date(dates.created) : new Date(),
    orderedDate: order?.orderedDate ? new Date(order.orderedDate) : dates.ordered ? new Date(dates.ordered) : undefined,
    shippedDate: order?.shippedDate ? new Date(order.shippedDate) : dates.shipped ? new Date(dates.shipped) : undefined,
    deliveredDate: order?.deliveredDate ? new Date(order.deliveredDate) : dates.delivered ? new Date(dates.delivered) : undefined,
    verifiedDate: order?.verifiedDate ? new Date(order.verifiedDate) : dates.verified ? new Date(dates.verified) : undefined,
    inventoryUpdatedDate: order?.inventoryUpdatedDate
      ? new Date(order.inventoryUpdatedDate)
      : dates.inventoryUpdated
        ? new Date(dates.inventoryUpdated)
        : undefined,
  } as ProcurementOrder;
}

// ============================================================================
// Context
// ============================================================================

const AppDataContext = createContext<AppDataContextValue | undefined>(undefined);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [dbAvailable, setDbAvailable] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [maintenanceTasks, setMaintenanceTasks] = useState<MaintenanceTask[]>([]);
  const [procurement, setProcurement] = useState<ProcurementOrder[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [events, setEvents] = useState<MakerEvent[]>([]);
  const [damageReports, setDamageReports] = useState<DamageReport[]>([]);
  const [assignments, setAssignments] = useState<ResourceAssignment[]>([]);
  const [returns, setReturns] = useState<ResourceReturn[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [apiStats, setApiStats] = useState<Partial<DashboardStats>>({});

  // 1. Unified Reactive Fetch
  const fetchData = useCallback(async () => {
    if (!user) {
      setInventory([]);
      setProjects([]);
      setMaintenanceTasks([]);
      setProcurement([]);
      setRequests([]);
      setEvents([]);
      setDamageReports([]);
      setAssignments([]);
      setReturns([]);
      setNotifications([]);
      setActivityLogs([]);
      setApiStats({});
      setIsLoaded(true);
      return;
    }

    try {
      // Connect probe
      const initRes = await fetch("/api/init", { method: "POST" });
      const initData = await initRes.json();
      setDbAvailable(initData.dbAvailable);

      // Load lists
      const [inv, proj, maint, proc, req, evts, dmg, asg, ret, ntf, act, statsPayload] = await Promise.all([
        fetch("/api/inventory").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/projects").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/maintenance").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/procurement").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/requests").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/events").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/damage").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/returns").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/returns?view=requests").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/notifications").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/activity").then(r => r.ok ? r.json() : []).catch(() => []),
        fetch("/api/stats").then(r => r.ok ? r.json() : {}).catch(() => ({}))
      ]);

      setInventory(Array.isArray(inv) ? inv : []);
      setProjects(Array.isArray(proj) ? proj : []);
      setProcurement(Array.isArray(proc) ? proc.map(normalizeProcurementOrder) : []);
      setRequests(Array.isArray(req) ? req : []);
      setEvents(Array.isArray(evts) ? evts : []);
      setDamageReports(Array.isArray(dmg) ? dmg : []);
      setNotifications(Array.isArray(ntf) ? ntf : []);
      setActivityLogs(Array.isArray(act) ? act : []);
      setApiStats(statsPayload && !Array.isArray(statsPayload) ? statsPayload : {});

      // Map maintenance scheduled date back to Date objects
      setMaintenanceTasks(
        Array.isArray(maint)
          ? maint.map((t: any) => ({
              ...t,
              scheduledDate: new Date(t.scheduledDate),
              createdAt: new Date(t.createdAt)
            }))
          : []
      );

      setAssignments(Array.isArray(asg) ? asg : []);
      setReturns(Array.isArray(ret) ? ret : []);
      setIsLoaded(true);
    } catch (err: any) {
      console.warn("⚠️ API fetch failed. Working with fallback context states.", err);
      setIsLoaded(true);
    }
  }, [user]);

  // Fetch initial payload on boot and when user changes
  useEffect(() => {
    fetchData();
  }, [fetchData, user?.id]);

  // Inventory operations
  const addInventoryItem = useCallback(async (item: InventoryItem) => {
    setInventory((prev) => [item, ...prev]);
    await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item),
    });
    fetchData();
  }, [fetchData]);

  const updateInventoryItem = useCallback(async (id: string, updates: Partial<InventoryItem>) => {
    setInventory((prev) =>
      prev.map((item) => (item.id === id ? ({ ...item, ...updates } as InventoryItem) : item))
    );
    await fetch(`/api/inventory/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).catch(() => {});
    fetchData();
  }, [fetchData]);

  const removeInventoryItem = useCallback(async (id: string) => {
    setInventory((prev) => prev.filter((item) => item.id !== id));
    await fetch(`/api/inventory/${id}`, { method: "DELETE" }).catch(() => {});
    fetchData();
  }, [fetchData]);

  // Project operations
  const addProject = useCallback(async (project: Project) => {
    setProjects((prev) => [project, ...prev]);
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(project),
    });
    fetchData();
  }, [fetchData]);

  const updateProject = useCallback(async (id: string, updates: Partial<Project>) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
    );
    await fetch(`/api/projects/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).catch(() => {});
    fetchData();
  }, [fetchData]);

  const completeProject = useCallback(async (id: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: "completed", progress: 100, resources: 0 } : p
      )
    );
    await fetch(`/api/projects/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "complete" }),
    }).catch(() => {});
    fetchData();
  }, [fetchData]);

  const removeProject = useCallback(async (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    await fetch(`/api/projects/${id}`, { method: "DELETE" }).catch(() => {});
    fetchData();
  }, [fetchData]);

  // Maintenance operations
  const addMaintenanceTask = useCallback(async (task: MaintenanceTask) => {
    setMaintenanceTasks((prev) => [task, ...prev]);
    await fetch("/api/maintenance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task),
    });
    fetchData();
  }, [fetchData]);

  const updateMaintenanceTask = useCallback(async (id: string, updates: Partial<MaintenanceTask>) => {
    setMaintenanceTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
    await fetch(`/api/maintenance/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    }).catch(() => {});
    fetchData();
  }, [fetchData]);

  const removeMaintenanceTask = useCallback(async (id: string) => {
    setMaintenanceTasks((prev) => prev.filter((t) => t.id !== id));
    await fetch(`/api/maintenance/${id}`, { method: "DELETE" }).catch(() => {});
    fetchData();
  }, [fetchData]);

  // Procurement operations
  const addProcurementOrder = useCallback(async (order: ProcurementOrder) => {
    const normalizedOrder = normalizeProcurementOrder(order);
    setProcurement((prev) => [normalizedOrder, ...prev]);
    await fetch("/api/procurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalizedOrder),
    });
    fetchData();
  }, [fetchData]);

  const updateProcurementOrder = useCallback(async (id: string, updates: Partial<ProcurementOrder>) => {
    const normalizedUpdates = "items" in updates ? normalizeProcurementOrder(updates) : updates;
    setProcurement((prev) =>
      prev.map((o) => (o.id === id ? normalizeProcurementOrder({ ...o, ...normalizedUpdates }) : o))
    );
    await fetch(`/api/procurement/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(normalizedUpdates),
    }).catch(() => {});
    fetchData();
  }, [fetchData]);

  const removeProcurementOrder = useCallback(async (id: string) => {
    setProcurement((prev) => prev.filter((o) => o.id !== id));
    await fetch(`/api/procurement/${id}`, { method: "DELETE" }).catch(() => {});
    fetchData();
  }, [fetchData]);

  // Central Interceptors connecting frontend to database backend
  const updateRequestStatusDb = useCallback(async (requestId: string, status: string, comment?: any, dueDate?: string) => {
    const res = await fetch(`/api/requests/${requestId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, comment, actorId: user?.id, dueDate }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to update request status.");
    }
    await fetchData();
  }, [fetchData, user?.id]);

  const returnResourceDb = useCallback(async (
    assignmentId: string,
    input: { returnReason: string; resourceCondition: string; notes?: string }
  ) => {
    let requestedById: string | undefined;
    try {
      const stored = localStorage.getItem("makerspace-auth");
      if (stored) {
        requestedById = (JSON.parse(stored) as { id?: string }).id;
      }
    } catch {
      requestedById = undefined;
    }

    const res = await fetch("/api/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId, requestedById, ...input }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to submit return request.");
    }

    await fetchData();
  }, [fetchData]);

  const registerEventDb = useCallback(async (eventId: string, user: any) => {
    await fetch(`/api/events/${eventId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "register",
        userId: user.id,
        userName: user.name,
        email: user.email,
        department: user.department
      }),
    });
    await fetchData();
  }, [fetchData]);

  const cancelEventRegistrationDb = useCallback(async (eventId: string, user: any) => {
    await fetch(`/api/events/${eventId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "cancel",
        userId: user.id,
        userName: user.name,
        email: user.email,
        department: user.department
      }),
    });
    await fetchData();
  }, [fetchData]);

  const createMaintenanceFromDamageDb = useCallback(async (reportId: string, input: any) => {
    await fetch(`/api/damage/${reportId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "maintenance",
        maintenanceInput: input
      }),
    });
    await fetchData();
  }, [fetchData]);

  const completeMaintenanceDb = useCallback(async (taskId: string, status: string, progress: number) => {
    await fetch(`/api/maintenance/${taskId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, progress }),
    });
    await fetchData();
  }, [fetchData]);

  const advanceProcurementDb = useCallback(async (orderId: string, status: string) => {
    await fetch(`/api/procurement/${orderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await fetchData();
  }, [fetchData]);

  const deleteNotificationDb = useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    const res = await fetch(`/api/notifications/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to delete notification.");
    }
    await fetchData();
  }, [fetchData]);

  const clearReadNotificationsDb = useCallback(async () => {
    setNotifications((prev) => prev.filter((n) => !n.read));
    const res = await fetch("/api/notifications", {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to clear read notifications.");
    }
    await fetchData();
  }, [fetchData]);

  const markNotificationReadDb = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    const res = await fetch("/api/notifications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to mark notification as read.");
    }
    await fetchData();
  }, [fetchData]);

  const markAllNotificationsReadDb = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    const res = await fetch("/api/notifications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readAll: true }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "Failed to mark all notifications as read.");
    }
    await fetchData();
  }, [fetchData]);

  // Dashboard-wide stats come from /api/stats to avoid client/database drift.
  const stats = useMemo<DashboardStats>(() => {
    const activeAssignmentRows = assignments.filter((a) => a.status !== "returned");
    const userAssignedResources = user
      ? activeAssignmentRows.filter((a) => a.assignedToId === user.id)
      : [];
    
    return {
      pendingRequests: apiStats.pendingRequests ?? 0,
      pendingRequestsTrendPercentage: apiStats.pendingRequestsTrendPercentage ?? null,
      totalRequests: apiStats.totalRequests ?? 0,
      approvedRequests: apiStats.approvedRequests ?? 0,
      rejectedRequests: apiStats.rejectedRequests ?? 0,
      
      activeProjects: apiStats.activeProjects ?? 0,
      activeProjectsTrendPercentage: apiStats.activeProjectsTrendPercentage ?? null,
      totalProjects: apiStats.totalProjects ?? 0,
      
      upcomingEvents: apiStats.upcomingEvents ?? 0,
      upcomingEventsTrendPercentage: apiStats.upcomingEventsTrendPercentage ?? null,
      registeredEvents: apiStats.registeredEvents ?? 0,
      registeredEventsTrendPercentage: apiStats.registeredEventsTrendPercentage ?? null,
      totalEvents: apiStats.totalEvents ?? 0,
      
      maintenanceDue: apiStats.maintenanceDue ?? 0,
      maintenanceInProgress: apiStats.maintenanceInProgress ?? 0,
      maintenanceScheduled: apiStats.maintenanceScheduled ?? 0,
      
      procurementOrders: apiStats.procurementOrders ?? 0,
      pendingProcurement: apiStats.pendingProcurement ?? 0,
      
      totalAssets: apiStats.totalAssets ?? 0,
      totalAssetsTrendPercentage: apiStats.totalAssetsTrendPercentage ?? null,
      availableAssets: apiStats.availableAssets ?? 0,
      inUseAssets: apiStats.inUseAssets ?? 0,
      maintenanceAssets: apiStats.maintenanceAssets ?? 0,
      damagedAssets: apiStats.damagedAssets ?? 0,
      activeAssignments: apiStats.activeAssignments ?? 0,
      pendingReturns: apiStats.pendingReturns ?? 0,
      returnedThisMonth: apiStats.returnedThisMonth ?? 0,
      userAssignedResources: userAssignedResources.length,
      userPendingReturnRequests: returns.filter(
        (r) => r.status === "pending" && r.requestedById === user?.id
      ).length,
    };
  }, [apiStats, assignments, returns, user?.id]);

  const value = useMemo<AppDataContextValue>(
    () => ({
      dbAvailable,
      isLoaded,
      inventory,
      projects,
      maintenanceTasks,
      procurement,
      requests,
      events,
      damageReports,
      assignments,
      returns,
      notifications,
      activityLogs,
      fetchData,
      addInventoryItem,
      updateInventoryItem,
      removeInventoryItem,
      addProject,
      updateProject,
      completeProject,
      removeProject,
      addMaintenanceTask,
      updateMaintenanceTask,
      removeMaintenanceTask,
      addProcurementOrder,
      updateProcurementOrder,
      removeProcurementOrder,
      updateRequestStatusDb,
      returnResourceDb,
      registerEventDb,
      cancelEventRegistrationDb,
      createMaintenanceFromDamageDb,
      completeMaintenanceDb,
      advanceProcurementDb,
      deleteNotificationDb,
      clearReadNotificationsDb,
      markNotificationReadDb,
      markAllNotificationsReadDb,
      stats,
    }),
    [
      dbAvailable,
      isLoaded,
      inventory,
      projects,
      maintenanceTasks,
      procurement,
      requests,
      events,
      damageReports,
      assignments,
      returns,
      notifications,
      activityLogs,
      fetchData,
      addInventoryItem,
      updateInventoryItem,
      removeInventoryItem,
      addProject,
      updateProject,
      completeProject,
      removeProject,
      addMaintenanceTask,
      updateMaintenanceTask,
      removeMaintenanceTask,
      addProcurementOrder,
      updateProcurementOrder,
      removeProcurementOrder,
      updateRequestStatusDb,
      returnResourceDb,
      registerEventDb,
      cancelEventRegistrationDb,
      createMaintenanceFromDamageDb,
      completeMaintenanceDb,
      advanceProcurementDb,
      deleteNotificationDb,
      clearReadNotificationsDb,
      markNotificationReadDb,
      markAllNotificationsReadDb,
      stats,
    ]
  );

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (context === undefined) {
    throw new Error("useAppData must be used within an AppDataProvider");
  }
  return context;
}
