"use client";

import {
  FileText,
  Download,
  Calendar,
  User,
  Shield,
  BookOpen,
  Award,
  Receipt,
  File,
  AlertCircle,
  Plus,
} from "lucide-react";
import { safeLookup } from "@/lib/status-utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DocumentEntry } from "../inventory-types";
import { cn } from "@/lib/utils";

interface DocumentsTabProps {
  data: DocumentEntry[];
}

const typeConfig: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  warranty: {
    label: "Warranty",
    icon: Shield,
    className: "bg-success/10 text-success",
  },
  manual: {
    label: "Manual",
    icon: BookOpen,
    className: "bg-primary/10 text-primary",
  },
  certificate: {
    label: "Certificate",
    icon: Award,
    className: "bg-warning/10 text-warning",
  },
  invoice: {
    label: "Invoice",
    icon: Receipt,
    className: "bg-chart-5/10 text-chart-5",
  },
  other: {
    label: "Other",
    icon: File,
    className: "bg-muted text-muted-foreground",
  },
};

export function DocumentsTab({ data }: DocumentsTabProps) {
  const expiringDocs = data.filter((doc) => {
    if (!doc.expiryDate) return false;
    const daysUntilExpiry = Math.ceil(
      (doc.expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    return daysUntilExpiry <= 90 && daysUntilExpiry > 0;
  });

  const expiredDocs = data.filter((doc) => {
    if (!doc.expiryDate) return false;
    return doc.expiryDate.getTime() < Date.now();
  });

  return (
    <div className="min-w-0 space-y-6">
      {/* Alerts */}
      {(expiredDocs.length > 0 || expiringDocs.length > 0) && (
        <div className="space-y-3">
          {expiredDocs.length > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <p className="text-sm text-foreground">
                <span className="font-medium">{expiredDocs.length} document(s)</span> have
                expired and need renewal.
              </p>
            </div>
          )}
          {expiringDocs.length > 0 && (
            <div className="flex items-center gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4">
              <AlertCircle className="h-5 w-5 text-warning" />
              <p className="text-sm text-foreground">
                <span className="font-medium">{expiringDocs.length} document(s)</span> are
                expiring within 90 days.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          Documents ({data.length})
        </h3>
        <Button size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          Upload Document
        </Button>
      </div>

      {/* Documents Grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        {data.map((doc) => {
          const typeInfo = safeLookup(typeConfig, doc.type, {
            label: doc.type ?? "Unknown",
            className: "bg-muted text-muted-foreground",
            icon: FileText
          });
          const TypeIcon = typeInfo.icon;
          const isExpired = doc.expiryDate && doc.expiryDate.getTime() < Date.now();
          const isExpiring =
            doc.expiryDate &&
            !isExpired &&
            Math.ceil((doc.expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)) <= 90;

          return (
            <Card
              key={doc.id}
              className={cn(
                "border-border/50 overflow-hidden transition-all hover:shadow-md",
                isExpired && "border-destructive/30",
                isExpiring && !isExpired && "border-warning/30"
              )}
            >
              <CardContent className="p-0">
                <div className="flex items-start gap-4 p-4">
                  <div
                    className={cn(
                      "flex h-12 w-12 shrink-0 items-center justify-center rounded-lg",
                      typeInfo.className
                    )}
                  >
                    <TypeIcon className="h-6 w-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-medium text-foreground truncate">
                          {doc.name}
                        </h4>
                        <div className="mt-1 flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {typeInfo.label}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{doc.size}</span>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="shrink-0">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" />
                        Uploaded by {doc.uploadedBy}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5" />
                        {doc.uploadedDate.toLocaleDateString()}
                      </div>
                      {doc.expiryDate && (
                        <div
                          className={cn(
                            "flex items-center gap-1.5",
                            isExpired && "text-destructive",
                            isExpiring && !isExpired && "text-warning"
                          )}
                        >
                          <AlertCircle className="h-3.5 w-3.5" />
                          {isExpired
                            ? `Expired ${doc.expiryDate.toLocaleDateString()}`
                            : `Expires ${doc.expiryDate.toLocaleDateString()}`}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {data.length === 0 && (
        <div className="flex h-32 flex-col items-center justify-center text-muted-foreground">
          <FileText className="mb-2 h-8 w-8" />
          <p className="text-sm">No documents found</p>
          <Button variant="link" size="sm" className="mt-2">
            Upload your first document
          </Button>
        </div>
      )}
    </div>
  );
}
