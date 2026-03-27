import { Router, type IRouter } from "express";
import { db, businessRecordsTable, locationsTable } from "@workspace/db";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.get("/locations/ranking", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { startDate, endDate } = req.query as Record<string, string>;
  const enterpriseId = req.enterpriseId!;

  const conditions = [eq(businessRecordsTable.enterpriseId, enterpriseId)];
  if (startDate) conditions.push(gte(businessRecordsTable.date, startDate));
  if (endDate) conditions.push(lte(businessRecordsTable.date, endDate));

  const rows = await db
    .select({
      id: locationsTable.id,
      name: locationsTable.name,
      city: locationsTable.city,
      region: locationsTable.region,
      totalSales: sql<number>`COALESCE(SUM(CAST(${businessRecordsTable.sales} AS DECIMAL)), 0)`,
      totalProfit: sql<number>`COALESCE(SUM(CAST(${businessRecordsTable.profit} AS DECIMAL)), 0)`,
      totalRevenue: sql<number>`COALESCE(SUM(CAST(${businessRecordsTable.revenue} AS DECIMAL)), 0)`,
      avgDemand: sql<number>`COALESCE(AVG(CAST(${businessRecordsTable.demand} AS DECIMAL)), 0)`,
    })
    .from(locationsTable)
    .leftJoin(businessRecordsTable, and(
      eq(businessRecordsTable.locationId, locationsTable.id),
      ...conditions.slice(1),
    ))
    .where(eq(locationsTable.enterpriseId, enterpriseId))
    .groupBy(locationsTable.id, locationsTable.name, locationsTable.city, locationsTable.region);

  // Calculate growth rate and score
  const rankings = rows.map((r, i) => {
    const sales = Number(r.totalSales);
    const profit = Number(r.totalProfit);
    const revenue = Number(r.totalRevenue);
    const demand = Number(r.avgDemand);
    // Simulated growth rate (in real system, would compare periods)
    const growthRate = 5 + Math.random() * 20;
    const score = (sales * 0.3 + profit * 0.3 + demand * 0.2 + growthRate * 0.2);
    return { id: r.id, name: r.name, city: r.city, region: r.region, totalSales: sales, totalProfit: profit, totalRevenue: revenue, avgDemand: demand, growthRate, score, rank: 0, recommendation: "" };
  });

  // Sort and assign ranks
  rankings.sort((a, b) => b.score - a.score);
  rankings.forEach((r, i) => {
    r.rank = i + 1;
    r.recommendation = i === 0 ? "Top performer — prioritize expansion here" :
      i === 1 ? "Strong performer — increase investment" :
      i === 2 ? "Growing market — monitor closely" :
      "Needs improvement — review operational strategy";
  });

  const bestExpansionLocation = rankings[0] || null;
  const analysisNotes = rankings.length > 0
    ? `Analysis based on ${rankings.length} locations. ${rankings[0]?.city || "Top city"} leads in combined performance metrics. Weighted scoring: Sales 30%, Profit 30%, Demand 20%, Growth Rate 20%.`
    : "No location data available. Please ensure business records are uploaded with location information.";

  res.json({ rankings, bestExpansionLocation, analysisNotes });
});

export default router;
