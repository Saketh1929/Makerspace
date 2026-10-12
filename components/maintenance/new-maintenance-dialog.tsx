"use client";

import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { OFFICIAL_LOCATIONS } from "@/lib/locations";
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Wrench, Check, ChevronsUpDown } from "lucide-react";
import { useAppData } from "@/lib/app-data-context";
import { cn } from "@/lib/utils";

type MaintenanceType = "repair" | "calibration" | "inspection" | "preventive";
type Priority = "critical" | "high" | "medium" | "low";

interface NewMaintenanceTask {
  itemName: string;
  itemId: string;
  type: MaintenanceType;
  priority: Priority;
  description: string;
  assignedTo: string;
  location: string;
  scheduledDate: string;
  estimatedDuration: string;
}

interface NewMaintenanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (task: NewMaintenanceTask) => void;
}

const assignees = ["Mike Chen", "Sarah Johnson", "Alex Rivera", "Jordan Smith"];
const locations = OFFICIAL_LOCATIONS;

const toDateInput = (d: Date) => {
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
};

export function NewMaintenanceDialog({
  open,
  onOpenChange,
  onSubmit,
}: NewMaintenanceDialogProps) {
  const { inventory } = useAppData();
  
  const [itemName, setItemName] = useState("");
  const [selectedItemId, setSelectedItemId] = useState("");
  const [openSelect, setOpenSelect] = useState(false);
  
  const [type, setType] = useState<MaintenanceType>("repair");
  const [priority, setPriority] = useState<Priority>("medium");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState(assignees[0]);
  const [location, setLocation] = useState<string>(locations[0]);
  const [scheduledDate, setScheduledDate] = useState(
    toDateInput(new Date(Date.now() + 1000 * 60 * 60 * 24))
  );
  const [estimatedDuration, setEstimatedDuration] = useState("2 hours");

  // Only show assets and tools for maintenance (consumables do not require service)
  const maintenanceItems = useMemo(() => {
    return inventory.filter((item) => item.type === "asset" || item.type === "tool-pool");
  }, [inventory]);

  const handleSelectItem = (itemId: string) => {
    const item = maintenanceItems.find((i) => i.id === itemId);
    if (item) {
      setSelectedItemId(item.id);
      setItemName(item.name);
      // Automatically pre-fill the location if it is standard
      if ((locations as readonly string[]).includes(item.location)) {
        setLocation(item.location);
      }
      setOpenSelect(false);
    }
  };

  const reset = () => {
    setItemName("");
    setSelectedItemId("");
    setType("repair");
    setPriority("medium");
    setDescription("");
    setAssignedTo(assignees[0]);
    setLocation(locations[0]);
    setScheduledDate(toDateInput(new Date(Date.now() + 1000 * 60 * 60 * 24)));
    setEstimatedDuration("2 hours");
  };

  const handleClose = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleSubmit = () => {
    if (!itemName.trim() || !description.trim()) return;
    
    onSubmit({
      itemName: itemName.trim(),
      itemId: selectedItemId || `AST-${String(Math.floor(Math.random() * 100)).padStart(3, "0")}`,
      type,
      priority,
      description: description.trim(),
      assignedTo,
      location,
      scheduledDate,
      estimatedDuration,
    });
    reset();
    onOpenChange(false);
  };

  const isValid = itemName.trim() && description.trim();

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <Wrench className="h-5 w-5 text-primary" />
          </div>
          <DialogTitle className="mt-3">Schedule New Maintenance</DialogTitle>
          <DialogDescription>
            Create a new maintenance task for equipment in the makerspace.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label>Equipment Name *</Label>
            <Popover open={openSelect} onOpenChange={setOpenSelect}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={openSelect}
                  className="w-full justify-between font-normal text-left"
                >
                  {itemName ? (
                    <span className="truncate">{itemName}</span>
                  ) : (
                    <span className="text-muted-foreground">Select equipment from inventory...</span>
                  )}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start" portalled={false}>
                <Command>
                  <CommandInput placeholder="Search equipment name or ID..." />
                  <CommandList>
                    <CommandEmpty>No equipment found in inventory.</CommandEmpty>
                    <CommandGroup heading="Available Equipment">
                      {maintenanceItems.map((item) => (
                        <CommandItem
                          key={item.id}
                          value={`${item.name} ${item.id}`}
                          onSelect={() => handleSelectItem(item.id)}
                          className="flex items-center justify-between cursor-pointer"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-medium truncate">{item.name}</span>
                            <span className="text-xs text-muted-foreground">
                              ID: {item.id} · Type: {item.type} · Location: {item.location}
                            </span>
                          </div>
                          <Check
                            className={cn(
                              "ml-auto h-4 w-4 shrink-0 text-primary",
                              selectedItemId === item.id ? "opacity-100" : "opacity-0"
                            )}
                          />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="mnt-type">Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as MaintenanceType)}>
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
              <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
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

          <div className="grid gap-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="Describe the maintenance needed..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="mnt-assignee">Assign To</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger id="mnt-assignee">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {assignees.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="mnt-location">Location</Label>
              <Select value={location} onValueChange={setLocation}>
                <SelectTrigger id="mnt-location">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="mnt-date">Scheduled Date</Label>
              <Input
                id="mnt-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="mnt-duration">Estimated Duration</Label>
              <Select value={estimatedDuration} onValueChange={setEstimatedDuration}>
                <SelectTrigger id="mnt-duration">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30 minutes">30 minutes</SelectItem>
                  <SelectItem value="1 hour">1 hour</SelectItem>
                  <SelectItem value="2 hours">2 hours</SelectItem>
                  <SelectItem value="3 hours">3 hours</SelectItem>
                  <SelectItem value="4 hours">4 hours</SelectItem>
                  <SelectItem value="Half day">Half day</SelectItem>
                  <SelectItem value="Full day">Full day</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid}>
            Schedule Maintenance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
