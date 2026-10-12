"use client";

import { useMemo } from "react";

import {
  Building2,
  Star,
  TrendingUp,
  Clock,
  CheckCircle2,
  Package,
  IndianRupee,
  Award,
  ChevronRight,
} from "lucide-react";
import { useAppData } from "@/lib/app-data-context";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts";
import { cn } from "@/lib/utils";

// Performance radar data for top vendor
const radarData = [
  { metric: "On-Time", value: 96, fullMark: 100 },
  { metric: "Quality", value: 92, fullMark: 100 },
  { metric: "Price", value: 85, fullMark: 100 },
  { metric: "Response", value: 88, fullMark: 100 },
  { metric: "Support", value: 90, fullMark: 100 },
];

export function VendorAnalyticsSection() {
  const { procurement } = useAppData();

  const performanceData = useMemo(() => {
    const data: Record<string, any> = {};
    procurement.forEach(o => {
      const vendorName = !o.vendor ? "Unknown Vendor" : (typeof o.vendor === 'string' ? o.vendor : (o.vendor.name ?? "Unknown Vendor"));
      if (!data[vendorName]) {
        data[vendorName] = {
          vendorId: vendorName,
          vendorName,
          totalOrders: 0,
          totalSpend: 0,
          avgDeliveryDays: 0,
          onTimeRate: 100,
          rating: 5.0
        };
      }
      data[vendorName].totalOrders += 1;
      data[vendorName].totalSpend += o.totalAmount;
    });
    return Object.values(data);
  }, [procurement]);

  const topVendor = performanceData.reduce(
    (top, v) => (v.totalSpend > top.totalSpend ? v : top),
    performanceData[0]
  );
  const totalVendorSpend = performanceData.reduce((sum, v) => sum + v.totalSpend, 0);
  const avgOnTimeRate = performanceData.length > 0
    ? performanceData.reduce((sum, v) => sum + v.onTimeRate, 0) / performanceData.length
    : 0;
  const avgRating = performanceData.length > 0
    ? performanceData.reduce((sum, v) => sum + v.rating, 0) / performanceData.length
    : 0;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-primary/10 p-3">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{performanceData.length}</p>
              <p className="text-sm text-muted-foreground">Active Vendors</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-success/10 p-3">
              <CheckCircle2 className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{avgOnTimeRate.toFixed(1)}%</p>
              <p className="text-sm text-muted-foreground">Avg On-Time Rate</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-warning/10 p-3">
              <Star className="h-5 w-5 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{avgRating.toFixed(1)}</p>
              <p className="text-sm text-muted-foreground">Avg Rating</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-chart-5/10 p-3">
              <IndianRupee className="h-5 w-5 text-chart-5" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                ${(totalVendorSpend / 1000).toFixed(0)}K
              </p>
              <p className="text-sm text-muted-foreground">Total Vendor Spend</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Spend by Vendor */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Spend by Vendor</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={performanceData}
                  layout="vertical"
                  margin={{ top: 0, right: 20, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={true} vertical={false} />
                  <XAxis
                    type="number"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    tickFormatter={(value) => `₹${value / 1000}k`}
                  />
                  <YAxis
                    type="category"
                    dataKey="vendorName"
                    axisLine={false}
                    tickLine={false}
                    width={120}
                    tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => [formatCurrency(value), "Spend"]}
                  />
                  <Bar dataKey="totalSpend" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Top Vendor Performance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-warning/10 p-2">
                <Award className="h-5 w-5 text-warning" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold">Top Vendor Performance</CardTitle>
                <p className="text-sm text-muted-foreground">{topVendor?.vendorName ?? "No vendor data"}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                  <PolarGrid className="stroke-border" />
                  <PolarAngleAxis
                    dataKey="metric"
                    tick={{ fill: "hsl(var(--foreground))", fontSize: 12 }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
                    axisLine={false}
                  />
                  <Radar
                    name="Performance"
                    dataKey="value"
                    stroke="hsl(var(--primary))"
                    fill="hsl(var(--primary))"
                    fillOpacity={0.3}
                    strokeWidth={2}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Vendor List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            All Vendors
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <div className="space-y-4 pr-1">
              {performanceData.map((vendor: any) => {
                return (
                  <div
                    key={vendor.vendorId}
                    className="flex items-center justify-between rounded-lg border border-border p-4 transition-all hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-4">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                          {(vendor.vendorName || "")
                            .split(" ")
                            .map((n: string) => n[0])
                            .join("")
                            .slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-foreground">{vendor.vendorName}</p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <span>{vendor.totalOrders} orders</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      {/* Rating */}
                      <div className="hidden text-center sm:block">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-warning text-warning" />
                          <span className="font-semibold text-foreground">{vendor.rating}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">Rating</p>
                      </div>

                      {/* On-Time Rate */}
                      <div className="hidden w-28 sm:block">
                        <div className="mb-1 flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">On-Time</span>
                          <span className="text-xs font-medium text-foreground">
                            {vendor.onTimeDeliveryRate}%
                          </span>
                        </div>
                        <Progress value={vendor.onTimeDeliveryRate} className="h-1.5" />
                      </div>

                      {/* Avg Delivery */}
                      <div className="hidden text-center md:block">
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="font-semibold text-foreground">
                            {vendor.avgDeliveryDays}d
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">Avg Delivery</p>
                      </div>

                      {/* Status */}
                      <Badge
                        variant="outline"
                        className={cn(
                          vendor.status === "active"
                            ? "bg-success/10 text-success border-success/20"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {vendor.status === "active" ? "Active" : "Inactive"}
                      </Badge>

                      <Button variant="ghost" size="sm">
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
