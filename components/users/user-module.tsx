"use client";

import { useState, useEffect, useCallback } from "react";
import { UserStatsCards, UserSummaryCards } from "./user-stats-cards";
import { UserList } from "./user-list";
import { ImportExportDropdown } from "@/components/shared/import-export-dropdown";
import { User } from "./user-types";
import { toast } from "sonner";

export function UserModule() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      const mapped = data.map((u: any) => ({
        ...u,
        joinDate: new Date(u.joinDate),
        lastActive: new Date(u.lastActive),
        activityLogs: u.activityLogs.map((l: any) => ({ ...l, timestamp: new Date(l.timestamp) })),
        assignedResources: u.assignedResources.map((r: any) => ({
          ...r,
          assignedDate: new Date(r.assignedDate),
          returnDate: r.returnDate ? new Date(r.returnDate) : undefined
        })),
        eventParticipations: u.eventParticipations.map((e: any) => ({ ...e, eventDate: new Date(e.eventDate) })),
        projects: u.projects.map((p: any) => ({
          ...p,
          startDate: new Date(p.startDate),
          endDate: p.endDate ? new Date(p.endDate) : undefined
        })),
        timeline: u.timeline.map((t: any) => ({ ...t, timestamp: new Date(t.timestamp) }))
      }));
      setUsers(mapped);
    } catch (err) {
      console.error("Failed to load users from database:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleUpdateUsers = async (updatedUsers: User[]) => {
    if (updatedUsers.length < users.length) {
      const deleted = users.find((u) => !updatedUsers.some((uu) => uu.id === u.id));
      if (deleted) {
        try {
          await fetch(`/api/users/${deleted.id}`, { method: "DELETE" });
        } catch (err) {
          console.error("Failed to delete user in DB:", err);
        }
      }
    } else {
      const updated = updatedUsers.find((uu) => {
        const original = users.find((u) => u.id === uu.id);
        return original && (original.status !== uu.status || original.role !== uu.role);
      });
      if (updated) {
        try {
          await fetch(`/api/users/${updated.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              status: updated.status,
              role: updated.role,
            }),
          });
        } catch (err) {
          console.error("Failed to update user in DB:", err);
        }
      }
    }

    fetchUsers();
  };

  const handleAddUser = async (newUser: Partial<User>) => {
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("User created successfully!");
        fetchUsers();
      } else {
        toast.error(data.error || "Failed to create user.");
      }
    } catch (err) {
      console.error("Failed to create user:", err);
      toast.error("Failed to create user.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <p className="text-muted-foreground animate-pulse">Loading users from PostgreSQL...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground">
            Manage users, roles, and permissions
          </p>
        </div>
        <ImportExportDropdown
          onImport={async (file, type) => {
            await new Promise((resolve) => setTimeout(resolve, 2000));
            return {
              total: 20,
              success: 18,
              failed: 2,
              errors: [
                { row: 8, field: "email", message: "Invalid email format", value: "invalid-email" },
                { row: 15, field: "role", message: "Unknown role type", value: "super-admin" },
              ],
            };
          }}
        />
      </div>

      <UserStatsCards users={users} />
      <UserList users={users} onUsersChange={handleUpdateUsers} onAddUser={handleAddUser} />
      <UserSummaryCards users={users} />
    </div>
  );
}
