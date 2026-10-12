"use client";

import { useState } from "react";
import {
  Settings,
  Globe,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Shield,
  AlertTriangle,
  Mail,
  Users,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

interface ApprovedDomain {
  id: string;
  domain: string;
  description: string;
  allowedRoles: string[];
  isActive: boolean;
  createdAt: Date;
  createdBy: string;
  userCount: number;
}

const mockDomains: ApprovedDomain[] = [
  {
    id: "1",
    domain: "@gitam.edu",
    description: "GITAM University main domain",
    allowedRoles: ["student", "faculty", "staff"],
    isActive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30),
    createdBy: "Admin",
    userCount: 1250,
  },
  {
    id: "2",
    domain: "@gitam.in",
    description: "GITAM secondary domain",
    allowedRoles: ["student", "faculty"],
    isActive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20),
    createdBy: "Admin",
    userCount: 340,
  },
  {
    id: "3",
    domain: "@makerspace.gitam.edu",
    description: "MakerSpace staff domain",
    allowedRoles: ["admin", "staff", "technician"],
    isActive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 10),
    createdBy: "Super Admin",
    userCount: 25,
  },
];

const roleOptions = [
  { value: "admin", label: "Admin" },
  { value: "staff", label: "Staff" },
  { value: "faculty", label: "Faculty" },
  { value: "student", label: "Student" },
  { value: "technician", label: "Technician" },
  { value: "guest", label: "Guest" },
];

export function SettingsModule() {
  const [domains, setDomains] = useState<ApprovedDomain[]>(mockDomains);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState<ApprovedDomain | null>(null);
  const [newDomain, setNewDomain] = useState({
    domain: "",
    description: "",
    allowedRoles: [] as string[],
  });

  // Registration settings
  const [registrationSettings, setRegistrationSettings] = useState({
    enableDomainRestriction: true,
    allowGuestAccess: false,
    requireEmailVerification: true,
    autoApproveApprovedDomains: true,
  });

  const handleAddDomain = () => {
    if (!newDomain.domain.startsWith("@")) {
      return;
    }
    const domain: ApprovedDomain = {
      id: Date.now().toString(),
      domain: newDomain.domain,
      description: newDomain.description,
      allowedRoles: newDomain.allowedRoles,
      isActive: true,
      createdAt: new Date(),
      createdBy: "Current Admin",
      userCount: 0,
    };
    setDomains((prev) => [...prev, domain]);
    setNewDomain({ domain: "", description: "", allowedRoles: [] });
    setIsAddDialogOpen(false);
  };

  const handleEditDomain = () => {
    if (!selectedDomain) return;
    setDomains((prev) =>
      prev.map((d) =>
        d.id === selectedDomain.id
          ? {
              ...d,
              domain: newDomain.domain || d.domain,
              description: newDomain.description || d.description,
              allowedRoles: newDomain.allowedRoles.length > 0 ? newDomain.allowedRoles : d.allowedRoles,
            }
          : d
      )
    );
    setIsEditDialogOpen(false);
    setSelectedDomain(null);
    setNewDomain({ domain: "", description: "", allowedRoles: [] });
  };

  const handleDeleteDomain = () => {
    if (!selectedDomain) return;
    setDomains((prev) => prev.filter((d) => d.id !== selectedDomain.id));
    setIsDeleteDialogOpen(false);
    setSelectedDomain(null);
  };

  const toggleDomainStatus = (id: string) => {
    setDomains((prev) =>
      prev.map((d) => (d.id === id ? { ...d, isActive: !d.isActive } : d))
    );
  };

  const openEditDialog = (domain: ApprovedDomain) => {
    setSelectedDomain(domain);
    setNewDomain({
      domain: domain.domain,
      description: domain.description,
      allowedRoles: domain.allowedRoles,
    });
    setIsEditDialogOpen(true);
  };

  const toggleRole = (role: string) => {
    setNewDomain((prev) => ({
      ...prev,
      allowedRoles: prev.allowedRoles.includes(role)
        ? prev.allowedRoles.filter((r) => r !== role)
        : [...prev.allowedRoles, role],
    }));
  };

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-6 overflow-hidden">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage system settings, registration rules, and domain access
        </p>
      </div>

      <Tabs defaultValue="registration" className="flex flex-1 min-h-0 flex-col gap-6 overflow-hidden">
        <TabsList>
          <TabsTrigger value="registration" className="gap-2">
            <Shield className="h-4 w-4" />
            Registration Rules
          </TabsTrigger>
          <TabsTrigger value="domains" className="gap-2">
            <Globe className="h-4 w-4" />
            Approved Domains
          </TabsTrigger>
          <TabsTrigger value="general" className="gap-2">
            <Settings className="h-4 w-4" />
            General
          </TabsTrigger>
        </TabsList>

        {/* Registration Rules Tab */}
        <TabsContent value="registration" className="flex-1 flex flex-col min-h-0 overflow-hidden space-y-6 data-[state=inactive]:hidden">
          <ScrollableModuleContainer size="flex" mobileNatural={false}>
            <div className="space-y-6 pr-1 pb-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5" />
                    Registration Settings
                  </CardTitle>
                  <CardDescription>
                    Configure how users can register and access the system
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Domain Restriction</Label>
                      <p className="text-sm text-muted-foreground">
                        Only allow registration from approved email domains
                      </p>
                    </div>
                    <Switch
                      checked={registrationSettings.enableDomainRestriction}
                      onCheckedChange={(checked) =>
                        setRegistrationSettings((prev) => ({
                          ...prev,
                          enableDomainRestriction: checked,
                        }))
                      }
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Email Verification</Label>
                      <p className="text-sm text-muted-foreground">
                        Require email verification before account activation
                      </p>
                    </div>
                    <Switch
                      checked={registrationSettings.requireEmailVerification}
                      onCheckedChange={(checked) =>
                        setRegistrationSettings((prev) => ({
                          ...prev,
                          requireEmailVerification: checked,
                        }))
                      }
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Auto-Approve Approved Domains</Label>
                      <p className="text-sm text-muted-foreground">
                        Automatically approve users from whitelisted domains
                      </p>
                    </div>
                    <Switch
                      checked={registrationSettings.autoApproveApprovedDomains}
                      onCheckedChange={(checked) =>
                        setRegistrationSettings((prev) => ({
                          ...prev,
                          autoApproveApprovedDomains: checked,
                        }))
                      }
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label className="text-base">Guest Access</Label>
                      <p className="text-sm text-muted-foreground">
                        Allow limited guest access without registration
                      </p>
                    </div>
                    <Switch
                      checked={registrationSettings.allowGuestAccess}
                      onCheckedChange={(checked) =>
                        setRegistrationSettings((prev) => ({
                          ...prev,
                          allowGuestAccess: checked,
                        }))
                      }
                    />
                  </div>
                </CardContent>
              </Card>

              {registrationSettings.enableDomainRestriction && (
                <div className="flex items-start gap-3 rounded-lg border border-primary/30 bg-primary/5 p-4">
                  <Mail className="h-5 w-5 shrink-0 text-primary mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-foreground">Domain restriction is enabled</p>
                    <p className="text-muted-foreground">
                      Users can only register with email addresses from approved domains. Manage
                      approved domains in the &quot;Approved Domains&quot; tab.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </ScrollableModuleContainer>
        </TabsContent>

        {/* Approved Domains Tab */}
        <TabsContent value="domains" className="flex flex-1 min-h-0 flex-col gap-6 overflow-hidden">
          <Card className="flex flex-1 min-h-0 flex-col">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-5 w-5" />
                    Approved Domains
                  </CardTitle>
                  <CardDescription>
                    Manage email domains allowed for registration
                  </CardDescription>
                </div>
                <Button onClick={() => setIsAddDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Domain
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 min-h-0 flex-col">
              <ScrollableModuleContainer size="flex" mobileNatural={false} className="rounded-md border">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card border-b">
                  <TableRow>
                    <TableHead className="bg-card">Domain</TableHead>
                    <TableHead className="bg-card">Description</TableHead>
                    <TableHead className="bg-card">Allowed Roles</TableHead>
                    <TableHead className="bg-card">Users</TableHead>
                    <TableHead className="bg-card">Status</TableHead>
                    <TableHead className="bg-card text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {domains.map((domain) => (
                    <TableRow key={domain.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-muted-foreground" />
                          <span className="font-mono font-medium">{domain.domain}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {domain.description}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {domain.allowedRoles.map((role) => (
                            <Badge key={role} variant="outline" className="text-xs">
                              {role}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span>{domain.userCount}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={domain.isActive ? "default" : "secondary"}
                          className={cn(
                            domain.isActive
                              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                              : ""
                          )}
                        >
                          {domain.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => toggleDomainStatus(domain.id)}
                          >
                            {domain.isActive ? (
                              <X className="h-4 w-4 text-muted-foreground" />
                            ) : (
                              <Check className="h-4 w-4 text-emerald-500" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(domain)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setSelectedDomain(domain);
                              setIsDeleteDialogOpen(true);
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </ScrollableModuleContainer>
            </CardContent>
          </Card>

          {/* Domain Stats */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-primary/10 p-3">
                    <Globe className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Domains</p>
                    <p className="text-2xl font-bold">{domains.length}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-emerald-500/10 p-3">
                    <Check className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Active Domains</p>
                    <p className="text-2xl font-bold">
                      {domains.filter((d) => d.isActive).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-full bg-muted p-3">
                    <Users className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Users</p>
                    <p className="text-2xl font-bold">
                      {domains.reduce((acc, d) => acc + d.userCount, 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* General Settings Tab */}
        <TabsContent value="general" className="flex-1 flex flex-col min-h-0 overflow-hidden space-y-6 data-[state=inactive]:hidden">
          <ScrollableModuleContainer size="flex" mobileNatural={false}>
            <div className="space-y-6 pr-1 pb-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Organization Settings
                  </CardTitle>
                  <CardDescription>
                    General settings for your organization
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="orgName">Organization Name</Label>
                      <Input id="orgName" defaultValue="GITAM MakerSpace" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="orgEmail">Contact Email</Label>
                      <Input id="orgEmail" defaultValue="makerspace@gitam.edu" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timezone">Timezone</Label>
                      <Input id="timezone" defaultValue="Asia/Kolkata (IST)" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="currency">Currency</Label>
                      <Input id="currency" defaultValue="INR (₹)" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollableModuleContainer>
        </TabsContent>
      </Tabs>

      {/* Add Domain Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Approved Domain</DialogTitle>
            <DialogDescription>
              Add a new email domain that will be allowed for registration.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="domain">Domain</Label>
              <Input
                id="domain"
                placeholder="@example.edu"
                value={newDomain.domain}
                onChange={(e) =>
                  setNewDomain((prev) => ({ ...prev, domain: e.target.value }))
                }
              />
              <p className="text-xs text-muted-foreground">
                Must start with @ (e.g., @gitam.edu)
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="Brief description of this domain"
                value={newDomain.description}
                onChange={(e) =>
                  setNewDomain((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Allowed Roles</Label>
              <div className="flex flex-wrap gap-2">
                {roleOptions.map((role) => (
                  <Badge
                    key={role.value}
                    variant={newDomain.allowedRoles.includes(role.value) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => toggleRole(role.value)}
                  >
                    {role.label}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddDomain}
              disabled={!newDomain.domain.startsWith("@") || newDomain.allowedRoles.length === 0}
            >
              Add Domain
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Domain Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Domain</DialogTitle>
            <DialogDescription>
              Update the domain settings.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-domain">Domain</Label>
              <Input
                id="edit-domain"
                value={newDomain.domain}
                onChange={(e) =>
                  setNewDomain((prev) => ({ ...prev, domain: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Input
                id="edit-description"
                value={newDomain.description}
                onChange={(e) =>
                  setNewDomain((prev) => ({ ...prev, description: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Allowed Roles</Label>
              <div className="flex flex-wrap gap-2">
                {roleOptions.map((role) => (
                  <Badge
                    key={role.value}
                    variant={newDomain.allowedRoles.includes(role.value) ? "default" : "outline"}
                    className="cursor-pointer"
                    onClick={() => toggleRole(role.value)}
                  >
                    {role.label}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditDomain}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Delete Domain
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-mono font-medium">{selectedDomain?.domain}</span>?
              This will prevent new registrations from this domain. Existing users will
              not be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDomain}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Domain
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
