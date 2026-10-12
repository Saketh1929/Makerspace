"use client";

import {
  AlertTriangle,
  Package,
  TrendingDown,
  ShoppingCart,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatCurrency } from "@/lib/utils";
import { safeLookup } from "@/lib/status-utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
const lowStockItems: any[] = [];

const urgencyConfig = {
  critical: {
    label: "Critical",
    className: "bg-destructive/10 text-destructive border-destructive/20",
    icon: AlertTriangle,
    color: "bg-destructive",
  },
  warning: {
    label: "Warning",
    className: "bg-warning/10 text-warning border-warning/20",
    icon: TrendingDown,
    color: "bg-warning",
  },
  normal: {
    label: "Normal",
    className: "bg-muted text-muted-foreground border-border",
    icon: Package,
    color: "bg-primary",
  },
};

export function LowStockItemsSection() {
  const criticalCount = lowStockItems.filter((item) => item.urgency === "critical").length;
  const warningCount = lowStockItems.filter((item) => item.urgency === "warning").length;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-destructive/20 bg-gradient-to-r from-destructive/5 to-transparent">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-destructive/10 p-3">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{criticalCount}</p>
              <p className="text-sm text-muted-foreground">Critical Items</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-warning/20 bg-gradient-to-r from-warning/5 to-transparent">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-warning/10 p-3">
              <TrendingDown className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{warningCount}</p>
              <p className="text-sm text-muted-foreground">Warning Items</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
          <CardContent className="flex items-center gap-4 p-6">
            <div className="rounded-full bg-primary/10 p-3">
              <ShoppingCart className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {formatCurrency(lowStockItems.reduce((sum, item) => sum + item.estimatedCost, 0))}
              </p>
              <p className="text-sm text-muted-foreground">Total Reorder Cost</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Low Stock Items
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollableModuleContainer size="hybrid" mobileNatural={true} className="rounded-md border">
            <Table>
              <TableHeader className="sticky top-0 bg-card z-10 border-b">
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Stock Level</TableHead>
                  <TableHead>Urgency</TableHead>
                  <TableHead className="text-right">Suggested Order</TableHead>
                  <TableHead className="text-right">Est. Cost</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lowStockItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No low stock items detected
                    </TableCell>
                  </TableRow>
                ) : (
                  lowStockItems.map((item) => {
                    const urgency = safeLookup(urgencyConfig, item.urgency, {
                      label: item.urgency ?? "Unknown",
                      className: "bg-muted text-muted-foreground",
                      icon: Package,
                      color: "bg-muted-foreground",
                    });
                    const stockPercentage = (item.currentStock / item.reorderLevel) * 100;

                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium text-foreground">{item.name}</p>
                            {item.lastOrdered && (
                              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="h-3 w-3" />
                                Last ordered:{" "}
                                {new Intl.DateTimeFormat("en-US", {
                                  month: "short",
                                  day: "numeric",
                                }).format(item.lastOrdered)}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.category}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="w-32 space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-muted-foreground">
                                {item.currentStock} / {item.reorderLevel} {item.unit}
                              </span>
                            </div>
                            <Progress
                              value={stockPercentage}
                              className="h-2"
                            />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("gap-1", urgency.className)}>
                            <urgency.icon className="h-3 w-3" />
                            {urgency.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {item.suggestedQuantity} {item.unit}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-primary">
                          ${item.estimatedCost.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="ghost">
                            <ShoppingCart className="h-4 w-4" />
                          </Button>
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
