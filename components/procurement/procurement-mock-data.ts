import type {
  Vendor,
  ProcurementOrder,
  LowStockItem,
  ProcurementRecommendation,
  MonthlySpend,
  CategorySpend,
  VendorPerformance,
} from "./procurement-types";

export const vendors: Vendor[] = [
  {
    id: "VND-001",
    name: "TechTools Supply Co.",
    email: "orders@techtools.com",
    phone: "+1 555-0101",
    rating: 4.8,
    totalOrders: 156,
    onTimeDeliveryRate: 96,
    avgDeliveryDays: 3.2,
    category: "Electronics & Tools",
    status: "active",
  },
  {
    id: "VND-002",
    name: "Industrial Materials Inc.",
    email: "sales@industrialmat.com",
    phone: "+1 555-0102",
    rating: 4.5,
    totalOrders: 89,
    onTimeDeliveryRate: 92,
    avgDeliveryDays: 4.5,
    category: "Raw Materials",
    status: "active",
  },
  {
    id: "VND-003",
    name: "SafetyFirst Equipment",
    email: "contact@safetyfirst.com",
    phone: "+1 555-0103",
    rating: 4.9,
    totalOrders: 67,
    onTimeDeliveryRate: 98,
    avgDeliveryDays: 2.8,
    category: "Safety Equipment",
    status: "active",
  },
  {
    id: "VND-004",
    name: "MakerParts Direct",
    email: "info@makerparts.com",
    phone: "+1 555-0104",
    rating: 4.6,
    totalOrders: 234,
    onTimeDeliveryRate: 94,
    avgDeliveryDays: 3.8,
    category: "Components & Parts",
    status: "active",
  },
  {
    id: "VND-005",
    name: "CraftSupply Wholesale",
    email: "bulk@craftsupply.com",
    phone: "+1 555-0105",
    rating: 4.3,
    totalOrders: 45,
    onTimeDeliveryRate: 88,
    avgDeliveryDays: 5.2,
    category: "Consumables",
    status: "active",
  },
];

export const procurementOrders: ProcurementOrder[] = [];

export const lowStockItems: LowStockItem[] = [];

export const recommendations: ProcurementRecommendation[] = [];

export const monthlySpendData: MonthlySpend[] = [];

export const categorySpendData: CategorySpend[] = [];

export const vendorPerformanceData: VendorPerformance[] = [];

export const procurementStats = {
  totalOrders: 0,
  totalSpend: 0,
  pendingOrders: 0,
  activeVendors: 5,
  mostProcuredItem: "None",
  avgDeliveryTime: 0,
  successRate: 0,
};
