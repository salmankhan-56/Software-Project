import { Router, type IRouter } from "express";
import { db, riskAssessmentsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

function assessRisk(margin: number, costVolatility: number, demandChange: number, revenueChange: number): {
  score: number;
  level: "low" | "medium" | "high";
  explanation: string;
  factors: Array<{ factor: string; contribution: number; description: string }>;
} {
  const factors = [];
  let score = 50; // baseline

  // Margin factor
  const marginContrib = margin < 0.05 ? 30 : margin < 0.15 ? 15 : margin < 0.25 ? 5 : -10;
  score += marginContrib;
  factors.push({
    factor: "Profit Margin",
    contribution: marginContrib,
    description: `Margin at ${(margin * 100).toFixed(1)}% — ${margin < 0.05 ? "critically low" : margin < 0.15 ? "below target" : "acceptable"}`,
  });

  // Cost volatility
  const costContrib = costVolatility > 0.3 ? 20 : costVolatility > 0.15 ? 10 : -5;
  score += costContrib;
  factors.push({
    factor: "Cost Volatility",
    contribution: costContrib,
    description: `Volatility at ${(costVolatility * 100).toFixed(1)}% — ${costVolatility > 0.3 ? "high instability" : costVolatility > 0.15 ? "moderate" : "stable"}`,
  });

  // Demand change
  const demandContrib = demandChange < -0.3 ? 25 : demandChange < -0.1 ? 10 : demandChange > 0.2 ? -10 : 0;
  score += demandContrib;
  factors.push({
    factor: "Demand Uncertainty",
    contribution: demandContrib,
    description: `Demand change ${demandChange >= 0 ? "+" : ""}${(demandChange * 100).toFixed(1)}%`,
  });

  // Revenue change
  const revContrib = revenueChange < -0.2 ? 15 : revenueChange < -0.05 ? 5 : revenueChange > 0.1 ? -10 : 0;
  score += revContrib;
  factors.push({
    factor: "Revenue Trend",
    contribution: revContrib,
    description: `Revenue change ${revenueChange >= 0 ? "+" : ""}${(revenueChange * 100).toFixed(1)}%`,
  });

  score = Math.max(0, Math.min(100, score));
  const level: "low" | "medium" | "high" = score > 65 ? "high" : score > 40 ? "medium" : "low";
  const explanation = level === "high"
    ? `High risk detected (score: ${score.toFixed(0)}). Primary concerns include low margins and cost instability. Immediate corrective action recommended.`
    : level === "medium"
    ? `Moderate risk profile (score: ${score.toFixed(0)}). Business is operating within acceptable parameters but should monitor key indicators closely.`
    : `Low risk profile (score: ${score.toFixed(0)}). Business metrics are healthy. Continue current strategy with regular monitoring.`;

  return { score, level, explanation, factors };
}

router.post("/risk/assess", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { simulationRunId, margin = 0.2, costVolatility = 0.1, demandChange = 0, revenueChange = 0 } = req.body;
  const enterpriseId = req.enterpriseId!;

  const result = assessRisk(Number(margin), Number(costVolatility), Number(demandChange), Number(revenueChange));

  await db.insert(riskAssessmentsTable).values({
    enterpriseId,
    simulationRunId: simulationRunId || null,
    score: String(result.score),
    level: result.level,
    explanation: result.explanation,
  });

  res.json(result);
});

router.get("/risk/history", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const enterpriseId = req.enterpriseId!;
  const assessments = await db.select().from(riskAssessmentsTable)
    .where(eq(riskAssessmentsTable.enterpriseId, enterpriseId))
    .orderBy(desc(riskAssessmentsTable.createdAt))
    .limit(50);

  res.json(assessments.map(a => ({
    id: a.id,
    enterpriseId: a.enterpriseId,
    simulationRunId: a.simulationRunId,
    score: Number(a.score),
    level: a.level,
    explanation: a.explanation,
    createdAt: a.createdAt,
  })));
});

export default router;
