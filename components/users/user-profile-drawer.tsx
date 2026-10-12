"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { Separator } from "@/components/ui/separator";
import {
  Edit,
  Shield,
  UserX,
  KeyRound,
  Mail,
  Phone,
  Building,
  Calendar,
  Clock,
  FileText,
  Package,
  CalendarDays,
  FolderKanban,
  Settings,
  History,
  User as UserIcon,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Trash2,
} from "lucide-react";
import {
  User,
  USER_ROLE_LABELS,
  USER_ROLE_COLORS,
  USER_STATUS_COLORS,
  PERMISSION_CATEGORIES,
  PermissionCategory,
} from "./user-types";
import { allPermissions } from "./user-permissions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

interface UserProfileDrawerProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateUser: (user: User) => void;
  onDeleteUser: (userId: string) => void;
}

export function UserProfileDrawer({
  user,
  open,
  onOpenChange,
  onUpdateUser,
  onDeleteUser,
}: UserProfileDrawerProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (!user) return null;

  const permissionsByCategory = allPermissions.reduce((acc, perm) => {
    if (!acc[perm.category]) {
      acc[perm.category] = [];
    }
    acc[perm.category].push(perm);
    return acc;
  }, {} as Record<PermissionCategory, typeof allPermissions>);

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-2xl p-0 flex flex-col">
          <SheetHeader className="p-6 pb-0">
            {/* User Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-lg bg-primary/10 text-primary">
                    {user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <SheetTitle className="text-xl">{user.name}</SheetTitle>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className={USER_ROLE_COLORS[user.role]}>
                      {USER_ROLE_LABELS[user.role]}
                    </Badge>
                    <Badge variant="outline" className={USER_STATUS_COLORS[user.status]}>
                      {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-2 mt-4">
              <Button variant="outline" size="sm" className="gap-2">
                <Edit className="h-4 w-4" />
                Edit User
              </Button>
              <Button variant="outline" size="sm" className="gap-2">
                <Shield className="h-4 w-4" />
                Change Role
              </Button>
              <Button variant="outline" size="sm" className="gap-2">
                <KeyRound className="h-4 w-4" />
                Reset Password
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 text-red-600 hover:text-red-600 hover:bg-red-50/10"
                onClick={() => {
                  const newStatus = user.status === "suspended" ? "active" : "suspended";
                  onUpdateUser({ ...user, status: newStatus });
                  toast.success(`User ${user.name} status updated to ${newStatus}.`);
                }}
              >
                <UserX className="h-4 w-4" />
                {user.status === "suspended" ? "Reactivate" : "Disable"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                onClick={() => setShowDeleteConfirm(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete User
              </Button>
            </div>
          </SheetHeader>

          <Separator className="my-4" />

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
          <div className="px-6">
            <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
              <TabsTrigger value="overview" className="text-xs">Overview</TabsTrigger>
              <TabsTrigger value="activity" className="text-xs">Activity</TabsTrigger>
              <TabsTrigger value="requests" className="text-xs">Requests</TabsTrigger>
              <TabsTrigger value="resources" className="text-xs">Resources</TabsTrigger>
              <TabsTrigger value="events" className="text-xs">Events</TabsTrigger>
              <TabsTrigger value="projects" className="text-xs">Projects</TabsTrigger>
              <TabsTrigger value="permissions" className="text-xs">Permissions</TabsTrigger>
              <TabsTrigger value="timeline" className="text-xs">Timeline</TabsTrigger>
            </TabsList>
          </div>

          <ScrollableModuleContainer size="flex" mobileNatural={false} className="flex-1 mt-4">
            <div className="px-6 pb-6">
              {/* Overview Tab */}
              <TabsContent value="overview" className="mt-0 space-y-4">
                {/* Contact Info */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Contact Information</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    <div className="flex items-center gap-3">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{user.email}</span>
                    </div>
                    {user.phone && (
                      <div className="flex items-center gap-3">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{user.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      <Building className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{user.department}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        Joined {user.joinDate.toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        Last active {user.lastActive.toLocaleString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Bio & Skills */}
                {(user.bio || user.skills) && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium">About</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {user.bio && <p className="text-sm text-muted-foreground">{user.bio}</p>}
                      {user.skills && user.skills.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {user.skills.map((skill) => (
                            <Badge key={skill} variant="secondary">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <Card>
                    <CardContent className="pt-4">
                      <div className="text-2xl font-bold">{user.totalRequests}</div>
                      <p className="text-xs text-muted-foreground">Total Requests</p>
                      <Progress
                        value={(user.approvedRequests / user.totalRequests) * 100}
                        className="mt-2 h-1.5"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        {user.approvedRequests} approved
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="text-2xl font-bold">{user.assignedResources.length}</div>
                      <p className="text-xs text-muted-foreground">Assigned Resources</p>
                      <Progress
                        value={
                          (user.assignedResources.filter((r) => r.status === "in-use").length /
                            Math.max(user.assignedResources.length, 1)) *
                          100
                        }
                        className="mt-2 h-1.5"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        {user.assignedResources.filter((r) => r.status === "in-use").length} in use
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Activity History Tab */}
              <TabsContent value="activity" className="mt-0">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <History className="h-4 w-4" />
                      Activity History
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {user.activityLogs.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-4">No activity available</p>
                      ) : (
                        user.activityLogs.map((log) => (
                          <div key={log.id} className="flex items-start gap-3 pb-4 border-b last:border-0">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                              <FileText className="h-4 w-4 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium">{log.action}</p>
                              <p className="text-xs text-muted-foreground">{log.description}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">
                                  {log.module}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {log.timestamp.toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Request History Tab */}
              <TabsContent value="requests" className="mt-0">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Request History
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-center p-3 rounded-lg bg-muted/50">
                        <div className="text-xl font-bold">{user.totalRequests}</div>
                        <p className="text-xs text-muted-foreground">Total</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-emerald-500/10">
                        <div className="text-xl font-bold text-emerald-600">
                          {user.approvedRequests}
                        </div>
                        <p className="text-xs text-muted-foreground">Approved</p>
                      </div>
                      <div className="text-center p-3 rounded-lg bg-red-500/10">
                        <div className="text-xl font-bold text-red-600">
                          {user.totalRequests - user.approvedRequests}
                        </div>
                        <p className="text-xs text-muted-foreground">Rejected</p>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground text-center py-4">
                      Approval rate:{" "}
                      <span className="font-medium text-foreground">
                        {((user.approvedRequests / user.totalRequests) * 100).toFixed(1)}%
                      </span>
                    </p>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Assigned Resources Tab */}
              <TabsContent value="resources" className="mt-0">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      Assigned Resources
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {user.assignedResources.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No resources currently assigned
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {user.assignedResources.map((resource) => (
                          <div
                            key={resource.id}
                            className="flex items-center justify-between p-3 rounded-lg border"
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                <Package className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="text-sm font-medium">{resource.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">
                                  {resource.type}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className={
                                resource.status === "in-use"
                                  ? "bg-blue-500/10 text-blue-600"
                                  : resource.status === "returned"
                                  ? "bg-emerald-500/10 text-emerald-600"
                                  : "bg-red-500/10 text-red-600"
                              }
                            >
                              {resource.status.replace("-", " ")}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Events Participation Tab */}
              <TabsContent value="events" className="mt-0">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      Events Participation
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {user.eventParticipations.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No event participation history
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {user.eventParticipations.map((event) => (
                          <div
                            key={event.id}
                            className="flex items-center justify-between p-3 rounded-lg border"
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                <CalendarDays className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="text-sm font-medium">{event.eventName}</p>
                                <p className="text-xs text-muted-foreground">
                                  {event.eventDate.toLocaleDateString()} • {event.role}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className={
                                event.status === "attended"
                                  ? "bg-emerald-500/10 text-emerald-600"
                                  : event.status === "registered"
                                  ? "bg-blue-500/10 text-blue-600"
                                  : "bg-red-500/10 text-red-600"
                              }
                            >
                              {event.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Projects Tab */}
              <TabsContent value="projects" className="mt-0">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <FolderKanban className="h-4 w-4" />
                      Projects
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {user.projects.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No project participation
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {user.projects.map((project) => (
                          <div
                            key={project.id}
                            className="flex items-center justify-between p-3 rounded-lg border"
                          >
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                                <FolderKanban className="h-5 w-5 text-primary" />
                              </div>
                              <div>
                                <p className="text-sm font-medium">{project.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">
                                  {project.role} • Started{" "}
                                  {project.startDate.toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant="outline"
                              className={
                                project.status === "active"
                                  ? "bg-emerald-500/10 text-emerald-600"
                                  : project.status === "completed"
                                  ? "bg-blue-500/10 text-blue-600"
                                  : "bg-amber-500/10 text-amber-600"
                              }
                            >
                              {project.status.replace("-", " ")}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Permissions Tab */}
              <TabsContent value="permissions" className="mt-0">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      Permissions Management
                    </CardTitle>
                    {user.role !== "super-admin" && (
                      <p className="text-xs text-muted-foreground">
                        Only Super Admins can modify permissions
                      </p>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {Object.entries(permissionsByCategory).map(([category, permissions]) => (
                      <div key={category}>
                        <h4 className="text-sm font-medium mb-3">
                          {PERMISSION_CATEGORIES[category as PermissionCategory]}
                        </h4>
                        <div className="grid gap-2">
                          {permissions.map((perm) => (
                            <div
                              key={perm.id}
                              className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-muted/50"
                            >
                              <div className="flex items-center gap-3">
                                <Checkbox
                                  id={perm.id}
                                  checked={user.permissions[perm.id] || false}
                                  disabled={user.role !== "super-admin"}
                                />
                                <div>
                                  <label
                                    htmlFor={perm.id}
                                    className="text-sm font-medium cursor-pointer"
                                  >
                                    {perm.name}
                                  </label>
                                  <p className="text-xs text-muted-foreground">
                                    {perm.description}
                                  </p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <Separator className="mt-4" />
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Timeline Tab */}
              <TabsContent value="timeline" className="mt-0">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <History className="h-4 w-4" />
                      User Timeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="relative">
                      <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />
                      <div className="space-y-6">
                        {user.timeline.map((event) => (
                          <div key={event.id} className="flex gap-4 relative">
                            <div
                              className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 z-10 ${
                                event.type === "registration"
                                  ? "bg-emerald-500/10"
                                  : event.type === "role-change"
                                  ? "bg-purple-500/10"
                                  : event.type === "activity"
                                  ? "bg-blue-500/10"
                                  : event.type === "request"
                                  ? "bg-amber-500/10"
                                  : event.type === "event"
                                  ? "bg-pink-500/10"
                                  : "bg-cyan-500/10"
                              }`}
                            >
                              {event.type === "registration" ? (
                                <UserIcon className="h-4 w-4 text-emerald-600" />
                              ) : event.type === "role-change" ? (
                                <Shield className="h-4 w-4 text-purple-600" />
                              ) : event.type === "activity" ? (
                                <CheckCircle2 className="h-4 w-4 text-blue-600" />
                              ) : event.type === "request" ? (
                                <FileText className="h-4 w-4 text-amber-600" />
                              ) : event.type === "event" ? (
                                <CalendarDays className="h-4 w-4 text-pink-600" />
                              ) : (
                                <FolderKanban className="h-4 w-4 text-cyan-600" />
                              )}
                            </div>
                            <div className="flex-1 pb-4">
                              <p className="text-sm font-medium">{event.title}</p>
                              <p className="text-xs text-muted-foreground">
                                {event.description}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {event.timestamp.toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </div>
          </ScrollableModuleContainer>
        </Tabs>
      </SheetContent>
    </Sheet>

    <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete the user account for{" "}
            <span className="font-semibold text-foreground">{user.name}</span> and
            remove all associated permissions. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            onClick={() => {
              onDeleteUser(user.id);
              setShowDeleteConfirm(false);
              onOpenChange(false);
              toast.success(`User ${user.name} has been successfully deleted.`);
            }}
          >
            Delete User
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
);
}
