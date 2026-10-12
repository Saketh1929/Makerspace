"use client";

import { useState, useEffect, useMemo } from "react";
import { Save, X, Plus, Trash2 } from "lucide-react";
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
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import {
  useAppData,
  type Project,
  type ProjectStatus,
} from "@/lib/app-data-context";
import { toast } from "@/hooks/use-toast";

interface EditProjectModalProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusOptions: { value: ProjectStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "planning", label: "Planning" },
  { value: "on-hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
];

const MEMBER_POOL = [
  "Aarav Sharma",
  "Priya Nair",
  "Rohan Mehta",
  "Sneha Reddy",
  "Vikram Iyer",
  "Ananya Gupta",
  "Karthik Rao",
  "Diya Menon",
];

interface ProjectMemberOption {
  id: string;
  name: string;
}

interface ProjectResourceOption {
  id: string;
  name: string;
}

const RESOURCE_POOL = [
  "Brushless Motors",
  "Flight Controller",
  "LiDAR Sensor",
  "3D Printer",
  "ESP32 Boards",
  "Moisture Sensors",
  "GPU Workstation",
  "HD Camera Module",
  "Solar Panels",
  "Multimeter",
  "Soldering Station",
  "Oscilloscope",
];

const hasAvailableInventory = (item: { type: string; status: string; quantity?: number; availableQuantity?: number }) => {
  if (item.status === "archived") return false;
  if (item.type === "asset") return item.status === "available";
  if (item.type === "consumable") return (item.quantity || 0) > 0;
  if (item.type === "tool-pool") return (item.availableQuantity || 0) > 0;
  return false;
};

export function EditProjectModal({
  project,
  open,
  onOpenChange,
}: EditProjectModalProps) {
  const { updateProject, completeProject, inventory } = useAppData();
  const [userOptions, setUserOptions] = useState<ProjectMemberOption[]>([]);

  // Form state
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [status, setStatus] = useState<ProjectStatus>(project.status);
  const [progress, setProgress] = useState(project.progress);
  const [teamMemberIds, setTeamMemberIds] = useState<string[]>([]);
  const [membersTouched, setMembersTouched] = useState(false);
  const [resourceIds, setResourceIds] = useState<string[]>([]);
  const [resourcesTouched, setResourcesTouched] = useState(false);
  const [startDate, setStartDate] = useState(project.startDate);
  const [endDate, setEndDate] = useState(project.endDate);

  // New member/resource inputs
  const [newMember, setNewMember] = useState("");
  const [newResource, setNewResource] = useState("");

  useEffect(() => {
    fetch("/api/users")
      .then((res) => (res.ok ? res.json() : []))
      .then((users) => {
        if (!Array.isArray(users)) return;
        const options = users
          .filter((user) => user?.id && user?.name && user?.status !== "inactive")
          .map((user) => ({ id: user.id, name: user.name }));
        setUserOptions(options);
      })
      .catch(() => {});
  }, []);

  const memberOptions = useMemo<ProjectMemberOption[]>(
    () =>
      userOptions.length > 0
        ? userOptions
        : MEMBER_POOL.map((name) => ({ id: name, name })),
    [userOptions]
  );

  const isUsingUserIds = userOptions.length > 0;
  const projectLeadMemberId =
    project.leadUserId ||
    memberOptions.find((member) => member.name === project.lead)?.id ||
    project.lead;
  const resourceOptions = useMemo<ProjectResourceOption[]>(
    () =>
      inventory.length > 0
        ? inventory
            .filter(hasAvailableInventory)
            .map((item) => ({ id: item.id, name: item.name }))
        : RESOURCE_POOL.map((name) => ({ id: name, name })),
    [inventory]
  );
  const isUsingInventoryIds = inventory.length > 0;

  // Initialize team members and resources based on project data
  useEffect(() => {
    if (open) {
      setName(project.name);
      setDescription(project.description);
      setStatus(project.status);
      setProgress(project.progress);
      setStartDate(project.startDate);
      setEndDate(project.endDate);
      setMembersTouched(false);
      setResourcesTouched(false);

      // Generate initial team members from pool based on teamMembers count
      const initialMembers = [projectLeadMemberId];
      for (let i = 1; i < project.teamMembers; i++) {
        const member = memberOptions.filter((m) => m.id !== projectLeadMemberId)[
          i % Math.max(1, memberOptions.length - 1)
        ];
        if (member && !initialMembers.includes(member.id)) {
          initialMembers.push(member.id);
        }
      }
      setTeamMemberIds(initialMembers);

      // Generate initial resources from pool based on resources count
      const initialResources = RESOURCE_POOL.slice(
        0,
        Math.min(project.resources, RESOURCE_POOL.length)
      );
      const initialResourceIds =
        resourceOptions.length > 0
          ? resourceOptions.slice(0, Math.min(project.resources, resourceOptions.length)).map((resource) => resource.id)
          : initialResources;
      setResourceIds(initialResourceIds);
    }
  }, [open, project, memberOptions, projectLeadMemberId, resourceOptions]);

  // Available members and resources for adding
  const availableMembers = useMemo(
    () => memberOptions.filter((m) => !teamMemberIds.includes(m.id)),
    [memberOptions, teamMemberIds]
  );

  const availableResources = useMemo(
    () => resourceOptions.filter((r) => !resourceIds.includes(r.id)),
    [resourceOptions, resourceIds]
  );

  const handleAddMember = () => {
    if (newMember && !teamMemberIds.includes(newMember)) {
      setTeamMemberIds([...teamMemberIds, newMember]);
      setMembersTouched(true);
      setNewMember("");
    }
  };

  const handleRemoveMember = (memberId: string) => {
    // Don't allow removing the project lead
    if (memberId === projectLeadMemberId) return;
    setTeamMemberIds(teamMemberIds.filter((m) => m !== memberId));
    setMembersTouched(true);
  };

  const handleAddResource = () => {
    if (newResource && !resourceIds.includes(newResource)) {
      setResourceIds([...resourceIds, newResource]);
      setResourcesTouched(true);
      setNewResource("");
    }
  };

  const handleRemoveResource = (resourceId: string) => {
    setResourceIds(resourceIds.filter((r) => r !== resourceId));
    setResourcesTouched(true);
  };

  const handleSave = async () => {
    // Validation
    if (!name.trim()) {
      toast({
        title: "Validation Error",
        description: "Project name is required.",
        variant: "destructive",
      });
      return;
    }

    if (!description.trim()) {
      toast({
        title: "Validation Error",
        description: "Project description is required.",
        variant: "destructive",
      });
      return;
    }

    if (new Date(endDate) <= new Date(startDate)) {
      toast({
        title: "Validation Error",
        description: "End date must be after start date.",
        variant: "destructive",
      });
      return;
    }

    const shouldCompleteProject =
      project.status !== "completed" && status === "completed";

    const updates: Partial<Project> = {
      name: name.trim(),
      description: description.trim(),
      category: project.category,
      lead: project.lead,
      leadUserId: project.leadUserId,
      status: shouldCompleteProject ? project.status : status,
      progress,
      teamMembers: membersTouched ? teamMemberIds.length : project.teamMembers,
      resources: resourcesTouched ? resourceIds.length : project.resources,
      startDate,
      endDate,
    };

    if (membersTouched && isUsingUserIds) {
      updates.memberIds = teamMemberIds;
    }

    if (resourcesTouched && isUsingInventoryIds) {
      updates.allocations = resourceIds.map((resourceId) => {
        const resource = resourceOptions.find((item) => item.id === resourceId);
        return {
          resourceId,
          resourceName: resource?.name,
          quantity: 1,
        };
      });
    }

    await updateProject(project.id, updates);

    if (shouldCompleteProject) {
      await completeProject(project.id);
    }

    toast({
      title: "Project Updated",
      description: `"${name}" has been successfully updated.`,
    });

    onOpenChange(false);
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Project</DialogTitle>
          <DialogDescription>
            Update project details, team members, and assigned resources.
          </DialogDescription>
        </DialogHeader>

        <ScrollableModuleContainer size="flex" mobileNatural={false} className="max-h-[60vh] pr-4">
          <div className="space-y-6 py-2">
            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Project Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter project name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter project description"
                  rows={3}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={status}
                    onValueChange={(v) => setStatus(v as ProjectStatus)}
                  >
                    <SelectTrigger id="status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Progress: {progress}%</Label>
                  <Slider
                    value={[progress]}
                    onValueChange={([v]) => setProgress(v)}
                    max={100}
                    step={1}
                    className="mt-3"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Team Members */}
            <div className="space-y-3">
              <Label>Team Members ({teamMemberIds.length})</Label>
              <div className="flex flex-wrap gap-2">
                {teamMemberIds.map((memberId) => {
                  const member = memberOptions.find((m) => m.id === memberId);
                  const memberName = member?.name || memberId;
                  return (
                  <Badge
                    key={memberId}
                    variant="secondary"
                    className="flex items-center gap-1 py-1.5 pl-3 pr-1.5"
                  >
                    {memberName}
                    {memberId === projectLeadMemberId ? (
                      <span className="ml-1 text-xs text-muted-foreground">
                        (Lead)
                      </span>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="ml-1 h-5 w-5 p-0 hover:bg-destructive/20"
                        onClick={() => handleRemoveMember(memberId)}
                      >
                        <X className="h-3 w-3" />
                        <span className="sr-only">Remove {memberName}</span>
                      </Button>
                    )}
                  </Badge>
                  );
                })}
              </div>
              {availableMembers.length > 0 && (
                <div className="flex gap-2">
                  <Select value={newMember} onValueChange={setNewMember}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select team member to add" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableMembers.map((member) => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleAddMember}
                    disabled={!newMember}
                  >
                    <Plus className="h-4 w-4" />
                    <span className="sr-only">Add member</span>
                  </Button>
                </div>
              )}
            </div>

            <Separator />

            {/* Assigned Resources */}
            <div className="space-y-3">
              <Label>Assigned Resources ({resourceIds.length})</Label>
              <div className="flex flex-wrap gap-2">
                {resourceIds.map((resourceId) => {
                  const resource = resourceOptions.find((item) => item.id === resourceId);
                  const resourceName = resource?.name || resourceId;
                  return (
                  <Badge
                    key={resourceId}
                    variant="outline"
                    className="flex items-center gap-1 py-1.5 pl-3 pr-1.5"
                  >
                    {resourceName}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-1 h-5 w-5 p-0 hover:bg-destructive/20"
                      onClick={() => handleRemoveResource(resourceId)}
                    >
                      <X className="h-3 w-3" />
                      <span className="sr-only">Remove {resourceName}</span>
                    </Button>
                  </Badge>
                  );
                })}
                {resourceIds.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No resources assigned
                  </p>
                )}
              </div>
              {availableResources.length > 0 && (
                <div className="flex gap-2">
                  <Select value={newResource} onValueChange={setNewResource}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select resource to add" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableResources.map((resource) => (
                        <SelectItem key={resource.id} value={resource.id}>
                          {resource.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleAddResource}
                    disabled={!newResource}
                  >
                    <Plus className="h-4 w-4" />
                    <span className="sr-only">Add resource</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </ScrollableModuleContainer>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleSave}>
            <Save className="mr-1.5 h-4 w-4" />
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
