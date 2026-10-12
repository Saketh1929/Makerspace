import { utils, write, read } from "xlsx";
import { InventoryItem } from "@/components/inventory/inventory-types";

// Types
export interface ValidationError {
  row: number;
  field: string;
  message: string;
  value: string;
}

export interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: ValidationError[];
}

export interface ParseResult {
  data: any[];
  errors: ValidationError[];
}


/**
 * Exports the provided items to an Excel (.xlsx) file.
 */
export function exportAssetsToExcel(items: InventoryItem[]) {
  const wb = utils.book_new();
  const data = mapItemsToExportFormat(items);
  const ws = utils.json_to_sheet(data);
  utils.book_append_sheet(wb, ws, "Assets");
  const wbout = write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Inventory_Assets_Export.xlsx";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports the provided items to a CSV file.
 */
export function exportAssetsToCSV(items: InventoryItem[]) {
  const wb = utils.book_new();
  const data = mapItemsToExportFormat(items);
  const ws = utils.json_to_sheet(data);
  const csv = utils.sheet_to_csv(ws);
  
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Inventory_Assets_Export.csv";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Maps items to the required export format.
 */
function mapItemsToExportFormat(items: InventoryItem[]) {
  return items.map((item) => {
    const asset = item.type === "asset" ? item : null;
    return {
      "Item Name": item.name,
      "Asset ID": item.id,
      "Serial Number": asset?.serialNumber || "",
      "QR Code": asset?.qrCode || "",
      "Type": item.type,
      "Location": item.location,
      "Status": mapStatusToLabel(item.status),
      "Purchase Date": asset?.purchaseDate || "",
      "Warranty Expiry": asset?.warranty || "",
      "Created At": item.createdAt || "",
      "Updated At": item.updatedAt || "",
    };
  });
}

function mapStatusToLabel(status: string): string {
  const map: Record<string, string> = {
    available: "Available",
    "in-use": "Assigned",
    assigned: "Assigned",
    maintenance: "Maintenance",
    damaged: "Damaged",
    archived: "Archived",
  };
  return map[status.toLowerCase()] || "Available";
}

/**
 * Parses an uploaded Excel or CSV file into a JSON array.
 * We extract from the first sheet (assumes the "Assets" sheet).
 */
export async function parseImportFile(file: File): Promise<ParseResult> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const data = new Uint8Array(e.target?.result as ArrayBuffer);
      try {
        const wb = read(data, { type: "array" });
        const firstSheetName = wb.SheetNames[0];
        const ws = wb.Sheets[firstSheetName];
        // Parse rows as an array of objects
        const rawRows = utils.sheet_to_json(ws);
        resolve({ data: rawRows, errors: [] });
      } catch (err) {
        resolve({
          data: [],
          errors: [{ row: 0, field: "file", message: "Failed to parse file. Ensure it is a valid .xlsx or .csv", value: "" }],
        });
      }
    };
    reader.onerror = () => {
      resolve({
        data: [],
        errors: [{ row: 0, field: "file", message: "Failed to read file.", value: "" }],
      });
    };
    reader.readAsArrayBuffer(file);
  });
}
