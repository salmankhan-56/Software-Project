import { Router, type IRouter } from "express";
import { db, marketImpactRunsTable, businessRecordsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.post("/market/impact", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { competitorPriceChange, marketDemandChange, ourPriceResponse = 0, locationId } = req.body;
  const enterpriseId = req.enterpriseId!;
  const userId = req.user!.userId;

  if (competitorPriceChange == null || marketDemandChange == null) {
    res.status(400).json({ error: "competitorPriceChange and marketDemandChange are required" });
    return;
  }

  // Market impact simulation logic
  const cpChange = Number(competitorPriceChange) / 100;
  const mdChange = Number(marketDemandChange) / 100;
  const ourPriceAdj = Number(ourPriceResponse) / 100;

  // If competitor cuts price, we likely lose market share
  // If market demand grows, we benefit
  const demandTransferFactor = -cpChange * 0.6; // Losing share to competitor
  const marketGrowthFactor = mdChange * 0.8; // We capture some market growth
  const priceResponseFactor = ourPriceAdj * 0.4; // Our price response effect

  const estimatedSalesImpact = (demandTransferFactor + marketGrowthFactor + priceResponseFactor) * 100;
  const estimatedRevenueImpact = estimatedSalesImpact + ourPriceAdj * 100;
  const estimatedProfitImpact = estimatedRevenueImpact - (Math.abs(ourPriceAdj) > 0 ? 5 : 0);
  const estimatedMarketShareChange = (demandTransferFactor + priceResponseFactor) * 100;

  const riskScore = Math.abs(estimatedSalesImpact);
  const riskLevel: "low" | "medium" | "high" = riskScore > 20 ? "high" : riskScore > 10 ? "medium" : "low";

  const recommendations = [];
  if (cpChange < -0.05) {
    recommendations.push(`Competitor reduced price by ${Math.abs(Number(competitorPriceChange))}% — consider matching or improving product value.`);
    if (ourPriceAdj >= 0) recommendations.push("Consider a strategic price reduction of 3-5% to retain market share.");
  }
  if (mdChange > 0.1) {
    recommendations.push(`Market demand growing by ${Number(marketDemandChange)}% — increase production capacity to capture opportunity.`);
    recommendations.push("Accelerate marketing spend to capitalize on growing demand.");
  }
  if (estimatedSalesImpact < -10) {
    recommendations.push("Significant negative impact projected — focus on customer retention and loyalty programs.");
  }
  if (recommendations.length === 0) {
    recommendations.push("Market conditions are relatively stable. Continue current strategy with regular monitoring.");
  }

  const analysis = `Based on competitor price change of ${competitorPriceChange}% and market demand shift of ${marketDemandChange}%, our estimated sales impact is ${estimatedSalesImpact.toFixed(1)}%. ${riskLevel === "high" ? "Immediate strategic response is recommended." : riskLevel === "medium" ? "Close monitoring and tactical adjustments advised." : "Current market position appears stable."}`;

  const [run] = await db.insert(marketImpactRunsTable).values({
    enterpriseId,
    userId,
    competitorPriceChange: String(competitorPriceChange),
    marketDemandChange: String(marketDemandChange),
    ourPriceResponse: String(ourPriceResponse),
    estimatedSalesImpact: String(estimatedSalesImpact.toFixed(2)),
    estimatedRevenueImpact: String(estimatedRevenueImpact.toFixed(2)),
    estimatedProfitImpact: String(estimatedProfitImpact.toFixed(2)),
    estimatedMarketShareChange: String(estimatedMarketShareChange.toFixed(2)),
    riskLevel,
    analysis,
  }).returning();

  res.json({
    id: run.id,
    inputs: { competitorPriceChange, marketDemandChange, ourPriceResponse, locationId },
    estimatedSalesImpact: Number(run.estimatedSalesImpact),
    estimatedRevenueImpact: Number(run.estimatedRevenueImpact),
    estimatedProfitImpact: Number(run.estimatedProfitImpact),
    estimatedMarketShareChange: Number(run.estimatedMarketShareChange),
    recommendations,
    riskLevel,
    analysis,
    createdAt: run.createdAt,
  });
});

router.get("/market/history", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const enterpriseId = req.enterpriseId!;
  const runs = await db.select().from(marketImpactRunsTable)
    .where(eq(marketImpactRunsTable.enterpriseId, enterpriseId))
    .orderBy(desc(marketImpactRunsTable.createdAt))
    .limit(50);

  res.json(runs.map(r => ({
    id: r.id,
    competitorPriceChange: Number(r.competitorPriceChange),
    marketDemandChange: Number(r.marketDemandChange),
    estimatedSalesImpact: Number(r.estimatedSalesImpact),
    riskLevel: r.riskLevel,
    createdAt: r.createdAt,
  })));
});

export default router;
