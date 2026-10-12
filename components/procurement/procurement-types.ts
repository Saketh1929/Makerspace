export type ProcurementStatus = "created" | "ordered" | "shipped" | "delivered" | "verified" | "inventory-updated" | "cancelled";

export type OrderPriority = "low" | "medium" | "high" | "urgent";

export interface Vendor {
  id: string;
  name: string;
  email: string;
  phone: string;
  rating: number;
  totalOrders: number;
  onTimeDeliveryRate: number;
  avgDeliveryDays: number;
  category: string;
  status: "active" | "inactive";
}

export interface ProcurementItem {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  category: string;
}

export interface ProcurementOrder {
  id: string;
  orderNumber: string;
  itemName?: string;
  quantity?: number;
  unit?: string;
  estimatedCost?: number;
  vendor: Vendor | string;
  requestedBy?: string;
  items: ProcurementItem[];
  status: ProcurementStatus;
  priority: OrderPriority;
  totalAmount: number;
  createdDate: Date;
  orderedDate?: Date;
  shippedDate?: Date;
  deliveredDate?: Date;
  verifiedDate?: Date;
  inventoryUpdatedDate?: Date;
  expectedDeliveryDate?: Date;
  trackingNumber?: string;
  notes?: string;
  createdBy?: string;
  dates?: {
    created?: Date;
    ordered?: Date;
    shipped?: Date;
    delivered?: Date;
    verified?: Date;
    inventoryUpdated?: Date;
  };
}

export interface LowStockItem {
  id: string;
  name: string;
  currentStock: number;
  minThreshold: number;
  reorderLevel: number;
  unit: string;
  lastOrdered?: Date;
  suggestedQuantity: number;
  estimatedCost: number;
  category: string;
  urgency: "critical" | "warning" | "normal";
}

export interface ProcurementRecommendation {
  id: string;
  itemId: string;
  itemName: string;
  reason: string;
  suggestedVendor: string;
  suggestedQuantity: number;
  estimatedCost: number;
  priority: OrderPriority;
  basedOn: "usage-pattern" | "low-stock" | "scheduled-maintenance" | "upcoming-event";
}

export interface MonthlySpend {
  month: string;
  amount: number;
}

export interface CategorySpend {
  category: string;
  amount: number;
  percentage: number;
}

export interface VendorPerformance {
  vendorId: string;
  vendorName: string;
  totalOrders: number;
  totalSpend: number;
  avgDeliveryDays: number;
  onTimeRate: number;
  rating: number;
}
