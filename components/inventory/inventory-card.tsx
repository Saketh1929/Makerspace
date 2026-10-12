"use client";

import Link from "next/link";
import { MoreHorizontal, Archive, Trash2, RotateCcw, MapPin, Package } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { safeLabel } from "@/lib/status-utils";
import { InventoryItem, InventoryStatus } from "./inventory-types";

const statusColors: Record<InventoryStatus, string> = {
  available: "bg-success/10 text-success border-success/20",
  "in-use": "bg-primary/10 text-primary border-primary/20",
  maintenance: "bg-warning/10 text-warning border-warning/20",
  damaged: "bg-destructive/10 text-destructive border-destructive/20",
  archived: "bg-muted text-muted-foreground border-muted",
};

interface InventoryCardProps {
  item: InventoryItem;
  selected: boolean;
  onSelect: (checked: boolean) => void;
  onArchive: () => void;
  onDelete: () => void;
  onRestore: () => void;
  onEdit: () => void;
}

export function InventoryCard({
  item,
  selected,
  onSelect,
  onArchive,
  onDelete,
  onRestore,
  onEdit,
}: InventoryCardProps) {
  const getQuantityDisplay = () => {
    if (item.type === "consumable") {
      const isLowStock = item.quantity <= item.threshold;
      return (
        <div className="flex items-center gap-2">
          <span className={cn(isLowStock && "text-destructive font-medium")}>
            {item.quantity} {item.unit}
          </span>
          {isLowStock && (
            <Badge variant="destructive" className="text-xs">
              Low Stock
            </Badge>
          )}
        </div>
      );
    }
    if (item.type === "tool-pool") {
      const hasDamaged = item.damagedQuantity > 0;
      return (
        <div className="flex flex-col gap-1">
          <span>
            {item.availableQuantity} / {item.totalQuantity} available
          </span>
          {hasDamaged && (
            <span className="text-xs text-destructive">
              {item.damagedQuantity} damaged
            </span>
          )}
        </div>
      );
    }
    return <span>1 unit</span>;
  };

  const getTypeLabel = () => {
    if (item.type === "tool-pool") return "Tool Pool";
    return item.type.charAt(0).toUpperCase() + item.type.slice(1);
  };

  return (
    <Card className={cn(
      "group p-4 transition-all duration-200 border-border/60 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5", 
      selected && "ring-2 ring-primary"
    )}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Checkbox
            checked={selected}
            onCheckedChange={onSelect}
            className="mt-0.5"
          />
          <div className="flex flex-col gap-1">
            <Link
              href={`/inventory/${item.id}`}
              className="font-medium leading-tight hover:text-primary transition-colors duration-150"
            >
              {item.name}
            </Link>
            <p className="text-xs text-muted-foreground font-mono">{item.id}</p>
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150" aria-label="More actions">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/inventory/${item.id}`}>View Details</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onEdit}>Edit</DropdownMenuItem>
            <DropdownMenuSeparator />
            {item.status === "archived" ? (
              <DropdownMenuItem onClick={onRestore}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Restore
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onClick={onArchive}>
                <Archive className="h-4 w-4 mr-2" />
                Archive
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="text-destructive" onClick={onDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="font-normal">
            {getTypeLabel()}
          </Badge>
          <Badge
            className={cn("capitalize", safeLabel(statusColors as Record<string, string>, item.status, "bg-muted text-muted-foreground"))}
          >
            {item.status.replace("-", " ")}
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Package className="h-4 w-4" />
          {getQuantityDisplay()}
        </div>

        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <MapPin className="h-4 w-4" />
          <span className="truncate">{item.location}</span>
        </div>
      </div>
    </Card>
  );
}
