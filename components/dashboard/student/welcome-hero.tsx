"use client";

import { Plus, Sparkles, Flame, Sun, Sunrise, Moon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { StudentNotifications } from "@/components/dashboard/student/student-notifications";
import type { AuthUser } from "@/lib/auth/auth-context";

interface WelcomeHeroProps {
  user: AuthUser | null;
  pendingCount: number;
  registeredCount: number;
  onRequestResource: () => void;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return { label: "Good morning", Icon: Sunrise };
  if (hour < 18) return { label: "Good afternoon", Icon: Sun };
  return { label: "Good evening", Icon: Moon };
}

const ENCOURAGEMENTS = [
  "Ready to build something great today?",
  "Your next breakthrough is one experiment away.",
  "The workshop is yours — let's make something.",
  "Small steps every day build big projects.",
];

function getInitials(name: string | null | undefined) {
  if (!name) return "U";
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function WelcomeHero({
  user,
  pendingCount,
  registeredCount,
  onRequestResource,
}: WelcomeHeroProps) {
  const firstName = user?.name.split(" ")[0] ?? "there";
  const { label: greeting, Icon: GreetingIcon } = getGreeting();
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  // Stable per-day encouragement.
  const encouragement =
    ENCOURAGEMENTS[new Date().getDate() % ENCOURAGEMENTS.length];

  return (
    <div className="fade-in relative overflow-hidden rounded-2xl border border-border/50 bg-card">
      {/* Subtle accent wash */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.07] via-transparent to-chart-5/[0.06]"
      />
      <div className="relative flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <Avatar className="h-14 w-14 border-2 border-background shadow-sm">
            <AvatarImage src={user?.avatar} alt={user?.name ?? "Student"} />
            <AvatarFallback className="bg-primary/10 text-primary">
              {user ? getInitials(user.name) : "U"}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <GreetingIcon className="h-4 w-4 text-primary" />
              <span>
                {greeting}
                {" · "}
                {today}
              </span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground text-balance md:text-3xl">
              {greeting}, {firstName}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-muted-foreground text-pretty">
              <Sparkles className="h-4 w-4 shrink-0 text-chart-5" />
              {encouragement}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {user?.department && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  {user.department}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-warning/10 px-3 py-1 text-xs font-medium text-warning">
                <Flame className="h-3.5 w-3.5" />
                {pendingCount} pending
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">
                {registeredCount} events joined
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <StudentNotifications />
          <Button className="gap-2 press-effect" onClick={onRequestResource}>
            <Plus className="h-4 w-4" />
            Request Resource
          </Button>
        </div>
      </div>
    </div>
  );
}
