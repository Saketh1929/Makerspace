"use client";

import { useMemo, useState } from "react";
import {
  History,
  ChevronDown,
  Eye,
  MoreHorizontal,
  Calendar,
  IndianRupee,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { safeLookup, normalizeKey } from "@/lib/status-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { useAppData } from "@/lib/app-data-context";
import { useAuth } from "@/lib/auth/auth-context";
import { ProcurementLifecycleCompact } from "./procurement-lifecycle";
import type { ProcurementOrder, ProcurementStatus, OrderPriority } from "./procurement-types";

const statusConfig: Record<ProcurementStatus, { label: string; className: string }> = {
  created: { label: "Created", className: "bg-muted text-muted-foreground" },
  ordered: { label: "Ordered", className: "bg-primary/10 text-primary" },
  shipped: { label: "Shipped", className: "bg-chart-5/10 text-chart-5" },
  delivered: { label: "Delivered", className: "bg-success/10 text-success" },
  verified: { label: "Verified", className: "bg-success/10 text-success" },
  "inventory-updated": { label: "Complete", className: "bg-success/10 text-success" },
  cancelled: { label: "Cancelled", className: "bg-destructive/10 text-destructive" },
};

const priorityConfig: Record<OrderPriority, { label: string; className: string }> = {
  urgent: { label: "Urgent", className: "bg-destructive/10 text-destructive" },
  high: { label: "High", className: "bg-warning/10 text-warning" },
  medium: { label: "Medium", className: "bg-primary/10 text-primary" },
  low: { label: "Low", className: "bg-muted text-muted-foreground" },
};

const CHART_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

const nextStatus: Partial<Record<ProcurementStatus, ProcurementStatus>> = {
  created: "ordered",
  ordered: "shipped",
  shipped: "delivered",
  delivered: "verified",
  verified: "inventory-updated",
};

function getVendorName(order: ProcurementOrder) {
  if (!order.vendor) return "Unknown Vendor";
  if (typeof order.vendor === "string") return order.vendor;
  return order.vendor.name ?? "Unknown Vendor";
}

function getItemName(order: ProcurementOrder) {
  return order.itemName || order.items[0]?.name || "Unnamed item";
}

function getQuantity(order: ProcurementOrder) {
  const quantity = order.quantity ?? order.items.reduce((sum, item) => sum + item.quantity, 0);
  return `${quantity.toLocaleString()}${order.unit ? ` ${order.unit}` : ""}`;
}

export function PurchaseHistorySection() {
  const [selectedPeriod, setSelectedPeriod] = useState("6m");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const { procurement, advanceProcurementDb } = useAppData();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "super-admin";

  const procurementOrders = useMemo(
    () => [...procurement].sort((a, b) => b.createdDate.getTime() - a.createdDate.getTime()),
    [procurement]
  );

  const monthlySpendData = useMemo(() => {
    const data: Record<string, number> = {};
    procurementOrders.forEach(o => {
      const month = o.createdDate.toLocaleString('default', { month: 'short' });
      data[month] = (data[month] || 0) + o.totalAmount;
    });
    return Object.entries(data).map(([month, amount]) => ({ month, amount }));
  }, [procurementOrders]);

  const categorySpendData = useMemo(() => {
    const data: Record<string, number> = {};
    procurementOrders.forEach(o => {
      o.items.forEach(item => {
        data[item.category] = (data[item.category] || 0) + item.totalPrice;
      });
    });
    return Object.entries(data).map(([category, amount]) => ({ category, amount }));
  }, [procurementOrders]);

  const totalSpend = monthlySpendData.reduce((sum, m) => sum + m.amount, 0);
  const avgMonthlySpend = monthlySpendData.length > 0 ? totalSpend / monthlySpendData.length : 0;
  const lastMonthSpend = monthlySpendData.length > 0 ? monthlySpendData[monthlySpendData.length - 1].amount : 0;
  const previousMonthSpend = monthlySpendData.length > 1 ? monthlySpendData[monthlySpendData.length - 2].amount : 0;
  const spendChange = previousMonthSpend > 0 ? ((lastMonthSpend - previousMonthSpend) / previousMonthSpend) * 100 : 0;

  const handleAdvanceStatus = async (order: ProcurementOrder) => {
    const status = nextStatus[order.status];
    if (!status) return;

    setUpdatingOrderId(order.id);
    try {
      await advanceProcurementDb(order.id, status);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Spend Overview Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Spend (6 mo)</p>
                <p className="text-2xl font-bold text-foreground">
                  ${(totalSpend / 1000).toFixed(1)}K
                </p>
              </div>
              <div className="rounded-full bg-primary/10 p-3">
                <IndianRupee className="h-5 w-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Monthly</p>
                <p className="text-2xl font-bold text-foreground">
                  ${(avgMonthlySpend / 1000).toFixed(1)}K
                </p>
              </div>
              <div className="rounded-full bg-chart-2/10 p-3">
                <Calendar className="h-5 w-5 text-chart-2" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">vs Last Month</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold text-foreground">
                    {spendChange > 0 ? "+" : ""}
                    {spendChange.toFixed(1)}%
                  </p>
                  {spendChange > 0 ? (
                    <ArrowUpRight className="h-5 w-5 text-destructive" />
                  ) : (
                    <ArrowDownRight className="h-5 w-5 text-success" />
                  )}
                </div>
              </div>
              <div className={cn("rounded-full p-3", spendChange > 0 ? "bg-destructive/10" : "bg-success/10")}>
                <History className={cn("h-5 w-5", spendChange > 0 ? "text-destructive" : "text-success")} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Spend Chart */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base font-semibold">Monthly Spend Trend</CardTitle>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  Last 6 months
                  <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>Last 3 months</DropdownMenuItem>
                <DropdownMenuItem>Last 6 months</DropdownMenuItem>
                <DropdownMenuItem>Last 12 months</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlySpendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    tickFormatter={(value) => `₹${value / 1000}k`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    labelStyle={{ color: "hsl(var(--foreground))" }}
                    formatter={(value: number) => [formatCurrency(value), "Spend"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#spendGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Spend by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySpendData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={4}
                    dataKey="amount"
                    nameKey="category"
                  >
                    {categorySpendData.map((entry, index) => (
                      <Cell key={entry.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [formatCurrency(value), "Spend"]}
                  />
                  <Legend
                    verticalAlign="middle"
                    align="right"
                    layout="vertical"
                    iconType="circle"
                    iconSize={8}
                    formatter={(value) => (
                      <span className="text-sm text-foreground">{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Recent Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollableModuleContainer size="hybrid" mobileNatural={true} className="rounded-md border">
            <Table>
              <TableHeader className="sticky top-0 bg-card z-10 border-b">
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {procurementOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="h-24 text-center text-muted-foreground">
                      No procurement orders
                    </TableCell>
                  </TableRow>
                ) : (
                  procurementOrders.map((order) => {
                    const statusInfo = safeLookup(statusConfig, order.status, {
                      label: order.status ?? "Unknown",
                      className: "bg-muted text-muted-foreground",
                    });
                    const priorityInfo = safeLookup(priorityConfig, order.priority, {
                      label: order.priority ?? "Unknown",
                      className: "bg-muted text-muted-foreground",
                    });
                    const next = nextStatus[order.status];

                    return (
                      <TableRow key={order.id}>
                        <TableCell className="font-medium">{order.orderNumber}</TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">{getItemName(order)}</p>
                        </TableCell>
                        <TableCell>
                          <p className="font-medium text-foreground">{getVendorName(order) || "Unassigned"}</p>
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground">{getQuantity(order)}</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={priorityInfo.className}>
                            {priorityInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={statusInfo.className}>{statusInfo.label}</Badge>
                        </TableCell>
                        <TableCell>
                          <ProcurementLifecycleCompact currentStatus={order.status} />
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground">
                            {new Intl.DateTimeFormat("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            }).format(order.createdDate)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(order.totalAmount)}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              {isAdmin && next && (
                                <DropdownMenuItem
                                  disabled={updatingOrderId === order.id}
                                  onClick={() => handleAdvanceStatus(order)}
                                >
                                  Advance to {safeLookup(statusConfig, next, { label: next ?? "Unknown", className: "" }).label}
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem disabled>
                                <Eye className="mr-2 h-4 w-4" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem disabled>Track Shipment</DropdownMenuItem>
                              <DropdownMenuItem disabled>Download Invoice</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </ScrollableModuleContainer>
        </CardContent>
      </Card>
    </div>
  );
}
