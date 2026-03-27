import { Router, type IRouter } from "express";
import multer from "multer";
import { db, businessRecordsTable, uploadRecordsTable, enterprisesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { parse } from "csv-parse/sync";

const router: IRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function parseNumeric(val: unknown): string {
  const n = Number(val);
  return isNaN(n) ? "0" : String(n);
}

router.post("/upload", requireAuth, upload.single("file"), async (req: AuthRequest, res): Promise<void> => {
  const file = (req as any).file;
  if (!file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  const uploadType = req.body.type || "combined";
  const enterpriseId = req.enterpriseId!;
  const userId = req.user!.userId;
  const filename = file.originalname;
  const ext = filename.toLowerCase().split(".").pop();

  let rows: Record<string, unknown>[] = [];

  try {
    if (ext === "csv") {
      rows = parse(file.buffer.toString("utf-8"), {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } else if (ext === "xlsx" || ext === "xls") {
      const XLSX = await import("xlsx");
      const workbook = XLSX.read(file.buffer, { type: "buffer" });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      rows = XLSX.utils.sheet_to_json(sheet) as Record<string, unknown>[];
    } else {
      res.status(400).json({ error: "Only CSV and Excel files are supported" });
      return;
    }
  } catch (err) {
    res.status(400).json({ error: "Failed to parse file", message: String(err) });
    return;
  }

  if (rows.length === 0) {
    res.status(400).json({ error: "No data rows found in file" });
    return;
  }

  const errors: string[] = [];
  const validRows: typeof businessRecordsTable.$inferInsert[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const date = String(row.date || row.Date || row.DATE || "");
    if (!date || !/^\d{4}-\d{2}-\d{2}/.test(date)) {
      errors.push(`Row ${i + 1}: Invalid or missing date (expected YYYY-MM-DD)`);
      continue;
    }

    const sales = parseNumeric(row.sales || row.Sales || row.SALES);
    const cost = parseNumeric(row.cost || row.Cost || row.COST);
    const revenue = parseNumeric(row.revenue || row.Revenue || row.REVENUE);
    const profit = parseNumeric(row.profit || row.Profit || row.PROFIT);
    const demand = parseNumeric(row.demand || row.Demand || row.DEMAND);

    validRows.push({
      enterpriseId,
      date: date.substring(0, 10),
      sales,
      cost,
      revenue,
      profit,
      demand,
      marketingBudget: parseNumeric(row.marketingBudget || row.marketing_budget || row.MarketingBudget || 0),
      productionCapacity: parseNumeric(row.productionCapacity || row.production_capacity || row.ProductionCapacity || 0),
      resourceAllocation: parseNumeric(row.resourceAllocation || row.resource_allocation || row.ResourceAllocation || 0),
      category: String(row.category || row.Category || row.CATEGORY || "uploaded"),
      locationId: null,
      shopId: null,
    });
  }

  let recordsInserted = 0;
  if (validRows.length > 0) {
    const inserted = await db.insert(businessRecordsTable).values(validRows).returning();
    recordsInserted = inserted.length;
  }

  await db.insert(uploadRecordsTable).values({
    enterpriseId,
    userId,
    filename,
    uploadType,
    recordsInserted,
    status: errors.length > 0 && recordsInserted === 0 ? "failed" : "success",
  });

  res.json({
    message: `Successfully imported ${recordsInserted} records`,
    recordsInserted,
    preview: rows.slice(0, 5),
    errors: errors.slice(0, 10),
  });
});

router.get("/upload/history", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const enterpriseId = req.enterpriseId!;
  const history = await db.select().from(uploadRecordsTable)
    .where(eq(uploadRecordsTable.enterpriseId, enterpriseId))
    .orderBy(uploadRecordsTable.uploadedAt);
  res.json(history.map(h => ({
    id: h.id,
    filename: h.filename,
    uploadType: h.uploadType,
    recordsInserted: h.recordsInserted,
    status: h.status,
    uploadedAt: h.uploadedAt,
  })));
});

export default router;
