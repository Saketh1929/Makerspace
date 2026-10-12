import { UserSidebar } from "@/components/dashboard/user-sidebar";
import { Header } from "@/components/dashboard/header";
import { UserResourcesModule } from "@/components/user/user-resources-module";

export default function UserResourcesPage() {
  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <UserSidebar />
        <div className="flex-1 flex flex-col pl-16 min-h-0 overflow-hidden">
          <Header />
          <main className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden">
            <UserResourcesModule />
          </main>
        </div>
      </div>
    </div>
  );
}

