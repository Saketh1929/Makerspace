import { NextResponse } from "next/server";
import { getClient, isDbAvailable } from "@/lib/db";
import { requireApiRole } from "@/lib/auth/api-auth";
import { OFFICIAL_LOCATIONS } from "@/lib/locations";

export async function POST(req: Request) {
  try {
    const auth = await requireApiRole(["admin", "super-admin"]);
    if (auth.response) return auth.response;

    const items = await req.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, error: "No items provided." }, { status: 400 });
    }

    if (!isDbAvailable()) {
      return NextResponse.json({ success: false, error: "Database not available" }, { status: 503 });
    }

    const client = await getClient();
    
    // Check if asset IDs already exist
    const assetIds = items.map(item => item["Asset ID*"]).filter(Boolean);
    const existingIdsRes = await client.query(
      `SELECT asset_id FROM inventory_items WHERE asset_id = ANY($1::text[])`,
      [assetIds]
    );
    const existingAssetIds = new Set(existingIdsRes.rows.map(r => r.asset_id));

    // Check QR codes (if provided)
    const qrCodes = items.map(item => item["QR Code"]).filter(Boolean);
    const existingQrRes = await client.query(
      `SELECT qr_code FROM inventory_items WHERE qr_code = ANY($1::text[])`,
      [qrCodes]
    );
    const existingQrCodes = new Set(existingQrRes.rows.map(r => r.qr_code));

    // Get all valid locations
    const validLocations = new Set(OFFICIAL_LOCATIONS);

    const validStatuses = new Set(["available", "assigned", "maintenance", "damaged", "archived"]);

    const errors: any[] = [];
    const localAssetIds = new Set();
    const localQrCodes = new Set();

    // Validate rows
    items.forEach((item, index) => {
      const row = index + 2; // Assuming row 1 is header
      const name = item["Item Name*"]?.trim();
      const assetId = item["Asset ID*"]?.trim();
      const qrCode = item["QR Code"]?.trim();
      const location = item["Location*"]?.trim();
      const statusRaw = item["Status"]?.trim().toLowerCase();
      
      const statusMap: Record<string, string> = {
        available: "available",
        assigned: "in-use",
        maintenance: "maintenance",
        damaged: "damaged",
        archived: "archived"
      };
      const dbStatus = statusMap[statusRaw] || statusRaw;

      if (!name) errors.push({ row, field: "Item Name*", message: "Item Name is required", value: name || "" });
      if (!assetId) {
        errors.push({ row, field: "Asset ID*", message: "Asset ID is required", value: assetId || "" });
      } else {
        if (existingAssetIds.has(assetId)) {
          errors.push({ row, field: "Asset ID*", message: "Asset ID already exists in database", value: assetId });
        }
        if (localAssetIds.has(assetId)) {
          errors.push({ row, field: "Asset ID*", message: "Duplicate Asset ID in file", value: assetId });
        }
        localAssetIds.add(assetId);
      }

      if (qrCode) {
        if (existingQrCodes.has(qrCode)) {
          errors.push({ row, field: "QR Code", message: "QR Code already exists in database", value: qrCode });
        }
        if (localQrCodes.has(qrCode)) {
          errors.push({ row, field: "QR Code", message: "Duplicate QR Code in file", value: qrCode });
        }
        localQrCodes.add(qrCode);
      }

      if (!location) {
        errors.push({ row, field: "Location*", message: "Location is required", value: location || "" });
      } else if (!validLocations.has(location)) {
        errors.push({ row, field: "Location*", message: "Location does not exist in database", value: location });
      }

      if (!dbStatus || !validStatuses.has(dbStatus === "in-use" ? "assigned" : dbStatus)) {
        errors.push({ row, field: "Status", message: "Status must be Available, Assigned, Maintenance, Damaged, or Archived", value: statusRaw || "" });
      }
    });

    if (errors.length > 0) {
      return NextResponse.json({ success: false, errors }, { status: 400 });
    }

    // All validation passed, insert transaction
    try {
      await client.query("BEGIN");
      
      const now = new Date().toISOString();

      for (const item of items) {
        const id = `AST-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const name = item["Item Name*"].trim();
        const assetId = item["Asset ID*"].trim();
        const serialNumber = item["Serial Number"]?.trim() || null;
        const qrCode = item["QR Code"]?.trim() || null;
        const location = item["Location*"].trim();
        const purchaseDate = item["Purchase Date"]?.trim() || null;
        const warrantyExpiry = item["Warranty Expiry"]?.trim() || null;
        
        const statusRaw = item["Status"]?.trim().toLowerCase();
        const statusMap: Record<string, string> = {
          available: "available",
          assigned: "in-use",
          maintenance: "maintenance",
          damaged: "damaged",
          archived: "archived"
        };
        const status = statusMap[statusRaw] || "available";

        await client.query(
          `INSERT INTO inventory_items (
            id, name, type, category, status, location, asset_id, qr_code, warranty, serial_number, purchase_date,
            total_quantity, available_quantity, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 1, $12, $13, $14)`,
          [
            id, name, "asset", "Equipment", status, location, assetId, qrCode, warrantyExpiry, serialNumber, purchaseDate,
            status === "available" ? 1 : 0, now, now
          ]
        );
      }

      await client.query("COMMIT");
      return NextResponse.json({ success: true, count: items.length });

    } catch (err: any) {
      await client.query("ROLLBACK");
      console.error("Batch insertion failed:", err);
      return NextResponse.json({ 
        success: false, 
        errors: [{ row: 0, field: "Database", message: "Transaction failed, rolled back.", value: err.message }] 
      }, { status: 500 });
    }
  } catch (error: any) {
    console.error("Error processing batch import:", error);
    return NextResponse.json({ success: false, error: "Failed to process import" }, { status: 500 });
  }
}
