import { Router, type IRouter } from "express";
import { db, businessRecordsTable } from "@workspace/db";
import { eq, and, asc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

function linearRegression(x: number[], y: number[]): { slope: number; intercept: number } {
  const n = x.length;
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

router.get("/forecast", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { period = "6m", scenario = "normal", locationId } = req.query as Record<string, string>;
  const enterpriseId = req.enterpriseId!;

  const conditions = [eq(businessRecordsTable.enterpriseId, enterpriseId)];
  if (locationId) conditions.push(eq(businessRecordsTable.locationId, parseInt(locationId)));

  const rows = await db
    .select()
    .from(businessRecordsTable)
    .where(and(...conditions))
    .orderBy(asc(businessRecordsTable.date));

  if (rows.length === 0) {
    res.json({
      period,
      scenario,
      historical: [],
      forecast: [],
      metrics: { mape: 0, mae: 0, trend: "stable" },
    });
    return;
  }

  // Group by month
  const monthlyMap = new Map<string, { sales: number; revenue: number; profit: number; cost: number; demand: number; count: number }>();
  for (const r of rows) {
    const month = r.date.substring(0, 7);
    const existing = monthlyMap.get(month) || { sales: 0, revenue: 0, profit: 0, cost: 0, demand: 0, count: 0 };
    monthlyMap.set(month, {
      sales: existing.sales + Number(r.sales),
      revenue: existing.revenue + Number(r.revenue),
      profit: existing.profit + Number(r.profit),
      cost: existing.cost + Number(r.cost),
      demand: existing.demand + Number(r.demand),
      count: existing.count + 1,
    });
  }

  const months = Array.from(monthlyMap.keys()).sort();
  const historical = months.map(m => ({
    date: m + "-01",
    sales: monthlyMap.get(m)!.sales,
    revenue: monthlyMap.get(m)!.revenue,
    profit: monthlyMap.get(m)!.profit,
    cost: monthlyMap.get(m)!.cost,
    demand: monthlyMap.get(m)!.demand / monthlyMap.get(m)!.count,
  }));

  // Linear regression for forecasting
  const xVals = historical.map((_, i) => i);
  const salesVals = historical.map(h => h.sales);
  const revVals = historical.map(h => h.revenue);
  const profitVals = historical.map(h => h.profit);

  const salesReg = linearRegression(xVals, salesVals);
  const revReg = linearRegression(xVals, revVals);
  const profitReg = linearRegression(xVals, profitVals);

  const numMonths = period === "3m" ? 3 : period === "12m" ? 12 : 6;
  const scenarioMultipliers = { best: 1.15, normal: 1.0, worst: 0.85 };
  const multiplier = scenarioMultipliers[scenario as keyof typeof scenarioMultipliers] || 1.0;
  const volatility = scenario === "best" ? 0.05 : scenario === "worst" ? 0.08 : 0.06;

  const forecast = [];
  const lastDate = new Date(historical[historical.length - 1].date);
  for (let i = 1; i <= numMonths; i++) {
    const forecastDate = new Date(lastDate);
    forecastDate.setMonth(forecastDate.getMonth() + i);
    const idx = historical.length + i - 1;

    const baseSales = salesReg.slope * idx + salesReg.intercept;
    const baseRev = revReg.slope * idx + revReg.intercept;
    const baseProfit = profitReg.slope * idx + profitReg.intercept;

    const predSales = Math.max(0, baseSales * multiplier);
    const predRev = Math.max(0, baseRev * multiplier);
    const predProfit = Math.max(0, baseProfit * multiplier);

    forecast.push({
      date: forecastDate.toISOString().substring(0, 10),
      predictedSales: Math.round(predSales),
      predictedRevenue: Math.round(predRev),
      predictedProfit: Math.round(predProfit),
      lowerBound: Math.round(predSales * (1 - volatility)),
      upperBound: Math.round(predSales * (1 + volatility)),
    });
  }

  // Calculate accuracy metrics (using last 20% as test)
  const testSize = Math.max(1, Math.floor(historical.length * 0.2));
  const trainSize = historical.length - testSize;
  const trainReg = linearRegression(xVals.slice(0, trainSize), salesVals.slice(0, trainSize));
  let mapeSum = 0;
  let maeSum = 0;
  for (let i = trainSize; i < historical.length; i++) {
    const pred = trainReg.slope * i + trainReg.intercept;
    const actual = salesVals[i];
    if (actual > 0) mapeSum += Math.abs((actual - pred) / actual);
    maeSum += Math.abs(actual - pred);
  }
  const mape = testSize > 0 ? (mapeSum / testSize) * 100 : 10;
  const mae = testSize > 0 ? maeSum / testSize : 0;
  const trend = salesReg.slope > 0 ? "upward" : salesReg.slope < 0 ? "downward" : "stable";

  res.json({
    period,
    scenario,
    historical,
    forecast,
    metrics: { mape: Math.round(mape * 100) / 100, mae: Math.round(mae), trend },
  });
});

export default router;
