export type DamageSeverity = "low" | "medium" | "high" | "critical";

/**
 * Dedicated damage-report workflow.
 * Reported → Under Review → Maintenance Scheduled → In Progress → Resolved
 */
export type DamageStatus =
  | "reported"
  | "under-review"
  | "maintenance-scheduled"
  | "in-progress"
  | "resolved";

export type DamageCategory =
  | "3d-printing"
  | "laser-cnc"
  | "electronics"
  | "hand-tools"
  | "power-tools"
  | "measurement"
  | "general";

export interface DamageReporter {
  id: string;
  name: string;
  department: string;
}

export interface DamageComment {
  id: string;
  author: string;
  message: string;
  timestamp: Date;
  /** System comments capture workflow events (status changes, etc.). */
  system?: boolean;
}

/** A lightweight, locally-stored reference to an uploaded image. */
export interface DamageImage {
  id: string;
  name: string;
  /** Object URL (or remote URL) used for preview. */
  url: string;
}

/** A maintenance request spawned from a damage report. */
export interface LinkedMaintenance {
  id: string;
  type: "repair" | "calibration" | "inspection" | "preventive";
  priority: "critical" | "high" | "medium" | "low";
  assignedTo: string;
  scheduledDate: Date;
  notes?: string;
}

export interface DamageReport {
  id: string;
  reportNumber: string;
  equipmentName: string;
  category: DamageCategory;
  severity: DamageSeverity;
  description: string;
  status: DamageStatus;
  reportedBy: DamageReporter;
  reportedDate: Date;
  updatedDate: Date;
  reviewedDate?: Date;
  resolvedDate?: Date;
  images: DamageImage[];
  /** Free-form note captured from the "Additional Comments" form field. */
  additionalComments?: string;
  /** Workflow timeline: user notes + system events. */
  comments: DamageComment[];
  maintenance?: LinkedMaintenance;
}

/* --------------------------------- Labels --------------------------------- */

export const SEVERITY_LABELS: Record<DamageSeverity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const SEVERITY_STYLES: Record<DamageSeverity, string> = {
  low: "bg-muted text-muted-foreground border-border",
  medium: "bg-warning/10 text-warning border-warning/20",
  high: "bg-chart-4/10 text-chart-4 border-chart-4/20",
  critical: "bg-destructive/10 text-destructive border-destructive/20",
};

export const CATEGORY_LABELS: Record<DamageCategory, string> = {
  "3d-printing": "3D Printing",
  "laser-cnc": "Laser & CNC",
  electronics: "Electronics",
  "hand-tools": "Hand Tools",
  "power-tools": "Power Tools",
  measurement: "Measurement",
  general: "General Equipment",
};

export const STATUS_LABELS: Record<DamageStatus, string> = {
  reported: "Reported",
  "under-review": "Under Review",
  "maintenance-scheduled": "Maintenance Scheduled",
  "in-progress": "In Progress",
  resolved: "Resolved",
};

export const STATUS_STYLES: Record<DamageStatus, string> = {
  reported: "bg-destructive/10 text-destructive border-destructive/20",
  "under-review": "bg-warning/10 text-warning border-warning/20",
  "maintenance-scheduled": "bg-chart-5/10 text-chart-5 border-chart-5/20",
  "in-progress": "bg-primary/10 text-primary border-primary/20",
  resolved: "bg-success/10 text-success border-success/20",
};

/** Ordered status flow used for progress display and transitions. */
export const STATUS_FLOW: DamageStatus[] = [
  "reported",
  "under-review",
  "maintenance-scheduled",
  "in-progress",
  "resolved",
];
