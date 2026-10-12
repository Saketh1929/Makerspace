"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useAppData } from "@/lib/app-data-context";
import { useAuth } from "@/lib/auth/auth-context";
import {
  rangesOverlap,
} from "./event-types";
import type {
  EventCategory,
  EventRegistrant,
  EventStatus,
  MakerEvent,
  Resource,
  ResourceAllocation,
} from "./event-types";
export interface NewEventInput {
  title: string;
  description: string;
  category: EventCategory;
  status: EventStatus;
  startDate: string;
  endDate: string;
  location: string;
  expectedAttendees: number;
  maxAttendees: number;
  allocations: ResourceAllocation[];
}

export interface ResourceAvailability {
  resource: Resource;
  allocatedByOthers: number;
  available: number;
}

export interface RegistrationActivity {
  id: string;
  eventId: string;
  eventTitle: string;
  userId: string;
  userName: string;
  action: "registered" | "cancelled";
  timestamp: Date;
}

interface EventsContextValue {
  isLoaded: boolean;
  events: MakerEvent[];
  resources: Resource[];
  getEvent: (id: string) => MakerEvent | undefined;
  getResource: (id: string) => Resource | undefined;
  addEvent: (input: NewEventInput) => MakerEvent;
  updateEvent: (id: string, input: NewEventInput) => MakerEvent | undefined;
  deleteEvent: (id: string) => void;
  updateEventStatus: (id: string, status: EventStatus) => void;
  getAvailability: (
    startDate: string,
    endDate: string,
    excludeEventId?: string
  ) => ResourceAvailability[];
  isRegistered: (eventId: string) => boolean;
  getRegisteredCount: (event: MakerEvent) => number;
  getAvailableSeats: (event: MakerEvent) => number;
  register: (eventId: string) => boolean;
  cancelRegistration: (eventId: string) => void;
  getRegisteredEvents: () => MakerEvent[];
  getEventRegistrations: (event: MakerEvent) => EventRegistrant[];
  registrationActivities: RegistrationActivity[];
  getTotalRegistrations: () => number;
}

const EventsContext = createContext<EventsContextValue | undefined>(undefined);

const ACTIVE_STATUSES: EventStatus[] = ["scheduled", "in-progress"];
const REGISTRABLE_STATUSES: EventStatus[] = ["scheduled", "in-progress"];

export function EventsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const {
    events,
    assignments,
    activityLogs,
    registerEventDb,
    cancelEventRegistrationDb,
    fetchData,
    isLoaded,
    inventory
  } = useAppData();

  const resources = useMemo(() => {
    return inventory
      .filter((item: any) => item.status !== "archived")
      .map((item: any) => {
        let type: "room" | "equipment" | "tool" | "kit" = "equipment";
        if (item.type === "tool-pool") type = "tool";
        else if (item.type === "consumable") type = "kit";

        return {
          id: item.id,
          name: item.name,
          type,
          totalQuantity: item.totalQuantity || item.quantity || 1,
          unit: item.unit || "units",
          location: item.location,
        };
      });
  }, [inventory]);

  const value = useMemo<EventsContextValue>(() => {
    const getEvent = (id: string) => events.find((e) => e.id === id);
    const getResource = (id: string) => resources.find((r) => r.id === id);

    const isRegistered = (eventId: string) => {
      const event = getEvent(eventId);
      return event?.isRegistered ?? false;
    };

    const getRegisteredCount = (event: MakerEvent) => event.expectedAttendees;

    const getAvailableSeats = (event: MakerEvent) =>
      Math.max(0, event.maxAttendees - getRegisteredCount(event));

    const register = (eventId: string): boolean => {
      const event = getEvent(eventId);
      if (!event || !user) return false;
      if (isRegistered(eventId)) return true;
      if (!REGISTRABLE_STATUSES.includes(event.status)) return false;
      if (getAvailableSeats(event) <= 0) return false;

      // Trigger SQL dynamic register
      registerEventDb(eventId, {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department
      });
      return true;
    };

    const cancelRegistration = (eventId: string) => {
      if (!user) return;
      cancelEventRegistrationDb(eventId, {
        id: user.id,
        name: user.name,
        email: user.email,
        department: user.department
      });
    };

    const getRegisteredEvents = () =>
      events
        .filter((e) => e.isRegistered)
        .sort(
          (a, b) =>
            new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
        );

    const getAvailability = (
      startDate: string,
      endDate: string,
      excludeEventId?: string
    ): ResourceAvailability[] => {
      return resources.map((resource) => {
        let allocatedByOthers = 0;
        for (const event of events) {
          if (event.id === excludeEventId) continue;
          if (!ACTIVE_STATUSES.includes(event.status)) continue;
          if (!rangesOverlap(startDate, endDate, event.startDate, event.endDate))
            continue;
          for (const alloc of event.allocations) {
            if (alloc.resourceId === resource.id) {
              allocatedByOthers += alloc.quantity;
            }
          }
        }
        return {
          resource,
          allocatedByOthers,
          available: Math.max(0, resource.totalQuantity - allocatedByOthers),
        };
      });
    };

    const addEvent = (input: NewEventInput): MakerEvent => {
      const id = `EVT-${Date.now()}`;
      const year = new Date().getFullYear();
      const created: MakerEvent = {
        id,
        eventNumber: `EVT-${year}-${String(events.length + 1).padStart(3, "0")}`,
        title: input.title,
        description: input.description,
        category: input.category,
        status: input.status,
        startDate: input.startDate,
        endDate: input.endDate,
        location: input.location,
        organizer: {
          id: "current-user",
          name: "Current User",
          email: "user@maker.space",
          department: "General",
        },
        expectedAttendees: input.expectedAttendees,
        maxAttendees: input.maxAttendees,
        allocations: input.allocations,
      };

      fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, id })
      }).then(() => fetchData());

      return created;
    };

    const updateEvent = (
      id: string,
      input: NewEventInput
    ): MakerEvent | undefined => {
      const existing = getEvent(id);
      if (!existing) return undefined;
      const updated = { ...existing, ...input };

      fetch(`/api/events/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input)
      }).then(() => fetchData());

      return updated;
    };

    const deleteEvent = (id: string) => {
      fetch(`/api/events/${id}`, { method: "DELETE" }).then(() => fetchData());
    };

    const updateEventStatus = (id: string, status: EventStatus) => {
      fetch(`/api/events/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      }).then(() => fetchData());
    };

    const getEventRegistrations = (event: MakerEvent): EventRegistrant[] => {
      const base: EventRegistrant[] = [];
      if (isRegistered(event.id) && user) {
        base.unshift({
          id: `${event.id}-reg-${user.id}`,
          name: `${user.name} (You)`,
          email: user.email,
          department: user.department,
          registeredAt: new Date().toISOString(),
          status: "confirmed",
        });
      }
      return base;
    };

    const registrationActivities: RegistrationActivity[] = activityLogs
      .filter((act) => act.type === "registration" || act.type === "cancellation")
      .map((act) => ({
        id: act.id,
        eventId: "EVT-001",
        eventTitle: act.description,
        userId: act.userId || "current-user",
        userName: act.userName,
        action: act.type === "registration" ? "registered" : "cancelled",
        timestamp: new Date(act.timestamp)
      }));

    return {
      isLoaded,
      events,
      resources,
      getEvent,
      getResource,
      addEvent,
      updateEvent,
      deleteEvent,
      updateEventStatus,
      getAvailability,
      isRegistered,
      getRegisteredCount,
      getAvailableSeats,
      register,
      cancelRegistration,
      getRegisteredEvents,
      getEventRegistrations,
      registrationActivities,
      getTotalRegistrations: () => events.reduce((sum, e) => sum + getRegisteredCount(e), 0),
    };
  }, [events, activityLogs, registerEventDb, cancelEventRegistrationDb, fetchData, resources, user]);

  return (
    <EventsContext.Provider value={value}>{children}</EventsContext.Provider>
  );
}

export function useEvents() {
  const ctx = useContext(EventsContext);
  if (ctx === undefined) {
    throw new Error("useEvents must be used within an EventsProvider");
  }
  return ctx;
}
