import type { UserRole } from "./auth-context";

const SECRET = process.env.SESSION_SECRET || "super_secret_session_key_123456_change_in_production";

export interface SessionPayload {
  id: string;
  role?: UserRole;
  sv: number;
  iat: number;
}

export function parseTokenEdge(token: string): SessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [base64Payload] = parts;
    const jsonStr = atob(base64Payload);
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}
