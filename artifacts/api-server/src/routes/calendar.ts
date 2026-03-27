import { Router, type IRouter } from "express";
import { db, calendarEventsTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";

const router: IRouter = Router();

router.get("/calendar/events", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { startDate, endDate } = req.query as Record<string, string>;
  const enterpriseId = req.enterpriseId!;

  const conditions = [eq(calendarEventsTable.enterpriseId, enterpriseId)];
  if (startDate) conditions.push(gte(calendarEventsTable.date, startDate));
  if (endDate) conditions.push(lte(calendarEventsTable.date, endDate));

  const rows = await db
    .select({
      id: calendarEventsTable.id,
      enterpriseId: calendarEventsTable.enterpriseId,
      title: calendarEventsTable.title,
      type: calendarEventsTable.type,
      description: calendarEventsTable.description,
      date: calendarEventsTable.date,
      priority: calendarEventsTable.priority,
      createdBy: calendarEventsTable.createdBy,
      createdByName: usersTable.name,
      createdAt: calendarEventsTable.createdAt,
    })
    .from(calendarEventsTable)
    .leftJoin(usersTable, eq(calendarEventsTable.createdBy, usersTable.id))
    .where(and(...conditions))
    .orderBy(calendarEventsTable.date);

  res.json(rows);
});

router.post("/calendar/events", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const { title, type, description, date, priority = "medium" } = req.body;
  const enterpriseId = req.enterpriseId!;
  const userId = req.user!.userId;

  if (!title || !type || !date) {
    res.status(400).json({ error: "title, type, date are required" });
    return;
  }

  const [event] = await db.insert(calendarEventsTable).values({
    enterpriseId,
    title,
    type,
    description: description || null,
    date,
    priority,
    createdBy: userId,
  }).returning();

  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, userId));

  res.status(201).json({ ...event, createdByName: user?.name });
});

router.put("/calendar/events/:id", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const { title, type, description, date, priority } = req.body;
  const updates: Record<string, unknown> = {};
  if (title) updates.title = title;
  if (type) updates.type = type;
  if (description !== undefined) updates.description = description;
  if (date) updates.date = date;
  if (priority) updates.priority = priority;

  const [event] = await db.update(calendarEventsTable).set(updates).where(eq(calendarEventsTable.id, id)).returning();
  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }
  res.json(event);
});

router.delete("/calendar/events/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  await db.delete(calendarEventsTable).where(eq(calendarEventsTable.id, id));
  res.json({ message: "Event deleted" });
});

export default router;
