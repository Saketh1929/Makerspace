"use client";

import { useState, useRef } from "react";
import {
  Download,
  Upload,
  FileSpreadsheet,
  FileText,
  FileDown,
  CheckCircle,
  AlertCircle,
  Undo2,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ScrollableModuleContainer } from "@/components/shared/scrollable-module-container";

interface ValidationError {
  row: number;
  field: string;
  message: string;
  value: string;
}

interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: ValidationError[];
}

interface ImportExportDropdownProps {
  onExportPDF?: () => void;
  onExportExcel?: () => void;
  onExportCSV?: () => void;
  showDownloadTemplate?: boolean;
  onImport?: (file: File, type: "excel" | "csv") => Promise<ImportResult>;
  onUndoImport?: () => void;
  canUndo?: boolean;
  className?: string;
}

export function ImportExportDropdown({
  onExportPDF,
  onExportExcel,
  onExportCSV,
  showDownloadTemplate = true,
  onImport,
  onUndoImport,
  canUndo = false,
  className,
}: ImportExportDropdownProps) {
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [importType, setImportType] = useState<"excel" | "csv">("csv");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setImportResult(null);
      // Simulate validation
      setIsValidating(true);
      setTimeout(() => {
        setIsValidating(false);
      }, 1000);
    }
  };

  const handleImport = async () => {
    if (!selectedFile || !onImport) return;

    setIsImporting(true);
    setImportProgress(0);

    // Simulate progress
    const interval = setInterval(() => {
      setImportProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return prev;
        }
        return prev + 10;
      });
    }, 200);

    try {
      const result = await onImport(selectedFile, importType);
      setImportResult(result);
      setImportProgress(100);
    } catch {
      setImportResult({
        total: 0,
        success: 0,
        failed: 0,
        errors: [{ row: 0, field: "file", message: "Failed to import file", value: "" }],
      });
    } finally {
      clearInterval(interval);
      setIsImporting(false);
    }
  };

  const handleOpenImportDialog = (type: "excel" | "csv") => {
    setImportType(type);
    setSelectedFile(null);
    setImportResult(null);
    setImportProgress(0);
    setIsImportDialogOpen(true);
  };

  const resetDialog = () => {
    setSelectedFile(null);
    setImportResult(null);
    setImportProgress(0);
    setIsImportDialogOpen(false);
  };

  // Mock handlers for demo
  const handleExportPDF = () => {
    onExportPDF?.();
  };

  const handleExportExcel = () => {
    onExportExcel?.();
  };

  const handleExportCSV = () => {
    onExportCSV?.();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className={cn("gap-2", className)}>
            <Download className="h-4 w-4" />
            Import / Export
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          {/* Import Section */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Upload className="mr-2 h-4 w-4" />
              Import
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent>
              {showDownloadTemplate && (
                <>
                  <DropdownMenuItem onSelect={() => { window.location.href = "/templates/Assets_Template.xlsx"; }}>
                    <Download className="mr-2 h-4 w-4 text-muted-foreground" />
                    Download Template
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onSelect={() => handleOpenImportDialog("excel")}>
                <FileSpreadsheet className="mr-2 h-4 w-4 text-success" />
                Import from Excel (.xlsx)
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => handleOpenImportDialog("csv")}>
                <FileText className="mr-2 h-4 w-4 text-primary" />
                Import from CSV (.csv)
              </DropdownMenuItem>
            </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          <DropdownMenuSeparator />

          {/* Export Section */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <FileDown className="mr-2 h-4 w-4" />
              Export
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent>
                <DropdownMenuItem onSelect={handleExportPDF}>
                  <FileText className="mr-2 h-4 w-4 text-destructive" />
                  Export as PDF
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={handleExportExcel}>
                  <FileSpreadsheet className="mr-2 h-4 w-4 text-success" />
                  Export as Excel (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={handleExportCSV}>
                  <FileText className="mr-2 h-4 w-4 text-primary" />
                  Export as CSV
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          {/* Undo Import */}
          {canUndo && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onUndoImport} className="text-warning">
                <Undo2 className="mr-2 h-4 w-4" />
                Undo Last Import
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Import Dialog */}
      <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              Import from {importType === "excel" ? "Excel" : "CSV"}
            </DialogTitle>
            <DialogDescription>
              Upload a {importType === "excel" ? ".xlsx" : ".csv"} file to import data. The file
              will be validated before import.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* File Upload Area */}
            {!importResult && (
              <div
                className={cn(
                  "border-2 border-dashed rounded-lg p-6 text-center transition-colors",
                  selectedFile
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                <input
                  type="file"
                  accept={importType === "excel" ? ".xlsx,.xls" : ".csv"}
                  onChange={handleFileSelect}
                  className="sr-only"
                  ref={fileInputRef}
                  id="file-upload"
                />
                <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer">
                  {selectedFile ? (
                    <div className="space-y-2">
                      <FileSpreadsheet className="h-10 w-10 mx-auto text-primary" />
                      <p className="font-medium">{selectedFile.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(selectedFile.size / 1024).toFixed(2)} KB
                      </p>
                      {isValidating && (
                        <div className="flex items-center justify-center gap-2 text-primary">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span className="text-sm">Validating file...</span>
                        </div>
                      )}
                      {!isValidating && (
                        <Badge variant="outline" className="bg-success/10 text-success border-success/20">
                          <CheckCircle className="mr-1 h-3 w-3" />
                          File validated
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-10 w-10 mx-auto text-muted-foreground" />
                      <p className="font-medium">Click to upload or drag and drop</p>
                      <p className="text-sm text-muted-foreground">
                        {importType === "excel" ? ".xlsx or .xls files" : ".csv files only"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Import Progress */}
            {isImporting && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Importing data...</span>
                  <span>{importProgress}%</span>
                </div>
                <Progress value={importProgress} />
              </div>
            )}

            {/* Import Result */}
            {importResult && (
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 rounded-lg bg-muted/50">
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Total Rows</p>
                    <p className="text-2xl font-bold">{importResult.total}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Imported</p>
                    <p className="text-2xl font-bold text-success">{importResult.success}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-muted-foreground">Failed</p>
                    <p className="text-2xl font-bold text-destructive">{importResult.failed}</p>
                  </div>
                </div>

                {/* Validation Errors */}
                {importResult.errors.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-destructive">
                      <AlertCircle className="h-4 w-4" />
                      <span className="text-sm font-medium">Validation Errors</span>
                    </div>
                    <ScrollableModuleContainer size="small" mobileNatural={false} className="h-32 rounded-lg border border-border">
                      <div className="p-3 space-y-2">
                        {importResult.errors.map((error, index) => (
                          <div
                            key={index}
                            className="flex items-start gap-2 text-sm p-2 rounded bg-destructive/5"
                          >
                            <X className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                            <div>
                              <span className="font-medium">Row {error.row}:</span>{" "}
                              <span className="text-muted-foreground">
                                {error.field} - {error.message}
                              </span>
                              {error.value && (
                                <span className="text-xs text-muted-foreground block">
                                  Value: &quot;{error.value}&quot;
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollableModuleContainer>
                  </div>
                )}

                {importResult.success > 0 && importResult.failed === 0 && (
                  <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 text-success">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">Import completed successfully!</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={resetDialog}>
              {importResult ? "Close" : "Cancel"}
            </Button>
            {!importResult && (
              <Button
                onClick={handleImport}
                disabled={!selectedFile || isImporting || isValidating}
              >
                {isImporting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Importing...
                  </>
                ) : (
                  "Import Data"
                )}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
