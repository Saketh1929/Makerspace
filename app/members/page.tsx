import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { UserModule } from "@/components/users/user-module";

export default function MembersPage() {
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />
      <div className="flex flex-1 min-h-0 flex-col pl-16 overflow-hidden">
        <Header />
        <main className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden">
          <UserModule />
        </main>
      </div>
    </div>
  );
}
