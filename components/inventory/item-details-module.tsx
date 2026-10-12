"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  UserPlus,
  AlertTriangle,
  Wrench,
  Archive,
  MoreHorizontal,
  Edit,
  Trash2,
  QrCode,
  MapPin,
  Calendar,
  Hash,
  Shield,
  Box,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { InventoryItem, AssetItem, SortOrder } from "./inventory-types";
import { mockInventoryData } from "./mock-data";
import { useAppData } from "@/lib/app-data-context";
import { EditItemModal } from "./modals/edit-item-modal";
import { toast } from "sonner";
import {
  mockUsageHistory,
  mockMaintenanceHistory,
  mockDamageReports,
  mockAssignmentHistory,
  mockDocuments,
  mockActivityTimeline,
} from "./item-details-mock-data";
import { OverviewTab } from "./tabs/overview-tab";
import { UsageHistoryTab } from "./tabs/usage-history-tab";
import { MaintenanceHistoryTab } from "./tabs/maintenance-history-tab";
import { DamageReportsTab } from "./tabs/damage-reports-tab";
import { AssignmentHistoryTab } from "./tabs/assignment-history-tab";
import { DocumentsTab } from "./tabs/documents-tab";
import { ActivityTimelineTab } from "./tabs/activity-timeline-tab";
import { AssignModal } from "./modals/assign-modal";
import { safeLookup } from "@/lib/status-utils";
import { EnhancedAssignModal } from "./modals/enhanced-assign-modal";
import { DamageModal } from "./modals/damage-modal";
import { EnhancedDamageModal } from "./modals/enhanced-damage-modal";
import { MaintenanceModal } from "./modals/maintenance-modal";
import { ArchiveModal } from "./modals/archive-modal";

const statusConfig: Record<
  string,
  { label: string; className: string }
> = {
  available: {
    label: "Available",
    className: "bg-success/10 text-success border-success/20",
  },
  "in-use": {
    label: "In Use",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  assigned: {
    label: "In Use",
    className: "bg-primary/10 text-primary border-primary/20",
  },
  maintenance: {
    label: "Maintenance",
    className: "bg-warning/10 text-warning border-warning/20",
  },
  damaged: {
    label: "Damaged",
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
  archived: {
    label: "Archived",
    className: "bg-muted text-muted-foreground border-muted-foreground/20",
  },
};

interface ItemDetailsModuleProps {
  itemId: string;
}

export function ItemDetailsModule({ itemId }: ItemDetailsModuleProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [enhancedAssignModalOpen, setEnhancedAssignModalOpen] = useState(false);
  const [damageModalOpen, setDamageModalOpen] = useState(false);
  const [enhancedDamageModalOpen, setEnhancedDamageModalOpen] = useState(false);
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const { inventory, updateInventoryItem } = useAppData();

  const handleEditItem = async (id: string, updates: Partial<InventoryItem>) => {
    try {
      await updateInventoryItem(id, updates);
      toast.success("Inventory item updated successfully!");
    } catch (err: any) {
      console.error("Failed to edit inventory item:", err);
      toast.error(err.message || "Failed to update inventory item.");
    }
  };

  // Find the item from context inventory, fallback to mockInventoryData if context inventory is empty or not loaded yet
  let item = (inventory.length > 0 ? inventory : mockInventoryData).find((i) => i.id === itemId);

  if (!item) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4">
        <Box className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-xl font-semibold text-foreground">Item Not Found</h2>
        <p className="text-muted-foreground">
          The inventory item you&apos;re looking for doesn&apos;t exist.
        </p>
        <Link href="/inventory">
          <Button variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Inventory
          </Button>
        </Link>
      </div>
    );
  }

  // Normalize item type for the UI layer
  const rawType = (item.type || "").toLowerCase();
  const normalizedType = rawType === "tool" ? "tool-pool" : rawType;
  item = { ...item, type: normalizedType as any };

  const status = safeLookup(statusConfig, item.status, {
    label: item.status || "Unknown",
    className: "bg-muted text-muted-foreground border-muted-foreground/20",
  });
  
  const isAsset = item.type === "asset";
  const assetItem = isAsset ? (item as AssetItem) : null;

  return (
    <div className="flex min-w-0 flex-1 min-h-0 flex-col gap-6 overflow-hidden">
      {/* Header */}
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <Link href="/inventory">
            <Button variant="ghost" size="icon" className="mt-1">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold text-foreground">
                {item.name}
              </h1>
              <Badge
                variant="outline"
                className={cn("font-medium", status.className)}
              >
                {status.label}
              </Badge>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Hash className="h-4 w-4" />
                {item.id}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {item.location}
              </span>
              {assetItem && (
                <>
                  <span className="flex items-center gap-1.5">
                    <QrCode className="h-4 w-4" />
                    {assetItem.qrCode}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Shield className="h-4 w-4" />
                    Warranty: {assetItem.warranty}
                  </span>
                </>
              )}
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                Added: {(typeof item.createdAt === "string" ? new Date(item.createdAt) : item.createdAt).toLocaleDateString()}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setEditModalOpen(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit Item
              </DropdownMenuItem>
              <DropdownMenuItem>
                <QrCode className="mr-2 h-4 w-4" />
                Print QR Code
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Item
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Main + sidebar — matches Dashboard spacing: flexible main, fixed sidebar, clear gutter */}
      <div className="grid w-full flex-1 min-h-0 grid-cols-1 gap-8 overflow-hidden lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Tabs — min-w-0 keeps tab content inside the main grid track */}
        <div className="min-w-0 w-full min-h-0">
          <Card className="flex h-full min-h-0 flex-col border-border/50 overflow-hidden">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex min-w-0 min-h-0 flex-1 flex-col">
              <div className="border-b border-border overflow-x-auto px-4 pt-4">
                <TabsList className="h-auto w-max justify-start gap-1 bg-transparent p-0">
                  <TabsTrigger
                    value="overview"
                    className="rounded-none border-b-2 border-transparent px-4 py-2.5 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none whitespace-nowrap"
                  >
                    Overview
                  </TabsTrigger>
                  <TabsTrigger
                    value="usage"
                    className="rounded-none border-b-2 border-transparent px-4 py-2.5 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none whitespace-nowrap"
                  >
                    Usage History
                  </TabsTrigger>
                  <TabsTrigger
                    value="maintenance"
                    className="rounded-none border-b-2 border-transparent px-4 py-2.5 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none whitespace-nowrap"
                  >
                    Maintenance
                  </TabsTrigger>
                  <TabsTrigger
                    value="damage"
                    className="rounded-none border-b-2 border-transparent px-4 py-2.5 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none whitespace-nowrap"
                  >
                    Damage Reports
                  </TabsTrigger>
                  <TabsTrigger
                    value="assignments"
                    className="rounded-none border-b-2 border-transparent px-4 py-2.5 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none whitespace-nowrap"
                  >
                    Assignments
                  </TabsTrigger>
                  <TabsTrigger
                    value="documents"
                    className="rounded-none border-b-2 border-transparent px-4 py-2.5 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none whitespace-nowrap"
                  >
                    Documents
                  </TabsTrigger>
                  <TabsTrigger
                    value="timeline"
                    className="rounded-none border-b-2 border-transparent px-4 py-2.5 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none whitespace-nowrap"
                  >
                    Timeline
                  </TabsTrigger>
                </TabsList>
              </div>

              <CardContent className="min-w-0 overflow-hidden p-6 flex flex-col flex-1 min-h-0">
                <ScrollableModuleContainer size="flex" mobileNatural={false}>
                  <TabsContent value="overview" className="m-0 min-w-0">
                    <OverviewTab item={item} />
                  </TabsContent>
                  <TabsContent value="usage" className="m-0 min-w-0">
                    <UsageHistoryTab data={mockUsageHistory} />
                  </TabsContent>
                  <TabsContent value="maintenance" className="m-0 min-w-0">
                    <MaintenanceHistoryTab data={mockMaintenanceHistory} />
                  </TabsContent>
                  <TabsContent value="damage" className="m-0 min-w-0">
                    <DamageReportsTab data={mockDamageReports} />
                  </TabsContent>
                  <TabsContent value="assignments" className="m-0 min-w-0">
                    <AssignmentHistoryTab data={mockAssignmentHistory} />
                  </TabsContent>
                  <TabsContent value="documents" className="m-0 min-w-0">
                    <DocumentsTab data={mockDocuments} />
                  </TabsContent>
                  <TabsContent value="timeline" className="m-0 min-w-0">
                    <ActivityTimelineTab data={mockActivityTimeline} />
                  </TabsContent>
                </ScrollableModuleContainer>
              </CardContent>
            </Tabs>
          </Card>
        </div>

        {/* Right sidebar — fixed 340px on desktop; stacks below main on tablet/mobile */}
        <aside className="flex w-full min-w-0 flex-col gap-4 lg:w-[340px] lg:max-w-[340px] lg:shrink-0">
          {/* Quick Actions */}
          <Card className="border-border/50 overflow-hidden">
            <CardContent className="p-4">
              <h3 className="mb-4 text-sm font-semibold text-foreground">
                Quick Actions
              </h3>
              <div className="space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setEnhancedAssignModalOpen(true)}
                >
                  <UserPlus className="mr-2 h-4 w-4 text-primary" />
                  Assign
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setEnhancedDamageModalOpen(true)}
                >
                  <AlertTriangle className="mr-2 h-4 w-4 text-destructive" />
                  Report Damage
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setMaintenanceModalOpen(true)}
                >
                  <Wrench className="mr-2 h-4 w-4 text-warning" />
                  Schedule Maintenance
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => setArchiveModalOpen(true)}
                >
                  <Archive className="mr-2 h-4 w-4 text-muted-foreground" />
                  Archive
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <Card className="border-border/50 overflow-hidden">
            <CardContent className="p-4">
              <h3 className="mb-4 text-sm font-semibold text-foreground">
                Quick Stats
              </h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total Uses</span>
                  <span className="font-medium text-foreground">
                    {mockUsageHistory.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Maintenance</span>
                  <span className="font-medium text-foreground">
                    {mockMaintenanceHistory.filter((m) => m.status === "completed").length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Damage Reports</span>
                  <span className="font-medium text-foreground">
                    {mockDamageReports.length}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Open Issues</span>
                  <span className="font-medium text-destructive">
                    {mockDamageReports.filter((d) => d.status === "open").length}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Activity */}
          <Card className="border-border/50 overflow-hidden">
            <CardContent className="p-4">
              <h3 className="mb-4 text-sm font-semibold text-foreground">
                Activity
              </h3>
              <div className="space-y-3">
                {mockActivityTimeline.slice(0, 3).map((activity) => (
                  <div key={activity.id} className="text-sm overflow-hidden">
                    <p className="font-medium text-foreground break-words">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {activity.timestamp.toLocaleDateString()} at{" "}
                      {activity.timestamp.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Modals */}
      <AssignModal
        open={assignModalOpen}
        onOpenChange={setAssignModalOpen}
        item={item}
      />
      <EnhancedAssignModal
        open={enhancedAssignModalOpen}
        onOpenChange={setEnhancedAssignModalOpen}
        item={item}
        currentAssignment={
          item.status === "in-use"
            ? {
                type: "user",
                assignedTo: "Alex Johnson",
                assignedUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
                assignedBy: "Admin",
                project: "Robotics Competition 2024",
              }
            : null
        }
        onAssign={(data) => {
        }}
      />
      <DamageModal
        open={damageModalOpen}
        onOpenChange={setDamageModalOpen}
        item={item}
      />
      <EnhancedDamageModal
        open={enhancedDamageModalOpen}
        onOpenChange={setEnhancedDamageModalOpen}
        item={item}
        onSubmit={(data) => {
        }}
      />
      <MaintenanceModal
        open={maintenanceModalOpen}
        onOpenChange={setMaintenanceModalOpen}
        item={item}
      />
      <ArchiveModal
        open={archiveModalOpen}
        onOpenChange={setArchiveModalOpen}
        item={item}
      />
      <EditItemModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        item={item}
        onEdit={handleEditItem}
      />
    </div>
  );
}
