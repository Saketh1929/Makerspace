"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Search, Filter, LayoutGrid, List, Plus, Archive, Trash2, MoreHorizontal, FileDown, Upload, RefreshCw, MapPin, X } from "lucide-react";
import { ImportExportDropdown } from "@/components/shared/import-export-dropdown";
import { OFFICIAL_LOCATIONS } from "@/lib/locations";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { InventoryItem, TabType, ViewMode, InventoryStatus } from "./inventory-types";
import { safeLabel } from "@/lib/status-utils";
import { AddItemModal } from "./add-item-modal";
import { InventoryCard } from "./inventory-card";
import { useAppData } from "@/lib/app-data-context";
import { EditItemModal } from "./modals/edit-item-modal";
import { toast } from "sonner";
import { exportAssetsToExcel, exportAssetsToCSV, parseImportFile, ImportResult } from "@/lib/import-export";

const statusColors: Record<InventoryStatus, string> = {
  available: "bg-success/10 text-success border-success/20",
  "in-use": "bg-primary/10 text-primary border-primary/20",
  maintenance: "bg-warning/10 text-warning border-warning/20",
  damaged: "bg-destructive/10 text-destructive border-destructive/20",
  archived: "bg-muted text-muted-foreground border-muted",
};

export function InventoryModule() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    inventory: items,
    addInventoryItem,
    updateInventoryItem,
    removeInventoryItem,
  } = useAppData();
  const [activeTab, setActiveTab] = useState<TabType>("assets");
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const handleEditClick = (item: InventoryItem) => {
    setEditingItem(item);
    setIsEditModalOpen(true);
  };

  const handleEditItem = async (id: string, updates: Partial<InventoryItem>) => {
    try {
      await updateInventoryItem(id, updates);
      toast.success("Inventory item updated successfully!");
    } catch (err: any) {
      console.error("Failed to edit inventory item:", err);
      toast.error(err.message || "Failed to update inventory item.");
    }
  };
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    type: "archive" | "delete";
    itemIds: string[];
  }>({ open: false, type: "archive", itemIds: [] });
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [locationDialogOpen, setLocationDialogOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<InventoryStatus>("available");
  const [bulkLocation, setBulkLocation] = useState<string>("");

  // Open add modal if action=add in URL
  useEffect(() => {
    if (searchParams.get("action") === "add") {
      setIsAddModalOpen(true);
      // Clear the query param after opening
      router.replace("/inventory");
    }
  }, [searchParams, router]);

  // Save view mode
  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
  };

  // Filter items based on active tab
  const getFilteredItems = () => {
    let filtered = items;

    // Filter by tab
    if (activeTab === "archive") {
      filtered = filtered.filter((item) => item.status === "archived");
    } else {
      filtered = filtered.filter((item) => {
        if (item.status === "archived") return false;
        if (activeTab === "assets") return item.type === "asset";
        if (activeTab === "consumables") return item.type === "consumable";
        if (activeTab === "tool-pool") return item.type === "tool-pool";
        return true;
      });
    }

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.id.toLowerCase().includes(query) ||
          item.location.toLowerCase().includes(query)
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((item) => item.status === statusFilter);
    }

    // Filter by location
    if (locationFilter !== "all") {
      filtered = filtered.filter((item) => item.location.includes(locationFilter));
    }

    return filtered;
  };

  const filteredItems = getFilteredItems();

  // Get unique locations for filter
  const locations = OFFICIAL_LOCATIONS;

  // Get unique full locations for bulk assignment
  const allLocations = OFFICIAL_LOCATIONS;

  // Selection handlers
  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedItems(filteredItems.map((item) => item.id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleSelectItem = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedItems([...selectedItems, id]);
    } else {
      setSelectedItems(selectedItems.filter((i) => i !== id));
    }
  };

  // Bulk actions
  const handleBulkArchive = () => {
    setConfirmDialog({ open: true, type: "archive", itemIds: selectedItems });
  };

  const handleBulkDelete = () => {
    setConfirmDialog({ open: true, type: "delete", itemIds: selectedItems });
  };

  const confirmAction = () => {
    if (confirmDialog.type === "archive") {
      confirmDialog.itemIds.forEach((id) => {
        updateInventoryItem(id, { status: "archived" });
      });
    } else {
      confirmDialog.itemIds.forEach((id) => {
        removeInventoryItem(id);
      });
    }
    setSelectedItems([]);
    setConfirmDialog({ open: false, type: "archive", itemIds: [] });
  };

  // Bulk: change status
  const handleBulkChangeStatus = () => {
    setBulkStatus("available");
    setStatusDialogOpen(true);
  };

  const confirmChangeStatus = () => {
    selectedItems.forEach((id) => {
      updateInventoryItem(id, { status: bulkStatus });
    });
    setSelectedItems([]);
    setStatusDialogOpen(false);
  };

  // Bulk: assign location
  const handleBulkAssignLocation = () => {
    setBulkLocation(allLocations[0] ?? "");
    setLocationDialogOpen(true);
  };

  const confirmAssignLocation = () => {
    if (!bulkLocation.trim()) return;
    selectedItems.forEach((id) => {
      updateInventoryItem(id, { location: bulkLocation.trim() });
    });
    setSelectedItems([]);
    setLocationDialogOpen(false);
  };

  // Bulk: export selected to CSV
  const confirmExport = () => {
    const selected = items.filter((item) => selectedItems.includes(item.id));
    const headers = ["ID", "Name", "Type", "Status", "Location"];
    const escape = (value: string) => `"${String(value).replace(/"/g, '""')}"`;
    const rows = selected.map((item) =>
      [item.id, item.name, item.type, item.status, item.location].map(escape).join(",")
    );
    const csv = [headers.map(escape).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `inventory-export-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportDialogOpen(false);
  };

  // Single item actions
  const handleArchiveItem = (id: string) => {
    setConfirmDialog({ open: true, type: "archive", itemIds: [id] });
  };

  const handleDeleteItem = (id: string) => {
    setConfirmDialog({ open: true, type: "delete", itemIds: [id] });
  };

  const handleRestoreItem = (id: string) => {
    updateInventoryItem(id, { status: "available" });
  };

  const handleAddItem = (newItem: InventoryItem) => {
    addInventoryItem(newItem);
  };

  // Get quantity display for different item types
  const getQuantityDisplay = (item: InventoryItem) => {
    if (item.type === "consumable") {
      return `${item.quantity} ${item.unit}`;
    }
    if (item.type === "tool-pool") {
      return `${item.availableQuantity}/${item.totalQuantity}`;
    }
    return "1";
  };

  const getTypeLabel = (type: string) => {
    if (type === "tool-pool") return "Tool Pool";
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Inventory Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage assets, consumables, and tool pools
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ImportExportDropdown
            showDownloadTemplate={true}
            onExportExcel={() => exportAssetsToExcel(filteredItems)}
            onExportCSV={() => exportAssetsToCSV(filteredItems)}
            onImport={async (file, type) => {
              const { data, errors } = await parseImportFile(file);
              
              if (errors.length > 0) {
                return { total: data.length, success: 0, failed: data.length, errors };
              }

              if (data.length === 0) {
                return { total: 0, success: 0, failed: 0, errors: [{ row: 0, field: "file", message: "File is empty", value: "" }] };
              }

              try {
                const res = await fetch("/api/inventory/batch", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(data),
                });
                const result = await res.json();
                
                if (!result.success) {
                  return {
                    total: data.length,
                    success: 0,
                    failed: data.length,
                    errors: result.errors || [{ row: 0, field: "server", message: result.error || "Unknown error", value: "" }]
                  };
                }

                // If success, trigger a refetch of inventory. 
                // Since this is client-side, window.location.reload() or triggering fetchData from context works.
                // But we don't have fetchData directly exposed here except through window reload, 
                // wait, let's see if we can just trigger a toast and let the user refresh, or window.location.reload()
                setTimeout(() => window.location.reload(), 1500);

                return {
                  total: data.length,
                  success: data.length,
                  failed: 0,
                  errors: [],
                };
              } catch (err: any) {
                return {
                  total: data.length,
                  success: 0,
                  failed: data.length,
                  errors: [{ row: 0, field: "network", message: err.message || "Failed to upload to server", value: "" }]
                };
              }
            }}
          />
          <Button onClick={() => setIsAddModalOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            Add Item
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TabType)} className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <div className="flex items-center justify-between gap-4">
          <TabsList>
            <TabsTrigger value="assets">Assets</TabsTrigger>
            <TabsTrigger value="consumables">Consumables</TabsTrigger>
            <TabsTrigger value="tool-pool">Tool Pool</TabsTrigger>
            <TabsTrigger value="archive">Archive</TabsTrigger>
          </TabsList>

          {/* View Toggle */}
          <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/50 p-1">
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "h-7 px-2",
                viewMode === "table" && "bg-background shadow-sm"
              )}
              onClick={() => handleViewModeChange("table")}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "h-7 px-2",
                viewMode === "card" && "bg-background shadow-sm"
              )}
              onClick={() => handleViewModeChange("card")}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex items-center gap-3 mt-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, ID, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="in-use">In Use</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
              <SelectItem value="damaged">Damaged</SelectItem>
            </SelectContent>
          </Select>

          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Location" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {locations.map((loc) => (
                <SelectItem key={loc} value={loc}>
                  {loc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Bulk Actions */}
        {selectedItems.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 mt-4 p-3 bg-muted/50 rounded-lg border border-border">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setSelectedItems([])}
                aria-label="Clear selection"
              >
                <X className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium">
                {selectedItems.length} item{selectedItems.length > 1 ? "s" : ""} selected
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              <Button variant="outline" size="sm" onClick={handleBulkChangeStatus} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                Change Status
              </Button>
              <Button variant="outline" size="sm" onClick={handleBulkAssignLocation} className="gap-2">
                <MapPin className="h-4 w-4" />
                Assign Location
              </Button>
              <Button variant="outline" size="sm" onClick={() => setExportDialogOpen(true)} className="gap-2">
                <FileDown className="h-4 w-4" />
                Export
              </Button>
              {activeTab !== "archive" && (
                <Button variant="outline" size="sm" onClick={handleBulkArchive} className="gap-2">
                  <Archive className="h-4 w-4" />
                  Archive
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleBulkDelete}
                className="gap-2 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </div>
          </div>
        )}

        {/* Content */}
        <TabsContent value={activeTab} className="flex-grow flex flex-col min-h-0 overflow-hidden mt-4">
          {viewMode === "table" ? (
            <ScrollableModuleContainer size="flex" mobileNatural={false} className="rounded-md border">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10 border-b">
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-12 bg-card">
                      <Checkbox
                        checked={
                          filteredItems.length > 0 &&
                          selectedItems.length === filteredItems.length
                        }
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead className="bg-card">ID</TableHead>
                    <TableHead className="bg-card">Item Name</TableHead>
                    <TableHead className="bg-card">Type</TableHead>
                    <TableHead className="bg-card">Quantity</TableHead>
                    <TableHead className="bg-card">Status</TableHead>
                    <TableHead className="bg-card">Location</TableHead>
                    <TableHead className="w-12 bg-card"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                        No resources available
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedItems.includes(item.id)}
                            onCheckedChange={(checked) =>
                              handleSelectItem(item.id, checked as boolean)
                            }
                          />
                        </TableCell>
                        <TableCell className="font-mono text-sm">{item.id}</TableCell>
                        <TableCell className="font-medium">
                          <Link
                            href={`/inventory/${item.id}`}
                            className="hover:text-primary hover:underline transition-colors"
                          >
                            {item.name}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="font-normal">
                            {getTypeLabel(item.type)}
                          </Badge>
                        </TableCell>
                        <TableCell>{getQuantityDisplay(item)}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn("capitalize", safeLabel(statusColors as Record<string, string>, item.status, "bg-muted text-muted-foreground"))}
                          >
                            {item.status.replace("-", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{item.location}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="More actions">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/inventory/${item.id}`}>View Details</Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEditClick(item)}>Edit</DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {item.status === "archived" ? (
                                <DropdownMenuItem onClick={() => handleRestoreItem(item.id)}>
                                  Restore
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem onClick={() => handleArchiveItem(item.id)}>
                                  Archive
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => handleDeleteItem(item.id)}
                              >
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </ScrollableModuleContainer>
          ) : (
            <ScrollableModuleContainer size="flex" mobileNatural={false} className="p-1">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredItems.length === 0 ? (
                  <div className="col-span-full flex items-center justify-center h-32 text-muted-foreground">
                    No resources available
                  </div>
                ) : (
                  filteredItems.map((item) => (
                    <InventoryCard
                      key={item.id}
                      item={item}
                      selected={selectedItems.includes(item.id)}
                      onSelect={(checked) => handleSelectItem(item.id, checked)}
                      onArchive={() => handleArchiveItem(item.id)}
                      onDelete={() => handleDeleteItem(item.id)}
                      onRestore={() => handleRestoreItem(item.id)}
                      onEdit={() => handleEditClick(item)}
                    />
                  ))
                )}
              </div>
            </ScrollableModuleContainer>
          )}
        </TabsContent>
      </Tabs>

      {/* Add Item Modal */}
      <AddItemModal
        open={isAddModalOpen}
        onOpenChange={setIsAddModalOpen}
        onAdd={handleAddItem}
        defaultType={activeTab === "archive" ? "asset" : activeTab === "tool-pool" ? "tool-pool" : activeTab === "consumables" ? "consumable" : "asset"}
      />

      {/* Edit Item Modal */}
      <EditItemModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        item={editingItem}
        onEdit={handleEditItem}
      />

      {/* Confirmation Dialog */}
      <AlertDialog
        open={confirmDialog.open}
        onOpenChange={(open) => setConfirmDialog({ ...confirmDialog, open })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmDialog.type === "archive" ? "Archive Items" : "Delete Items"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog.type === "archive"
                ? `Are you sure you want to archive ${confirmDialog.itemIds.length} item${confirmDialog.itemIds.length > 1 ? "s" : ""}? Archived items can be restored later.`
                : `Are you sure you want to permanently delete ${confirmDialog.itemIds.length} item${confirmDialog.itemIds.length > 1 ? "s" : ""}? This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmAction}
              className={confirmDialog.type === "delete" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
            >
              {confirmDialog.type === "archive" ? "Archive" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Change Status Dialog */}
      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Status</DialogTitle>
            <DialogDescription>
              Update the status for {selectedItems.length} selected item
              {selectedItems.length > 1 ? "s" : ""}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="bulk-status">New status</Label>
            <Select value={bulkStatus} onValueChange={(v) => setBulkStatus(v as InventoryStatus)}>
              <SelectTrigger id="bulk-status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="in-use">In Use</SelectItem>
                <SelectItem value="maintenance">Maintenance</SelectItem>
                <SelectItem value="damaged">Damaged</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmChangeStatus}>Apply Status</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Assign Location Dialog */}
      <Dialog open={locationDialogOpen} onOpenChange={setLocationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Location</DialogTitle>
            <DialogDescription>
              Move {selectedItems.length} selected item
              {selectedItems.length > 1 ? "s" : ""} to a new location.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="bulk-location-select">Choose existing location</Label>
              <Select value={bulkLocation} onValueChange={setBulkLocation}>
                <SelectTrigger id="bulk-location-select">
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {allLocations.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="bulk-location-input">Or enter a new location</Label>
              <Input
                id="bulk-location-input"
                placeholder="e.g. Room D - Station 1"
                value={bulkLocation}
                onChange={(e) => setBulkLocation(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLocationDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmAssignLocation} disabled={!bulkLocation.trim()}>
              Assign Location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Export Selected Confirmation */}
      <AlertDialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Export Selected Items</AlertDialogTitle>
            <AlertDialogDescription>
              Export {selectedItems.length} selected item
              {selectedItems.length > 1 ? "s" : ""} to a CSV file? The download will start immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmExport}>Export CSV</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
