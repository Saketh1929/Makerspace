"use client";

import Link from "next/link";
import { ClipboardList, FolderOpen, Calendar, Wrench, Box, TrendingUp, TrendingDown, Users, RotateCcw, PackageCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useAppData } from "@/lib/app-data-context";
import { useMemo } from "react";

interface StatConfig {
  title: string;
  value: string;
  trendPercentage: number | null;
  icon: typeof ClipboardList;
  color: string;
  bgColor: string;
  href: string;
}

function formatTrend(value: number | null) {
  if (value === null) {
    return null;
  }

  const rounded = Math.round(value * 10) / 10;
  return {
    label: `${rounded > 0 ? "+" : ""}${rounded}%`,
    trend: rounded > 0 ? "up" as const : rounded < 0 ? "down" as const : "neutral" as const,
  };
}

export function StatsCards() {
  const { stats } = useAppData();

  // Build stats config from /api/stats values exposed by AppDataProvider.
  const computedStats = useMemo<StatConfig[]>(() => [
    {
      title: "Pending Requests",
      value: stats.pendingRequests.toString(),
      trendPercentage: stats.pendingRequestsTrendPercentage,
      icon: ClipboardList,
      color: "text-primary",
      bgColor: "bg-primary/10",
      href: "/requests",
    },
    {
      title: "Active Projects",
      value: stats.activeProjects.toString(),
      trendPercentage: stats.activeProjectsTrendPercentage,
      icon: FolderOpen,
      color: "text-success",
      bgColor: "bg-success/10",
      href: "/projects",
    },
    {
      title: "Upcoming Events",
      value: stats.upcomingEvents.toString(),
      trendPercentage: stats.upcomingEventsTrendPercentage,
      icon: Calendar,
      color: "text-chart-5",
      bgColor: "bg-chart-5/10",
      href: "/events",
    },
    {
      title: "Event Registrations",
      value: stats.registeredEvents.toString(),
      trendPercentage: stats.registeredEventsTrendPercentage,
      icon: Users,
      color: "text-emerald-600",
      bgColor: "bg-emerald-500/10",
      href: "/events",
    },
    {
      title: "Active Assignments",
      value: stats.activeAssignments.toString(),
      trendPercentage: null,
      icon: PackageCheck,
      color: "text-primary",
      bgColor: "bg-primary/10",
      href: "/returns",
    },
    {
      title: "Pending Returns",
      value: stats.pendingReturns.toString(),
      trendPercentage: null,
      icon: RotateCcw,
      color: "text-warning",
      bgColor: "bg-warning/10",
      href: "/returns",
    },
    {
      title: "Returned This Month",
      value: stats.returnedThisMonth.toString(),
      trendPercentage: null,
      icon: Wrench,
      color: "text-success",
      bgColor: "bg-success/10",
      href: "/returns",
    },
    {
      title: "Total Assets",
      value: stats.totalAssets.toString(),
      trendPercentage: stats.totalAssetsTrendPercentage,
      icon: Box,
      color: "text-primary",
      bgColor: "bg-primary/10",
      href: "/inventory",
    },
  ], [stats]);

  return (
    <div className="grid grid-cols-2 gap-5 lg:grid-cols-3 xl:grid-cols-8 stagger-children">
      {computedStats.map((stat) => {
        const trend = formatTrend(stat.trendPercentage);

        return (
          <Link href={stat.href} key={stat.title}>
            <Card className="group relative overflow-hidden border-border/50 bg-card hover:border-border/80 hover:shadow-lg hover:shadow-primary/[0.03] hover:-translate-y-0.5 cursor-pointer transition-all h-full flex flex-col">
              <CardContent className="p-5 flex flex-col flex-1 justify-between">
                <div className="flex items-center justify-between h-10">
                  <div className={cn(
                    "rounded-xl p-2.5 transition-all duration-300 [transition-timing-function:cubic-bezier(0.4,0,0.2,1)] group-hover:scale-110 group-hover:shadow-md",
                    stat.bgColor
                  )}>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                  {trend && (
                    <div
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold shrink-0",
                        trend.trend === "up" && "text-success bg-success/10",
                        trend.trend === "down" && "text-destructive bg-destructive/10",
                        trend.trend === "neutral" && "text-muted-foreground bg-muted"
                      )}
                    >
                      {trend.trend === "up" && <TrendingUp className="h-3 w-3" />}
                      {trend.trend === "down" && <TrendingDown className="h-3 w-3" />}
                      {trend.label}
                    </div>
                  )}
                </div>
                <div className="mt-4 flex flex-col">
                  <p className="text-3xl font-bold tracking-tight text-foreground">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-1.5 font-medium line-clamp-2 min-h-[32px] flex items-start">
                    {stat.title}
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
