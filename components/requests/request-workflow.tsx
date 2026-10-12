"use client";

import { cn } from "@/lib/utils";
import type { RequestStatus } from "./request-types";

interface RequestWorkflowProps {
  currentStatus: RequestStatus;
  size?: "sm" | "md";
}

const WORKFLOW_STEPS: { status: RequestStatus; label: string }[] = [
  { status: "pending", label: "Pending" },
  { status: "under-review", label: "Under Review" },
  { status: "approved", label: "Approved" },
  { status: "completed", label: "Completed" },
];

const REJECTED_FLOW: { status: RequestStatus; label: string }[] = [
  { status: "pending", label: "Pending" },
  { status: "under-review", label: "Under Review" },
  { status: "rejected", label: "Rejected" },
];

export function RequestWorkflow({ currentStatus, size = "md" }: RequestWorkflowProps) {
  const isRejected = currentStatus === "rejected";
  const steps = isRejected ? REJECTED_FLOW : WORKFLOW_STEPS;

  const getStepIndex = (status: RequestStatus) => {
    return steps.findIndex((s) => s.status === status);
  };

  const currentIndex = getStepIndex(currentStatus);

  return (
    <div className="flex items-center gap-1">
      {steps.map((step, index) => {
        const isCompleted = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isRejectedStep = step.status === "rejected";

        return (
          <div key={step.status} className="flex items-center">
            <div
              className={cn(
                "rounded-full transition-colors",
                size === "sm" ? "h-2 w-2" : "h-3 w-3",
                isCompleted && "bg-emerald-500",
                isCurrent && !isRejectedStep && "bg-blue-500",
                isCurrent && isRejectedStep && "bg-red-500",
                !isCompleted && !isCurrent && "bg-muted-foreground/30"
              )}
              title={step.label}
            />
            {index < steps.length - 1 && (
              <div
                className={cn(
                  "h-0.5 transition-colors",
                  size === "sm" ? "w-3" : "w-4",
                  isCompleted ? "bg-emerald-500" : "bg-muted-foreground/30"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
