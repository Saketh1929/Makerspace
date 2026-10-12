export type EventStatus =
  | "draft"
  | "scheduled"
  | "in-progress"
  | "registration-closed"
  | "completed"
  | "cancelled";

export type EventCategory =
  | "workshop"
  | "class"
  | "meetup"
  | "competition"
  | "open-house"
  | "private-booking";

export type ResourceType = "room" | "equipment" | "tool" | "kit";

export interface EventOrganizer {
  id: string;
  name: string;
  email: string;
  department: string;
}

/** A bookable resource in the makerspace. */
export interface Resource {
  id: string;
  name: string;
  type: ResourceType;
  /** Total units of this resource that exist and can be allocated. */
  totalQuantity: number;
  unit: string;
  location: string;
}

/** A quantity of a resource reserved for a specific event. */
export interface ResourceAllocation {
  resourceId: string;
  quantity: number;
}

/** A person registered to attend an event (admin-facing roster entry). */
export interface EventRegistrant {
  id: string;
  name: string;
  email: string;
  department: string;
  /** ISO date-time the registration was made. */
  registeredAt: string;
  status: "confirmed" | "waitlisted";
}

export interface MakerEvent {
  id: string;
  eventNumber: string;
  title: string;
  description: string;
  category: EventCategory;
  status: EventStatus;
  /** ISO date-time strings. */
  startDate: string;
  endDate: string;
  location: string;
  organizer: EventOrganizer;
  expectedAttendees: number;
  maxAttendees: number;
  allocations: ResourceAllocation[];
  isRegistered?: boolean;
}

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  "in-progress": "In Progress",
  "registration-closed": "Registration Closed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const EVENT_CATEGORY_LABELS: Record<EventCategory, string> = {
  workshop: "Workshop",
  class: "Class",
  meetup: "Meetup",
  competition: "Competition",
  "open-house": "Open House",
  "private-booking": "Private Booking",
};

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  room: "Room",
  equipment: "Equipment",
  tool: "Tool",
  kit: "Kit",
};

export const EVENT_STATUS_COLORS: Record<EventStatus, string> = {
  draft: "bg-slate-500/10 text-slate-600 border-slate-500/20",
  scheduled: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  "in-progress": "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "registration-closed": "bg-violet-500/10 text-violet-600 border-violet-500/20",
  completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  cancelled: "bg-red-500/10 text-red-600 border-red-500/20",
};

export const EVENT_CATEGORY_COLORS: Record<EventCategory, string> = {
  workshop: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  class: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
  meetup: "bg-pink-500/10 text-pink-600 border-pink-500/20",
  competition: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  "open-house": "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  "private-booking": "bg-slate-500/10 text-slate-600 border-slate-500/20",
};

export const RESOURCE_TYPE_COLORS: Record<ResourceType, string> = {
  room: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  equipment: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  tool: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  kit: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
};

/** Returns true when two date-time ranges overlap. */
export function rangesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const aStart = new Date(startA).getTime();
  const aEnd = new Date(endA).getTime();
  const bStart = new Date(startB).getTime();
  const bEnd = new Date(endB).getTime();
  return aStart < bEnd && bStart < aEnd;
}
