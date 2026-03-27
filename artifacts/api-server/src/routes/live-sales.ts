import { Router, type IRouter } from "express";
import { db, businessRecordsTable, shopsTable, locationsTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.get("/live-sales", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { locationId } = req.query as Record<string, string>;
  const enterpriseId = req.enterpriseId!;

  // Get today's date and simulate with latest records
  const today = new Date().toISOString().substring(0, 10);
  
  // Get shops with their latest sales data
  const shopConditions = [];
  if (locationId) shopConditions.push(eq(shopsTable.locationId, parseInt(locationId)));

  const shopsWithLocation = await db
    .select({
      id: shopsTable.id,
      name: shopsTable.name,
      code: shopsTable.code,
      locationId: shopsTable.locationId,
      locationName: locationsTable.name,
    })
    .from(shopsTable)
    .leftJoin(locationsTable, eq(shopsTable.locationId, locationsTable.id))
    .where(shopConditions.length > 0 ? and(...shopConditions) : undefined);

  // Get latest sales record per shop (simulating live data)
  const shopSales = [];
  const seed = Date.now();
  
  for (const shop of shopsWithLocation) {
    const [latestRecord] = await db.select({
      sales: sql<number>`COALESCE(AVG(CAST(${businessRecordsTable.sales} AS DECIMAL)), 0)`,
      revenue: sql<number>`COALESCE(AVG(CAST(${businessRecordsTable.revenue} AS DECIMAL)), 0)`,
      profit: sql<number>`COALESCE(AVG(CAST(${businessRecordsTable.profit} AS DECIMAL)), 0)`,
    }).from(businessRecordsTable).where(
      and(
        eq(businessRecordsTable.enterpriseId, enterpriseId),
        eq(businessRecordsTable.shopId, shop.id),
      )
    );

    // Simulate real-time variation
    const baseMultiplier = 0.8 + (((shop.id * 13 + seed) % 100) / 250);
    const todaySales = Math.round(Number(latestRecord?.sales || 50000) * baseMultiplier / 30);
    const todayRevenue = Math.round(Number(latestRecord?.revenue || 60000) * baseMultiplier / 30);
    const todayProfit = Math.round(Number(latestRecord?.profit || 10000) * baseMultiplier / 30);
    const changePercent = -20 + ((shop.id * 7 + seed) % 40);

    const status = todaySales > 2000 ? "excellent" : todaySales > 1000 ? "good" : todaySales > 500 ? "warning" : "critical";

    shopSales.push({
      shopId: shop.id,
      shopName: shop.name,
      shopCode: shop.code,
      locationName: shop.locationName || "Unknown",
      todaySales,
      todayRevenue,
      todayProfit,
      status,
      changePercent: Math.round(changePercent * 10) / 10,
    });
  }

  const totalTodaySales = shopSales.reduce((sum, s) => sum + s.todaySales, 0);
  const totalTodayRevenue = shopSales.reduce((sum, s) => sum + s.todayRevenue, 0);

  // Hourly data simulation
  const currentHour = new Date().getHours();
  const hourlyData = [];
  for (let h = 0; h <= Math.min(currentHour, 23); h++) {
    const hourMultiplier = h < 9 ? 0.3 : h < 12 ? 0.8 : h < 14 ? 1.2 : h < 18 ? 0.9 : 0.6;
    hourlyData.push({
      hour: h,
      sales: Math.round((totalTodaySales / 10) * hourMultiplier * (0.8 + Math.random() * 0.4)),
    });
  }

  // Alerts for underperforming shops
  const alerts = shopSales
    .filter(s => s.status === "critical" || s.status === "warning")
    .map(s => `${s.shopName} (${s.locationName}): ${s.status === "critical" ? "critically" : "significantly"} below target — ₹${s.todaySales.toLocaleString()} today`);

  res.json({
    timestamp: new Date().toISOString(),
    totalTodaySales,
    totalTodayRevenue,
    shops: shopSales,
    hourlyData,
    alerts,
  });
});

export default router;
