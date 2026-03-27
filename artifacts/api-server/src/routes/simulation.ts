import { Router, type IRouter } from "express";
import { db, businessRecordsTable, simulationRunsTable, enterprisesTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

function computeRiskLevel(margin: number, demandChange: number): "low" | "medium" | "high" {
  if (margin < 0.05 || demandChange < -0.3) return "high";
  if (margin < 0.15 || demandChange < -0.1) return "medium";
  return "low";
}

function generateRecommendation(inputs: {
  basePrice: number;
  marketingBudget: number;
  productionCapacity: number;
  operatingCost: number;
  resourceAllocation: number;
}, projectedProfit: number, riskLevel: string): string {
  const recs = [];
  if (riskLevel === "high") recs.push("Consider reducing operational costs before executing this strategy.");
  if (inputs.marketingBudget < 50000) recs.push("Increasing marketing budget by 15-20% could boost demand significantly.");
  if (inputs.productionCapacity < 1000) recs.push("Expand production capacity to meet projected demand.");
  if (projectedProfit > 0) recs.push("This simulation projects positive profitability — strategy appears viable.");
  else recs.push("Strategy shows negative profit projection — reconsider pricing or cost structure.");
  return recs.join(" ");
}

router.post("/simulation/run", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { basePrice, marketingBudget, productionCapacity, operatingCost, resourceAllocation, locationId } = req.body;
  const enterpriseId = req.enterpriseId!;
  const userId = req.user!.userId;

  if (basePrice == null || marketingBudget == null || productionCapacity == null || operatingCost == null || resourceAllocation == null) {
    res.status(400).json({ error: "All simulation parameters are required" });
    return;
  }

  // Get baseline data
  const conditions = [eq(businessRecordsTable.enterpriseId, enterpriseId)];
  if (locationId) conditions.push(eq(businessRecordsTable.locationId, locationId));
  const [baseline] = await db.select({
    avgSales: sql<number>`COALESCE(AVG(CAST(${businessRecordsTable.sales} AS DECIMAL)), 100000)`,
    avgRevenue: sql<number>`COALESCE(AVG(CAST(${businessRecordsTable.revenue} AS DECIMAL)), 120000)`,
    avgProfit: sql<number>`COALESCE(AVG(CAST(${businessRecordsTable.profit} AS DECIMAL)), 20000)`,
  }).from(businessRecordsTable).where(and(...conditions));

  const baseSales = Number(baseline.avgSales) || 100000;
  const baseRevenue = Number(baseline.avgRevenue) || 120000;
  const baseProfit = Number(baseline.avgProfit) || 20000;

  // Simulation logic
  const marketingFactor = 1 + (marketingBudget - 50000) / 500000;
  const capacityFactor = Math.min(1.3, productionCapacity / 1000);
  const costFactor = 1 - (operatingCost - 30000) / 1000000;
  const priceFactor = 1 - (basePrice - 100) / 2000;

  const demandChange = (marketingFactor - 1) + (capacityFactor - 1) * 0.5;
  const projectedSales = Math.max(0, baseSales * marketingFactor * capacityFactor * priceFactor);
  const projectedRevenue = projectedSales * (basePrice / 100);
  const projectedProfit = projectedRevenue - operatingCost - (projectedSales * 0.3);

  const margin = projectedProfit / Math.max(1, projectedRevenue);
  const riskLevel = computeRiskLevel(margin, demandChange);
  const growth = ((projectedSales - baseSales) / baseSales) * 100;

  const aiRecommendation = generateRecommendation(
    { basePrice, marketingBudget, productionCapacity, operatingCost, resourceAllocation },
    projectedProfit,
    riskLevel,
  );

  const [run] = await db.insert(simulationRunsTable).values({
    enterpriseId,
    userId,
    basePrice: String(basePrice),
    marketingBudget: String(marketingBudget),
    productionCapacity: String(productionCapacity),
    operatingCost: String(operatingCost),
    resourceAllocation: String(resourceAllocation),
    projectedSales: String(Math.round(projectedSales)),
    projectedRevenue: String(Math.round(projectedRevenue)),
    projectedProfit: String(Math.round(projectedProfit)),
    riskLevel,
    aiRecommendation,
  }).returning();

  res.json({
    id: run.id,
    inputs: { basePrice, marketingBudget, productionCapacity, operatingCost, resourceAllocation, locationId },
    baseline: { sales: Math.round(baseSales), revenue: Math.round(baseRevenue), profit: Math.round(baseProfit) },
    projected: {
      sales: Math.round(projectedSales),
      revenue: Math.round(projectedRevenue),
      profit: Math.round(projectedProfit),
      growth: Math.round(growth * 10) / 10,
    },
    riskLevel,
    aiRecommendation,
    createdAt: run.createdAt,
  });
});

router.get("/simulation/history", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const enterpriseId = req.enterpriseId!;
  const runs = await db.select().from(simulationRunsTable)
    .where(eq(simulationRunsTable.enterpriseId, enterpriseId))
    .orderBy(desc(simulationRunsTable.createdAt))
    .limit(50);

  res.json(runs.map(r => ({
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
  })));
});

export default router;
