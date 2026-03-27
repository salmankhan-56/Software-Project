import { Router, type IRouter } from "express";
import { db, simulationRunsTable, riskAssessmentsTable, marketImpactRunsTable, reportsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.get("/decisions", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const enterpriseId = req.enterpriseId!;

  const [sims, risks, markets, reports] = await Promise.all([
    db.select().from(simulationRunsTable).where(eq(simulationRunsTable.enterpriseId, enterpriseId)).orderBy(desc(simulationRunsTable.createdAt)).limit(20),
    db.select().from(riskAssessmentsTable).where(eq(riskAssessmentsTable.enterpriseId, enterpriseId)).orderBy(desc(riskAssessmentsTable.createdAt)).limit(20),
    db.select().from(marketImpactRunsTable).where(eq(marketImpactRunsTable.enterpriseId, enterpriseId)).orderBy(desc(marketImpactRunsTable.createdAt)).limit(20),
    db.select().from(reportsTable).where(eq(reportsTable.enterpriseId, enterpriseId)).orderBy(desc(reportsTable.createdAt)).limit(20),
  ]);

  const decisions = [
    ...sims.map(s => ({
      id: s.id,
      type: "simulation" as const,
      title: `Strategy Simulation Run`,
      summary: `Price: ₹${Number(s.basePrice)}, Marketing: ₹${Number(s.marketingBudget).toLocaleString()}`,
      outcome: `Projected profit: ₹${Number(s.projectedProfit).toLocaleString()}`,
      riskLevel: s.riskLevel as "low" | "medium" | "high",
      createdAt: s.createdAt,
    })),
    ...risks.map(r => ({
      id: r.id + 10000,
      type: "risk" as const,
      title: `Risk Assessment`,
      summary: `Score: ${Number(r.score).toFixed(1)}/100`,
      outcome: r.explanation,
      riskLevel: r.level as "low" | "medium" | "high",
      createdAt: r.createdAt,
    })),
    ...markets.map(m => ({
      id: m.id + 20000,
      type: "market" as const,
      title: `Market Impact Analysis`,
      summary: `Competitor price change: ${Number(m.competitorPriceChange)}%`,
      outcome: `Estimated sales impact: ${Number(m.estimatedSalesImpact).toFixed(1)}%`,
      riskLevel: m.riskLevel as "low" | "medium" | "high",
      createdAt: m.createdAt,
    })),
    ...reports.map(r => ({
      id: r.id + 30000,
      type: "report" as const,
      title: r.title,
      summary: `Report type: ${r.type}`,
      outcome: "Report generated successfully",
      riskLevel: null,
      createdAt: r.createdAt,
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 50);

  res.json(decisions);
});

export default router;
