"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Save, X, Plus } from "lucide-react";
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
  type ProjectStatus,
} from "@/lib/app-data-context";
import { toast } from "@/hooks/use-toast";

interface CreateProjectModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusOptions: { value: ProjectStatus; label: string }[] = [
  { value: "planning", label: "Planning" },
  { value: "active", label: "Active" },
  { value: "on-hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
];

const categoryOptions = [
  "Robotics & Drones",
  "IoT & Embedded",
  "AI & Machine Learning",
  "Sustainability",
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

const getTodayDateString = () => new Date().toISOString().split("T")[0];
const getNextMonthDateString = () => {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().split("T")[0];
};

const hasAvailableInventory = (item: { type: string; status: string; quantity?: number; availableQuantity?: number }) => {
  if (item.status === "archived") return false;
  if (item.type === "asset") return item.status === "available";
  if (item.type === "consumable") return (item.quantity || 0) > 0;
  if (item.type === "tool-pool") return (item.availableQuantity || 0) > 0;
  return false;
};

export function CreateProjectModal({
  open,
  onOpenChange,
}: CreateProjectModalProps) {
  const { addProject, inventory } = useAppData();
  const router = useRouter();
  const [userOptions, setUserOptions] = useState<ProjectMemberOption[]>([]);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Robotics & Drones");
  const [leadId, setLeadId] = useState(MEMBER_POOL[0]);
  const [status, setStatus] = useState<ProjectStatus>("planning");
  const [progress, setProgress] = useState(0);
  const [teamMemberIds, setTeamMemberIds] = useState<string[]>([MEMBER_POOL[0]]);
  const [resourceIds, setResourceIds] = useState<string[]>([]);
  const [startDate, setStartDate] = useState(getTodayDateString());
  const [endDate, setEndDate] = useState(getNextMonthDateString());

  // New member/resource selectors state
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
        if (options.length > 0) {
          setLeadId(options[0].id);
          setTeamMemberIds([options[0].id]);
        }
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
  const lead = memberOptions.find((member) => member.id === leadId)?.name || leadId;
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
      setNewMember("");
    }
  };

  const handleRemoveMember = (memberId: string) => {
    if (memberId === leadId) return; // Lead cannot be removed
    setTeamMemberIds(teamMemberIds.filter((m) => m !== memberId));
  };

  const handleAddResource = () => {
    if (newResource && !resourceIds.includes(newResource)) {
      setResourceIds([...resourceIds, newResource]);
      setNewResource("");
    }
  };

  const handleRemoveResource = (resourceId: string) => {
    setResourceIds(resourceIds.filter((r) => r !== resourceId));
  };

  const handleLeadChange = (newLeadId: string) => {
    setLeadId(newLeadId);
    // Ensure the new lead is part of team members
    if (!teamMemberIds.includes(newLeadId)) {
      setTeamMemberIds([newLeadId, ...teamMemberIds.filter((m) => m !== leadId)]);
    } else {
      // Re-order to put lead first if desired, or just swap lead
      setTeamMemberIds([newLeadId, ...teamMemberIds.filter((m) => m !== newLeadId)]);
    }
  };

  const handleCreate = async () => {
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

    const generatedId = `PRJ-${Date.now()}`;

    // Add Project via context callback (which calls POST /api/projects)
    await addProject({
      id: generatedId,
      name: name.trim(),
      description: description.trim(),
      category,
      status,
      progress,
      teamMembers: teamMemberIds.length,
      leadUserId: isUsingUserIds ? leadId : undefined,
      memberIds: isUsingUserIds ? teamMemberIds : undefined,
      resources: resourceIds.length,
      allocations: isUsingInventoryIds
        ? resourceIds.map((resourceId) => {
            const resource = resourceOptions.find((item) => item.id === resourceId);
            return {
              resourceId,
              resourceName: resource?.name,
              quantity: 1,
            };
          })
        : undefined,
      alerts: 0,
      lead,
      startDate,
      endDate,
    });

    toast({
      title: "Project Created",
      description: `"${name}" has been successfully created.`,
    });

    onOpenChange(false);
    
    // Redirect to project detail page
    router.push(`/projects/${generatedId}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create Project</DialogTitle>
          <DialogDescription>
            Enter the details to create a new project.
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
                  <Label htmlFor="category">Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger id="category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="lead">Project Lead</Label>
                  <Select value={leadId} onValueChange={handleLeadChange}>
                    <SelectTrigger id="lead">
                      <SelectValue placeholder="Select project lead" />
                    </SelectTrigger>
                    <SelectContent>
                      {memberOptions.map((member) => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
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
                    {memberId === leadId ? (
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
                    No resources assigned yet.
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
                      {availableResources.map((res) => (
                        <SelectItem key={res.id} value={res.id}>
                          {res.name}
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
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate}>
            <Save className="mr-1.5 h-4 w-4" />
            Create Project
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
