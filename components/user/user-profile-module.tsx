"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  User,
  Mail,
  Building2,
  Calendar,
  Award,
  CheckCircle2,
  Clock,
  FolderKanban,
  Package,
  FileText,
  LogOut,
  Settings,
} from "lucide-react";
import { useAuth, ROLE_LABELS } from "@/lib/auth/auth-context";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

// Mock user stats
const userStats = {
  memberSince: "January 2024",
  totalProjects: 3,
  completedProjects: 1,
  totalRequests: 12,
  approvedRequests: 9,
  eventsAttended: 8,
  certificationsEarned: 2,
  resourcesUsed: 24,
};

const certifications = [
  { name: "3D Printing Basics", earnedDate: "Feb 2024", status: "completed" },
  { name: "Laser Cutter Safety", earnedDate: "Mar 2024", status: "completed" },
  { name: "CNC Router Training", earnedDate: null, status: "in-progress" },
];

const recentActivity = [
  { type: "event", description: "Registered for Advanced Soldering Workshop", date: "2 days ago" },
  { type: "request", description: "Request approved: Arduino Starter Kit", date: "5 days ago" },
  { type: "event", description: "Attended Intro to Electronics", date: "2 weeks ago" },
];

export function UserProfileModule() {
  const { user, logout } = useAuth();

  if (!user) return null;

  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("");

  return (
    <ScrollableModuleContainer size="flex" mobileNatural={false} className="pr-1">
      <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Profile
          </h1>
          <p className="mt-1 text-muted-foreground">
            View your profile, certifications, and activity history.
          </p>
        </div>
        <Button variant="outline" className="w-fit gap-2" onClick={logout}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile Card */}
        <div className="space-y-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
                  <AvatarImage src={user.avatar} alt={user.name} />
                  <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
                </Avatar>
                <h2 className="mt-4 text-xl font-semibold text-foreground">
                  {user.name}
                </h2>
                <Badge variant="secondary" className="mt-2">
                  {ROLE_LABELS[user.role]}
                </Badge>

                <Separator className="my-6" />

                <div className="w-full space-y-4 text-left">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                    </span>
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="text-sm font-medium text-foreground">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                    </span>
                    <div>
                      <p className="text-xs text-muted-foreground">Department</p>
                      <p className="text-sm font-medium text-foreground">
                        {user.department}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                    </span>
                    <div>
                      <p className="text-xs text-muted-foreground">Member Since</p>
                      <p className="text-sm font-medium text-foreground">
                        {userStats.memberSince}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Certifications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Award className="h-5 w-5 text-primary" />
                Certifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {certifications.map((cert) => (
                <div
                  key={cert.name}
                  className="flex items-center justify-between rounded-lg border border-border/50 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        cert.status === "completed"
                          ? "bg-success/10"
                          : "bg-warning/10"
                      }`}
                    >
                      {cert.status === "completed" ? (
                        <CheckCircle2 className="h-4 w-4 text-success" />
                      ) : (
                        <Clock className="h-4 w-4 text-warning" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {cert.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {cert.earnedDate || "In Progress"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Stats and Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card className="border-border/50">
              <CardContent className="p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <FolderKanban className="h-5 w-5 text-primary" />
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {userStats.totalProjects}
                </p>
                <p className="text-sm text-muted-foreground">Projects</p>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardContent className="p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                  <FileText className="h-5 w-5 text-success" />
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {userStats.approvedRequests}
                </p>
                <p className="text-sm text-muted-foreground">Requests Approved</p>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardContent className="p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-chart-5/10">
                  <Calendar className="h-5 w-5 text-chart-5" />
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {userStats.eventsAttended}
                </p>
                <p className="text-sm text-muted-foreground">Events Attended</p>
              </CardContent>
            </Card>
            <Card className="border-border/50">
              <CardContent className="p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
                  <Package className="h-5 w-5 text-warning" />
                </div>
                <p className="mt-3 text-2xl font-bold text-foreground">
                  {userStats.resourcesUsed}
                </p>
                <p className="text-sm text-muted-foreground">Resources Used</p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative space-y-4 pl-6 before:absolute before:left-[11px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-border">
                {recentActivity.map((activity, index) => (
                  <div key={index} className="relative">
                    <span className="absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border-2 border-muted bg-background">
                      {activity.type === "event" ? (
                        <Calendar className="h-3 w-3 text-chart-5" />
                      ) : activity.type === "request" ? (
                        <FileText className="h-3 w-3 text-success" />
                      ) : (
                        <FolderKanban className="h-3 w-3 text-primary" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {activity.description}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {activity.date}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-border/50 p-4">
                  <h3 className="text-sm font-medium text-muted-foreground">
                    Projects Overview
                  </h3>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-foreground">
                      {userStats.completedProjects}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      / {userStats.totalProjects} completed
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{
                        width: `${
                          (userStats.completedProjects / userStats.totalProjects) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>
                <div className="rounded-lg border border-border/50 p-4">
                  <h3 className="text-sm font-medium text-muted-foreground">
                    Request Success Rate
                  </h3>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-foreground">
                      {Math.round(
                        (userStats.approvedRequests / userStats.totalRequests) *
                          100
                      )}
                      %
                    </span>
                    <span className="text-sm text-muted-foreground">
                      approval rate
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-success transition-all"
                      style={{
                        width: `${
                          (userStats.approvedRequests / userStats.totalRequests) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </ScrollableModuleContainer>
  );
}
