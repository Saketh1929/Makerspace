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
import { Wrench } from "lucide-react";
import { useDamage, type CreateMaintenanceInput } from "./damage-context";
import { maintenanceAssignees } from "./damage-mock-data";
import type { LinkedMaintenance } from "./damage-types";

interface CreateMaintenanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportId: string | null;
  equipmentName?: string;
}

const toDateInput = (d: Date) => {
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
};

export function CreateMaintenanceDialog({
  open,
  onOpenChange,
  reportId,
  equipmentName,
}: CreateMaintenanceDialogProps) {
  const { createMaintenance } = useDamage();
  const [type, setType] = useState<LinkedMaintenance["type"]>("repair");
  const [priority, setPriority] =
    useState<LinkedMaintenance["priority"]>("high");
  const [assignedTo, setAssignedTo] = useState(maintenanceAssignees[0]);
  const [scheduledDate, setScheduledDate] = useState(
    toDateInput(new Date(Date.now() + 1000 * 60 * 60 * 24 * 2))
  );
  const [notes, setNotes] = useState("");

  const reset = () => {
    setType("repair");
    setPriority("high");
    setAssignedTo(maintenanceAssignees[0]);
    setScheduledDate(toDateInput(new Date(Date.now() + 1000 * 60 * 60 * 24 * 2)));
    setNotes("");
  };

  const handleClose = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSubmit = () => {
    if (!reportId) return;
    const input: CreateMaintenanceInput = {
      type,
      priority,
      assignedTo,
      scheduledDate: new Date(scheduledDate),
      notes: notes.trim() || undefined,
    };
    createMaintenance(reportId, input);
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <Wrench className="h-5 w-5 text-primary" />
          </div>
          <DialogTitle className="mt-3">Create Maintenance Request</DialogTitle>
          <DialogDescription>
            Schedule a repair for{" "}
            <span className="font-medium text-foreground">
              {equipmentName ?? "this equipment"}
            </span>
            . The report moves to Maintenance Scheduled.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="mnt-type">Type</Label>
              <Select
                value={type}
                onValueChange={(v) =>
                  setType(v as LinkedMaintenance["type"])
                }
              >
                <SelectTrigger id="mnt-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="repair">Repair</SelectItem>
                  <SelectItem value="calibration">Calibration</SelectItem>
                  <SelectItem value="inspection">Inspection</SelectItem>
                  <SelectItem value="preventive">Preventive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="mnt-priority">Priority</Label>
              <Select
                value={priority}
                onValueChange={(v) =>
                  setPriority(v as LinkedMaintenance["priority"])
                }
              >
                <SelectTrigger id="mnt-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="mnt-assignee">Assign To</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger id="mnt-assignee">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {maintenanceAssignees.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="mnt-date">Scheduled Date</Label>
              <Input
                id="mnt-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="mnt-notes">Notes</Label>
            <Textarea
              id="mnt-notes"
              rows={3}
              placeholder="Repair instructions or parts needed…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Schedule Maintenance</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
