import { Router, type IRouter } from "express";
import { db, businessRecordsTable, locationsTable, shopsTable } from "@workspace/db";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.get("/records", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { startDate, endDate, locationId, shopId, category, page = "1", pageSize = "20" } = req.query as Record<string, string>;
  
  const pageNum = parseInt(page, 10);
  const pageSizeNum = parseInt(pageSize, 10);
  const offset = (pageNum - 1) * pageSizeNum;

  const conditions = [];
  if (req.enterpriseId) conditions.push(eq(businessRecordsTable.enterpriseId, req.enterpriseId));
  if (startDate) conditions.push(gte(businessRecordsTable.date, startDate));
  if (endDate) conditions.push(lte(businessRecordsTable.date, endDate));
  if (locationId) conditions.push(eq(businessRecordsTable.locationId, parseInt(locationId)));
  if (shopId) conditions.push(eq(businessRecordsTable.shopId, parseInt(shopId)));
  if (category) conditions.push(eq(businessRecordsTable.category, category));

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countResult] = await db.select({ count: sql<number>`count(*)` }).from(businessRecordsTable).where(whereClause);
  const total = Number(countResult.count);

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
    .where(whereClause)
    .orderBy(desc(businessRecordsTable.date))
    .limit(pageSizeNum)
    .offset(offset);

  const records = rows.map(r => ({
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

  res.json({
    records,
    total,
    page: pageNum,
    pageSize: pageSizeNum,
    totalPages: Math.ceil(total / pageSizeNum),
  });
});

router.post("/records", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { date, sales, cost, revenue, profit, demand, marketingBudget = 0, productionCapacity = 0, resourceAllocation = 0, category = "general", locationId, shopId } = req.body;

  if (!date || sales == null || cost == null || revenue == null || profit == null || demand == null) {
    res.status(400).json({ error: "date, sales, cost, revenue, profit, demand are required" });
    return;
  }

  const enterpriseId = req.enterpriseId!;
  const [record] = await db.insert(businessRecordsTable).values({
    enterpriseId,
    locationId: locationId || null,
    shopId: shopId || null,
    date,
    sales: String(sales),
    cost: String(cost),
    revenue: String(revenue),
    profit: String(profit),
    demand: String(demand),
    marketingBudget: String(marketingBudget),
    productionCapacity: String(productionCapacity),
    resourceAllocation: String(resourceAllocation),
    category,
  }).returning();

  res.status(201).json({
    ...record,
    sales: Number(record.sales),
    cost: Number(record.cost),
    revenue: Number(record.revenue),
    profit: Number(record.profit),
    demand: Number(record.demand),
    marketingBudget: Number(record.marketingBudget),
    productionCapacity: Number(record.productionCapacity),
    resourceAllocation: Number(record.resourceAllocation),
  });
});

export default router;
