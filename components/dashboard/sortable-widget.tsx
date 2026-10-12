"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

interface SortableWidgetProps {
  id: string;
  children: React.ReactNode;
  className?: string;
}

export function SortableWidget({ id, children, className }: SortableWidgetProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative h-full min-h-0",
        isDragging && "z-50 opacity-90 shadow-xl",
        className
      )}
      {...attributes}
    >
      <div
        {...listeners}
        className={cn(
          "absolute -left-1 top-1/2 -translate-y-1/2 -translate-x-full",
          "flex h-8 w-6 cursor-grab items-center justify-center rounded-l-md",
          "bg-muted/80 opacity-0 transition-opacity duration-200",
          "group-hover:opacity-100",
          isDragging && "cursor-grabbing opacity-100"
        )}
      >
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      {children}
    </div>
  );
}
