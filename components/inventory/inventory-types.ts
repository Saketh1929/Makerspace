export type InventoryType = "asset" | "consumable" | "tool-pool";

export type InventoryStatus = "available" | "in-use" | "maintenance" | "damaged" | "archived";

export interface BaseInventoryItem {
  id: string;
  name: string;
  type: InventoryType;
  status: InventoryStatus;
  location: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AssetItem extends BaseInventoryItem {
  type: "asset";
  assetId: string;
  qrCode: string;
  warranty: string;
  serialNumber: string;
  purchaseDate: string;
}

export interface ConsumableItem extends BaseInventoryItem {
  type: "consumable";
  quantity: number;
  unit: string;
  threshold: number;
  reorderLevel: number;
}

export interface ToolPoolItem extends BaseInventoryItem {
  type: "tool-pool";
  totalQuantity: number;
  availableQuantity: number;
  damagedQuantity: number;
}

export type InventoryItem = AssetItem | ConsumableItem | ToolPoolItem;

export type ViewMode = "table" | "card";

export type TabType = "assets" | "consumables" | "tool-pool" | "archive";

export type SortOrder = "newest" | "oldest";

export interface UsageHistoryEntry {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  action: "checked-out" | "returned" | "used";
  quantity?: number;
  startDate: Date;
  endDate?: Date;
  notes?: string;
  project?: string;
}

export interface MaintenanceHistoryEntry {
  id: string;
  type: "scheduled" | "unscheduled" | "repair" | "calibration";
  status: "completed" | "in-progress" | "scheduled";
  technicianName: string;
  date: Date;
  completedDate?: Date;
  description: string;
  cost?: number;
  parts?: string[];
  notes?: string;
}

export interface DamageReportEntry {
  id: string;
  reportedBy: string;
  reportedByAvatar?: string;
  reportedDate: Date;
  severity: "minor" | "moderate" | "severe";
  description: string;
  photos?: string[];
  resolution?: string;
  resolvedDate?: Date;
  status: "open" | "in-review" | "resolved";
}

export interface AssignmentHistoryEntry {
  id: string;
  assignedTo: string;
  assignedToAvatar?: string;
  assignedBy: string;
  department?: string;
  project?: string;
  startDate: Date;
  endDate?: Date;
  status: "active" | "completed" | "transferred";
  notes?: string;
}

export interface DocumentEntry {
  id: string;
  name: string;
  type: "warranty" | "manual" | "certificate" | "invoice" | "other";
  fileUrl: string;
  uploadedBy: string;
  uploadedDate: Date;
  expiryDate?: Date;
  size: string;
}

export interface ActivityTimelineEntry {
  id: string;
  type: "usage" | "maintenance" | "damage" | "assignment" | "status-change" | "document" | "note";
  title: string;
  description: string;
  timestamp: Date;
  user?: string;
  userAvatar?: string;
  metadata?: Record<string, string | number>;
}
