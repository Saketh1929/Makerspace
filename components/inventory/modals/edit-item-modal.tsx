"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { OFFICIAL_LOCATIONS } from "@/lib/locations";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  InventoryItem,
  AssetItem,
  ConsumableItem,
  ToolPoolItem,
  InventoryStatus,
} from "../inventory-types";

interface EditItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem | null;
  onEdit: (id: string, updates: Partial<InventoryItem>) => Promise<void> | void;
}

export function EditItemModal({ open, onOpenChange, item, onEdit }: EditItemModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Common fields
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<InventoryStatus>("available");

  // Asset fields
  const [assetId, setAssetId] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [warranty, setWarranty] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");

  // Consumable fields
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [threshold, setThreshold] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");

  // Tool Pool fields
  const [totalQuantity, setTotalQuantity] = useState("");
  const [availableQuantity, setAvailableQuantity] = useState("");
  const [damagedQuantity, setDamagedQuantity] = useState("");

  // Pre-populate fields on open or item change
  useEffect(() => {
    if (item && open) {
      setName(item.name || "");
      setLocation(item.location || "");
      setStatus(item.status || "available");

      if (item.type === "asset") {
        const asset = item as AssetItem;
        setAssetId(asset.assetId || "");
        setQrCode(asset.qrCode || "");
        setWarranty(asset.warranty || "");
        setSerialNumber(asset.serialNumber || "");
        setPurchaseDate(asset.purchaseDate || "");
      } else if (item.type === "consumable") {
        const consumable = item as ConsumableItem;
        setQuantity(String(consumable.quantity || 0));
        setUnit(consumable.unit || "");
        setThreshold(String(consumable.threshold || 0));
        setReorderLevel(String(consumable.reorderLevel || 0));
      } else if (item.type === "tool-pool") {
        const toolPool = item as ToolPoolItem;
        setTotalQuantity(String(toolPool.totalQuantity || 0));
        setAvailableQuantity(String(toolPool.availableQuantity || 0));
        setDamagedQuantity(String(toolPool.damagedQuantity || 0));
      }
    }
  }, [item, open]);

  if (!item) return null;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const baseUpdates = {
        name,
        location,
        status,
      };

      let updates: Partial<InventoryItem>;

      if (item.type === "asset") {
        updates = {
          ...baseUpdates,
          assetId,
          qrCode,
          warranty,
          serialNumber,
          purchaseDate,
        } as Partial<AssetItem>;
      } else if (item.type === "consumable") {
        updates = {
          ...baseUpdates,
          quantity: parseInt(quantity) || 0,
          unit,
          threshold: parseInt(threshold) || 0,
          reorderLevel: parseInt(reorderLevel) || 0,
        } as Partial<ConsumableItem>;
      } else {
        updates = {
          ...baseUpdates,
          totalQuantity: parseInt(totalQuantity) || 0,
          availableQuantity: parseInt(availableQuantity) || 0,
          damagedQuantity: parseInt(damagedQuantity) || 0,
        } as Partial<ToolPoolItem>;
      }

      await onEdit(item.id, updates);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to edit inventory item:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = () => {
    if (!name || !location) return false;

    if (item.type === "asset") {
      return assetId && serialNumber;
    } else if (item.type === "consumable") {
      return quantity && unit;
    } else {
      return totalQuantity && availableQuantity;
    }
  };

  const getItemTypeLabel = () => {
    if (item.type === "tool-pool") return "Tool Pool";
    return item.type.charAt(0).toUpperCase() + item.type.slice(1);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit {getItemTypeLabel()} Item</DialogTitle>
          <DialogDescription>
            Update details for &quot;{item.name}&quot;. Fill in the required fields.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Common Fields */}
          <div className="grid gap-2">
            <Label htmlFor="edit-name">Item Name *</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter item name"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-status">Status *</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as InventoryStatus)}>
                <SelectTrigger id="edit-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="in-use">In Use</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="damaged">Damaged</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-location">Location *</Label>
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger id="edit-location">
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {OFFICIAL_LOCATIONS.map((loc) => (
                    <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Asset Fields */}
          {item.type === "asset" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-assetId">Asset ID *</Label>
                  <Input
                    id="edit-assetId"
                    value={assetId}
                    onChange={(e) => setAssetId(e.target.value)}
                    placeholder="e.g., PRUSA-MK4-001"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-qrCode">QR Code</Label>
                  <Input
                    id="edit-qrCode"
                    value={qrCode}
                    onChange={(e) => setQrCode(e.target.value)}
                    placeholder="e.g., QR-AST-001"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-serialNumber">Serial Number *</Label>
                  <Input
                    id="edit-serialNumber"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="e.g., SN-PM4-2024-001"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-warranty">Warranty Expiry</Label>
                  <Input
                    id="edit-warranty"
                    type="date"
                    value={warranty}
                    onChange={(e) => setWarranty(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="edit-purchaseDate">Purchase Date</Label>
                <Input
                  id="edit-purchaseDate"
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                />
              </div>
            </>
          )}

          {/* Consumable Fields */}
          {item.type === "consumable" && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-quantity">Quantity *</Label>
                  <Input
                    id="edit-quantity"
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g., 10"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-unit">Unit *</Label>
                  <Select value={unit} onValueChange={setUnit}>
                    <SelectTrigger id="edit-unit">
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="kg">Kilograms (kg)</SelectItem>
                      <SelectItem value="g">Grams (g)</SelectItem>
                      <SelectItem value="liters">Liters</SelectItem>
                      <SelectItem value="ml">Milliliters (ml)</SelectItem>
                      <SelectItem value="sheets">Sheets</SelectItem>
                      <SelectItem value="rolls">Rolls</SelectItem>
                      <SelectItem value="pieces">Pieces</SelectItem>
                      <SelectItem value="meters">Meters</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="edit-threshold">Low Stock Threshold</Label>
                  <Input
                    id="edit-threshold"
                    type="number"
                    value={threshold}
                    onChange={(e) => setThreshold(e.target.value)}
                    placeholder="e.g., 5"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="edit-reorderLevel">Reorder Level</Label>
                  <Input
                    id="edit-reorderLevel"
                    type="number"
                    value={reorderLevel}
                    onChange={(e) => setReorderLevel(e.target.value)}
                    placeholder="e.g., 10"
                  />
                </div>
              </div>
            </>
          )}

          {/* Tool Pool Fields */}
          {item.type === "tool-pool" && (
            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-totalQuantity">Total Quantity *</Label>
                <Input
                  id="edit-totalQuantity"
                  type="number"
                  value={totalQuantity}
                  onChange={(e) => setTotalQuantity(e.target.value)}
                  placeholder="e.g., 10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-availableQuantity">Available *</Label>
                <Input
                  id="edit-availableQuantity"
                  type="number"
                  value={availableQuantity}
                  onChange={(e) => setAvailableQuantity(e.target.value)}
                  placeholder="e.g., 8"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-damagedQuantity">Damaged</Label>
                <Input
                  id="edit-damagedQuantity"
                  type="number"
                  value={damagedQuantity}
                  onChange={(e) => setDamagedQuantity(e.target.value)}
                  placeholder="e.g., 0"
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!isFormValid() || isSubmitting}>
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
