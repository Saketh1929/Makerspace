import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { DashboardProvider } from "@/components/dashboard/dashboard-context";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

export default function DashboardPage() {
  return (
    <DashboardProvider>
      <div className="flex h-screen flex-col bg-background overflow-hidden">
        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Sidebar */}
          <Sidebar />

          {/* Main Content */}
          <main className="flex-1 flex flex-col pl-16 min-h-0 overflow-hidden">
            {/* Header */}
            <Header />

            {/* Dashboard Content */}
            <DashboardContent />
          </main>
        </div>
      </div>
    </DashboardProvider>
  );
}

