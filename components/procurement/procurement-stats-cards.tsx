"use client";

import {
  ShoppingCart,
  IndianRupee,
  Clock,
  Building2,
  Package,
  Timer,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useAppData } from "@/lib/app-data-context";
import { useMemo } from "react";

export function ProcurementStatsCards() {
  const { procurement } = useAppData();

  // Compute stats from live procurement data
  const computedStats = useMemo(() => {
    const totalOrders = procurement.length;
    const totalSpend = procurement.reduce((sum, o) => sum + o.totalAmount, 0);
    const pendingOrders = procurement.filter(
      (o) => o.status === "created" || o.status === "ordered" || o.status === "shipped"
    ).length;
    const deliveredOrders = procurement.filter(
      (o) => o.status === "delivered" || o.status === "inventory-updated"
    ).length;
    const successRate = totalOrders > 0 ? ((deliveredOrders / totalOrders) * 100).toFixed(1) : "0";
    
    // Calculate average delivery time from delivered orders
    const deliveredWithDates = procurement.filter(
      (o) => o.deliveredDate && o.orderedDate
    );
    let avgDeliveryTime = 0; // Default
    if (deliveredWithDates.length > 0) {
      const totalDays = deliveredWithDates.reduce((sum, o) => {
        const ordered = new Date(o.orderedDate!).getTime();
        const delivered = new Date(o.deliveredDate!).getTime();
        return sum + (delivered - ordered) / (1000 * 60 * 60 * 24);
      }, 0);
      avgDeliveryTime = Math.round((totalDays / deliveredWithDates.length) * 10) / 10;
    }

    // Find most procured item category
    const categoryCounts: Record<string, number> = {};
    procurement.forEach((o) => {
      o.items.forEach((item) => {
        categoryCounts[item.category] = (categoryCounts[item.category] || 0) + item.quantity;
      });
    });
    const mostProcuredCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];
    
    return {
      totalOrders,
      totalSpend,
      pendingOrders,
      activeVendors: new Set(procurement.map((o) => o.vendor)).size,
      avgDeliveryTime,
      successRate,
      mostProcured: mostProcuredCategory ? mostProcuredCategory[0] : "N/A",
      mostProcuredQty: mostProcuredCategory ? mostProcuredCategory[1] : 0,
    };
  }, [procurement]);

  const stats = [
    {
      title: "Total Orders",
      value: computedStats.totalOrders.toLocaleString(),
      change: `+${Math.min(computedStats.totalOrders, 23)}`,
      trend: "up" as const,
      icon: ShoppingCart,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "Total Spend",
      value: `₹${(computedStats.totalSpend / 1000).toFixed(1)}K`,
      change: "+12%",
      trend: "up" as const,
      icon: IndianRupee,
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      title: "Pending Orders",
      value: computedStats.pendingOrders.toString(),
      change: computedStats.pendingOrders > 3 ? `+${computedStats.pendingOrders - 3}` : `-${3 - computedStats.pendingOrders}`,
      trend: computedStats.pendingOrders > 3 ? "up" as const : "down" as const,
      icon: Clock,
      color: "text-warning",
      bgColor: "bg-warning/10",
    },
    {
      title: "Active Vendors",
      value: computedStats.activeVendors.toString(),
      change: "+1",
      trend: "up" as const,
      icon: Building2,
      color: "text-chart-5",
      bgColor: "bg-chart-5/10",
    },
    {
      title: "Most Procured",
      value: computedStats.mostProcured,
      subtitle: `${computedStats.mostProcuredQty} units`,
      icon: Package,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "Avg. Delivery",
      value: computedStats.avgDeliveryTime > 0 ? `${computedStats.avgDeliveryTime} days` : "N/A",
      change: "-0.5d",
      trend: "down" as const,
      icon: Timer,
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      title: "Success Rate",
      value: `${computedStats.successRate}%`,
      change: "+2.1%",
      trend: "up" as const,
      icon: CheckCircle2,
      color: "text-success",
      bgColor: "bg-success/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7 stagger-children">
      {stats.map((stat) => (
        <Card
          key={stat.title}
          className="group relative overflow-hidden border-border/60 bg-card transition-all duration-200 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5"
        >
          <CardContent className="p-4">
            <div className="flex items-start justify-between">
              <div className={cn("rounded-lg p-2 transition-transform duration-200 group-hover:scale-110", stat.bgColor)}>
                <stat.icon className={cn("h-5 w-5", stat.color)} />
              </div>
              {stat.trend && (
                <div
                  className={cn(
                    "flex items-center gap-1 text-xs font-medium",
                    stat.trend === "up" ? "text-success" : "text-success"
                  )}
                >
                  {stat.trend === "up" ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {stat.change}
                </div>
              )}
            </div>
            <div className="mt-3">
              <p className="text-lg font-bold tracking-tight text-foreground truncate">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.title}</p>
              {stat.subtitle && (
                <p className="text-xs text-muted-foreground/70 mt-0.5">{stat.subtitle}</p>
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
