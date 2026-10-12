"use client";

import { useState, useRef } from "react";
import {
  AlertTriangle,
  Upload,
  X,
  Image as ImageIcon,
  FileText,
  Send,
  MoreHorizontal,
  User,
  Calendar,
  MapPin,
  Tag,
  Hash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { InventoryItem } from "../inventory-types";
import { cn } from "@/lib/utils";

interface EnhancedDamageModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryItem;
  onSubmit?: (data: DamageReportData) => void;
}

interface DamageReportData {
  severity: string;
  description: string;
  images: File[];
  documents: File[];
  postActions: {
    changeStatusToDamaged: boolean;
    createMaintenanceRequest: boolean;
    addToTimeline: boolean;
    blockFutureBookings: boolean;
  };
}

interface Comment {
  id: string;
  user: string;
  avatar?: string;
  message: string;
  timestamp: Date;
}

const severityOptions = [
  {
    value: "minor",
    label: "Minor",
    description: "Cosmetic damage, does not affect functionality",
    color: "bg-warning/10 border-warning/30 text-warning",
  },
  {
    value: "moderate",
    label: "Moderate",
    description: "Partial functionality affected, needs attention",
    color: "bg-chart-4/10 border-chart-4/30 text-chart-4",
  },
  {
    value: "severe",
    label: "Severe",
    description: "Major damage, item is unusable",
    color: "bg-destructive/10 border-destructive/30 text-destructive",
  },
];

export function EnhancedDamageModal({
  open,
  onOpenChange,
  item,
  onSubmit,
}: EnhancedDamageModalProps) {
  const [step, setStep] = useState<"report" | "actions">("report");
  const [severity, setSeverity] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [documents, setDocuments] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [comments, setComments] = useState<Comment[]>([
    {
      id: "1",
      user: "System",
      message: "Damage report initiated for this item.",
      timestamp: new Date(),
    },
  ]);

  // Post-submission actions
  const [postActions, setPostActions] = useState({
    changeStatusToDamaged: true,
    createMaintenanceRequest: true,
    addToTimeline: true,
    blockFutureBookings: false,
  });

  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setImages((prev) => [...prev, ...files]);
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setDocuments((prev) => [...prev, ...files]);
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const removeDocument = (index: number) => {
    setDocuments((prev) => prev.filter((_, i) => i !== index));
  };

  const addComment = () => {
    if (!newComment.trim()) return;
    setComments((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        user: "Current User",
        avatar: undefined,
        message: newComment,
        timestamp: new Date(),
      },
    ]);
    setNewComment("");
  };

  const handleSubmit = async () => {
    if (step === "report") {
      setStep("actions");
      return;
    }

    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));

    onSubmit?.({
      severity,
      description,
      images,
      documents,
      postActions,
    });

    setIsSubmitting(false);
    onOpenChange(false);
    resetForm();
  };

  const resetForm = () => {
    setStep("report");
    setSeverity("");
    setDescription("");
    setImages([]);
    setDocuments([]);
    setNewComment("");
    setComments([
      {
        id: "1",
        user: "System",
        message: "Damage report initiated for this item.",
        timestamp: new Date(),
      },
    ]);
    setPostActions({
      changeStatusToDamaged: true,
      createMaintenanceRequest: true,
      addToTimeline: true,
      blockFutureBookings: false,
    });
  };

  const isValid = severity && description.trim().length >= 10;

  const getAssetInfo = () => {
    if (item.type === "asset") {
      return {
        assetId: item.assetId,
        serialNumber: item.serialNumber,
      };
    }
    return null;
  };

  const assetInfo = getAssetInfo();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            {step === "report" ? "Report Damage" : "Post-Submission Actions"}
          </DialogTitle>
          <DialogDescription>
            {step === "report"
              ? `Report damage for "${item.name}". This will notify the maintenance team.`
              : "Select actions to perform after submitting the damage report."}
          </DialogDescription>
        </DialogHeader>

        <ScrollableModuleContainer size="flex" mobileNatural={false} className="flex-1 -mx-6 px-6">
          {step === "report" ? (
            <div className="space-y-6 py-4">
              {/* Auto-filled Asset Information */}
              <div className="rounded-lg border bg-muted/30 p-4">
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Tag className="h-4 w-4" />
                  Asset Information (Auto-filled)
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Item ID:</span>
                    <span className="font-medium">{item.id}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tag className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Name:</span>
                    <span className="font-medium">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Location:</span>
                    <span className="font-medium">{item.location}</span>
                  </div>
                  {assetInfo && (
                    <>
                      <div className="flex items-center gap-2">
                        <Hash className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Asset ID:</span>
                        <span className="font-medium">{assetInfo.assetId}</span>
                      </div>
                      <div className="flex items-center gap-2 col-span-2">
                        <Hash className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Serial:</span>
                        <span className="font-medium font-mono text-xs">
                          {assetInfo.serialNumber}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Reported:</span>
                    <span className="font-medium">
                      {new Date().toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Reporter:</span>
                    <span className="font-medium">Current User</span>
                  </div>
                </div>
              </div>

              {/* Severity Selection */}
              <div className="space-y-2">
                <Label>
                  Damage Severity <span className="text-destructive">*</span>
                </Label>
                <div className="grid gap-2">
                  {severityOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setSeverity(option.value)}
                      className={cn(
                        "w-full rounded-lg border p-3 text-left transition-all",
                        severity === option.value
                          ? option.color
                          : "border-border hover:border-muted-foreground/30"
                      )}
                    >
                      <div className="font-medium text-foreground">
                        {option.label}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {option.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">
                  Description <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="description"
                  placeholder="Describe the damage in detail (minimum 10 characters)..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
                <p className="text-xs text-muted-foreground">
                  {description.length}/10 minimum characters
                </p>
              </div>

              {/* Images Upload */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4" />
                  Upload Images
                </Label>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageUpload}
                />
                <div
                  onClick={() => imageInputRef.current?.click()}
                  className="flex items-center justify-center rounded-lg border-2 border-dashed border-border p-4 cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/30"
                >
                  <div className="text-center">
                    <Upload className="mx-auto h-6 w-6 text-muted-foreground" />
                    <p className="mt-1 text-sm text-muted-foreground">
                      Click to upload images
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PNG, JPG up to 10MB each
                    </p>
                  </div>
                </div>
                {images.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {images.map((file, index) => (
                      <div
                        key={index}
                        className="relative group rounded-lg border overflow-hidden"
                      >
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Upload ${index + 1}`}
                          className="h-16 w-16 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4 text-white" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Documents Upload */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Upload Documents
                </Label>
                <input
                  ref={docInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  multiple
                  className="hidden"
                  onChange={handleDocUpload}
                />
                <div
                  onClick={() => docInputRef.current?.click()}
                  className="flex items-center justify-center rounded-lg border-2 border-dashed border-border p-4 cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/30"
                >
                  <div className="text-center">
                    <Upload className="mx-auto h-6 w-6 text-muted-foreground" />
                    <p className="mt-1 text-sm text-muted-foreground">
                      Click to upload documents
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PDF, DOC, DOCX, TXT
                    </p>
                  </div>
                </div>
                {documents.length > 0 && (
                  <div className="space-y-2 mt-2">
                    {documents.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 rounded-lg border p-2"
                      >
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="flex-1 text-sm truncate">
                          {file.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {(file.size / 1024).toFixed(1)} KB
                        </span>
                        <button
                          type="button"
                          onClick={() => removeDocument(index)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Separator />

              {/* Comments Thread */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2">
                  <MoreHorizontal className="h-4 w-4" />
                  Comments
                </Label>
                <div className="rounded-lg border">
                  <ScrollableModuleContainer size="small" mobileNatural={false} className="max-h-40 p-3 space-y-3">
                    {comments.map((comment) => (
                      <div key={comment.id} className="flex gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={comment.avatar} />
                          <AvatarFallback className="text-xs">
                            {comment.user[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              {comment.user}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {comment.timestamp.toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {comment.message}
                          </p>
                        </div>
                      </div>
                    ))}
                  </ScrollableModuleContainer>
                  <div className="flex gap-2 border-t p-2">
                    <Input
                      placeholder="Add a comment..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addComment()}
                      className="flex-1"
                    />
                    <Button size="sm" onClick={addComment} disabled={!newComment.trim()}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6 py-4">
              {/* Summary */}
              <div className="rounded-lg border bg-muted/30 p-4">
                <h4 className="text-sm font-medium mb-3">Report Summary</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Item:</span>
                    <span className="font-medium">{item.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Severity:</span>
                    <Badge
                      variant={
                        severity === "severe"
                          ? "destructive"
                          : severity === "moderate"
                          ? "default"
                          : "secondary"
                      }
                    >
                      {severity}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Images:</span>
                    <span>{images.length} uploaded</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Documents:</span>
                    <span>{documents.length} uploaded</span>
                  </div>
                </div>
              </div>

              {/* Post Actions */}
              <div className="space-y-4">
                <Label>Select actions to perform:</Label>
                <div className="space-y-3">
                  <div className="flex items-start gap-3 rounded-lg border p-3">
                    <Checkbox
                      id="changeStatus"
                      checked={postActions.changeStatusToDamaged}
                      onCheckedChange={(checked) =>
                        setPostActions((prev) => ({
                          ...prev,
                          changeStatusToDamaged: checked as boolean,
                        }))
                      }
                    />
                    <div className="flex-1">
                      <label
                        htmlFor="changeStatus"
                        className="text-sm font-medium cursor-pointer"
                      >
                        Change status to damaged
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Update the item status to reflect damage
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border p-3">
                    <Checkbox
                      id="createMaintenance"
                      checked={postActions.createMaintenanceRequest}
                      onCheckedChange={(checked) =>
                        setPostActions((prev) => ({
                          ...prev,
                          createMaintenanceRequest: checked as boolean,
                        }))
                      }
                    />
                    <div className="flex-1">
                      <label
                        htmlFor="createMaintenance"
                        className="text-sm font-medium cursor-pointer"
                      >
                        Create maintenance request
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Automatically create a maintenance ticket for repair
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border p-3">
                    <Checkbox
                      id="addTimeline"
                      checked={postActions.addToTimeline}
                      onCheckedChange={(checked) =>
                        setPostActions((prev) => ({
                          ...prev,
                          addToTimeline: checked as boolean,
                        }))
                      }
                    />
                    <div className="flex-1">
                      <label
                        htmlFor="addTimeline"
                        className="text-sm font-medium cursor-pointer"
                      >
                        Add to timeline
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Record this event in the item&apos;s activity timeline
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-lg border p-3">
                    <Checkbox
                      id="blockBookings"
                      checked={postActions.blockFutureBookings}
                      onCheckedChange={(checked) =>
                        setPostActions((prev) => ({
                          ...prev,
                          blockFutureBookings: checked as boolean,
                        }))
                      }
                    />
                    <div className="flex-1">
                      <label
                        htmlFor="blockBookings"
                        className="text-sm font-medium cursor-pointer"
                      >
                        Block future bookings
                      </label>
                      <p className="text-xs text-muted-foreground">
                        Prevent new reservations until repaired
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Warning */}
              <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4">
                <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
                <div className="text-sm">
                  <p className="font-medium text-foreground">
                    Review your selections
                  </p>
                  <p className="text-muted-foreground">
                    These actions will be performed immediately after submission
                    and may affect item availability.
                  </p>
                </div>
              </div>
            </div>
          )}
        </ScrollableModuleContainer>

        <DialogFooter className="border-t pt-4">
          {step === "actions" && (
            <Button variant="outline" onClick={() => setStep("report")}>
              Back
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleSubmit}
            disabled={(step === "report" && !isValid) || isSubmitting}
          >
            {isSubmitting
              ? "Submitting..."
              : step === "report"
              ? "Continue"
              : "Submit Report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
