"use client";

import { useRef, useState } from "react";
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
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { safeLabel } from "@/lib/status-utils";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  ShieldAlert,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/auth-context";
import { useDamage } from "./damage-context";
import { equipmentSuggestions } from "./damage-mock-data";
import {
  CATEGORY_LABELS,
  SEVERITY_LABELS,
  SEVERITY_STYLES,
  type DamageCategory,
  type DamageImage,
  type DamageSeverity,
} from "./damage-types";

interface DamageReportFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmitted?: (reportNumber: string) => void;
}

const SEVERITY_ORDER: DamageSeverity[] = ["low", "medium", "high", "critical"];

export function DamageReportForm({
  open,
  onOpenChange,
  onSubmitted,
}: DamageReportFormProps) {
  const { user } = useAuth();
  const { addReport } = useDamage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [equipmentName, setEquipmentName] = useState("");
  const [category, setCategory] = useState<DamageCategory | "">("");
  const [severity, setSeverity] = useState<DamageSeverity>("medium");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<DamageImage[]>([]);
  const [additionalComments, setAdditionalComments] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedNumber, setSubmittedNumber] = useState<string | null>(null);

  const reset = () => {
    setEquipmentName("");
    setCategory("");
    setSeverity("medium");
    setDescription("");
    images.forEach((img) => URL.revokeObjectURL(img.url));
    setImages([]);
    setAdditionalComments("");
    setErrors({});
    setSubmittedNumber(null);
  };

  const handleClose = (next: boolean) => {
    if (!next) {
      // Defer reset so the closing animation doesn't flash the empty form.
      setTimeout(reset, 200);
    }
    onOpenChange(next);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const next: DamageImage[] = Array.from(files).map((file) => ({
      id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...next]);
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((i) => i.id !== id);
    });
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!equipmentName.trim())
      next.equipmentName = "Equipment name is required";
    if (!category) next.category = "Select a category";
    if (!description.trim()) next.description = "Describe the damage";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  // Suggest a category when the typed equipment matches a known item.
  const handleEquipmentChange = (value: string) => {
    setEquipmentName(value);
    if (!category) {
      const match = equipmentSuggestions.find(
        (s) => s.name.toLowerCase() === value.toLowerCase()
      );
      if (match) setCategory(match.category);
    }
  };

  const handleSubmit = () => {
    if (!validate()) return;
    const created = addReport({
      equipmentName,
      category: category as DamageCategory,
      severity,
      description,
      additionalComments: additionalComments.trim() || undefined,
      images,
      reportedBy: {
        id: user?.id ?? "current-user",
        name: user?.name ?? "Current User",
        email: user?.email ?? "user@makerspace.io",
        department: user?.department ?? "Alpha Space",
      },
    });
    setSubmittedNumber(created.reportNumber);
    onSubmitted?.(created.reportNumber);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
        {submittedNumber ? (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10">
              <CheckCircle2 className="h-7 w-7 text-success" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-foreground">
              Damage report submitted
            </h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground text-pretty">
              Your report{" "}
              <span className="font-mono font-medium text-foreground">
                {submittedNumber}
              </span>{" "}
              has been logged and an admin has been notified. You can track its
              status in your damage report history.
            </p>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" onClick={() => handleClose(false)}>
                Close
              </Button>
              <Button onClick={reset}>Report another</Button>
            </div>
          </div>
        ) : (
          <>
            <DialogHeader>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/10">
                <ShieldAlert className="h-5 w-5 text-destructive" />
              </div>
              <DialogTitle className="mt-3">Report Damaged Equipment</DialogTitle>
              <DialogDescription>
                Flag a faulty or damaged resource. Your report is logged
                separately from resource requests and routed to an admin for
                review.
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-2">
              {/* Equipment name */}
              <div className="grid gap-2">
                <Label htmlFor="equipmentName">
                  Equipment / Resource Name{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="equipmentName"
                  list="damage-equipment-suggestions"
                  placeholder="e.g. 3D Printer - Prusa MK4"
                  value={equipmentName}
                  onChange={(e) => handleEquipmentChange(e.target.value)}
                  className={errors.equipmentName ? "border-destructive" : ""}
                />
                <datalist id="damage-equipment-suggestions">
                  {equipmentSuggestions.map((s) => (
                    <option key={s.name} value={s.name} />
                  ))}
                </datalist>
                {errors.equipmentName && (
                  <p className="text-xs text-destructive">
                    {errors.equipmentName}
                  </p>
                )}
              </div>

              {/* Category + Severity */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="category">
                    Category <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={category}
                    onValueChange={(v) => setCategory(v as DamageCategory)}
                  >
                    <SelectTrigger
                      id="category"
                      className={errors.category ? "border-destructive" : ""}
                    >
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {(
                        Object.entries(CATEGORY_LABELS) as [
                          DamageCategory,
                          string,
                        ][]
                      ).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.category && (
                    <p className="text-xs text-destructive">
                      {errors.category}
                    </p>
                  )}
                </div>

                <div className="grid gap-2">
                  <Label>
                    Severity <span className="text-destructive">*</span>
                  </Label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SEVERITY_ORDER.map((level) => {
                      const active = severity === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setSeverity(level)}
                          className={cn(
                            "rounded-lg border px-1 py-2 text-xs font-medium capitalize transition-all",
                            active
                              ? safeLabel(SEVERITY_STYLES, level, "border-border text-muted-foreground")
                              : "border-border/60 text-muted-foreground hover:bg-muted/60"
                          )}
                        >
                          {safeLabel(SEVERITY_LABELS, level)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="grid gap-2">
                <Label htmlFor="description">
                  Description <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="description"
                  rows={3}
                  placeholder="Describe what happened and the current condition of the equipment…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={errors.description ? "border-destructive" : ""}
                />
                {errors.description && (
                  <p className="text-xs text-destructive">
                    {errors.description}
                  </p>
                )}
              </div>

              {/* Upload images */}
              <div className="grid gap-2">
                <Label>Upload Images</Label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border/70 bg-muted/30 px-4 py-5 text-center transition-colors hover:border-primary/50 hover:bg-muted/50"
                >
                  <Upload className="h-5 w-5 text-muted-foreground" />
                  <span className="text-sm font-medium text-foreground">
                    Click to upload photos
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Add images of the damage (optional)
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                {images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {images.map((img) => (
                      <div
                        key={img.id}
                        className="group relative h-16 w-16 overflow-hidden rounded-lg border border-border/60"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img.url || "/placeholder.svg"}
                          alt={img.name}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(img.id)}
                          className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-background/90 text-muted-foreground shadow-sm transition-colors hover:text-destructive"
                          aria-label={`Remove ${img.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-border/60 text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                      aria-label="Add more images"
                    >
                      <ImagePlus className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Additional comments */}
              <div className="grid gap-2">
                <Label htmlFor="additionalComments">Additional Comments</Label>
                <Textarea
                  id="additionalComments"
                  rows={2}
                  placeholder="Anything else an admin should know (optional)…"
                  value={additionalComments}
                  onChange={(e) => setAdditionalComments(e.target.value)}
                />
              </div>

              {severity === "critical" && (
                <div className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    Critical damage stops equipment from being usable. Please
                    stop using it immediately and tag it as out of service.
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>Submit Report</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
