import { UserSidebar } from "@/components/dashboard/user-sidebar";
import { Header } from "@/components/dashboard/header";
import { UserProfileModule } from "@/components/user/user-profile-module";

export default function UserProfilePage() {
  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <UserSidebar />
        <div className="flex-1 flex flex-col pl-16 min-h-0 overflow-hidden">
          <Header />
          <main className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden">
            <UserProfileModule />
          </main>
        </div>
      </div>
    </div>
  );
}

