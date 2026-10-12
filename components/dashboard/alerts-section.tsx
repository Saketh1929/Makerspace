"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Clock, Package, Wrench, FileWarning } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { useRequests } from "@/components/requests/requests-context";
import { useAppData } from "@/lib/app-data-context";
import { safeLookup } from "@/lib/status-utils";

type Priority = "critical" | "high" | "medium" | "low";

interface Alert {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  time: string;
  actionUrl?: string;
}

interface AlertGroup {
  label: string;
  icon: typeof Clock;
  alerts: Alert[];
}

const priorityConfig: Record<Priority, { label: string; className: string }> = {
  critical: { label: "Critical", className: "bg-destructive text-destructive-foreground" },
  high: { label: "High", className: "bg-warning text-warning-foreground" },
  medium: { label: "Medium", className: "bg-secondary text-secondary-foreground" },
  low: { label: "Low", className: "bg-muted text-muted-foreground" },
};

function formatTimeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d`;
}

export function AlertsSection() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("approvals");
  const { requests } = useRequests();
  const { maintenanceTasks, inventory } = useAppData();

  // Build dynamic alert groups from live data
  const alertGroups = useMemo<Record<string, AlertGroup>>(() => {
    // Pending approvals from requests
    const pendingRequests = requests.filter((r) => r.status === "pending" || r.status === "under-review");
    const approvalAlerts: Alert[] = pendingRequests.map((req) => ({
      id: `approval-${req.id}`,
      title: req.title,
      description: `${req.requestedBy.name} - ${req.department}`,
      priority: req.priority === "urgent" ? "critical" : req.priority as Priority,
      time: formatTimeAgo(new Date(req.createdDate)),
      actionUrl: "/requests",
    }));

    // Overdue items (simulate based on requests that have been pending too long)
    const oldPendingRequests = requests.filter((r) => {
      const daysPending = (Date.now() - new Date(r.createdDate).getTime()) / 86400000;
      return r.status === "pending" && daysPending > 2;
    });
    const overdueAlerts: Alert[] = oldPendingRequests.map((req) => {
      const daysPending = Math.floor((Date.now() - new Date(req.createdDate).getTime()) / 86400000);
      return {
        id: `overdue-${req.id}`,
        title: req.title,
        description: `${req.requestedBy.name} - ${daysPending} days pending`,
        priority: daysPending > 5 ? "critical" : "high",
        time: `${daysPending}d`,
        actionUrl: "/requests",
      };
    });

    // Low stock alerts from inventory consumables
    const consumables = inventory.filter((item) => item.type === "consumable" && item.status !== "archived");
    const lowStockItems = consumables.filter((item) => {
      const consumable = item as { quantity?: number; threshold?: number };
      return consumable.quantity !== undefined && consumable.threshold !== undefined && 
             consumable.quantity <= consumable.threshold;
    });
    const stockAlerts: Alert[] = lowStockItems.map((item) => {
      const consumable = item as { quantity: number; threshold: number; unit?: string };
      const isCritical = consumable.quantity <= consumable.threshold * 0.5;
      return {
        id: `stock-${item.id}`,
        title: item.name,
        description: `Only ${consumable.quantity} ${consumable.unit || "units"} remaining`,
        priority: isCritical ? "critical" : "high",
        time: "Now",
        actionUrl: "/procurement",
      };
    });

    // Maintenance alerts from maintenance tasks
    const dueMaintenance = maintenanceTasks.filter((t) => t.status !== "completed");
    const maintenanceAlerts: Alert[] = dueMaintenance.map((task) => ({
      id: `maint-${task.id}`,
      title: task.itemName,
      description: task.description,
      priority: task.priority as Priority,
      time: formatTimeAgo(task.scheduledDate),
      actionUrl: "/maintenance",
    }));

    // Damage alerts from inventory with damaged status
    const damagedItems = inventory.filter((item) => item.status === "damaged");
    const damageAlerts: Alert[] = damagedItems.map((item) => ({
      id: `damage-${item.id}`,
      title: item.name,
      description: `Located at ${item.location}`,
      priority: "high",
      time: formatTimeAgo(item.updatedAt),
      actionUrl: "/inventory",
    }));

    return {
      approvals: {
        label: "Pending Approvals",
        icon: Clock,
        alerts: approvalAlerts.length > 0 ? approvalAlerts : [
          { id: "no-approvals", title: "No pending approvals", description: "All caught up!", priority: "low", time: "" }
        ],
      },
      overdue: {
        label: "Overdue Returns",
        icon: AlertTriangle,
        alerts: overdueAlerts.length > 0 ? overdueAlerts : [
          { id: "no-overdue", title: "No overdue items", description: "Everything on track", priority: "low", time: "" }
        ],
      },
      stock: {
        label: "Low Stock",
        icon: Package,
        alerts: stockAlerts.length > 0 ? stockAlerts : [
          { id: "no-stock-issues", title: "Stock levels healthy", description: "All items well-stocked", priority: "low", time: "" }
        ],
      },
      maintenance: {
        label: "Maintenance Due",
        icon: Wrench,
        alerts: maintenanceAlerts.length > 0 ? maintenanceAlerts : [
          { id: "no-maintenance", title: "No maintenance due", description: "All equipment serviced", priority: "low", time: "" }
        ],
      },
      damage: {
        label: "Damage Reports",
        icon: FileWarning,
        alerts: damageAlerts.length > 0 ? damageAlerts : [
          { id: "no-damage", title: "No damage reports", description: "All equipment in good condition", priority: "low", time: "" }
        ],
      },
    };
  }, [requests, maintenanceTasks, inventory]);

  // Calculate actual alert counts (excluding placeholder messages)
  const getAlertCount = (alerts: Alert[]) => {
    return alerts.filter((a) => !a.id.startsWith("no-")).length;
  };

  return (
    <Card className="h-full min-h-0 border border-border bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-foreground">Alerts & Notifications</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex h-full min-h-0 flex-col">
          <TabsList className="mb-4 grid w-full grid-cols-5 bg-muted">
            {Object.entries(alertGroups).map(([key, group]) => {
              const count = getAlertCount(group.alerts);
              return (
                <TabsTrigger
                  key={key}
                  value={key}
                  className="flex items-center gap-1.5 text-xs data-[state=active]:bg-card data-[state=active]:text-primary"
                >
                  <group.icon className="h-3.5 w-3.5" />
                  <span className="hidden lg:inline">{group.label.split(" ")[0]}</span>
                  <Badge 
                    variant={count > 0 ? "default" : "secondary"} 
                    className={cn(
                      "ml-1 h-5 px-1.5 text-xs",
                      count > 0 && key === "overdue" && "bg-destructive",
                      count > 0 && key === "stock" && "bg-warning",
                      count > 0 && key === "damage" && "bg-destructive"
                    )}
                  >
                    {count}
                  </Badge>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {Object.entries(alertGroups).map(([key, group]) => (
            <TabsContent key={key} value={key} className="mt-0 flex min-h-0 flex-1 flex-col data-[state=inactive]:hidden">
              <ScrollableModuleContainer size="flex" mobileNatural={false}>
                <div className="space-y-2 pr-1">
                  {group.alerts.map((alert) => (
                    <div
                      key={alert.id}
                      onClick={() => {
                        if (!alert.id.startsWith("no-") && alert.actionUrl) {
                          router.push(alert.actionUrl);
                        }
                      }}
                      className={cn(
                        "group flex items-center justify-between rounded-lg border border-border bg-card p-3 transition-all duration-200 hover:bg-muted/70 cursor-pointer active:scale-[0.99] select-none",
                        alert.id.startsWith("no-") && "opacity-60 cursor-default active:scale-100"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        {(() => {
                          const priorityInfo = safeLookup(priorityConfig, alert.priority, {
                            label: alert.priority ?? "Unknown",
                            className: "bg-muted text-muted-foreground"
                          });
                          return (
                            <Badge className={cn("h-5 text-xs", priorityInfo.className)}>
                              {priorityInfo.label}
                            </Badge>
                          );
                        })()}
                        <div>
                          <p className="text-sm font-medium text-foreground">{alert.title}</p>
                          <p className="text-xs text-muted-foreground">{alert.description}</p>
                        </div>
                      </div>
                      {alert.time && <span className="text-xs text-muted-foreground font-medium shrink-0">{alert.time}</span>}
                    </div>
                  ))}
                </div>
              </ScrollableModuleContainer>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
