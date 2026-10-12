"use client";

import { useRouter } from "next/navigation";
import { safeLookup } from "@/lib/status-utils";
import { useMemo } from "react";
import { ArrowRightLeft, ArrowDownToLine, ArrowUpFromLine, AlertTriangle, CheckCircle, Calendar, ClipboardList, UserPlus, UserMinus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { useAppData } from "@/lib/app-data-context";

type ActivityType = string;

interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  user: {
    name: string;
    avatar?: string;
    initials: string;
  };
  time: string;
  timestamp: Date;
}

interface ActivityLogRecord {
  id: string;
  type: string;
  title: string;
  description: string;
  userName?: string | null;
  userId?: string;
  timestamp: string | Date;
}

const activityConfig: Record<string, { icon: typeof ArrowRightLeft; className: string; label?: string }> = {
  issued: { icon: ArrowUpFromLine, className: "bg-primary/10 text-primary" },
  returned: { icon: ArrowDownToLine, className: "bg-success/10 text-success" },
  "return-request": { icon: ArrowDownToLine, className: "bg-warning/10 text-warning" },
  "return-approved": { icon: ArrowDownToLine, className: "bg-success/10 text-success" },
  "return-rejected": { icon: ArrowDownToLine, className: "bg-destructive/10 text-destructive" },
  damage: { icon: AlertTriangle, className: "bg-destructive/10 text-destructive" },
  maintenance: { icon: CheckCircle, className: "bg-chart-5/10 text-chart-5" },
  request: { icon: ClipboardList, className: "bg-warning/10 text-warning" },
  event: { icon: Calendar, className: "bg-primary/10 text-primary" },
  registration: { icon: UserPlus, className: "bg-success/10 text-success" },
  cancellation: { icon: UserMinus, className: "bg-destructive/10 text-destructive" },
};

function formatTimeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
}

function getActivityHref(type: ActivityType): string {
  if (type.startsWith("return")) return "/returns";
  if (type === "issued" || type === "request" || type === "cancellation") return "/requests";
  if (type === "damage") return "/inventory";
  if (type === "maintenance") return "/maintenance";
  if (type === "event" || type === "registration") return "/events";
  if (type === "returned") return "/procurement";
  return "/dashboard";
}

function getInitials(name: string | null | undefined): string {
  if (!name) return "U";
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function RecentActivity() {
  const router = useRouter();
  const { activityLogs } = useAppData();

  const activities = useMemo<Activity[]>(() => {
    return (activityLogs as ActivityLogRecord[])
      .map((log) => {
        const timestamp = new Date(log.timestamp);
        const userName = log.userName || "System";

        return {
          id: log.id,
          type: log.type,
          title: log.title,
          description: log.description,
          user: {
            name: userName,
            initials: getInitials(userName),
          },
          time: formatTimeAgo(timestamp),
          timestamp,
        };
      })
      .filter((activity) => !Number.isNaN(activity.timestamp.getTime()))
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 5);
  }, [activityLogs]);

  return (
    <Card className="h-full min-h-0 border-border/50 bg-card">
      <CardHeader className="pb-4">
        <CardTitle className="text-base font-semibold tracking-tight text-foreground">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 min-h-0 flex-col">
        <ScrollableModuleContainer size="flex" mobileNatural={false}>
          <div className="space-y-1">
            {activities.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No activity available
              </div>
            ) : (
              activities.map((activity, index) => {
                const config = safeLookup(activityConfig, activity.type, {
                  label: activity.type ?? "Unknown",
                  icon: ArrowRightLeft,
                  className: "bg-muted text-muted-foreground",
                });
                const Icon = config.icon;
                return (
                  <div
                    key={activity.id}
                    onClick={() => {
                      router.push(getActivityHref(activity.type));
                    }}
                    className={cn(
                      "group flex items-start gap-4 rounded-xl px-3 py-3 -mx-3 cursor-pointer",
                      "transition-all duration-200 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)]",
                      "hover:bg-muted/40 active:scale-[0.99] select-none",
                      index !== activities.length - 1 && "border-b border-border/40"
                    )}
                  >
                    <div className={cn(
                      "rounded-xl p-2.5 transition-all duration-300 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)] group-hover:scale-110 group-hover:shadow-md",
                      config.className
                    )}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 space-y-1.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">{activity.title}</p>
                        <span className="text-xs text-muted-foreground font-medium whitespace-nowrap">{activity.time}</span>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{activity.description}</p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <Avatar className="h-5 w-5 ring-2 ring-background">
                          <AvatarImage src={activity.user.avatar} />
                          <AvatarFallback className="text-[10px] font-medium">{activity.user.initials}</AvatarFallback>
                        </Avatar>
                        <span className="text-xs text-muted-foreground font-medium">{activity.user.name}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </ScrollableModuleContainer>
      </CardContent>
    </Card>
  );
}
