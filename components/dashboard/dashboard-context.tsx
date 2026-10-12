"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { DateRange } from "react-day-picker";
import { TimeFilterValue } from "./time-filter";
import { WidgetConfig } from "./dashboard-customizer";

// Default widget configuration
const defaultWidgets: WidgetConfig[] = [
  { id: "stats", title: "Stats Cards", visible: true },
  { id: "alerts", title: "Alerts & Notifications", visible: true },
  { id: "quick-actions", title: "Quick Actions", visible: true },
  { id: "projects", title: "Projects Overview", visible: true },
  { id: "activity", title: "Recent Activity", visible: true },
  { id: "system-activity", title: "Recent System Activity", visible: true },
  { id: "events", title: "Upcoming Events", visible: true },
];

// Widget order for the main grid and bottom grid
const defaultMainGridOrder = ["alerts", "quick-actions"];
const defaultBottomGridOrder = ["projects", "activity", "system-activity", "events"];

interface DashboardContextType {
  // Time filter
  timeFilter: TimeFilterValue;
  customDateRange?: DateRange;
  setTimeFilter: (value: TimeFilterValue, customRange?: DateRange) => void;

  // Widget visibility
  widgets: WidgetConfig[];
  toggleWidget: (widgetId: string) => void;
  resetWidgets: () => void;
  isWidgetVisible: (widgetId: string) => boolean;

  // Widget order
  mainGridOrder: string[];
  bottomGridOrder: string[];
  setMainGridOrder: (order: string[]) => void;
  setBottomGridOrder: (order: string[]) => void;
  resetOrder: () => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(
  undefined
);

export function DashboardProvider({ children }: { children: ReactNode }) {
  // Time filter state - default to "7days"
  const [timeFilter, setTimeFilterState] = useState<TimeFilterValue>("7days");
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>();

  // Widget visibility state
  const [widgets, setWidgets] = useState<WidgetConfig[]>(defaultWidgets);

  // Widget order state
  const [mainGridOrder, setMainGridOrder] = useState<string[]>(defaultMainGridOrder);
  const [bottomGridOrder, setBottomGridOrder] = useState<string[]>(defaultBottomGridOrder);

  const setTimeFilter = useCallback(
    (value: TimeFilterValue, customRange?: DateRange) => {
      setTimeFilterState(value);
      if (value === "custom") {
        setCustomDateRange(customRange);
      }
    },
    []
  );

  const toggleWidget = useCallback((widgetId: string) => {
    setWidgets((prev) =>
      prev.map((w) =>
        w.id === widgetId ? { ...w, visible: !w.visible } : w
      )
    );
  }, []);

  const resetWidgets = useCallback(() => {
    setWidgets(defaultWidgets);
  }, []);

  const isWidgetVisible = useCallback(
    (widgetId: string) => {
      const widget = widgets.find((w) => w.id === widgetId);
      return widget?.visible ?? true;
    },
    [widgets]
  );

  const resetOrder = useCallback(() => {
    setMainGridOrder(defaultMainGridOrder);
    setBottomGridOrder(defaultBottomGridOrder);
  }, []);

  return (
    <DashboardContext.Provider
      value={{
        timeFilter,
        customDateRange,
        setTimeFilter,
        widgets,
        toggleWidget,
        resetWidgets,
        isWidgetVisible,
        mainGridOrder,
        bottomGridOrder,
        setMainGridOrder,
        setBottomGridOrder,
        resetOrder,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
}
