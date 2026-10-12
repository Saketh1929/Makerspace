"use client";

import { useState } from "react";
import {
  ShoppingCart,
  AlertTriangle,
  History,
  Building2,
  Plus,
  Search,
  Filter,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProcurementStatsCards } from "./procurement-stats-cards";
import { ProcurementRecommendations } from "./procurement-recommendations";
import { LowStockItemsSection } from "./low-stock-items";
import { PurchaseHistorySection } from "./purchase-history";
import { VendorAnalyticsSection } from "./vendor-analytics";
import { ImportExportDropdown } from "@/components/shared/import-export-dropdown";

export function ProcurementModule() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="flex min-h-0 flex-1 flex-col space-y-6 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Procurement</h1>
          <p className="text-sm text-muted-foreground">
            Manage orders, vendors, and procurement recommendations
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ImportExportDropdown />
          <Button size="sm">
            <Plus className="mr-2 h-4 w-4" />
            New Order
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <ProcurementStatsCards />

      {/* Search and Filter */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search orders, vendors, items..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button variant="outline" size="sm">
          <Filter className="mr-2 h-4 w-4" />
          Filter
        </Button>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="recommendations" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
          <TabsTrigger value="recommendations" className="gap-2">
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Recommendations</span>
          </TabsTrigger>
          <TabsTrigger value="low-stock" className="gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span className="hidden sm:inline">Low Stock</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">Purchase History</span>
          </TabsTrigger>
          <TabsTrigger value="vendors" className="gap-2">
            <Building2 className="h-4 w-4" />
            <span className="hidden sm:inline">Vendor Analytics</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations" className="mt-0">
          <ProcurementRecommendations />
        </TabsContent>

        <TabsContent value="low-stock" className="mt-0">
          <LowStockItemsSection />
        </TabsContent>

        <TabsContent value="history" className="mt-0">
          <PurchaseHistorySection />
        </TabsContent>

        <TabsContent value="vendors" className="mt-0">
          <VendorAnalyticsSection />
        </TabsContent>
      </Tabs>
    </div>
  );
}
