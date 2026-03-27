import { Router, type IRouter } from "express";
import { db, reportsTable, usersTable, businessRecordsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.get("/reports", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const enterpriseId = req.enterpriseId!;
  const rows = await db
    .select({
      id: reportsTable.id,
      type: reportsTable.type,
      title: reportsTable.title,
      generatedBy: reportsTable.generatedBy,
      generatedByName: usersTable.name,
      jsonData: reportsTable.jsonData,
      createdAt: reportsTable.createdAt,
    })
    .from(reportsTable)
    .leftJoin(usersTable, eq(reportsTable.generatedBy, usersTable.id))
    .where(eq(reportsTable.enterpriseId, enterpriseId))
    .orderBy(desc(reportsTable.createdAt));

  res.json(rows);
});

router.post("/reports", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { type, title, startDate, endDate, locationId } = req.body;
  const enterpriseId = req.enterpriseId!;
  const userId = req.user!.userId;

  if (!type || !title) {
    res.status(400).json({ error: "type and title are required" });
    return;
  }

  // Generate report data
  const [kpiRow] = await db.select({
    totalRevenue: sql<number>`COALESCE(SUM(CAST(${businessRecordsTable.revenue} AS DECIMAL)), 0)`,
    totalSales: sql<number>`COALESCE(SUM(CAST(${businessRecordsTable.sales} AS DECIMAL)), 0)`,
    totalProfit: sql<number>`COALESCE(SUM(CAST(${businessRecordsTable.profit} AS DECIMAL)), 0)`,
    totalCost: sql<number>`COALESCE(SUM(CAST(${businessRecordsTable.cost} AS DECIMAL)), 0)`,
    avgDemand: sql<number>`COALESCE(AVG(CAST(${businessRecordsTable.demand} AS DECIMAL)), 0)`,
  }).from(businessRecordsTable).where(eq(businessRecordsTable.enterpriseId, enterpriseId));

  const jsonData = {
    kpi: {
      totalRevenue: Number(kpiRow.totalRevenue),
      totalSales: Number(kpiRow.totalSales),
      totalProfit: Number(kpiRow.totalProfit),
      totalCost: Number(kpiRow.totalCost),
      avgDemand: Number(kpiRow.avgDemand),
    },
    period: { startDate, endDate },
    locationId,
    generatedAt: new Date().toISOString(),
    type,
  };

  const [report] = await db.insert(reportsTable).values({
    enterpriseId,
    type,
    title,
    generatedBy: userId,
    jsonData,
  }).returning();

  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, userId));

  res.status(201).json({
    ...report,
    generatedByName: user?.name || "Unknown",
  });
});

export default router;
