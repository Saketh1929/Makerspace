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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  REQUEST_TYPE_LABELS,
  type RequestType,
  type RequestPriority,
} from "./request-types";
import { Plus, Trash2 } from "lucide-react";
import { useAppData } from "@/lib/app-data-context";

interface RequestItem {
  id: string;
  itemId?: string;
  name: string;
  quantity: number;
  unit: string;
  estimatedCost?: number;
}

interface NewRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit?: (data: NewRequestFormData) => void;
}

export interface NewRequestFormData {
  title: string;
  type: RequestType;
  priority: RequestPriority;
  description: string;
  department: string;
  estimatedCost?: number;
  items: RequestItem[];
  notes?: string;
}

const DEPARTMENTS = [
  "Beta",
  "Woodworking",
  "3D Printing",
  "Metalworking",
  "Textiles",
  "Alpha Space",
  "Administration",
];

export function NewRequestDialog({
  open,
  onOpenChange,
  onSubmit,
}: NewRequestDialogProps) {
  const { inventory } = useAppData();
  const [formData, setFormData] = useState<NewRequestFormData>({
    title: "",
    type: "resource",
    priority: "medium",
    description: "",
    department: "",
    items: [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const resetForm = () => {
    setFormData({
      title: "",
      type: "resource",
      priority: "medium",
      description: "",
      department: "",
      items: [],
    });
    setErrors({});
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!(formData.title ?? "").trim()) {
      newErrors.title = "Title is required";
    }

    if (!formData.department) {
      newErrors.department = "Department is required";
    }

    if (!(formData.description ?? "").trim()) {
      newErrors.description = "Description is required";
    }

    formData.items.forEach((item) => {
      if (!item.itemId) {
        newErrors[`item_${item.id}`] = "Please select an item";
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) return;

    onSubmit?.(formData);
    resetForm();
    onOpenChange(false);
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const addItem = () => {
    const newItem: RequestItem = {
      id: `item-${Date.now()}`,
      name: "",
      quantity: 1,
      unit: "pcs",
    };
    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
  };

  const updateItem = (
    id: string,
    field: keyof RequestItem,
    value: string | number
  ) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeItem = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Create New Request</DialogTitle>
          <DialogDescription>
            Fill in the details below to submit a new request. All fields marked
            with * are required.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Title */}
          <div className="grid gap-2">
            <Label htmlFor="title">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Enter request title"
              value={formData.title}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, title: e.target.value }))
              }
              className={errors.title ? "border-destructive" : ""}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          {/* Type and Priority Row */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="type">Request Type</Label>
              <Select
                value={formData.type}
                onValueChange={(value: RequestType) =>
                  setFormData((prev) => ({ ...prev, type: value }))
                }
              >
                <SelectTrigger id="type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(REQUEST_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value: RequestPriority) =>
                  setFormData((prev) => ({ ...prev, priority: value }))
                }
              >
                <SelectTrigger id="priority">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Department */}
          <div className="grid gap-2">
            <Label htmlFor="department">
              Department <span className="text-destructive">*</span>
            </Label>
            <Select
              value={formData.department}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, department: value }))
              }
            >
              <SelectTrigger
                id="department"
                className={errors.department ? "border-destructive" : ""}
              >
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((dept) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.department && (
              <p className="text-xs text-destructive">{errors.department}</p>
            )}
          </div>

          {/* Description */}
          <div className="grid gap-2">
            <Label htmlFor="description">
              Description <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="description"
              placeholder="Describe your request in detail..."
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, description: e.target.value }))
              }
              className={errors.description ? "border-destructive" : ""}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description}</p>
            )}
          </div>

          {/* Items Section */}
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>Items (Optional)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addItem}
                className="gap-1"
              >
                <Plus className="h-3 w-3" />
                Add Item
              </Button>
            </div>

            {formData.items.length > 0 && (
              <div className="space-y-3 rounded-lg border p-3">
                {formData.items.map((item, index) => (
                  <div
                    key={item.id}
                    className="grid gap-2 sm:grid-cols-[1fr_80px_80px_32px] sm:items-end"
                  >
                    <div>
                      {index === 0 && (
                        <Label className="text-xs text-muted-foreground">
                          Item Name
                        </Label>
                      )}
                      <Select
                        value={item.itemId || ""}
                        onValueChange={(val) => {
                          const invItem = inventory.find(i => i.id === val);
                          if (invItem) {
                            updateItem(item.id, "itemId", val);
                            updateItem(item.id, "name", invItem.name);
                            updateItem(item.id, "unit", "unit" in invItem ? invItem.unit : "pcs");
                          }
                        }}
                      >
                        <SelectTrigger className={errors[`item_${item.id}`] ? "border-destructive" : ""}>
                          <SelectValue placeholder="Select item" />
                        </SelectTrigger>
                        <SelectContent>
                          {inventory.filter(i => (i.status as string) !== "archived").map((inv) => (
                            <SelectItem key={inv.id} value={inv.id}>
                              {inv.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      {index === 0 && (
                        <Label className="text-xs text-muted-foreground">
                          Qty
                        </Label>
                      )}
                      <Input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, "quantity", parseInt(e.target.value) || 1)
                        }
                      />
                    </div>
                    <div>
                      {index === 0 && (
                        <Label className="text-xs text-muted-foreground">
                          Unit
                        </Label>
                      )}
                      <Input
                        placeholder="pcs"
                        value={item.unit}
                        onChange={(e) =>
                          updateItem(item.id, "unit", e.target.value)
                        }
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-destructive"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Estimated Cost */}
          <div className="grid gap-2">
            <Label htmlFor="estimatedCost">Estimated Cost (Optional)</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                ₹
              </span>
              <Input
                id="estimatedCost"
                type="number"
                min={0}
                step={0.01}
                placeholder="0.00"
                className="pl-7"
                value={formData.estimatedCost || ""}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    estimatedCost: e.target.value
                      ? parseFloat(e.target.value)
                      : undefined,
                  }))
                }
              />
            </div>
          </div>

          {/* Notes */}
          <div className="grid gap-2">
            <Label htmlFor="notes">Additional Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any additional information..."
              rows={2}
              value={formData.notes || ""}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit}>
            Submit Request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
