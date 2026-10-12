"use client";

import {
  Lightbulb,
  AlertCircle,
  TrendingUp,
  Calendar,
  Wrench,
  ArrowRight,
  ShoppingCart,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { safeLookup } from "@/lib/status-utils";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import type { OrderPriority } from "./procurement-types";

const recommendations: any[] = [];

const priorityConfig: Record<OrderPriority, { label: string; className: string }> = {
  urgent: { label: "Urgent", className: "bg-destructive/10 text-destructive border-destructive/20" },
  high: { label: "High", className: "bg-warning/10 text-warning border-warning/20" },
  medium: { label: "Medium", className: "bg-primary/10 text-primary border-primary/20" },
  low: { label: "Low", className: "bg-muted text-muted-foreground border-border" },
};

const reasonIcons = {
  "usage-pattern": TrendingUp,
  "low-stock": AlertCircle,
  "scheduled-maintenance": Wrench,
  "upcoming-event": Calendar,
};

export function ProcurementRecommendations() {
  return (
    <div className="space-y-6">
      {recommendations.length === 0 ? (
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
          <CardContent className="flex items-center gap-4 py-5 px-6">
            <div className="rounded-full bg-primary/10 p-3">
              <Lightbulb className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">Smart Recommendations</h3>
              <p className="text-sm text-muted-foreground">
                AI-powered suggestions based on usage patterns, stock levels, and upcoming events.
              </p>
              <p className="text-xs text-muted-foreground/80 mt-1">
                No recommendations available. System will generate recommendations as activity resumes.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Header Card */}
          <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-transparent">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="rounded-full bg-primary/10 p-3">
                <Lightbulb className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">Smart Recommendations</h3>
                <p className="text-sm text-muted-foreground">
                  AI-powered suggestions based on usage patterns, stock levels, and upcoming events
                </p>
              </div>
              <Badge variant="secondary" className="hidden sm:flex">
                {recommendations.length} suggestions
              </Badge>
            </CardContent>
          </Card>

          {/* Recommendations Grid */}
          <div className="p-1">
            <ScrollableModuleContainer size="hybrid" mobileNatural={true}>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 pr-1 pb-1">
                {recommendations.map((rec) => {
                  const ReasonIcon = safeLookup(reasonIcons as Record<string, any>, rec.basedOn, Lightbulb);
                  const priority = safeLookup(priorityConfig, rec.priority, {
                    label: rec.priority ?? "Unknown",
                    className: "bg-muted text-muted-foreground",
                  });

                  return (
                    <Card
                      key={rec.id}
                      className="group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5"
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <div className="rounded-lg bg-muted p-2">
                              <ReasonIcon className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <Badge variant="outline" className={cn("text-xs", priority.className)}>
                              {priority.label}
                            </Badge>
                          </div>
                        </div>
                        <CardTitle className="mt-3 line-clamp-1 text-base font-semibold">
                          {rec.itemName}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground line-clamp-2">{rec.reason}</p>

                        <div className="space-y-2 rounded-lg bg-muted/50 p-3">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Vendor</span>
                            <span className="font-medium text-foreground">{rec.suggestedVendor}</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Quantity</span>
                            <span className="font-medium text-foreground">{rec.suggestedQuantity} units</span>
                          </div>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Est. Cost</span>
                            <span className="font-semibold text-primary">${rec.estimatedCost.toFixed(2)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button size="sm" className="flex-1 gap-2">
                            <ShoppingCart className="h-4 w-4" />
                            Create Order
                          </Button>
                          <Button size="sm" variant="ghost">
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </ScrollableModuleContainer>
          </div>
        </>
      )}
    </div>
  );
}
