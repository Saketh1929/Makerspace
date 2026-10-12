"use client";

import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProcurementStatus } from "./procurement-types";

interface ProcurementLifecycleProps {
  currentStatus: ProcurementStatus;
  dates?: {
    created?: Date;
    ordered?: Date;
    shipped?: Date;
    delivered?: Date;
    verified?: Date;
    inventoryUpdated?: Date;
  };
}

const lifecycleSteps: { status: ProcurementStatus; label: string }[] = [
  { status: "created", label: "Created" },
  { status: "ordered", label: "Ordered" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
  { status: "verified", label: "Verified" },
  { status: "inventory-updated", label: "Inventory Updated" },
];

const statusIndex: Record<ProcurementStatus, number> = {
  "created": 0,
  "ordered": 1,
  "shipped": 2,
  "delivered": 3,
  "verified": 4,
  "inventory-updated": 5,
  "cancelled": -1,
};

export function ProcurementLifecycle({ currentStatus, dates }: ProcurementLifecycleProps) {
  const currentIndex = statusIndex[currentStatus];

  const formatDate = (date?: Date) => {
    if (!date) return null;
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  };

  const getDateForStep = (status: ProcurementStatus) => {
    if (!dates) return null;
    switch (status) {
      case "created": return dates.created;
      case "ordered": return dates.ordered;
      case "shipped": return dates.shipped;
      case "delivered": return dates.delivered;
      case "verified": return dates.verified;
      case "inventory-updated": return dates.inventoryUpdated;
      default: return null;
    }
  };

  if (currentStatus === "cancelled") {
    return (
      <div className="flex items-center justify-center py-6">
        <div className="flex items-center gap-2 rounded-full bg-destructive/10 px-4 py-2 text-destructive">
          <Circle className="h-4 w-4 fill-current" />
          <span className="font-medium">Order Cancelled</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative px-4 py-6">
      {/* Progress Line Background */}
      <div className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 bg-border mx-12" />
      
      {/* Progress Line Active */}
      <div
        className="absolute left-0 top-1/2 h-0.5 -translate-y-1/2 bg-primary transition-all duration-500 mx-12"
        style={{
          width: `calc(${(currentIndex / (lifecycleSteps.length - 1)) * 100}% - 6rem)`,
        }}
      />

      {/* Steps */}
      <div className="relative flex items-center justify-between">
        {lifecycleSteps.map((step, index) => {
          const isComplete = index <= currentIndex;
          const isCurrent = index === currentIndex;
          const date = getDateForStep(step.status);

          return (
            <div key={step.status} className="flex flex-col items-center gap-2">
              <div
                className={cn(
                  "relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all duration-300",
                  isComplete
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground",
                  isCurrent && "ring-4 ring-primary/20"
                )}
              >
                {isComplete ? (
                  <Check className="h-5 w-5" />
                ) : (
                  <Circle className="h-4 w-4" />
                )}
              </div>
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "text-sm font-medium",
                    isComplete ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {step.label}
                </span>
                {date && (
                  <span className="text-xs text-muted-foreground">
                    {formatDate(date)}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProcurementLifecycleCompact({ currentStatus }: { currentStatus: ProcurementStatus }) {
  const currentIndex = statusIndex[currentStatus];

  if (currentStatus === "cancelled") {
    return (
      <div className="flex items-center gap-1.5">
        <div className="h-2 w-2 rounded-full bg-destructive" />
        <span className="text-xs text-destructive font-medium">Cancelled</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      {lifecycleSteps.map((step, index) => {
        const isComplete = index <= currentIndex;
        const isCurrent = index === currentIndex;
        return (
          <div key={step.status} className="flex items-center">
            <div
              className={cn(
                "h-2 w-2 rounded-full transition-all",
                isComplete ? "bg-primary" : "bg-border",
                isCurrent && "ring-2 ring-primary/30"
              )}
              title={step.label}
            />
            {index < lifecycleSteps.length - 1 && (
              <div
                className={cn(
                  "h-0.5 w-4",
                  index < currentIndex ? "bg-primary" : "bg-border"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
