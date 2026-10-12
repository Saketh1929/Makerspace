"use client";

import { useState } from "react";
import { AlertTriangle, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { InventoryItem } from "../inventory-types";
import { cn } from "@/lib/utils";

interface DamageModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem;
}

const severityOptions = [
  {
    value: "minor",
    label: "Minor",
    description: "Cosmetic damage, does not affect functionality",
    className: "border-warning/30 bg-warning/5",
  },
  {
    value: "moderate",
    label: "Moderate",
    description: "Partial functionality affected, needs attention",
    className: "border-chart-4/30 bg-chart-4/5",
  },
  {
    value: "severe",
    label: "Severe",
    description: "Major damage, item is unusable",
    className: "border-destructive/30 bg-destructive/5",
  },
];

export function DamageModal({ open, onOpenChange, item }: DamageModalProps) {
  const [severity, setSeverity] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSubmitting(false);
    onOpenChange(false);
    // Reset form
    setSeverity("");
    setDescription("");
  };

  const isValid = severity && description.trim().length >= 10;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Report Damage
          </DialogTitle>
          <DialogDescription>
            Report damage for &quot;{item.name}&quot;. This will notify the maintenance team.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Severity Selection */}
          <div className="space-y-2">
            <Label>Damage Severity</Label>
            <div className="space-y-2">
              {severityOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setSeverity(option.value)}
                  className={cn(
                    "w-full rounded-lg border p-3 text-left transition-all",
                    severity === option.value
                      ? option.className
                      : "border-border hover:border-muted-foreground/30"
                  )}
                >
                  <div className="font-medium text-foreground">{option.label}</div>
                  <div className="text-sm text-muted-foreground">
                    {option.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">
              Description <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="description"
              placeholder="Describe the damage in detail (minimum 10 characters)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
            />
            <p className="text-xs text-muted-foreground">
              {description.length}/10 minimum characters
            </p>
          </div>

          {/* Photo Upload (UI only) */}
          <div className="space-y-2">
            <Label>Photos (Optional)</Label>
            <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-border p-6 transition-colors hover:border-muted-foreground/30">
              <div className="text-center">
                <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  Drag and drop photos or click to upload
                </p>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG up to 10MB each
                </p>
              </div>
            </div>
          </div>

          {/* Warning */}
          <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
            <div className="text-sm">
              <p className="font-medium text-foreground">Important</p>
              <p className="text-muted-foreground">
                Reporting damage will change this item&apos;s status to &quot;Damaged&quot; and create
                a maintenance ticket.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleSubmit}
            disabled={!isValid || isSubmitting}
          >
            {isSubmitting ? "Reporting..." : "Report Damage"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
