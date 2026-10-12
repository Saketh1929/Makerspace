"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ScrollableModuleContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "small" | "medium" | "large" | "inventory" | "flex" | "dashboard" | "hybrid";
  mobileNatural?: boolean;
  children: React.ReactNode;
}

export function ScrollableModuleContainer({
  size = "flex",
  mobileNatural = true,
  children,
  className,
  ...props
}: ScrollableModuleContainerProps) {
  return (
    <div
      className={cn(
        "min-h-0 w-full",
        // Responsive rules: on mobile/tablet it defaults to natural height/flow if mobileNatural is true
        mobileNatural
          ? cn(
              // Mobile & Tablet fallback (default below lg breakpoint)
              "max-lg:max-h-none max-lg:overflow-y-visible",
              // Desktop & Laptop styles (lg screen sizes and up)
              size === "flex" && "lg:flex-1 lg:flex lg:flex-col lg:overflow-y-auto",
              size === "small" && "lg:max-h-[350px] lg:overflow-y-auto",
              size === "medium" && "lg:max-h-[500px] lg:overflow-y-auto",
              size === "large" && "lg:flex-grow lg:flex lg:flex-col lg:min-h-0 lg:max-h-[calc(100vh-280px)] lg:overflow-y-auto",
              size === "inventory" && "lg:flex-grow lg:flex lg:flex-col lg:min-h-0 lg:max-h-[calc(100vh-320px)] lg:overflow-y-auto",
              size === "dashboard" && "lg:max-h-[400px] lg:overflow-y-auto",
              size === "hybrid" && "lg:max-h-[500px] lg:overflow-y-auto lg:flex lg:flex-col lg:min-h-0"
            )
          : cn(
              // Always scrollable regardless of screens (e.g. inside drawers, alerts sheets, etc.)
              size === "flex" && "flex-1 flex flex-col overflow-y-auto",
              size === "small" && "max-h-[350px] overflow-y-auto",
              size === "medium" && "max-h-[500px] overflow-y-auto",
              size === "large" && "flex-grow flex flex-col min-h-0 max-h-[calc(100vh-280px)] overflow-y-auto",
              size === "inventory" && "flex-grow flex flex-col min-h-0 max-h-[calc(100vh-320px)] overflow-y-auto",
              size === "dashboard" && "max-h-[400px] overflow-y-auto",
              size === "hybrid" && "max-h-[500px] overflow-y-auto flex flex-col min-h-0"
            ),
        // Subtle scrollbar styling
        "scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
