"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RequestStatsCards } from "./request-stats-cards";
import { RequestList } from "./request-list";
import { RequestAnalytics } from "./request-analytics";
import { FileText, BarChart3, RotateCcw } from "lucide-react";
import { ImportExportDropdown } from "@/components/shared/import-export-dropdown";
import { ReturnsModule } from "@/components/returns/returns-module";

export function RequestModule() {
  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shrink-0">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Request Management</h1>
          <p className="text-muted-foreground">
            Manage and track all resource, asset, and service requests
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ImportExportDropdown />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="shrink-0">
        <RequestStatsCards />
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="requests" className="space-y-4">
        <TabsList className="shrink-0">
          <TabsTrigger value="requests" className="gap-2">
            <FileText className="h-4 w-4" />
            All Requests
          </TabsTrigger>
          <TabsTrigger value="returns" className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Returns
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-2">
            <BarChart3 className="h-4 w-4" />
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="data-[state=inactive]:hidden mt-4">
          <RequestList />
        </TabsContent>

        <TabsContent value="returns" className="data-[state=inactive]:hidden mt-4">
          <ReturnsModule />
        </TabsContent>

        <TabsContent value="analytics" className="data-[state=inactive]:hidden mt-4">
          <RequestAnalytics />
        </TabsContent>
      </Tabs>
    </div>
  );
}
