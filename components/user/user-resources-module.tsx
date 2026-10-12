"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { safeLookup } from "@/lib/status-utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  Filter,
  Package,
  Box,
  Wrench,
  Beaker,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ResourceRequestDialog,
  type PrefilledResource,
} from "@/components/requests/resource-request-dialog";
import { useAppData } from "@/lib/app-data-context";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

type ResourceType = "asset" | "tool-pool" | "consumable";
type AvailabilityStatus = "available" | "limited" | "unavailable";

interface BrowsableResource {
  id: string;
  name: string;
  type: ResourceType;
  description: string;
  location: string;
  availability: AvailabilityStatus;
  availableQuantity: number;
  totalQuantity: number;
  requiresTraining: boolean;
  estimatedWaitTime?: string;
  unit?: string;
}

const RESOURCE_TYPE_CONFIG: Record<
  ResourceType,
  { label: string; icon: React.ElementType; className: string }
> = {
  asset: {
    label: "Asset",
    icon: Box,
    className: "bg-primary/10 text-primary border-primary/20",
  },
  "tool-pool": {
    label: "Tool Pool",
    icon: Wrench,
    className: "bg-chart-5/10 text-chart-5 border-chart-5/20",
  },
  consumable: {
    label: "Consumable",
    icon: Beaker,
    className: "bg-success/10 text-success border-success/20",
  },
};

const AVAILABILITY_CONFIG: Record<
  AvailabilityStatus,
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
    label: "Not Available",
    icon: AlertTriangle,
    className: "bg-destructive/10 text-destructive border-destructive/20",
  },
};

export function UserResourcesModule() {
  const { inventory } = useAppData();
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<ResourceType | "all">("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<
    AvailabilityStatus | "all"
  >("all");
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [selectedResource, setSelectedResource] =
    useState<PrefilledResource | null>(null);

  const browsableResources = useMemo(() => {
    // Hide archived items from user resources browsing (Requirement 4)
    return inventory
      .filter((item: any) => item.status !== "archived")
      .map((item: any) => {
        const availableQty = item.availableQuantity !== undefined ? item.availableQuantity : (item.quantity !== undefined ? item.quantity : 1);
        
        // Requirement 4 Status Synchronization:
        // status = available -> Request allowed
        // status = assigned -> Request allowed if quantity remains (availableQty > 0)
        // status = maintenance -> Not Available (unavailable status)
        // status = damaged -> Not Available (unavailable status)
        let availability: AvailabilityStatus = "available";
        if (
          item.status === "maintenance" ||
          item.status === "damaged" ||
          availableQty <= 0
        ) {
          availability = "unavailable";
        } else if (availableQty <= (item.threshold || 2)) {
          availability = "limited";
        }

        let normType = (item.type || "").toLowerCase();
        if (normType === "tool pool") normType = "tool-pool";

        let typeLabel = "Asset";
        if (normType === "tool-pool") typeLabel = "Tool Pool";
        else if (normType === "consumable") typeLabel = "Consumable";

        return {
          id: item.id,
          name: item.name,
          type: normType as ResourceType,
          description: `${item.name} (${typeLabel}) located at ${item.location}.`,
          location: item.location,
          availability,
          availableQuantity: availableQty,
          totalQuantity: item.totalQuantity || item.quantity || 1,
          requiresTraining: normType === "asset",
          unit: item.unit,
          estimatedWaitTime: undefined
        };
      });
  }, [inventory]);

  const openGeneralRequest = () => {
    setSelectedResource(null);
    setIsRequestOpen(true);
  };

  const openResourceRequest = (resource: BrowsableResource) => {
    setSelectedResource({
      id: resource.id,
      name: resource.name,
      availability: resource.availability,
      location: resource.location,
      requiresTraining: resource.requiresTraining,
      type: resource.type,
      unit: resource.unit
    });
    setIsRequestOpen(true);
  };

  const handleRequestOpenChange = (open: boolean) => {
    setIsRequestOpen(open);
    if (!open) setSelectedResource(null);
  };

  const filteredResources = useMemo(() => {
    return browsableResources.filter((res) => {
      const queryStr = searchQuery.toLowerCase();
      const matchesSearch =
        searchQuery === "" ||
        (res.name || "").toLowerCase().includes(queryStr) ||
        (res.description || "").toLowerCase().includes(queryStr) ||
        (res.location || "").toLowerCase().includes(queryStr);
      const matchesType = typeFilter === "all" || res.type === typeFilter;
      const matchesAvailability =
        availabilityFilter === "all" || res.availability === availabilityFilter;
      return matchesSearch && matchesType && matchesAvailability;
    });
  }, [searchQuery, typeFilter, availabilityFilter, browsableResources]);

  const availableCount = browsableResources.filter(
    (r) => r.availability === "available"
  ).length;
  const limitedCount = browsableResources.filter(
    (r) => r.availability === "limited"
  ).length;

  return (
    <div className="flex flex-col gap-6 flex-1 min-h-0 overflow-y-auto pr-1 pb-4">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Resources
          </h1>
          <p className="mt-1 text-muted-foreground">
            Browse available equipment, tools, and materials. Request what you need for your projects.
          </p>
        </div>
        <Button className="w-fit gap-2" onClick={openGeneralRequest}>
          <Plus className="h-4 w-4" />
          Request Resource
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Package className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {browsableResources.length}
              </p>
              <p className="text-sm text-muted-foreground">Total Resources</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10">
              <CheckCircle2 className="h-6 w-6 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {availableCount}
              </p>
              <p className="text-sm text-muted-foreground">Available Now</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-border/50">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-warning/10">
              <Clock className="h-6 w-6 text-warning" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">
                {limitedCount}
              </p>
              <p className="text-sm text-muted-foreground">Limited Stock</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Browse Resources — fills remaining space, content scrolls */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Browse Resources</CardTitle>
          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search resources, locations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Select
                value={typeFilter}
                onValueChange={(v) => setTypeFilter(v as ResourceType | "all")}
              >
                <SelectTrigger className="w-[150px]">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {Object.entries(RESOURCE_TYPE_CONFIG).map(([value, config]) => (
                    <SelectItem key={value} value={value}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={availabilityFilter}
                onValueChange={(v) =>
                  setAvailabilityFilter(v as AvailabilityStatus | "all")
                }
              >
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Availability" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  {Object.entries(AVAILABILITY_CONFIG).map(([value, config]) => (
                    <SelectItem key={value} value={value}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
            <div className="pr-1 pb-1">
              {filteredResources.length === 0 ? (
                <div className="flex h-32 items-center justify-center text-muted-foreground">
                  No resources found matching your criteria.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredResources.map((resource) => {
                    const typeConfig = safeLookup(RESOURCE_TYPE_CONFIG, resource.type, {
                      icon: Box, label: resource.type || "Unknown", className: "bg-muted text-muted-foreground"
                    });
                    const TypeIcon = typeConfig.icon;
                    const availConfig = safeLookup(AVAILABILITY_CONFIG, resource.availability, {
                      icon: CheckCircle2, label: "Available", className: "bg-muted text-muted-foreground"
                    });
                    const AvailIcon = availConfig.icon;
                    return (
                      <Card
                        key={resource.id}
                        className="border-border/60 transition-all hover:border-border hover:shadow-md"
                      >
                        <CardContent className="flex flex-col gap-3 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs",
                                typeConfig.className
                              )}
                            >
                              <TypeIcon className="mr-1 h-3 w-3" />
                              {typeConfig.label}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs",
                                availConfig.className
                              )}
                            >
                              <AvailIcon className="mr-1 h-3 w-3" />
                              {availConfig.label}
                            </Badge>
                          </div>

                          <div>
                            <h3 className="font-semibold leading-tight text-foreground">
                              {resource.name}
                            </h3>
                            <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                              {resource.description}
                            </p>
                          </div>

                          <div className="mt-auto space-y-1.5 text-sm text-muted-foreground">
                            <p className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 shrink-0" />
                              {resource.location}
                            </p>
                            <div className="flex items-center justify-between">
                              <span>
                                {resource.availableQuantity} / {resource.totalQuantity} available
                              </span>
                              {resource.requiresTraining && (
                                <Badge variant="secondary" className="text-xs">
                                  Training Required
                                </Badge>
                              )}
                            </div>
                            {resource.estimatedWaitTime && (
                              <p className="flex items-center gap-2 text-warning">
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                                Wait time: {resource.estimatedWaitTime}
                              </p>
                            )}
                          </div>

                          {resource.availability === "unavailable" && (
                            <p className="text-xs text-destructive font-medium mt-1">
                              This resource is currently unavailable.
                            </p>
                          )}

                          <Button
                            size="sm"
                            variant={
                              resource.availability === "unavailable"
                                ? "secondary"
                                : "default"
                            }
                            className="mt-2 w-full gap-2"
                            onClick={() => openResourceRequest(resource)}
                            disabled={resource.availability === "unavailable"}
                          >
                            <Plus className="h-4 w-4" />
                            {resource.availability === "unavailable"
                              ? "Not Available"
                              : "Request"}
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}

              <p className="mt-4 text-sm text-muted-foreground">
                Showing {filteredResources.length} of {browsableResources.length} resources
              </p>
            </div>
          </ScrollableModuleContainer>
        </CardContent>
      </Card>

      <ResourceRequestDialog
        open={isRequestOpen}
        onOpenChange={handleRequestOpenChange}
        prefilledResource={selectedResource}
      />
    </div>
  );
}
