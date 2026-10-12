"use client";

import { useState } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  InventoryItem,
  InventoryType,
  AssetItem,
  ConsumableItem,
  ToolPoolItem,
} from "./inventory-types";

interface AddItemModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (item: InventoryItem) => void;
  defaultType: InventoryType;
}

export function AddItemModal({ open, onOpenChange, onAdd, defaultType }: AddItemModalProps) {
  const [itemType, setItemType] = useState<InventoryType>(defaultType);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Common fields
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");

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
  const [damagedQuantity, setDamagedQuantity] = useState("0");

  const resetForm = () => {
    setName("");
    setLocation("");
    setAssetId("");
    setQrCode("");
    setWarranty("");
    setSerialNumber("");
    setPurchaseDate("");
    setQuantity("");
    setUnit("");
    setThreshold("");
    setReorderLevel("");
    setTotalQuantity("");
    setAvailableQuantity("");
    setDamagedQuantity("0");
  };

  const handleSubmit = () => {
    setIsSubmitting(true);

    const baseItem = {
      id: `${itemType.toUpperCase().slice(0, 3)}-${Date.now().toString(36).toUpperCase()}`,
      name,
      location,
      status: "available" as const,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let newItem: InventoryItem;

    if (itemType === "asset") {
      newItem = {
        ...baseItem,
        type: "asset",
        assetId,
        qrCode,
        warranty,
        serialNumber,
        purchaseDate,
      } as AssetItem;
    } else if (itemType === "consumable") {
      newItem = {
        ...baseItem,
        type: "consumable",
        quantity: parseInt(quantity) || 0,
        unit,
        threshold: parseInt(threshold) || 0,
        reorderLevel: parseInt(reorderLevel) || 0,
      } as ConsumableItem;
    } else {
      newItem = {
        ...baseItem,
        type: "tool-pool",
        totalQuantity: parseInt(totalQuantity) || 0,
        availableQuantity: parseInt(availableQuantity) || 0,
        damagedQuantity: parseInt(damagedQuantity) || 0,
      } as ToolPoolItem;
    }

    onAdd(newItem);
    resetForm();
    setIsSubmitting(false);
    onOpenChange(false);
  };

  const isFormValid = () => {
    if (!name || !location) return false;

    if (itemType === "asset") {
      return assetId && serialNumber;
    } else if (itemType === "consumable") {
      return quantity && unit;
    } else {
      return totalQuantity && availableQuantity;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Item</DialogTitle>
          <DialogDescription>
            Add a new item to your inventory. Fill in the required fields based on the item type.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={itemType} onValueChange={(v) => setItemType(v as InventoryType)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="asset">Asset</TabsTrigger>
            <TabsTrigger value="consumable">Consumable</TabsTrigger>
            <TabsTrigger value="tool-pool">Tool Pool</TabsTrigger>
          </TabsList>

          {/* Common Fields */}
          <div className="space-y-4 mt-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Item Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter item name"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="location">Location *</Label>
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger>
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
          <TabsContent value="asset" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="assetId">Asset ID *</Label>
                <Input
                  id="assetId"
                  value={assetId}
                  onChange={(e) => setAssetId(e.target.value)}
                  placeholder="e.g., PRUSA-MK4-001"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="qrCode">QR Code</Label>
                <Input
                  id="qrCode"
                  value={qrCode}
                  onChange={(e) => setQrCode(e.target.value)}
                  placeholder="e.g., QR-AST-001"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="serialNumber">Serial Number *</Label>
                <Input
                  id="serialNumber"
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="e.g., SN-PM4-2024-001"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="warranty">Warranty Expiry</Label>
                <Input
                  id="warranty"
                  type="date"
                  value={warranty}
                  onChange={(e) => setWarranty(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="purchaseDate">Purchase Date</Label>
              <Input
                id="purchaseDate"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </div>
          </TabsContent>

          {/* Consumable Fields */}
          <TabsContent value="consumable" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="quantity">Quantity *</Label>
                <Input
                  id="quantity"
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="e.g., 10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="unit">Unit *</Label>
                <Select value={unit} onValueChange={setUnit}>
                  <SelectTrigger>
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
                <Label htmlFor="threshold">Low Stock Threshold</Label>
                <Input
                  id="threshold"
                  type="number"
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  placeholder="e.g., 5"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="reorderLevel">Reorder Level</Label>
                <Input
                  id="reorderLevel"
                  type="number"
                  value={reorderLevel}
                  onChange={(e) => setReorderLevel(e.target.value)}
                  placeholder="e.g., 10"
                />
              </div>
            </div>
          </TabsContent>

          {/* Tool Pool Fields */}
          <TabsContent value="tool-pool" className="space-y-4 mt-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="totalQuantity">Total Quantity *</Label>
                <Input
                  id="totalQuantity"
                  type="number"
                  value={totalQuantity}
                  onChange={(e) => setTotalQuantity(e.target.value)}
                  placeholder="e.g., 10"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="availableQuantity">Available *</Label>
                <Input
                  id="availableQuantity"
                  type="number"
                  value={availableQuantity}
                  onChange={(e) => setAvailableQuantity(e.target.value)}
                  placeholder="e.g., 8"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="damagedQuantity">Damaged</Label>
                <Input
                  id="damagedQuantity"
                  type="number"
                  value={damagedQuantity}
                  onChange={(e) => setDamagedQuantity(e.target.value)}
                  placeholder="e.g., 0"
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!isFormValid() || isSubmitting}>
            Add Item
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
