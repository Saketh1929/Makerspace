import type { UserRole } from "./auth-context";

/**
 * Maps route prefixes to the roles allowed to access them.
 * A route matches if the pathname equals the prefix or starts with `${prefix}/`.
 * Any authenticated route not listed here is accessible to all signed-in users.
 */
const ROUTE_ACCESS: { prefix: string; roles: UserRole[] }[] = [
  { prefix: "/dashboard", roles: ["super-admin", "admin"] },
  // Events are accessible to all roles, with role-specific views
  { prefix: "/events/create", roles: ["super-admin", "admin"] },
  { prefix: "/events", roles: ["super-admin", "admin", "faculty", "user"] },
  { prefix: "/users", roles: ["super-admin", "admin"] },
  { prefix: "/reports", roles: ["super-admin", "admin"] },
  { prefix: "/procurement", roles: ["super-admin", "admin"] },
  { prefix: "/inventory", roles: ["super-admin", "admin"] },
  { prefix: "/maintenance", roles: ["super-admin", "admin"] },
  { prefix: "/damage-reports", roles: ["super-admin", "admin"] },
  { prefix: "/settings", roles: ["super-admin"] },
  // User-only routes (students)
  { prefix: "/user-dashboard", roles: ["faculty", "user"] },
  { prefix: "/user", roles: ["faculty", "user"] },
  { prefix: "/my-resources", roles: ["faculty", "user"] },
  { prefix: "/returns", roles: ["super-admin", "admin"] },
];

export const PUBLIC_ROUTES = ["/", "/login"];

export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) => {
    if (route === "/") {
      return pathname === "/";
    }
    return pathname === route || pathname.startsWith(`${route}/`);
  });
}

export function canAccess(pathname: string, role: UserRole): boolean {
  const rule = ROUTE_ACCESS.find(
    (entry) =>
      pathname === entry.prefix || pathname.startsWith(`${entry.prefix}/`)
  );
  if (!rule) return true; // not restricted
  return rule.roles.includes(role);
}
