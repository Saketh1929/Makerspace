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
  DamageReport,
  DamageStatus,
  DamageCategory,
  DamageSeverity,
  DamageImage,
} from "./damage-types";
export interface NewDamageReportInput {
  equipmentName: string;
  category: DamageCategory;
  severity: DamageSeverity;
  description: string;
  reportedBy: {
    id: string;
    name: string;
    email: string;
    department: string;
  };
  images?: DamageImage[];
  additionalComments?: string;
}

export interface CreateMaintenanceInput {
  type: "repair" | "calibration" | "inspection" | "preventive";
  priority: "critical" | "high" | "medium" | "low";
  assignedTo: string;
  scheduledDate: Date;
  notes?: string;
}

export interface AdminNotification {
  id: string;
  reportId: string;
  reportNumber: string;
  title: string;
  description: string;
  severity: DamageSeverity;
  timestamp: Date;
  read: boolean;
}

interface DamageContextValue {
  reports: DamageReport[];
  notifications: AdminNotification[];
  unreadCount: number;
  addReport: (input: NewDamageReportInput) => DamageReport;
  markUnderReview: (reportId: string) => void;
  createMaintenance: (reportId: string, input: CreateMaintenanceInput) => void;
  markInProgress: (reportId: string) => void;
  markResolved: (reportId: string) => void;
  addComment: (reportId: string, message: string, author: string) => void;
  markNotificationsRead: () => void;
  getReport: (id: string) => DamageReport | undefined;
  getReportsForUser: (userId: string) => DamageReport[];
}

const DamageContext = createContext<DamageContextValue | undefined>(undefined);

export function DamageProvider({ children }: { children: ReactNode }) {
  const {
    damageReports: reports,
    notifications: globalNotifications,
    createMaintenanceFromDamageDb,
    fetchData
  } = useAppData();

  // Map database global notifications back to AdminNotification
  const notifications = useMemo<AdminNotification[]>(() => {
    return globalNotifications
      .filter((n) => n.category === "damage" || n.category === "pending-approval")
      .map((n) => ({
        id: n.id,
        reportId: n.actionUrl ? n.actionUrl.split("/").pop() || "DMG-1" : "DMG-1",
        reportNumber: n.title,
        title: n.title,
        description: n.description,
        severity: n.priority === "critical" ? "critical" : (n.priority === "high" ? "high" : "medium"),
        timestamp: new Date(n.timestamp),
        read: n.read
      }));
  }, [globalNotifications]);

  const addReport = useCallback((input: NewDamageReportInput): DamageReport => {
    const now = new Date();
    const created: DamageReport = {
      id: `DMG-${Date.now()}`,
      reportNumber: `DMG-${now.getFullYear()}-${String(Date.now()).slice(-4)}`,
      equipmentName: input.equipmentName.trim(),
      category: input.category,
      severity: input.severity,
      description: input.description.trim(),
      status: "reported",
      reportedBy: input.reportedBy,
      reportedDate: now,
      updatedDate: now,
      images: input.images ?? [],
      comments: []
    };

    fetch("/api/damage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input)
    }).then(() => fetchData());

    return created;
  }, [fetchData]);

  const transitionStatus = useCallback(
    (reportId: string, action: string) => {
      fetch(`/api/damage/${reportId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      }).then(() => fetchData());
    },
    [fetchData]
  );

  const markUnderReview = useCallback(
    (reportId: string) => transitionStatus(reportId, "review"),
    [transitionStatus]
  );

  const markInProgress = useCallback(
    (reportId: string) => transitionStatus(reportId, "progress"),
    [transitionStatus]
  );

  const markResolved = useCallback(
    (reportId: string) => transitionStatus(reportId, "resolve"),
    [transitionStatus]
  );

  const createMaintenance = useCallback(
    async (reportId: string, input: CreateMaintenanceInput) => {
      await createMaintenanceFromDamageDb(reportId, input);
    },
    [createMaintenanceFromDamageDb]
  );

  const addComment = useCallback(
    (reportId: string, commentText: string, authorName: string) => {
      fetch(`/api/damage/${reportId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "comment",
          commentText,
          authorName
        })
      }).then(() => fetchData());
    },
    [fetchData]
  );

  const markNotificationsRead = useCallback(() => {
    fetch("/api/notifications", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ readAll: true })
    }).then(() => fetchData());
  }, [fetchData]);

  const value = useMemo<DamageContextValue>(
    () => ({
      reports,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      addReport,
      markUnderReview,
      createMaintenance,
      markInProgress,
      markResolved,
      addComment,
      markNotificationsRead,
      getReport: (id) => reports.find((r) => r.id === id),
      getReportsForUser: (userId) =>
        reports
          .filter((r) => r.reportedBy.id === userId)
          .sort(
            (a, b) =>
              new Date(b.reportedDate).getTime() -
              new Date(a.reportedDate).getTime()
          ),
    }),
    [
      reports,
      notifications,
      addReport,
      markUnderReview,
      createMaintenance,
      markInProgress,
      markResolved,
      addComment,
      markNotificationsRead,
    ]
  );

  return (
    <DamageContext.Provider value={value}>{children}</DamageContext.Provider>
  );
}

export function useDamage() {
  const ctx = useContext(DamageContext);
  if (ctx === undefined) {
    throw new Error("useDamage must be used within a DamageProvider");
  }
  return ctx;
}
