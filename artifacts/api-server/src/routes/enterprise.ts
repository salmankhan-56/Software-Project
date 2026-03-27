import { Router, type IRouter } from "express";
import { db, enterprisesTable, locationsTable, shopsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.get("/enterprise", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [enterprise] = await db.select().from(enterprisesTable).limit(1);
  if (!enterprise) {
    res.status(404).json({ error: "Enterprise not found" });
    return;
  }
  res.json(enterprise);
});

router.put("/enterprise", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [enterprise] = await db.select().from(enterprisesTable).limit(1);
  if (!enterprise) {
    res.status(404).json({ error: "Enterprise not found" });
    return;
  }
  const { name, industryType, businessSize } = req.body;
  const updates: Record<string, unknown> = {};
  if (name) updates.name = name;
  if (industryType) updates.industryType = industryType;
  if (businessSize) updates.businessSize = businessSize;

  const [updated] = await db.update(enterprisesTable).set(updates).where(eq(enterprisesTable.id, enterprise.id)).returning();
  res.json(updated);
});

router.get("/enterprise/locations", requireAuth, async (_req, res): Promise<void> => {
  const locations = await db.select().from(locationsTable);
  res.json(locations);
});

router.post("/enterprise/locations", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { name, city, region } = req.body;
  if (!name || !city || !region) {
    res.status(400).json({ error: "name, city, region are required" });
    return;
  }
  const [enterprise] = await db.select().from(enterprisesTable).limit(1);
  if (!enterprise) {
    res.status(404).json({ error: "Enterprise not found" });
    return;
  }
  const [location] = await db.insert(locationsTable).values({
    enterpriseId: enterprise.id,
    name,
    city,
    region,
  }).returning();
  res.status(201).json(location);
});

router.get("/enterprise/shops", requireAuth, async (req, res): Promise<void> => {
  const locationIdParam = req.query.locationId as string | undefined;
  let shops;
  if (locationIdParam) {
    const locationId = parseInt(locationIdParam, 10);
    const rows = await db
      .select({
        id: shopsTable.id,
        locationId: shopsTable.locationId,
        name: shopsTable.name,
        code: shopsTable.code,
        locationName: locationsTable.name,
      })
      .from(shopsTable)
      .leftJoin(locationsTable, eq(shopsTable.locationId, locationsTable.id))
      .where(eq(shopsTable.locationId, locationId));
    shops = rows;
  } else {
    const rows = await db
      .select({
        id: shopsTable.id,
        locationId: shopsTable.locationId,
        name: shopsTable.name,
        code: shopsTable.code,
        locationName: locationsTable.name,
      })
      .from(shopsTable)
      .leftJoin(locationsTable, eq(shopsTable.locationId, locationsTable.id));
    shops = rows;
  }
  res.json(shops);
});

router.post("/enterprise/shops", requireAuth, async (req, res): Promise<void> => {
  const { locationId, name, code } = req.body;
  if (!locationId || !name || !code) {
    res.status(400).json({ error: "locationId, name, code are required" });
    return;
  }
  const [shop] = await db.insert(shopsTable).values({ locationId, name, code }).returning();
  res.status(201).json(shop);
});

export default router;
