"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Users,
  Boxes,
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Trash2,
  ClipboardList,
  TrendingUp,
  Plus,
  CircleDot,
  FileText,
  UserCheck,
  UserX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppData } from "@/lib/app-data-context";
import { toast } from "@/hooks/use-toast";
import {
  EVENT_CATEGORY_COLORS,
  EVENT_CATEGORY_LABELS,
  EVENT_STATUS_COLORS,
  EVENT_STATUS_LABELS,
  type EventStatus,
} from "./event-types";

function formatFullDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

function formatTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatShortDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(iso));
}

function getInitials(name: string | null | undefined) {
  if (!name) return "U";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

interface EventDetailsPayload {
  event: any;
  registrations: any[];
  allocations: any[];
  activityLogs: any[];
}

export function AdminEventDetail({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { inventory, fetchData } = useAppData();

  const [data, setData] = useState<EventDetailsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  // Form states for allocating resource
  const [selectedResource, setSelectedResource] = useState("");
  const [quantityToAllocate, setQuantityToAllocate] = useState(1);
  const [allocationError, setAllocationError] = useState("");

  const loadEventDetails = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}`);
      if (!res.ok) {
        if (res.status === 404) {
          setData(null);
        }
        return;
      }
      const payload = await res.json();
      if (payload.success) {
        setData({
          event: payload.event,
          registrations: payload.registrations,
          allocations: payload.allocations,
          activityLogs: payload.activityLogs,
        });
      }
    } catch (err) {
      console.error("Failed to load event details:", err);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadEventDetails();
  }, [loadEventDetails]);

  // Filter available items in inventory that have positive quantity
  const allocatableItems = useMemo(() => {
    return inventory.filter((item) => {
      if (item.status === "archived") return false;
      if (item.type === "tool-pool" && (item.availableQuantity || 0) <= 0) return false;
      if (item.type === "consumable" && (item.quantity || 0) <= 0) return false;
      if (item.type === "asset" && item.status !== "available") return false;
      return true;
    });
  }, [inventory]);

  const selectedItemDetails = useMemo(() => {
    if (!selectedResource) return null;
    return inventory.find((item) => item.id === selectedResource);
  }, [selectedResource, inventory]);

  const maxAvailableQuantity = useMemo(() => {
    if (!selectedItemDetails) return 0;
    if (selectedItemDetails.type === "tool-pool") {
      return selectedItemDetails.availableQuantity || 0;
    }
    if (selectedItemDetails.type === "consumable") {
      return selectedItemDetails.quantity || 0;
    }
    return 1; // Asset is 1
  }, [selectedItemDetails]);

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAllocationError("");

    if (!selectedResource) {
      setAllocationError("Please select a resource to allocate.");
      return;
    }

    if (quantityToAllocate <= 0) {
      setAllocationError("Quantity must be greater than zero.");
      return;
    }

    if (quantityToAllocate > maxAvailableQuantity) {
      setAllocationError(
        `Warning: Insufficient available quantity. Maximum available: ${maxAvailableQuantity}`
      );
      return;
    }

    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "allocate",
          resourceId: selectedResource,
          quantity: quantityToAllocate,
          actorId: "admin",
          actorName: "Admin",
        }),
      });

      const result = await res.json();
      if (!result.success) {
        setAllocationError(result.error || "Failed to allocate resource.");
        toast({
          title: "Allocation Failed",
          description: result.error || "Could not allocate resource.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Resource Allocated",
        description: `Successfully allocated resource to event.`,
      });

      setSelectedResource("");
      setQuantityToAllocate(1);
      fetchData();
      loadEventDetails();
    } catch (err) {
      setAllocationError("An unexpected error occurred.");
    }
  };

  const handleDeallocate = async (allocationId: string) => {
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "deallocate",
          allocationId,
          actorId: "admin",
          actorName: "Admin",
        }),
      });

      const result = await res.json();
      if (!result.success) {
        toast({
          title: "Deallocation Failed",
          description: result.error || "Could not remove allocation.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Allocation Removed",
        description: "Resource returned back to inventory.",
      });

      fetchData();
      loadEventDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (newStatus: EventStatus) => {
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          actorId: "admin",
          actorName: "Admin",
        }),
      });

      const result = await res.json();
      if (!result.success) {
        toast({
          title: "Status Update Failed",
          description: result.error || "Could not update status.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Status Updated",
        description: `Event is now marked as ${EVENT_STATUS_LABELS[newStatus]}.`,
      });

      loadEventDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async () => {
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (result.success) {
        toast({
          title: "Event Deleted",
          description: "The event has been permanently deleted.",
        });
        router.push("/events");
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-2 text-sm text-muted-foreground">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    notFound();
  }

  const { event, registrations, allocations, activityLogs } = data;
  const status = EVENT_STATUS_LABELS[event.status as EventStatus] || event.status;
  const totalUnits = allocations.reduce((sum, a) => sum + a.quantity, 0);

  return (
    <div className="space-y-6 fade-in">
      {/* Management Action Bar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Button asChild variant="ghost" size="sm" className="w-fit gap-2">
          <Link href="/events">
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {event.status !== "completed" && event.status !== "cancelled" && (
            <>
              {event.status === "registration-closed" ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-emerald-600 hover:text-emerald-700"
                  onClick={() => handleStatusChange("scheduled")}
                >
                  <UserCheck className="mr-1.5 h-4 w-4" />
                  Open Registration
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-amber-600 hover:text-amber-700"
                  onClick={() => handleStatusChange("registration-closed")}
                >
                  <CheckCircle2 className="mr-1.5 h-4 w-4" />
                  Close Registration
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => handleStatusChange("cancelled")}
              >
                <CircleDot className="mr-1.5 h-4 w-4" />
                Cancel Event
              </Button>
            </>
          )}

          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link href={`/events/${event.id}/edit`}>
              <Pencil className="h-4 w-4" />
              Edit Event
            </Link>
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 text-destructive hover:bg-destructive/5 hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this event?</AlertDialogTitle>
                <AlertDialogDescription>
                  {`"${event.title}" and its registrations will be permanently deleted. This action cannot be undone.`}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete Event
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Title block */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn("text-xs", EVENT_CATEGORY_COLORS[event.category as keyof typeof EVENT_CATEGORY_COLORS])}
            >
              {EVENT_CATEGORY_LABELS[event.category as keyof typeof EVENT_CATEGORY_LABELS] || event.category}
            </Badge>
            <Badge
              variant="outline"
              className={cn("text-xs", EVENT_STATUS_COLORS[event.status as EventStatus])}
            >
              {status}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {event.eventNumber}
            </span>
          </div>
          <CardTitle className="mt-2 text-2xl text-balance">
            {event.title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="leading-relaxed text-muted-foreground">
            {event.description}
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="space-y-4 flex flex-col flex-1 min-h-0">
        <TabsList>
          <TabsTrigger value="overview" className="gap-2">
            <FileText className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="allocations" className="gap-2">
            <Boxes className="h-4 w-4" />
            Resource Allocations
            {allocations.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {allocations.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="registrations" className="gap-2">
            <ClipboardList className="h-4 w-4" />
            Registrations
            {registrations.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {registrations.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="activity" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            Activity Log
          </TabsTrigger>
        </TabsList>

        <ScrollableModuleContainer size="flex" mobileNatural={false} className="flex-1 min-h-0">
          {/* OVERVIEW */}
          <TabsContent value="overview" className="mt-0">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Event details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 text-sm">
                  <div className="flex items-start gap-3">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Date</p>
                      <p className="text-muted-foreground">
                        {new Date(event.startDate).toDateString() === new Date(event.endDate).toDateString()
                          ? formatFullDate(event.startDate)
                          : `${formatFullDate(event.startDate)} – ${formatFullDate(event.endDate)}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Time</p>
                      <p className="text-muted-foreground">
                        {formatTime(event.startDate)} – {formatTime(event.endDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Location</p>
                      <p className="text-muted-foreground">{event.location}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="font-medium">Capacity</p>
                      <p className="text-muted-foreground">
                        {registrations.length} / {event.maxAttendees} attendees registered
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Organizer</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {getInitials(event.organizer.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{event.organizer.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {event.organizer.department}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {event.organizer.email}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* RESOURCE ALLOCATIONS */}
        <TabsContent value="allocations" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-lg">Allocated Resources</CardTitle>
              </CardHeader>
              <CardContent>
                {allocations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No resources allocated to this event yet. Use the sidebar form to allocate resources.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {allocations.map((alloc) => (
                      <div
                        key={alloc.id}
                        className="flex items-center justify-between rounded-lg border p-4 shadow-sm"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {alloc.resourceName}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Quantity: {alloc.quantity}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10"
                          onClick={() => handleDeallocate(alloc.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                          <span className="sr-only">Remove</span>
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Allocate Resource</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAllocate} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="resource">Select Resource</Label>
                    <Select
                      value={selectedResource}
                      onValueChange={setSelectedResource}
                    >
                      <SelectTrigger id="resource">
                        <SelectValue placeholder="Choose a resource..." />
                      </SelectTrigger>
                      <SelectContent>
                        {allocatableItems.map((item) => {
                          const avail =
                            item.type === "tool-pool"
                              ? item.availableQuantity
                              : item.type === "consumable"
                              ? item.quantity
                              : 1;
                          const unitLabel =
                            item.type === "consumable" && item.unit
                              ? ` ${item.unit}`
                              : "";
                          return (
                            <SelectItem key={item.id} value={item.id}>
                              {item.name} (Avail: {avail}{unitLabel})
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  {selectedItemDetails && (
                    <div className="space-y-2">
                      <Label htmlFor="quantity">Quantity (Max: {maxAvailableQuantity})</Label>
                      <Input
                        id="quantity"
                        type="number"
                        min={1}
                        max={maxAvailableQuantity}
                        value={quantityToAllocate}
                        onChange={(e) => setQuantityToAllocate(parseInt(e.target.value) || 1)}
                      />
                    </div>
                  )}

                  {allocationError && (
                    <p className="text-xs text-destructive">{allocationError}</p>
                  )}

                  <Button type="submit" className="w-full gap-2" disabled={!selectedResource}>
                    <Plus className="h-4 w-4" />
                    Allocate Resource
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* REGISTRATIONS */}
        <TabsContent value="registrations">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Registered Attendees</CardTitle>
            </CardHeader>
            <CardContent>
              {registrations.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center">
                  <Users className="h-6 w-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    No one has registered for this event yet.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border">
                  <Table>
                    <TableHeader className="sticky top-0 bg-card z-10 border-b">
                      <TableRow>
                        <TableHead>Attendee</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead>Registered</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {registrations.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-primary/10 text-xs text-primary">
                                  {getInitials(r.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="font-medium leading-none">{r.name}</p>
                                <p className="text-xs text-muted-foreground">{r.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">{r.department}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {formatShortDate(r.registeredAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs",
                                r.status === "confirmed"
                                  ? "border-success/20 bg-success/10 text-success"
                                  : "border-amber-500/20 bg-amber-500/10 text-amber-600"
                              )}
                            >
                              Confirmed
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ACTIVITY LOG */}
        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Event History</CardTitle>
            </CardHeader>
            <CardContent>
              {activityLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">No activities recorded for this event.</p>
              ) : (
                <ol className="relative space-y-6 border-l border-border pl-6">
                  {activityLogs.map((log) => {
                    const Icon =
                      log.type === "registration"
                        ? UserCheck
                        : log.type === "cancellation"
                        ? UserX
                        : log.type === "event" && log.title.includes("Resource")
                        ? Boxes
                        : CircleDot;
                    return (
                      <li key={log.id} className="relative">
                        <span className="absolute -left-[31px] flex h-6 w-6 items-center justify-center rounded-full border border-border bg-background text-primary">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="flex flex-col gap-0.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-sm">{log.title}</p>
                            <time className="text-xs text-muted-foreground">
                              {new Date(log.timestamp).toLocaleString()}
                            </time>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {log.description.replace(/\[Event ID:.*?\]\s*/, "")}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Actor: {log.userName}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
          </TabsContent>
        </ScrollableModuleContainer>
      </Tabs>
    </div>
  );
}
