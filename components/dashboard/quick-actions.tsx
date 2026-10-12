"use client";

import { useRouter } from "next/navigation";
import { Plus, CheckCircle, Calendar, Wrench } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const actions = [
  {
    label: "Add Asset",
    icon: Plus,
    description: "Register new equipment",
    variant: "default" as const,
    href: "/inventory?action=add",
  },
  {
    label: "Approve Requests",
    icon: CheckCircle,
    description: "12 pending approvals",
    variant: "secondary" as const,
    href: "/requests?status=pending",
  },
  {
    label: "Create Event",
    icon: Calendar,
    description: "Schedule workshop",
    variant: "secondary" as const,
    href: "/events/create",
  },
  {
    label: "Schedule Maintenance",
    icon: Wrench,
    description: "Plan equipment service",
    variant: "secondary" as const,
    href: "/maintenance?action=new",
  },
];

export function QuickActions() {
  const router = useRouter();

  return (
    <Card className="h-full min-h-0 border-border/60 bg-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold tracking-tight text-foreground">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {actions.map((action) => (
            <Button
              key={action.label}
              variant={action.variant}
              onClick={() => router.push(action.href)}
              className="group flex h-auto flex-col items-start gap-1 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-center gap-2">
                <action.icon className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                <span className="font-medium">{action.label}</span>
              </div>
              <span className="text-xs opacity-70">{action.description}</span>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
