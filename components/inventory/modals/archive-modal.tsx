"use client";

import { useState } from "react";
import { Archive, AlertTriangle } from "lucide-react";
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

interface ArchiveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem;
}

const archiveReasons = [
  { value: "end-of-life", label: "End of Life" },
  { value: "replaced", label: "Replaced by New Equipment" },
  { value: "damaged-beyond-repair", label: "Damaged Beyond Repair" },
  { value: "no-longer-needed", label: "No Longer Needed" },
  { value: "donated", label: "Donated" },
  { value: "sold", label: "Sold" },
  { value: "other", label: "Other" },
];

export function ArchiveModal({ open, onOpenChange, item }: ArchiveModalProps) {
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSubmitting(false);
    onOpenChange(false);
    // Reset form
    setReason("");
    setNotes("");
  };

  const isValid = reason.length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Archive className="h-5 w-5 text-muted-foreground" />
            Archive Item
          </DialogTitle>
          <DialogDescription>
            Archive &quot;{item.name}&quot;. This will move it to the archive and make it
            unavailable for checkout.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Archive Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason for Archiving <span className="text-destructive">*</span>
            </Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {archiveReasons.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any relevant notes about this archive action..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          {/* Warning */}
          <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
            <div className="text-sm">
              <p className="font-medium text-foreground">What happens when you archive?</p>
              <ul className="mt-1 list-inside list-disc space-y-1 text-muted-foreground">
                <li>Item will be moved to the Archive tab</li>
                <li>Item will no longer appear in active inventory</li>
                <li>All history and records will be preserved</li>
                <li>You can restore the item later if needed</li>
              </ul>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            onClick={handleSubmit}
            disabled={!isValid || isSubmitting}
          >
            {isSubmitting ? "Archiving..." : "Archive Item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
