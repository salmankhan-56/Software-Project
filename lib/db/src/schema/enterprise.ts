import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const enterprisesTable = pgTable("enterprises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  industryType: text("industry_type").notNull(),
  businessSize: text("business_size").notNull(),
  ownerId: integer("owner_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertEnterpriseSchema = createInsertSchema(enterprisesTable).omit({ id: true, createdAt: true });
export type InsertEnterprise = z.infer<typeof insertEnterpriseSchema>;
export type Enterprise = typeof enterprisesTable.$inferSelect;
