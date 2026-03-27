import { pgTable, text, serial, integer, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const businessRecordsTable = pgTable("business_records", {
  id: serial("id").primaryKey(),
  enterpriseId: integer("enterprise_id").notNull(),
  locationId: integer("location_id"),
  shopId: integer("shop_id"),
  date: text("date").notNull(),
  sales: numeric("sales", { precision: 12, scale: 2 }).notNull(),
  cost: numeric("cost", { precision: 12, scale: 2 }).notNull(),
  revenue: numeric("revenue", { precision: 12, scale: 2 }).notNull(),
  profit: numeric("profit", { precision: 12, scale: 2 }).notNull(),
  demand: numeric("demand", { precision: 12, scale: 2 }).notNull(),
  marketingBudget: numeric("marketing_budget", { precision: 12, scale: 2 }).notNull().default("0"),
  productionCapacity: numeric("production_capacity", { precision: 12, scale: 2 }).notNull().default("0"),
  resourceAllocation: numeric("resource_allocation", { precision: 12, scale: 2 }).notNull().default("0"),
  category: text("category").notNull().default("general"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBusinessRecordSchema = createInsertSchema(businessRecordsTable).omit({ id: true, createdAt: true });
export type InsertBusinessRecord = z.infer<typeof insertBusinessRecordSchema>;
export type BusinessRecord = typeof businessRecordsTable.$inferSelect;
