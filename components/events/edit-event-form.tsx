"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/auth/auth-context";
import { useEvents } from "./events-context";
import {
  EVENT_CATEGORY_LABELS,
  type EventCategory,
  type EventStatus,
  type ResourceAllocation,
} from "./event-types";

/** Convert an ISO string to the value a datetime-local input expects. */
function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60 * 1000).toISOString().slice(0, 16);
}

interface FormState {
  title: string;
  category: EventCategory;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  expectedAttendees: string;
  maxAttendees: string;
  allocations: ResourceAllocation[];
}

export function EditEventForm({ eventId }: { eventId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { getEvent, updateEvent, getAvailability, isLoaded } = useEvents();
  const event = getEvent(eventId);
  
  const [form, setForm] = useState<FormState>({
    title: "",
    category: "workshop",
    description: "",
    location: "",
    startDate: "",
    endDate: "",
    expectedAttendees: "",
    maxAttendees: "",
    allocations: [],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [initialized, setInitialized] = useState(false);

  const isAdmin = user?.role === "admin" || user?.role === "super-admin";

  // Initialize form with event data
  useEffect(() => {
    if (event && !initialized) {
      setForm({
        title: event.title,
        category: event.category,
        description: event.description,
        location: event.location,
        startDate: toLocalInputValue(event.startDate),
        endDate: toLocalInputValue(event.endDate),
        expectedAttendees: event.expectedAttendees.toString(),
        maxAttendees: event.maxAttendees.toString(),
        allocations: event.allocations,
      });
      setInitialized(true);
    }
  }, [event, initialized]);

  // Block non-admin users
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg space-y-6 py-12 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <ShieldAlert className="h-8 w-8 text-destructive" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
          <p className="mt-2 text-muted-foreground">
            Only administrators can edit events.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/events">Back to Events</Link>
        </Button>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          <p className="mt-2 text-sm text-muted-foreground">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    notFound();
  }

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const validWindow =
    Boolean(form.startDate && form.endDate) &&
    new Date(form.endDate).getTime() > new Date(form.startDate).getTime();



  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.title.trim()) next.title = "Title is required";
    if (!form.description.trim()) next.description = "Description is required";
    if (!form.location.trim()) next.location = "Location is required";
    if (!form.startDate) next.startDate = "Start date is required";
    if (!form.endDate) next.endDate = "End date is required";
    if (
      form.startDate &&
      form.endDate &&
      new Date(form.endDate).getTime() <= new Date(form.startDate).getTime()
    ) {
      next.endDate = "End must be after start";
    }
    const expected = parseInt(form.expectedAttendees) || 0;
    const max = parseInt(form.maxAttendees) || 0;
    if (!form.maxAttendees) next.maxAttendees = "Max attendees is required";
    if (max > 0 && expected > max) {
      next.expectedAttendees = "Expected cannot exceed max";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    updateEvent(eventId, {
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      status: event.status,
      location: form.location.trim(),
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
      expectedAttendees: parseInt(form.expectedAttendees) || 0,
      maxAttendees: parseInt(form.maxAttendees) || 0,
      allocations: form.allocations,
    });
    router.push(`/events/${eventId}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 fade-in">
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href={`/events/${eventId}`}>
            <ArrowLeft className="h-4 w-4" />
            Back to Event
          </Link>
        </Button>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
          Edit Event
        </h1>
        <p className="mt-1 text-muted-foreground">
          Update event details and resource allocations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Event Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="title">
              Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="e.g. Intro to Arduino Workshop"
              value={form.title}
              onChange={(e) => update("title", e.target.value)}
              className={errors.title ? "border-destructive" : ""}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={form.category}
                onValueChange={(v) => update("category", v as EventCategory)}
              >
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(EVENT_CATEGORY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="location">
                Location <span className="text-destructive">*</span>
              </Label>
              <Input
                id="location"
                placeholder="e.g. Alpha Space"
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
                className={errors.location ? "border-destructive" : ""}
              />
              {errors.location && (
                <p className="text-xs text-destructive">{errors.location}</p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="description">
              Description <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="description"
              rows={3}
              placeholder="What is this event about?"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              className={errors.description ? "border-destructive" : ""}
            />
            {errors.description && (
              <p className="text-xs text-destructive">{errors.description}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="startDate">
                Start <span className="text-destructive">*</span>
              </Label>
              <Input
                id="startDate"
                type="datetime-local"
                value={form.startDate}
                onChange={(e) => update("startDate", e.target.value)}
                className={errors.startDate ? "border-destructive" : ""}
              />
              {errors.startDate && (
                <p className="text-xs text-destructive">{errors.startDate}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="endDate">
                End <span className="text-destructive">*</span>
              </Label>
              <Input
                id="endDate"
                type="datetime-local"
                value={form.endDate}
                onChange={(e) => update("endDate", e.target.value)}
                className={errors.endDate ? "border-destructive" : ""}
              />
              {errors.endDate && (
                <p className="text-xs text-destructive">{errors.endDate}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="expectedAttendees">Expected Attendees</Label>
              <Input
                id="expectedAttendees"
                type="number"
                min={0}
                placeholder="0"
                value={form.expectedAttendees}
                onChange={(e) => update("expectedAttendees", e.target.value)}
                className={errors.expectedAttendees ? "border-destructive" : ""}
              />
              {errors.expectedAttendees && (
                <p className="text-xs text-destructive">
                  {errors.expectedAttendees}
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="maxAttendees">
                Max Attendees <span className="text-destructive">*</span>
              </Label>
              <Input
                id="maxAttendees"
                type="number"
                min={1}
                placeholder="0"
                value={form.maxAttendees}
                onChange={(e) => update("maxAttendees", e.target.value)}
                className={errors.maxAttendees ? "border-destructive" : ""}
              />
              {errors.maxAttendees && (
                <p className="text-xs text-destructive">{errors.maxAttendees}</p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>



      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" asChild>
          <Link href={`/events/${eventId}`}>Cancel</Link>
        </Button>
        <Button onClick={submit}>Save Changes</Button>
      </div>
    </div>
  );
}
