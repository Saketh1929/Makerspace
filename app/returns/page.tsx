import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { ReturnsModule } from "@/components/returns/returns-module";

export default function ReturnsPage() {
  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col pl-16 min-h-0 overflow-hidden">
          <Header />
          <main className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden">
            <ReturnsModule />
          </main>
        </div>
      </div>
    </div>
  );
}
