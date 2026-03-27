import { Router, type IRouter } from "express";
import { db, businessRecordsTable, reportsTable, simulationRunsTable, locationsTable, shopsTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte, desc, like, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.get("/search", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { q, type = "all", startDate, endDate, locationId, shopId, category, riskLevel } = req.query as Record<string, string>;
  const enterpriseId = req.enterpriseId!;

  let records: unknown[] = [];
  let reports: unknown[] = [];
  let simulations: unknown[] = [];

  if (type === "all" || type === "records") {
    const conditions = [eq(businessRecordsTable.enterpriseId, enterpriseId)];
    if (startDate) conditions.push(gte(businessRecordsTable.date, startDate));
    if (endDate) conditions.push(lte(businessRecordsTable.date, endDate));
    if (locationId) conditions.push(eq(businessRecordsTable.locationId, parseInt(locationId)));
    if (shopId) conditions.push(eq(businessRecordsTable.shopId, parseInt(shopId)));
    if (category) conditions.push(eq(businessRecordsTable.category, category));

    const rows = await db
      .select({
        id: businessRecordsTable.id,
        enterpriseId: businessRecordsTable.enterpriseId,
        locationId: businessRecordsTable.locationId,
        shopId: businessRecordsTable.shopId,
        date: businessRecordsTable.date,
        sales: businessRecordsTable.sales,
        cost: businessRecordsTable.cost,
        revenue: businessRecordsTable.revenue,
        profit: businessRecordsTable.profit,
        demand: businessRecordsTable.demand,
        marketingBudget: businessRecordsTable.marketingBudget,
        productionCapacity: businessRecordsTable.productionCapacity,
        resourceAllocation: businessRecordsTable.resourceAllocation,
        category: businessRecordsTable.category,
        createdAt: businessRecordsTable.createdAt,
        locationName: locationsTable.name,
        shopName: shopsTable.name,
      })
      .from(businessRecordsTable)
      .leftJoin(locationsTable, eq(businessRecordsTable.locationId, locationsTable.id))
      .leftJoin(shopsTable, eq(businessRecordsTable.shopId, shopsTable.id))
      .where(and(...conditions))
      .orderBy(desc(businessRecordsTable.date))
      .limit(100);

    records = rows.map(r => ({
      ...r,
      sales: Number(r.sales),
      cost: Number(r.cost),
      revenue: Number(r.revenue),
      profit: Number(r.profit),
      demand: Number(r.demand),
      marketingBudget: Number(r.marketingBudget),
      productionCapacity: Number(r.productionCapacity),
      resourceAllocation: Number(r.resourceAllocation),
    }));
  }

  if (type === "all" || type === "reports") {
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
      .orderBy(desc(reportsTable.createdAt))
      .limit(50);

    reports = q
      ? rows.filter(r => r.title.toLowerCase().includes(q.toLowerCase()))
      : rows;
  }

  if (type === "all" || type === "simulations") {
    const conditions = [eq(simulationRunsTable.enterpriseId, enterpriseId)];
    if (riskLevel) conditions.push(eq(simulationRunsTable.riskLevel, riskLevel));

    const rows = await db.select().from(simulationRunsTable)
      .where(and(...conditions))
      .orderBy(desc(simulationRunsTable.createdAt))
      .limit(50);

    simulations = rows.map(r => ({
      id: r.id,
      basePrice: Number(r.basePrice),
      marketingBudget: Number(r.marketingBudget),
      productionCapacity: Number(r.productionCapacity),
      operatingCost: Number(r.operatingCost),
      resourceAllocation: Number(r.resourceAllocation),
      projectedSales: Number(r.projectedSales),
      projectedRevenue: Number(r.projectedRevenue),
      projectedProfit: Number(r.projectedProfit),
      riskLevel: r.riskLevel,
      aiRecommendation: r.aiRecommendation,
      createdAt: r.createdAt,
    }));
  }

  const total = records.length + reports.length + simulations.length;
  res.json({ records, reports, simulations, total });
});

export default router;
