"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useDashboard } from "./dashboard-context";
import { TimeFilter } from "./time-filter";
import { DashboardCustomizer } from "./dashboard-customizer";
import { SortableWidget } from "./sortable-widget";
import { StatsCards } from "./stats-cards";
import { AlertsSection } from "./alerts-section";
import { QuickActions } from "./quick-actions";
import { ProjectsOverview } from "./projects-overview";
import { RecentActivity } from "./recent-activity";
import { UpcomingEvents } from "./upcoming-events";
import { SystemActivityFeed } from "@/components/activity/system-activity-feed";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

// Map widget IDs to their components
const widgetComponents: Record<string, React.ComponentType> = {
  alerts: AlertsSection,
  "quick-actions": QuickActions,
  projects: ProjectsOverview,
  activity: RecentActivity,
  "system-activity": SystemActivityFeed,
  events: UpcomingEvents,
};

// Grid column spans for main grid widgets
const mainGridSpans: Record<string, string> = {
  alerts: "lg:col-span-2",
  "quick-actions": "lg:col-span-1",
};

export function DashboardContent() {
  const {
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
  } = useDashboard();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent, gridType: "main" | "bottom") => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      if (gridType === "main") {
        const oldIndex = mainGridOrder.indexOf(active.id as string);
        const newIndex = mainGridOrder.indexOf(over.id as string);
        setMainGridOrder(arrayMove(mainGridOrder, oldIndex, newIndex));
      } else {
        const oldIndex = bottomGridOrder.indexOf(active.id as string);
        const newIndex = bottomGridOrder.indexOf(over.id as string);
        setBottomGridOrder(arrayMove(bottomGridOrder, oldIndex, newIndex));
      }
    }
  };

  const handleResetAll = () => {
    resetWidgets();
    resetOrder();
  };

  // Filter visible widgets for each grid
  const visibleMainWidgets = mainGridOrder.filter((id) => isWidgetVisible(id));
  const visibleBottomWidgets = bottomGridOrder.filter((id) => isWidgetVisible(id));

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
      {/* Page Title with Controls */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back! Here&apos;s what&apos;s happening in your makerspace today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <TimeFilter
            value={timeFilter}
            customRange={customDateRange}
            onChange={setTimeFilter}
          />
          <DashboardCustomizer
            widgets={widgets}
            onToggleWidget={toggleWidget}
            onResetToDefault={handleResetAll}
          />
        </div>
      </div>

      {/* Stats Cards */}
      {isWidgetVisible("stats") && (
        <div className="mb-6">
          <StatsCards />
        </div>
      )}

      <div className="pr-1 pb-6">
        {/* Main Grid - Draggable */}
        {visibleMainWidgets.length > 0 && (
          <DndContext
            id="main-grid-dnd"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={(e) => handleDragEnd(e, "main")}
          >
            <SortableContext
              items={visibleMainWidgets}
              strategy={horizontalListSortingStrategy}
            >
              <div className="grid gap-6 lg:auto-rows-[520px] lg:grid-cols-3">
                {visibleMainWidgets.map((widgetId) => {
                  const Component = widgetComponents[widgetId];
                  if (!Component) return null;
                  return (
                    <SortableWidget
                      key={widgetId}
                      id={widgetId}
                      className={cn(mainGridSpans[widgetId])}
                    >
                      <Component />
                    </SortableWidget>
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Bottom Grid - Draggable */}
        {visibleBottomWidgets.length > 0 && (
          <DndContext
            id="bottom-grid-dnd"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={(e) => handleDragEnd(e, "bottom")}
          >
            <SortableContext
              items={visibleBottomWidgets}
              strategy={horizontalListSortingStrategy}
            >
              <div className="mt-6 grid gap-6 lg:auto-rows-[440px] lg:grid-cols-3">
                {visibleBottomWidgets.map((widgetId) => {
                  const Component = widgetComponents[widgetId];
                  if (!Component) return null;
                  return (
                    <SortableWidget key={widgetId} id={widgetId}>
                      <Component />
                    </SortableWidget>
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
}
