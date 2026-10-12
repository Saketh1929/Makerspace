"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  FileText,
  Clock,
  CheckCircle2,
  Timer,
  TrendingUp,
  XCircle,
} from "lucide-react";
import { useRequests } from "./requests-context";
import { useMemo } from "react";

export function RequestStatsCards() {
  const { requests } = useRequests();

  // Compute stats from live request data
  const computedStats = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const total = requests.length;
    const pending = requests.filter((r) => r.status === "pending").length;
    const approved = requests.filter((r) => r.status === "approved").length;
    const rejected = requests.filter((r) => r.status === "rejected").length;
    const completed = requests.filter((r) => r.status === "completed").length;
    const underReview = requests.filter((r) => r.status === "under-review").length;
    
    // Calculate approval rate (approved / (approved + rejected))
    const totalDecided = approved + rejected;
    const approvalRate = totalDecided > 0 ? ((approved / totalDecided) * 100).toFixed(1) : "0";
    
    // Calculate completed this month
    const completedThisMonth = requests.filter(
      (r) => r.status === "completed" && r.completedDate && new Date(r.completedDate) >= startOfMonth
    ).length;
    
    // Calculate rejected this month
    const rejectedThisMonth = requests.filter(
      (r) => r.status === "rejected" && r.reviewedDate && new Date(r.reviewedDate) >= startOfMonth
    ).length;
    
    // Calculate average approval time (mock calculation based on reviewed requests)
    const reviewedRequests = requests.filter((r) => r.reviewedDate);
    let avgApprovalTime = 0; // Default fallback
    if (reviewedRequests.length > 0) {
      const totalHours = reviewedRequests.reduce((sum, r) => {
        const created = new Date(r.createdDate).getTime();
        const reviewed = new Date(r.reviewedDate!).getTime();
        return sum + (reviewed - created) / (1000 * 60 * 60);
      }, 0);
      avgApprovalTime = Math.round((totalHours / reviewedRequests.length) * 10) / 10;
    }

    return {
      total,
      pending,
      approved,
      rejected,
      completed,
      underReview,
      approvalRate,
      avgApprovalTime,
      completedThisMonth,
      rejectedThisMonth,
    };
  }, [requests]);

  const stats = [
    {
      title: "Total Requests",
      value: computedStats.total.toLocaleString(),
      icon: FileText,
      description: "All time requests",
    },
    {
      title: "Pending Requests",
      value: computedStats.pending.toLocaleString(),
      icon: Clock,
      description: "Awaiting action",
    },
    {
      title: "Approval Rate",
      value: `${computedStats.approvalRate}%`,
      icon: CheckCircle2,
      description: "Success rate",
    },
    {
      title: "Avg. Approval Time",
      value: computedStats.avgApprovalTime > 0 ? `${computedStats.avgApprovalTime}h` : "N/A",
      icon: Timer,
      description: "Time to decision",
    },
    {
      title: "Completed This Month",
      value: computedStats.completedThisMonth.toLocaleString(),
      icon: TrendingUp,
      description: "Successfully processed",
    },
    {
      title: "Rejected This Month",
      value: computedStats.rejectedThisMonth.toLocaleString(),
      icon: XCircle,
      description: "Not approved",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 stagger-children">
      {stats.map((stat) => (
        <Card key={stat.title} className="group relative overflow-hidden border-border/60 transition-all duration-200 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </CardTitle>
            <stat.icon className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:scale-110" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold tracking-tight">{stat.value}</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {(stat as any).trend && (
                <span
                  className={
                    (stat as any).trendUp ? "text-success" : "text-destructive"
                  }
                >
                  {(stat as any).trend}
                </span>
              )}
              <span>{stat.description}</span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
