import type { UserRole } from "@/lib/auth/auth-context";

/**
 * Events are rendered as completely separate experiences per role:
 * - Students (role "user") get a registration-focused view under /user/events.
 * - Admins get a management view under /events.
 *
 * Use this helper anywhere a shared component links to an event so the user
 * lands on the correct, role-appropriate page.
 */
export function eventDetailPath(
  role: UserRole | undefined,
  eventId: string
): string {
  return role === "user" ? `/user/events/${eventId}` : `/events/${eventId}`;
}
