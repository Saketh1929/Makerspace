"use client";

import { useState } from "react";
import { Calendar, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format, subDays } from "date-fns";
import { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";

export type TimeFilterValue = "today" | "7days" | "30days" | "custom";

export interface TimeFilterOption {
  value: TimeFilterValue;
  label: string;
  getDateRange: () => { from: Date; to: Date };
}

const timeFilterOptions: TimeFilterOption[] = [
  {
    value: "today",
    label: "Today",
    getDateRange: () => ({ from: new Date(), to: new Date() }),
  },
  {
    value: "7days",
    label: "Last 7 Days",
    getDateRange: () => ({ from: subDays(new Date(), 7), to: new Date() }),
  },
  {
    value: "30days",
    label: "Last 30 Days",
    getDateRange: () => ({ from: subDays(new Date(), 30), to: new Date() }),
  },
];

interface TimeFilterProps {
  value: TimeFilterValue;
  customRange?: DateRange;
  onChange: (value: TimeFilterValue, customRange?: DateRange) => void;
}

export function TimeFilter({ value, customRange, onChange }: TimeFilterProps) {
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [tempRange, setTempRange] = useState<DateRange | undefined>(customRange);

  const getDisplayLabel = () => {
    if (value === "custom" && customRange?.from) {
      if (customRange.to) {
        return `${format(customRange.from, "MMM d")} - ${format(customRange.to, "MMM d, yyyy")}`;
      }
      return format(customRange.from, "MMM d, yyyy");
    }
    return timeFilterOptions.find((opt) => opt.value === value)?.label || "Last 7 Days";
  };

  const handleCustomApply = () => {
    if (tempRange?.from) {
      onChange("custom", tempRange);
      setIsCustomOpen(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 border-border/60 bg-card hover:bg-muted"
          >
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{getDisplayLabel()}</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {timeFilterOptions.map((option) => (
            <DropdownMenuItem
              key={option.value}
              onClick={() => onChange(option.value)}
              className={cn(
                "cursor-pointer",
                value === option.value && "bg-muted font-medium"
              )}
            >
              {option.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <Popover open={isCustomOpen} onOpenChange={setIsCustomOpen}>
            <PopoverTrigger asChild>
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault();
                  setIsCustomOpen(true);
                }}
                className={cn(
                  "cursor-pointer",
                  value === "custom" && "bg-muted font-medium"
                )}
              >
                Custom Range...
              </DropdownMenuItem>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end" side="left">
              <div className="p-3">
                <CalendarComponent
                  mode="range"
                  selected={tempRange}
                  onSelect={setTempRange}
                  numberOfMonths={2}
                  defaultMonth={subDays(new Date(), 30)}
                />
                <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTempRange(customRange);
                      setIsCustomOpen(false);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleCustomApply}
                    disabled={!tempRange?.from}
                  >
                    Apply
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
