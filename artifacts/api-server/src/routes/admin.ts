import { Router, type IRouter } from "express";
import { db, usersTable, enterprisesTable, locationsTable, shopsTable, businessRecordsTable, calendarEventsTable, notificationsTable } from "@workspace/db";
import { requireAuth, requireRole, hashPassword } from "../lib/auth";

const router: IRouter = Router();

// Seed demo data
router.post("/admin/seed", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  try {
    // Check if already seeded
    const [existingEnterprise] = await db.select().from(enterprisesTable).limit(1);
    if (existingEnterprise) {
      res.json({ message: "Demo data already exists. Use reset first if you want to re-seed." });
      return;
    }

    await seedDemoData();
    res.json({ message: "Demo data seeded successfully!" });
  } catch (err) {
    res.status(500).json({ error: "Failed to seed data", message: String(err) });
  }
});

router.post("/admin/reset", requireAuth, requireRole("admin"), async (req, res): Promise<void> => {
  try {
    // Clear all data except users
    await db.delete(calendarEventsTable);
    await db.delete(notificationsTable);
    await db.delete(businessRecordsTable);
    await db.delete(shopsTable);
    await db.delete(locationsTable);
    await db.delete(enterprisesTable);
    res.json({ message: "All enterprise data has been reset." });
  } catch (err) {
    res.status(500).json({ error: "Failed to reset data", message: String(err) });
  }
});

export async function seedDemoData(): Promise<void> {
  // Create enterprise
  const [enterprise] = await db.insert(enterprisesTable).values({
    name: "TechRetail Solutions Pvt. Ltd.",
    industryType: "Retail & E-commerce",
    businessSize: "Large",
    ownerId: 2, // Will be the owner user
  }).returning();

  // Create locations
  const locationData = [
    { name: "Chennai Hub", city: "Chennai", region: "Tamil Nadu" },
    { name: "Bangalore Center", city: "Bangalore", region: "Karnataka" },
    { name: "Mumbai Store", city: "Mumbai", region: "Maharashtra" },
    { name: "Delhi Branch", city: "New Delhi", region: "Delhi" },
  ];

  const createdLocations = [];
  for (const loc of locationData) {
    const [l] = await db.insert(locationsTable).values({ ...loc, enterpriseId: enterprise.id }).returning();
    createdLocations.push(l);
  }

  // Create shops
  const shopData = [
    { locationId: createdLocations[0].id, name: "Chennai Store A", code: "CHN-A" },
    { locationId: createdLocations[0].id, name: "Chennai Store B", code: "CHN-B" },
    { locationId: createdLocations[1].id, name: "Bangalore Central", code: "BLR-C" },
    { locationId: createdLocations[1].id, name: "Bangalore East", code: "BLR-E" },
    { locationId: createdLocations[2].id, name: "Mumbai Flagship", code: "MUM-F" },
    { locationId: createdLocations[2].id, name: "Mumbai West", code: "MUM-W" },
    { locationId: createdLocations[3].id, name: "Delhi Prime", code: "DEL-P" },
    { locationId: createdLocations[3].id, name: "Delhi North", code: "DEL-N" },
  ];

  const createdShops = [];
  for (const shop of shopData) {
    const [s] = await db.insert(shopsTable).values(shop).returning();
    createdShops.push(s);
  }

  // Generate 12 months of business records
  const categories = ["electronics", "apparel", "home", "food", "beauty"];
  const records = [];
  const startDate = new Date("2024-01-01");

  for (let month = 0; month < 12; month++) {
    const monthDate = new Date(startDate);
    monthDate.setMonth(month);
    const dateStr = monthDate.toISOString().substring(0, 7);

    for (const location of createdLocations) {
      for (const shop of createdShops.filter(s => s.locationId === location.id)) {
        const locationMultiplier = location.city === "Mumbai" ? 1.4 : location.city === "Bangalore" ? 1.2 : location.city === "Delhi" ? 1.1 : 1.0;
        const monthMultiplier = 0.8 + (month / 11) * 0.4; // Growing trend
        const baseAmt = 80000 + Math.random() * 40000;

        for (const category of categories) {
          const sales = Math.round(baseAmt * locationMultiplier * monthMultiplier * (0.8 + Math.random() * 0.4));
          const cost = Math.round(sales * (0.55 + Math.random() * 0.15));
          const revenue = Math.round(sales * (1.1 + Math.random() * 0.2));
          const profit = revenue - cost;
          const demand = Math.round(sales / 150 * (0.9 + Math.random() * 0.2));

          records.push({
            enterpriseId: enterprise.id,
            locationId: location.id,
            shopId: shop.id,
            date: `${dateStr}-01`,
            sales: String(sales),
            cost: String(cost),
            revenue: String(revenue),
            profit: String(profit),
            demand: String(demand),
            marketingBudget: String(Math.round(sales * 0.05)),
            productionCapacity: String(Math.round(demand * 1.2)),
            resourceAllocation: String(Math.round(sales * 0.03)),
            category,
          });
        }
      }
    }
  }

  // Batch insert
  const batchSize = 50;
  for (let i = 0; i < records.length; i += batchSize) {
    await db.insert(businessRecordsTable).values(records.slice(i, i + batchSize));
  }

  // Calendar events
  const calendarData = [
    { title: "Q1 Financial Review", type: "review", date: "2025-03-31", priority: "high", description: "Quarterly financial performance review" },
    { title: "Vendor Payment Due", type: "payment", date: "2025-04-15", priority: "high", description: "Monthly vendor payment deadline" },
    { title: "Annual Audit", type: "audit", date: "2025-05-01", priority: "high", description: "Annual compliance audit" },
    { title: "Strategy Planning Meeting", type: "meeting", date: "2025-04-10", priority: "medium", description: "Q2 strategy planning session" },
    { title: "Staff Performance Review", type: "review", date: "2025-04-20", priority: "medium", description: "Bi-annual staff reviews" },
    { title: "Tax Filing Deadline", type: "payment", date: "2025-06-30", priority: "high", description: "Annual tax filing" },
    { title: "Board Meeting", type: "meeting", date: "2025-04-05", priority: "high", description: "Quarterly board presentation" },
    { title: "Inventory Audit", type: "audit", date: "2025-04-25", priority: "medium", description: "Full inventory count" },
  ];

  for (const event of calendarData) {
    await db.insert(calendarEventsTable).values({
      ...event,
      enterpriseId: enterprise.id,
      createdBy: 2,
    });
  }

  // Notifications
  const notifData = [
    { userId: 2, title: "Q4 Report Ready", message: "Your Q4 performance report has been generated successfully." },
    { userId: 2, title: "Risk Alert", message: "Mumbai location showing high cost volatility - review recommended." },
    { userId: 3, title: "Forecast Updated", message: "6-month sales forecast has been recalculated with latest data." },
    { userId: 3, title: "Upload Successful", message: "Business records for March 2025 imported successfully." },
    { userId: 2, title: "Simulation Complete", message: "Strategy simulation run #15 completed — risk level: medium." },
  ];

  for (const notif of notifData) {
    await db.insert(notificationsTable).values({ ...notif, isRead: "false" });
  }
}

export default router;
