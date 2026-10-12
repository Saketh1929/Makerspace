import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { UserRole } from "@/lib/auth/auth-context";
import { query } from "@/lib/db";
import type { SessionPayload } from "./session-token";

const SECRET = process.env.SESSION_SECRET || "super_secret_session_key_123456_change_in_production";

export interface ApiSession {
  id: string;
  role: UserRole;
}

export function signPayload(payload: SessionPayload): string {
  const data = JSON.stringify(payload);
  const signature = crypto.createHmac("sha256", SECRET).update(data).digest("hex");
  return `${Buffer.from(data).toString("base64")}.${signature}`;
}

export function verifyPayload(token: string): SessionPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [base64Payload, signature] = parts;
    const data = Buffer.from(base64Payload, "base64").toString("utf8");
    const expectedSignature = crypto.createHmac("sha256", SECRET).update(data).digest("hex");
    if (signature !== expectedSignature) return null;
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export async function getApiSession(): Promise<ApiSession | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("makerspace_session");

    if (sessionCookie) {
      const session = verifyPayload(sessionCookie.value);
      if (session && session.id && typeof session.sv === "number") {
        const res = await query(
          "SELECT role, status, session_version FROM users WHERE id = $1 LIMIT 1",
          [session.id]
        );
        if (res.rows.length > 0 && res.rows[0].status === "active") {
          return {
            id: session.id,
            role: res.rows[0].role as UserRole,
          };
        }
      }
    }
  } catch {
    return null;
  }

  return null;
}

export async function requireAuthentication() {
  const session = await getApiSession();
  if (!session) {
    return {
      session: null,
      response: NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }
  return { session, response: null };
}

export async function requireApiRole(allowedRoles: UserRole[]) {
  const session = await getApiSession();

  if (!session) {
    return {
      session: null,
      response: NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }

  if (!allowedRoles.includes(session.role)) {
    return {
      session,
      response: NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      ),
    };
  }

  return { session, response: null };
}

export async function requireOwnershipOrRole(ownerId: string, allowedRoles: UserRole[]) {
  const session = await getApiSession();

  if (!session) {
    return {
      session: null,
      response: NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }

  if (session.id === ownerId || allowedRoles.includes(session.role)) {
    return { session, response: null };
  }

  return {
    session,
    response: NextResponse.json(
      { success: false, error: "Forbidden" },
      { status: 403 }
    ),
  };
}

export function isAdminRole(role: UserRole) {
  return role === "admin" || role === "super-admin";
}
