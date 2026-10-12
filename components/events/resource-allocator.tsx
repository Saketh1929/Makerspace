"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertTriangle, CheckCircle2, Trash2, PackageX } from "lucide-react";
import { cn } from "@/lib/utils";
import { safeLabel } from "@/lib/status-utils";
import { useEvents } from "./events-context";
import {
  RESOURCE_TYPE_COLORS,
  RESOURCE_TYPE_LABELS,
  type ResourceAllocation,
} from "./event-types";

interface ResourceAllocatorProps {
  startDate: string;
  endDate: string;
  allocations: ResourceAllocation[];
  onChange: (allocations: ResourceAllocation[]) => void;
  /** Exclude an event from availability math (for editing). */
  excludeEventId?: string;
}

export function ResourceAllocator({
  startDate,
  endDate,
  allocations,
  onChange,
  excludeEventId,
}: ResourceAllocatorProps) {
  const { getAvailability, getResource } = useEvents();

  const hasWindow = Boolean(startDate && endDate);
  const validWindow =
    hasWindow && new Date(endDate).getTime() > new Date(startDate).getTime();

  const availability = useMemo(() => {
    if (!validWindow) return [];
    return getAvailability(startDate, endDate, excludeEventId);
  }, [validWindow, startDate, endDate, excludeEventId, getAvailability]);

  const availabilityMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of availability) map.set(a.resource.id, a.available);
    return map;
  }, [availability]);

  const allocatedIds = new Set(allocations.map((a) => a.resourceId));
  const selectableResources = availability.filter(
    (a) => !allocatedIds.has(a.resource.id)
  );

  const addAllocation = (resourceId: string) => {
    onChange([...allocations, { resourceId, quantity: 1 }]);
  };

  const updateQuantity = (resourceId: string, quantity: number) => {
    onChange(
      allocations.map((a) =>
        a.resourceId === resourceId ? { ...a, quantity } : a
      )
    );
  };

  const removeAllocation = (resourceId: string) => {
    onChange(allocations.filter((a) => a.resourceId !== resourceId));
  };

  if (!validWindow) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        <AlertTriangle className="h-4 w-4" />
        Select a valid start and end time to allocate resources and check
        availability.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Add a resource */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Select value="" onValueChange={addAllocation}>
          <SelectTrigger className="flex-1">
            <SelectValue placeholder="Add a resource to this event..." />
          </SelectTrigger>
          <SelectContent>
            {selectableResources.length === 0 ? (
              <div className="px-2 py-1.5 text-sm text-muted-foreground">
                All resources added
              </div>
            ) : (
              selectableResources.map(({ resource, available }) => (
                <SelectItem
                  key={resource.id}
                  value={resource.id}
                  disabled={available === 0}
                >
                  <span className="flex items-center gap-2">
                    {resource.name}
                    <span className="text-xs text-muted-foreground">
                      ({available} {resource.unit} free)
                    </span>
                  </span>
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
      </div>

      {/* Allocated resources */}
      {allocations.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
          <PackageX className="h-6 w-6" />
          No resources allocated yet.
        </div>
      ) : (
        <div className="space-y-2">
          {allocations.map((alloc) => {
            const resource = getResource(alloc.resourceId);
            if (!resource) return null;
            const available = availabilityMap.get(resource.id) ?? 0;
            const overbooked = alloc.quantity > available;
            return (
              <div
                key={alloc.resourceId}
                className={cn(
                  "flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between",
                  overbooked
                    ? "border-red-500/30 bg-red-500/[0.03]"
                    : "border-border"
                )}
              >
                <div className="flex items-center gap-3">
                  <Badge
                    variant="outline"
                    className={cn("text-xs", safeLabel(RESOURCE_TYPE_COLORS, resource.type, "border-border text-muted-foreground"))}
                  >
                    {safeLabel(RESOURCE_TYPE_LABELS, resource.type)}
                  </Badge>
                  <div>
                    <p className="font-medium leading-tight">{resource.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {resource.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`qty-${resource.id}`}
                      className="text-xs text-muted-foreground"
                    >
                      Qty
                    </label>
                    <Input
                      id={`qty-${resource.id}`}
                      type="number"
                      min={1}
                      max={resource.totalQuantity}
                      value={alloc.quantity}
                      onChange={(e) =>
                        updateQuantity(
                          resource.id,
                          Math.max(1, parseInt(e.target.value) || 1)
                        )
                      }
                      className={cn(
                        "h-9 w-20",
                        overbooked && "border-destructive"
                      )}
                    />
                  </div>

                  {overbooked ? (
                    <span className="flex items-center gap-1 whitespace-nowrap text-xs font-medium text-red-600">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Only {available} free
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 whitespace-nowrap text-xs font-medium text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Available
                    </span>
                  )}

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-muted-foreground hover:text-destructive"
                    onClick={() => removeAllocation(resource.id)}
                    aria-label={`Remove ${resource.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
