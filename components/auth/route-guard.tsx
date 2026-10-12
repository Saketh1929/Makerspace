"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Box } from "lucide-react";
import { useAuth, homePathForRole } from "@/lib/auth/auth-context";
import { isPublicRoute, canAccess } from "@/lib/auth/route-access";

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-primary shadow-lg shadow-primary/20">
          <Box className="h-6 w-6 text-primary-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">Loading MakerSpace…</p>
      </div>
    </div>
  );
}

export function RouteGuard({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
