"use client";

import { useEffect, useState, use } from "react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Header } from "@/components/dashboard/header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Shield, Mail, Building, Phone, Clock, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  department: string;
  phone?: string;
  joinDate: string;
  lastActive: string;
  bio?: string;
  skills: string[];
  assignedResources: Array<{
    id: string;
    name: string;
    type: string;
    assignedDate: string;
    returnDate?: string;
    status: string;
  }>;
  projects: Array<{
    id: string;
    name: string;
    status: string;
    startDate: string;
  }>;
}

export default function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch(`/api/users/${id}`);
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        }
      } catch (err) {
        console.error("Failed to load user:", err);
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <Sidebar />
          <div className="flex-1 flex flex-col pl-16 min-h-0 overflow-hidden">
            <Header />
            <main className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden space-y-6">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-64 w-full" />
            </main>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="flex-1 pl-16">
          <Header />
          <main className="p-6 text-center space-y-4">
            <h1 className="text-2xl font-bold text-destructive">User Not Found</h1>
            <p className="text-muted-foreground">The requested user does not exist.</p>
            <Button asChild>
              <Link href="/users">Back to Users</Link>
            </Button>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col pl-16 min-h-0 overflow-hidden">
          <Header />
          <main className="flex-1 flex flex-col p-6 min-h-0 overflow-hidden">
            <ScrollableModuleContainer size="flex" mobileNatural={false} className="max-w-4xl">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/users" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Users
              </Link>
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card className="md:col-span-1">
              <CardHeader className="items-center text-center">
                <Avatar className="h-20 w-20 mb-4">
                  <AvatarFallback className="text-xl bg-primary/10 text-primary">
                    {user.name.split(" ").map(n => n[0]).join("")}
                  </AvatarFallback>
                </Avatar>
                <CardTitle className="text-xl">{user.name}</CardTitle>
                <CardDescription className="capitalize">{user.role}</CardDescription>
                <div className="mt-2">
                  <Badge variant={user.status === "active" ? "default" : "secondary"}>
                    {user.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span className="truncate">{user.email}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Building className="h-4 w-4" />
                  <span>{user.department}</span>
                </div>
                {user.phone && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    <span>{user.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>Joined {new Date(user.joinDate).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold mb-2">Bio</h3>
                  <p className="text-sm text-muted-foreground">{user.bio || "No biography provided."}</p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold mb-2">Skills</h3>
                  <div className="flex flex-wrap gap-2">
                    {user.skills.length > 0 ? (
                      user.skills.map((skill) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-sm text-muted-foreground">No skills listed.</span>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold mb-2">Assigned Resources</h3>
                  {user.assignedResources.length > 0 ? (
                    <div className="border rounded-lg p-3 space-y-2">
                      {user.assignedResources.map((res) => (
                        <div key={res.id} className="flex justify-between text-sm">
                          <span>{res.name} ({res.type})</span>
                          <Badge variant="outline">{res.status}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No active assignments.</p>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-semibold mb-2">Projects</h3>
                  {user.projects.length > 0 ? (
                    <div className="border rounded-lg p-3 space-y-2">
                      {user.projects.map((proj) => (
                        <div key={proj.id} className="flex justify-between text-sm">
                          <span>{proj.name}</span>
                          <Badge variant="outline">{proj.status}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No projects assigned.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
          </div>
            </ScrollableModuleContainer>
        </main>
      </div>
    </div>
  </div>
  );
}
