"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCheck, Crown, UserPlus } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { USER_ROLE_COLORS, USER_ROLE_LABELS, User } from "./user-types";

interface UserStatsCardsProps {
  users: User[];
}

export function UserStatsCards({ users }: UserStatsCardsProps) {
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === "active").length;
  const superAdmins = users.filter((u) => u.role === "super-admin").length;
  const admins = users.filter((u) => u.role === "admin").length;
  const regularUsers = users.filter((u) => u.role === "user").length;
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const newRegistrationsCount = users.filter((u) => u.joinDate && new Date(u.joinDate) >= startOfMonth).length;

  const stats = [
    {
      title: "Total Users",
      value: totalUsers.toLocaleString(),
      icon: Users,
      description: "Registered members",
    },
    {
      title: "Active Users",
      value: activeUsers.toLocaleString(),
      icon: UserCheck,
      description: "Currently active",
    },
    {
      title: "Super Admins",
      value: superAdmins.toLocaleString(),
      icon: Crown,
      description: `${admins} Admins, ${regularUsers} Users`,
    },
    {
      title: "New This Month",
      value: newRegistrationsCount.toLocaleString(),
      icon: UserPlus,
      description: "Recent registrations",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 stagger-children">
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

export function UserSummaryCards({ users }: UserStatsCardsProps) {
  // Most active users (sorted by activity)
  const dynamicMostActiveUsers = [...users]
    .sort((a, b) => b.totalRequests - a.totalRequests)
    .slice(0, 5);

  // Recent registrations
  const dynamicRecentRegistrations = [...users]
    .sort((a, b) => b.joinDate.getTime() - a.joinDate.getTime())
    .slice(0, 5);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Most Active Users */}
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight">Most Active Users</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {dynamicMostActiveUsers.map((user, index) => (
            <div key={user.id} className="group flex items-center justify-between rounded-lg -mx-2 px-2 py-1.5 transition-colors duration-150 hover:bg-muted/50">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-muted-foreground w-4">
                  {index + 1}.
                </span>
                <Avatar className="h-8 w-8 ring-2 ring-background transition-transform duration-200 group-hover:scale-105">
                  <AvatarFallback className="text-xs bg-primary/10 text-primary">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.department}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{user.totalRequests}</p>
                <p className="text-xs text-muted-foreground">requests</p>
              </div>
            </div>
          ))}
          {dynamicMostActiveUsers.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No user analytics available</p>
          )}
        </CardContent>
      </Card>

      {/* Recent Registrations */}
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="text-base font-semibold tracking-tight">Recent Registrations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {dynamicRecentRegistrations.map((user) => (
            <div key={user.id} className="group flex items-center justify-between rounded-lg -mx-2 px-2 py-1.5 transition-colors duration-150 hover:bg-muted/50">
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8 ring-2 ring-background transition-transform duration-200 group-hover:scale-105">
                  <AvatarFallback className="text-xs bg-primary/10 text-primary">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </div>
              <Badge variant="outline" className={USER_ROLE_COLORS[user.role]}>
                {USER_ROLE_LABELS[user.role]}
              </Badge>
            </div>
          ))}
          {dynamicRecentRegistrations.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No registrations yet</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
