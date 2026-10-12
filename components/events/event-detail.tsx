"use client";

import { useAuth } from "@/lib/auth/auth-context";
import { AdminEventDetail } from "@/components/events/admin-event-detail";
import { UserEventDetail } from "@/components/events/user-event-detail";

export function EventDetail({ eventId }: { eventId: string }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "super-admin";

  // Render completely different views based on role
  if (isAdmin) {
    return <AdminEventDetail eventId={eventId} />;
  }

  return <UserEventDetail eventId={eventId} />;
}
