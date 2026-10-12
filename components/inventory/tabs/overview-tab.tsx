"use client";

import {
  Box,
  MapPin,
  Calendar,
  Hash,
  QrCode,
  Shield,
  Tag,
  Info,
  Package,
  Layers,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { safeLookup } from "@/lib/status-utils";
import { InventoryItem, AssetItem, ConsumableItem, ToolPoolItem } from "../inventory-types";
import { cn } from "@/lib/utils";

interface OverviewTabProps {
  item: InventoryItem;
}

export function OverviewTab({ item }: OverviewTabProps) {
  const isAsset = item.type === "asset";
  const isConsumable = item.type === "consumable";
  const isToolPool = item.type === "tool-pool";

  const assetItem = isAsset ? (item as AssetItem) : null;
  const consumableItem = isConsumable ? (item as ConsumableItem) : null;
  const toolPoolItem = isToolPool ? (item as ToolPoolItem) : null;

  const typeConfig: Record<string, { label: string; className: string }> = {
    asset: { label: "Asset", className: "bg-primary/10 text-primary" },
    consumable: { label: "Consumable", className: "bg-success/10 text-success" },
    "tool-pool": { label: "Tool Pool", className: "bg-warning/10 text-warning" },
  };

  const typeData = safeLookup(typeConfig, item.type, {
    label: item.type || "Unknown",
    className: "bg-muted text-muted-foreground",
  });

  return (
    <div className="min-w-0 space-y-8">
      {/* Basic Information */}
      <div>
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
          <Info className="h-4 w-4 text-muted-foreground" />
          Basic Information
        </h3>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <InfoCard
            icon={Hash}
            label="Item ID"
            value={item.id}
          />
          <InfoCard
            icon={Tag}
            label="Type"
            value={
              <Badge variant="secondary" className={cn("font-medium", typeData.className)}>
                {typeData.label}
              </Badge>
            }
          />
          <InfoCard
            icon={MapPin}
            label="Location"
            value={item.location}
          />
          <InfoCard
            icon={Calendar}
            label="Created"
            value={(typeof item.createdAt === "string" ? new Date(item.createdAt) : item.createdAt).toLocaleDateString()}
          />
          <InfoCard
            icon={Calendar}
            label="Last Updated"
            value={(typeof item.updatedAt === "string" ? new Date(item.updatedAt) : item.updatedAt).toLocaleDateString()}
          />
        </div>
      </div>

      {/* Asset Specific Information */}
      {assetItem && (
        <div>
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
            <Box className="h-4 w-4 text-muted-foreground" />
            Asset Details
          </h3>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <InfoCard
              icon={Hash}
              label="Asset ID"
              value={assetItem.assetId}
            />
            <InfoCard
              icon={QrCode}
              label="QR Code"
              value={assetItem.qrCode}
            />
            <InfoCard
              icon={Hash}
              label="Serial Number"
              value={assetItem.serialNumber}
            />
            <InfoCard
              icon={Calendar}
              label="Purchase Date"
              value={assetItem.purchaseDate}
            />
            <InfoCard
              icon={Shield}
              label="Warranty Expires"
              value={assetItem.warranty}
              highlight={new Date(assetItem.warranty) < new Date() ? "expired" : undefined}
            />
          </div>
        </div>
      )}

      {/* Consumable Specific Information */}
      {consumableItem && (
        <div>
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
            <Package className="h-4 w-4 text-muted-foreground" />
            Consumable Details
          </h3>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <InfoCard
              icon={Layers}
              label="Quantity"
              value={`${consumableItem.quantity} ${consumableItem.unit}`}
              highlight={consumableItem.quantity <= consumableItem.threshold ? "low" : undefined}
            />
            <InfoCard
              icon={Info}
              label="Low Stock Threshold"
              value={`${consumableItem.threshold} ${consumableItem.unit}`}
            />
            <InfoCard
              icon={Package}
              label="Reorder Level"
              value={`${consumableItem.reorderLevel} ${consumableItem.unit}`}
            />
          </div>
          {consumableItem.quantity <= consumableItem.threshold && (
            <div className="mt-4 rounded-lg border border-warning/30 bg-warning/5 p-4">
              <p className="text-sm font-medium text-warning">
                Low Stock Alert: Current quantity is below the threshold. Consider reordering.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Tool Pool Specific Information */}
      {toolPoolItem && (
        <div>
          <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
            <Layers className="h-4 w-4 text-muted-foreground" />
            Tool Pool Details
          </h3>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <InfoCard
              icon={Package}
              label="Total Quantity"
              value={toolPoolItem.totalQuantity.toString()}
            />
            <InfoCard
              icon={Box}
              label="Available"
              value={toolPoolItem.availableQuantity.toString()}
              highlight={toolPoolItem.availableQuantity === 0 ? "none" : undefined}
            />
            <InfoCard
              icon={Info}
              label="Damaged"
              value={toolPoolItem.damagedQuantity.toString()}
              highlight={toolPoolItem.damagedQuantity > 0 ? "warning" : undefined}
            />
          </div>
          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Availability</span>
              <span className="font-medium text-foreground">
                {Math.round((toolPoolItem.availableQuantity / toolPoolItem.totalQuantity) * 100)}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all"
                style={{
                  width: `${(toolPoolItem.availableQuantity / toolPoolItem.totalQuantity) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface InfoCardProps {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  highlight?: "expired" | "low" | "warning" | "none";
}

function InfoCard({ icon: Icon, label, value, highlight }: InfoCardProps) {
  const highlightClasses = {
    expired: "border-destructive/30 bg-destructive/5",
    low: "border-warning/30 bg-warning/5",
    warning: "border-warning/30 bg-warning/5",
    none: "border-destructive/30 bg-destructive/5",
  };

  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden rounded-lg border border-border/50 bg-card p-4 transition-colors",
        highlight && highlightClasses[highlight]
      )}
    >
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4 shrink-0" />
        <span className="text-xs font-medium uppercase tracking-wider truncate">{label}</span>
      </div>
      <div className="mt-2 text-sm font-medium text-foreground break-words">{value}</div>
    </div>
  );
}
