import { Suspense } from "react";
import { UserSidebar } from "@/components/dashboard/user-sidebar";
import { Header } from "@/components/dashboard/header";
import { UserEventsModule } from "@/components/user/user-events-module";

export default function UserEventsPage() {
  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <UserSidebar />
        <div className="flex-1 flex flex-col pl-16 min-h-0 overflow-hidden">
          <Header />
          <main className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden">
            <Suspense fallback={<div className="flex h-48 items-center justify-center text-muted-foreground">Loading events...</div>}>
              <UserEventsModule />
            </Suspense>
          </main>
        </div>
      </div>
    </div>
  );
}

