"use client";

import type { ReactNode } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { UserSidebar } from "@/components/dashboard/user-sidebar";
import { Header } from "@/components/dashboard/header";
import { useAuth } from "@/lib/auth/auth-context";

export default function EventsLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "super-admin";

  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {isAdmin ? <Sidebar /> : <UserSidebar />}
        <div className="flex-1 flex flex-col pl-16 min-h-0 overflow-hidden">
          <Header />
          <main className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

