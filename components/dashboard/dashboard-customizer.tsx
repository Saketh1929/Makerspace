"use client";

import { Settings2, Eye, EyeOff, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export interface WidgetConfig {
  id: string;
  title: string;
  visible: boolean;
}

interface DashboardCustomizerProps {
  widgets: WidgetConfig[];
  onToggleWidget: (widgetId: string) => void;
  onResetToDefault: () => void;
}

export function DashboardCustomizer({
  widgets,
  onToggleWidget,
  onResetToDefault,
}: DashboardCustomizerProps) {
  const hiddenCount = widgets.filter((w) => !w.visible).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-9 gap-2 border-border/60 bg-card hover:bg-muted"
        >
          <Settings2 className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">Customize</span>
          {hiddenCount > 0 && (
            <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-xs font-medium">
              {hiddenCount} hidden
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Show/Hide Sections</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={(e) => {
              e.preventDefault();
              onResetToDefault();
            }}
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            Reset
          </Button>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {widgets.map((widget) => (
          <DropdownMenuItem
            key={widget.id}
            className="flex items-center justify-between cursor-pointer"
            onSelect={(e) => e.preventDefault()}
          >
            <div className="flex items-center gap-2">
              {widget.visible ? (
                <Eye className="h-4 w-4 text-muted-foreground" />
              ) : (
                <EyeOff className="h-4 w-4 text-muted-foreground" />
              )}
              <span className={cn(!widget.visible && "text-muted-foreground")}>
                {widget.title}
              </span>
            </div>
            <Switch
              checked={widget.visible}
              onCheckedChange={() => onToggleWidget(widget.id)}
              className="data-[state=checked]:bg-primary"
            />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
