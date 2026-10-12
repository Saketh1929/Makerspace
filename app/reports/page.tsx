import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { ReportsAnalytics } from "@/components/reports/reports-analytics";

export default function ReportsPage() {
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 min-h-0 flex-col pl-16 overflow-hidden">
        <Header />
        <main className="flex-1 min-h-0 overflow-y-auto p-6">
          <div className="mb-6 shrink-0">
            <h1 className="text-2xl font-bold text-foreground">Reports &amp; Analytics</h1>
            <p className="text-muted-foreground mt-2">
              Insights computed in real time from current application data.
            </p>
          </div>
          <ReportsAnalytics />
        </main>
      </div>
    </div>
  );
}
