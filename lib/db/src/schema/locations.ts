import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const locationsTable = pgTable("locations", {
  id: serial("id").primaryKey(),
  enterpriseId: integer("enterprise_id").notNull(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  region: text("region").notNull(),
});

export const insertLocationSchema = createInsertSchema(locationsTable).omit({ id: true });
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locationsTable.$inferSelect;

export const shopsTable = pgTable("shops", {
  id: serial("id").primaryKey(),
  locationId: integer("location_id").notNull(),
  name: text("name").notNull(),
  code: text("code").notNull(),
});

export const insertShopSchema = createInsertSchema(shopsTable).omit({ id: true });
export type InsertShop = z.infer<typeof insertShopSchema>;
export type Shop = typeof shopsTable.$inferSelect;
