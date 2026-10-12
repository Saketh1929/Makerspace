"use client";

import { useState } from "react";
import {
  User,
  UserPlus,
  Building2,
  FolderKanban,
  Calendar,
  MapPin,
  AlertTriangle,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { OFFICIAL_LOCATIONS } from "@/lib/locations";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { InventoryItem } from "../inventory-types";
import { safeLookup } from "@/lib/status-utils";

export type AssignmentType = "user" | "project" | "event" | "location";

interface CurrentAssignment {
  type: AssignmentType;
  assignedTo: string;
  assignedUntil: Date;
  assignedBy: string;
  project?: string;
}

interface EnhancedAssignModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem;
  currentAssignment?: CurrentAssignment | null;
  onAssign?: (assignment: AssignmentData) => void;
}

export interface AssignmentData {
  type: AssignmentType;
  assigneeId: string;
  assigneeName: string;
  project?: string;
  event?: string;
  location?: string;
  startDate: string;
  endDate?: string;
  notes?: string;
  reassignmentReason?: string;
}

const users = [
  { id: "1", name: "Alex Johnson", department: "Engineering", avatar: "AJ" },
  { id: "2", name: "Sarah Chen", department: "Design", avatar: "SC" },
  { id: "3", name: "Michael Rivera", department: "Research", avatar: "MR" },
  { id: "4", name: "Emily Watson", department: "Art", avatar: "EW" },
  { id: "5", name: "David Park", department: "Operations", avatar: "DP" },
];

const projects = [
  { id: "p1", name: "Robotics Competition 2024", lead: "Alex Johnson" },
  { id: "p2", name: "3D Printing Workshop Series", lead: "Sarah Chen" },
  { id: "p3", name: "IoT Sensor Network", lead: "Michael Rivera" },
  { id: "p4", name: "Art Installation Project", lead: "Emily Watson" },
];

const events = [
  { id: "e1", name: "Maker Faire Showcase", date: "2024-03-15" },
  { id: "e2", name: "Student Innovation Day", date: "2024-03-22" },
  { id: "e3", name: "Community Workshop", date: "2024-04-05" },
  { id: "e4", name: "Annual Open House", date: "2024-04-20" },
];

const locations = OFFICIAL_LOCATIONS.map((name, i) => ({
  id: "loc" + i,
  name,
  building: "Makerspace"
}));

const assignmentTypeConfig: Record<
  AssignmentType,
  { label: string; icon: typeof UserPlus; description: string }
> = {
  user: {
    label: "User",
    icon: UserPlus,
    description: "Assign to an individual user",
  },
  project: {
    label: "Project",
    icon: FolderKanban,
    description: "Assign to a project team",
  },
  event: {
    label: "Event",
    icon: Calendar,
    description: "Reserve for an upcoming event",
  },
  location: {
    label: "Location/Lab",
    icon: MapPin,
    description: "Assign to a specific location",
  },
};

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function EnhancedAssignModal({
  open,
  onOpenChange,
  item,
  currentAssignment,
  onAssign,
}: EnhancedAssignModalProps) {
  const [assignmentType, setAssignmentType] = useState<AssignmentType>("user");
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedEvent, setSelectedEvent] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [reassignmentReason, setReassignmentReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReassignWarning, setShowReassignWarning] = useState(false);

  const isReassignment = currentAssignment !== null && currentAssignment !== undefined;

  const handleSubmit = () => {
    if (isReassignment && !showReassignWarning) {
      setShowReassignWarning(true);
      return;
    }

    processAssignment();
  };

  const processAssignment = async () => {
    setIsSubmitting(true);

    let assigneeId = "";
    let assigneeName = "";

    switch (assignmentType) {
      case "user":
        assigneeId = selectedUser;
        assigneeName = users.find((u) => u.id === selectedUser)?.name || "";
        break;
      case "project":
        assigneeId = selectedProject;
        assigneeName = projects.find((p) => p.id === selectedProject)?.name || "";
        break;
      case "event":
        assigneeId = selectedEvent;
        assigneeName = events.find((e) => e.id === selectedEvent)?.name || "";
        break;
      case "location":
        assigneeId = selectedLocation;
        assigneeName = locations.find((l) => l.id === selectedLocation)?.name || "";
        break;
    }

    const assignmentData: AssignmentData = {
      type: assignmentType,
      assigneeId,
      assigneeName,
      startDate,
      endDate: endDate || undefined,
      notes: notes || undefined,
      reassignmentReason: isReassignment ? reassignmentReason : undefined,
    };

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));

    onAssign?.(assignmentData);
    setIsSubmitting(false);
    resetForm();
    onOpenChange(false);
  };

  const resetForm = () => {
    setAssignmentType("user");
    setSelectedUser("");
    setSelectedProject("");
    setSelectedEvent("");
    setSelectedLocation("");
    setStartDate("");
    setEndDate("");
    setNotes("");
    setReassignmentReason("");
    setShowReassignWarning(false);
  };

  const getAssigneeValue = () => {
    switch (assignmentType) {
      case "user":
        return selectedUser;
      case "project":
        return selectedProject;
      case "event":
        return selectedEvent;
      case "location":
        return selectedLocation;
    }
  };

  const isValid = getAssigneeValue() && startDate && (!isReassignment || reassignmentReason);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" />
              {isReassignment ? "Reassign Item" : "Assign Item"}
            </DialogTitle>
            <DialogDescription>
              {isReassignment
                ? `Reassign "${item.name}" from current assignment`
                : `Assign "${item.name}" to a user, project, event, or location.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-4">
            {/* Current Assignment Warning */}
            {isReassignment && currentAssignment && (
              <div className="p-4 rounded-lg bg-warning/10 border border-warning/20">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                  <div className="space-y-2 flex-1">
                    <p className="font-medium text-warning">
                      This item is currently assigned
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Assigned to:</span>
                        <p className="font-medium">{currentAssignment.assignedTo}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Until:</span>
                        <p className="font-medium">
                          {formatDate(currentAssignment.assignedUntil)}
                        </p>
                      </div>
                      {currentAssignment.project && (
                        <div className="col-span-2">
                          <span className="text-muted-foreground">Project:</span>
                          <p className="font-medium">{currentAssignment.project}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Assignment Type Selection */}
            <div className="space-y-2">
              <Label>Assignment Type</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(Object.keys(assignmentTypeConfig) as AssignmentType[]).map((type) => {
                  const config = safeLookup(assignmentTypeConfig, type, {
                    label: type,
                    icon: User,
                    description: ""
                  });
                  const Icon = config.icon;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setAssignmentType(type)}
                      className={cn(
                        "flex flex-col items-center gap-2 p-3 rounded-lg border transition-all",
                        assignmentType === type
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="text-xs font-medium">{config.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                <Info className="h-3 w-3" />
                {safeLookup(assignmentTypeConfig, assignmentType, { label: assignmentType, icon: User, description: "" }).description}
              </p>
            </div>

            {/* Dynamic Assignee Selection */}
            {assignmentType === "user" && (
              <div className="space-y-2">
                <Label htmlFor="user">Select User</Label>
                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a user" />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                            {user.avatar}
                          </div>
                          <span>{user.name}</span>
                          <Badge variant="secondary" className="text-xs ml-1">
                            {user.department}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {assignmentType === "project" && (
              <div className="space-y-2">
                <Label htmlFor="project">Select Project</Label>
                <Select value={selectedProject} onValueChange={setSelectedProject}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        <div className="flex flex-col">
                          <span>{project.name}</span>
                          <span className="text-xs text-muted-foreground">
                            Lead: {project.lead}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {assignmentType === "event" && (
              <div className="space-y-2">
                <Label htmlFor="event">Select Event</Label>
                <Select value={selectedEvent} onValueChange={setSelectedEvent}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an event" />
                  </SelectTrigger>
                  <SelectContent>
                    {events.map((event) => (
                      <SelectItem key={event.id} value={event.id}>
                        <div className="flex items-center justify-between w-full">
                          <span>{event.name}</span>
                          <Badge variant="outline" className="text-xs ml-2">
                            {event.date}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {assignmentType === "location" && (
              <div className="space-y-2">
                <Label htmlFor="location">Select Location/Lab</Label>
                <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {locations.map((location) => (
                      <SelectItem key={location.id} value={location.id}>
                        <div className="flex flex-col">
                          <span>{location.name}</span>
                          <span className="text-xs text-muted-foreground">
                            {location.building}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Date Range */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date (Optional)</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            {/* Reassignment Reason (required for reassignment) */}
            {isReassignment && (
              <div className="space-y-2">
                <Label htmlFor="reassignmentReason" className="flex items-center gap-1">
                  Reason for Reassignment
                  <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="reassignmentReason"
                  placeholder="Please provide a reason for reassigning this item..."
                  value={reassignmentReason}
                  onChange={(e) => setReassignmentReason(e.target.value)}
                  rows={2}
                  className="resize-none"
                />
              </div>
            )}

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any relevant notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="resize-none"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                resetForm();
                onOpenChange(false);
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!isValid || isSubmitting}>
              {isSubmitting
                ? "Processing..."
                : isReassignment
                ? "Reassign Item"
                : "Assign Item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reassignment Warning Dialog */}
      <AlertDialog open={showReassignWarning} onOpenChange={setShowReassignWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              Confirm Reassignment
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  You are about to reassign this item from its current assignment. This
                  action will:
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  <li>End the current assignment immediately</li>
                  <li>Notify the current assignee</li>
                  <li>Create a new assignment record</li>
                </ul>

                {currentAssignment && (
                  <div className="p-3 rounded-lg bg-muted/50 border border-border mt-3">
                    <p className="text-sm font-medium mb-2">Current Assignment Details:</p>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Assigned to:</span>
                        <p className="font-medium">{currentAssignment.assignedTo}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Until:</span>
                        <p className="font-medium">
                          {formatDate(currentAssignment.assignedUntil)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-lg bg-warning/10 border border-warning/20">
                  <p className="text-sm">
                    <strong>Reason provided:</strong> {reassignmentReason}
                  </p>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go Back</AlertDialogCancel>
            <AlertDialogAction
              onClick={processAssignment}
              className="bg-warning text-warning-foreground hover:bg-warning/90"
            >
              Confirm Reassignment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
