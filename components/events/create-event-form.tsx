"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { toast } from "@/hooks/use-toast";
import {
  EVENT_CATEGORY_LABELS,
  type EventCategory,
  type EventStatus,
} from "./event-types";

interface FormState {
  title: string;
  category: EventCategory;
  description: string;
  location: string;
  startDate: string;
  endDate: string;
  expectedAttendees: string;
  maxAttendees: string;
}

const initialState: FormState = {
  title: "",
  category: "workshop",
  description: "",
  location: "",
  startDate: "",
  endDate: "",
  expectedAttendees: "",
  maxAttendees: "",
};

export function CreateEventForm() {
  const router = useRouter();
  const { user } = useAuth();
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "admin" || user?.role === "super-admin";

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
            Only administrators can create events.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/events">Back to Events</Link>
        </Button>
      </div>
    );
  }

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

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

  const submit = async (status: EventStatus) => {
    if (!validate()) return;
    setSaving(true);

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          location: form.location.trim(),
          startDate: new Date(form.startDate).toISOString(),
          endDate: new Date(form.endDate).toISOString(),
          expectedAttendees: 0,
          maxAttendees: parseInt(form.maxAttendees) || 0,
          status,
          organizer: user
            ? {
                id: user.id,
                name: user.name,
                email: user.email,
                department: user.department,
              }
            : undefined,
        }),
      });
      const created = await res.json();

      if (!res.ok) {
        toast({
          title: "Event not created",
          description: created.error || "PostgreSQL could not save the event.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Event created",
        description: "Open the event details page to allocate resources.",
      });
      router.push(`/events/${created.id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="gap-2">
          <Link href="/events">
            <ArrowLeft className="h-4 w-4" />
            Back to Events
          </Link>
        </Button>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-foreground">
          Create Event
        </h1>
        <p className="mt-1 text-muted-foreground">
          Schedule a new event. Resources are allocated from the event details page.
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
        <Button variant="outline" onClick={() => submit("draft")} disabled={saving}>
          Save as Draft
        </Button>
        <Button onClick={() => submit("scheduled")} disabled={saving}>
          {saving ? "Saving..." : "Schedule Event"}
        </Button>
      </div>
    </div>
  );
}
