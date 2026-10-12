"use client";

import { useState } from "react";
import { UserPlus, Search, Building, FileText, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

interface AssignModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem;
}

const users = [
  { id: "1", name: "Alex Johnson", department: "Engineering" },
  { id: "2", name: "Sarah Chen", department: "Design" },
  { id: "3", name: "Michael Rivera", department: "Research" },
  { id: "4", name: "Emily Watson", department: "Art" },
];

const departments = [
  "Engineering",
  "Design",
  "Research",
  "Art",
  "Administration",
];

export function AssignModal({ open, onOpenChange, item }: AssignModalProps) {
  const [assigneeType, setAssigneeType] = useState<"user" | "department">("user");
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [project, setProject] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSubmitting(false);
    onOpenChange(false);
    // Reset form
    setSelectedUser("");
    setSelectedDepartment("");
    setProject("");
    setStartDate("");
    setEndDate("");
    setNotes("");
  };

  const isValid =
    (assigneeType === "user" ? selectedUser : selectedDepartment) && startDate;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-primary" />
            Assign Item
          </DialogTitle>
          <DialogDescription>
            Assign &quot;{item.name}&quot; to a user or department.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Assignee Type */}
          <div className="space-y-2">
            <Label>Assign To</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={assigneeType === "user" ? "default" : "outline"}
                className="flex-1"
                onClick={() => setAssigneeType("user")}
              >
                <UserPlus className="mr-2 h-4 w-4" />
                User
              </Button>
              <Button
                type="button"
                variant={assigneeType === "department" ? "default" : "outline"}
                className="flex-1"
                onClick={() => setAssigneeType("department")}
              >
                <Building className="mr-2 h-4 w-4" />
                Department
              </Button>
            </div>
          </div>

          {/* User/Department Selection */}
          {assigneeType === "user" ? (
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
                        <span>{user.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({user.department})
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="department">Select Department</Label>
              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a department" />
                </SelectTrigger>
                <SelectContent>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Project (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="project">Project (Optional)</Label>
            <div className="relative">
              <FileText className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="project"
                placeholder="e.g., Robotics Competition"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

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

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any relevant notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid || isSubmitting}>
            {isSubmitting ? "Assigning..." : "Assign Item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
