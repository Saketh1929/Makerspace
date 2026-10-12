"use client";

import { useEffect, useState, useMemo } from "react";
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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Package,
  MapPin,
  GraduationCap,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { useAuth } from "@/lib/auth/auth-context";
import { useRequests } from "./requests-context";
import { useAppData } from "@/lib/app-data-context";
import type { RequestAssociation, RequestPriority, RequestType } from "./request-types";

/** Resource details used to prefill and lock the request form. */
export interface PrefilledResource {
  id?: string;
  name: string;
  availability: "available" | "limited" | "unavailable";
  location: string;
  requiresTraining: boolean;
  type?: string;
  unit?: string;
}

const AVAILABILITY_BADGE: Record<
  PrefilledResource["availability"],
  { label: string; icon: React.ElementType; className: string }
> = {
  available: {
    label: "Available",
    icon: CheckCircle2,
    className: "bg-success/10 text-success border-success/20",
  },
  limited: {
    label: "Limited",
    icon: Clock,
    className: "bg-warning/10 text-warning border-warning/20",
  },
  unavailable: {
    label: "Unavailable",
    icon: AlertTriangle,
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

interface ResourceRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted?: (requestNumber: string) => void;
  /** When provided, the resource name is locked and details are shown. */
  prefilledResource?: PrefilledResource | null;
}

const NONE_VALUE = "none";

export function ResourceRequestDialog({
  open,
  onOpenChange,
  onSubmitted,
  prefilledResource,
}: ResourceRequestDialogProps) {
  const { user } = useAuth();
  const { addRequest } = useRequests();
  const { projects, events, inventory } = useAppData();

  const isLocked = Boolean(prefilledResource);

  const [selectedItemId, setSelectedItemId] = useState("");
  const [resourceName, setResourceName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [priority, setPriority] = useState<RequestPriority>("medium");
  const [purpose, setPurpose] = useState("");
  const [association, setAssociation] = useState<string>(NONE_VALUE);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const projectOptions = useMemo(() => projects.map((p) => p.name), [projects]);
  const eventOptions = useMemo(() => events.map((e) => e.title), [events]);

  // Sync the locked resource name whenever a resource is passed in.
  useEffect(() => {
    if (prefilledResource) {
      setResourceName(prefilledResource.name);
    }
  }, [prefilledResource]);

  const reset = () => {
    setSelectedItemId("");
    setResourceName("");
    setQuantity(1);
    setPriority("medium");
    setPurpose("");
    setAssociation(NONE_VALUE);
    setErrors({});
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!isLocked && !selectedItemId) next.selectedItemId = "Resource is required";
    if (!quantity || quantity < 1) next.quantity = "Quantity must be at least 1";
    if (!(purpose ?? "").trim()) next.purpose = "Purpose is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const buildAssociation = (): RequestAssociation | undefined => {
    if (association === NONE_VALUE) return undefined;
    if ((association ?? "").startsWith("project:")) {
      return { kind: "project", name: (association ?? "").replace("project:", "") };
    }
    return { kind: "event", name: (association ?? "").replace("event:", "") };
  };

  const handleSubmit = () => {
    if (!validate()) return;

    let requestType: RequestType = "resource";
    if (prefilledResource?.type === "asset") {
      requestType = "asset";
    } else if (prefilledResource?.type === "consumable") {
      requestType = "consumable";
    }

    const created = addRequest({
      type: requestType,
      title: (resourceName ?? "").trim(),
      description: (purpose ?? "").trim(),
      priority,
      department: user?.department ?? "Alpha Space",
      quantity,
      association: buildAssociation(),
      requestedBy: {
        id: user?.id ?? "current-user",
        name: user?.name ?? "Current User",
        email: user?.email ?? "user@makerspace.io",
        department: user?.department ?? "Alpha Space",
      },
      items: prefilledResource ? [{
        id: `item-${Date.now()}`,
        itemId: prefilledResource.id,
        name: prefilledResource.name,
        quantity,
        unit: prefilledResource.unit || "units"
      }] : [{
        id: `item-${Date.now()}`,
        itemId: selectedItemId,
        name: resourceName,
        quantity,
        unit: (() => { const found = inventory.find(i => i.id === selectedItemId); return (found && "unit" in found ? found.unit : "units"); })()
      }]
    });
    onSubmitted?.(created.requestNumber);
    reset();
    onOpenChange(false);
  };

  const handleClose = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <Package className="h-5 w-5 text-primary" />
          </div>
          <DialogTitle className="mt-3">Request a Resource</DialogTitle>
          <DialogDescription>
            {isLocked
              ? "Confirm the details below to reserve this resource. Your request is submitted as Pending and reviewed by an admin."
              : "Reserve a tool, equipment, or material. Your request is submitted as Pending and reviewed by an admin."}
          </DialogDescription>
        </DialogHeader>

        <ScrollableModuleContainer size="flex" mobileNatural={false} className="max-h-[50vh] pr-1">
          <div className="grid gap-4 py-2 px-1">
          {isLocked && prefilledResource ? (
            <>
              {/* Selected resource summary */}
              <div className="rounded-xl border border-border/60 bg-muted/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Selected Resource
                    </p>
                    <h3 className="mt-1 font-semibold leading-tight text-foreground">
                      {prefilledResource.name}
                    </h3>
                  </div>
                  {(() => {
                    const cfg = AVAILABILITY_BADGE[prefilledResource.availability];
                    const Icon = cfg.icon;
                    return (
                      <Badge
                        variant="outline"
                        className={cn("shrink-0 text-xs", cfg.className)}
                      >
                        <Icon className="mr-1 h-3 w-3" />
                        {cfg.label}
                      </Badge>
                    );
                  })()}
                </div>
                <div className="mt-3 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {prefilledResource.location}
                  </p>
                  <p className="flex items-center gap-2">
                    <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                    {prefilledResource.requiresTraining
                      ? "Training required"
                      : "No training required"}
                  </p>
                </div>
              </div>

              {/* Read-only resource name */}
              <div className="grid gap-2">
                <Label htmlFor="resourceName">Resource Name</Label>
                <Input
                  id="resourceName"
                  value={resourceName}
                  readOnly
                  aria-readonly="true"
                  className="cursor-not-allowed bg-muted text-muted-foreground"
                />
              </div>
            </>
          ) : (
            /* Resource Selection */
            <div className="grid gap-2">
              <Label htmlFor="selectedItemId">
                Resource <span className="text-destructive">*</span>
              </Label>
              <Select
                value={selectedItemId}
                onValueChange={(val) => {
                  setSelectedItemId(val);
                  const invItem = inventory.find(i => i.id === val);
                  if (invItem) setResourceName(invItem.name);
                }}
              >
                <SelectTrigger id="selectedItemId" className={errors.selectedItemId ? "border-destructive" : ""}>
                  <SelectValue placeholder="Select a resource" />
                </SelectTrigger>
                <SelectContent>
                  {inventory.filter(i => (i.status as string) !== "archived").map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name} {item.type === "consumable" ? `(${item.quantity} ${item.unit || "units"} left)` : item.type === "tool-pool" ? `(${item.availableQuantity} left)` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.selectedItemId && (
                <p className="text-xs text-destructive">{errors.selectedItemId}</p>
              )}
            </div>
          )}

          {/* Quantity + Priority */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="quantity">
                Quantity <span className="text-destructive">*</span>
              </Label>
              <Input
                id="quantity"
                type="number"
                min={1}
                value={quantity}
                onChange={(e) =>
                  setQuantity(parseInt(e.target.value, 10) || 0)
                }
                className={errors.quantity ? "border-destructive" : ""}
              />
              {errors.quantity && (
                <p className="text-xs text-destructive">{errors.quantity}</p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={priority}
                onValueChange={(v) => setPriority(v as RequestPriority)}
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

          {/* Project / Event Association */}
          <div className="grid gap-2">
            <Label htmlFor="association">Project / Event Association</Label>
            <Select value={association} onValueChange={setAssociation}>
              <SelectTrigger id="association">
                <SelectValue placeholder="Link to a project or event" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE_VALUE}>None</SelectItem>
                {projectOptions.map((p) => (
                  <SelectItem key={p} value={`project:${p}`}>
                    Project · {p}
                  </SelectItem>
                ))}
                {eventOptions.map((e) => (
                  <SelectItem key={e} value={`event:${e}`}>
                    Event · {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Purpose */}
          <div className="grid gap-2">
            <Label htmlFor="purpose">
              Purpose <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="purpose"
              rows={3}
              placeholder="Describe what you'll use this resource for…"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className={errors.purpose ? "border-destructive" : ""}
            />
            {errors.purpose && (
              <p className="text-xs text-destructive">{errors.purpose}</p>
            )}
          </div>
          </div>
        </ScrollableModuleContainer>

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Submit Request</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
