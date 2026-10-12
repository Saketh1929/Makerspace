"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { User, UserRole, UserStatus } from "./user-types";

interface AddUserModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (user: Partial<User>) => Promise<void> | void;
}

export function AddUserModal({ open, onOpenChange, onAdd }: AddUserModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("user");
  const [status, setStatus] = useState<UserStatus>("active");
  const [department, setDepartment] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [skills, setSkills] = useState("");

  const resetForm = () => {
    setName("");
    setEmail("");
    setRole("user");
    setStatus("active");
    setDepartment("");
    setPhone("");
    setBio("");
    setSkills("");
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const skillsArray = skills
        ? skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      await onAdd({
        name,
        email,
        role,
        status,
        department,
        phone: phone || undefined,
        bio: bio || undefined,
        skills: skillsArray,
      });

      resetForm();
      onOpenChange(false);
    } catch (err) {
      console.error("Failed to submit add user form:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = () => {
    return name.trim() && email.trim() && role && department;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New User</DialogTitle>
          <DialogDescription>
            Create a new user profile. Fill in the required fields.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="add-user-name">Full Name *</Label>
            <Input
              id="add-user-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe"
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="add-user-email">Email Address *</Label>
            <Input
              id="add-user-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. johndoe@makerspace.io"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="add-user-role">Role *</Label>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                <SelectTrigger id="add-user-role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">Student (User)</SelectItem>
                  <SelectItem value="faculty">Faculty</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="super-admin">Super Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="add-user-status">Status *</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as UserStatus)}>
                <SelectTrigger id="add-user-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="add-user-dept">Department *</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger id="add-user-dept">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Engineering">Engineering</SelectItem>
                  <SelectItem value="Computer Science">Computer Science</SelectItem>
                  <SelectItem value="Design">Design</SelectItem>
                  <SelectItem value="Robotics">Robotics</SelectItem>
                  <SelectItem value="Facilities">Facilities</SelectItem>
                  <SelectItem value="Administration">Administration</SelectItem>
                  <SelectItem value="General">General</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="add-user-phone">Phone Number</Label>
              <Input
                id="add-user-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. +1 555-0199"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="add-user-bio">Bio</Label>
            <Textarea
              id="add-user-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Brief description of the user..."
              rows={2}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="add-user-skills">Skills (Comma-separated)</Label>
            <Input
              id="add-user-skills"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="e.g. 3D Printing, Laser Cutting, Arduino"
            />
          </div>
        </div>

        <DialogFooter className="mt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!isFormValid() || isSubmitting}>
            Create User
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
