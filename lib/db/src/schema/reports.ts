import { pgTable, serial, integer, text, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const reportsTable = pgTable("reports", {
  id: serial("id").primaryKey(),
  enterpriseId: integer("enterprise_id").notNull(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  generatedBy: integer("generated_by").notNull(),
  jsonData: jsonb("json_data"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertReportSchema = createInsertSchema(reportsTable).omit({ id: true, createdAt: true });
export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reportsTable.$inferSelect;

export const calendarEventsTable = pgTable("calendar_events", {
  id: serial("id").primaryKey(),
  enterpriseId: integer("enterprise_id").notNull(),
  title: text("title").notNull(),
  type: text("type").notNull().default("meeting"),
  description: text("description"),
  date: text("date").notNull(),
  priority: text("priority").notNull().default("medium"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCalendarEventSchema = createInsertSchema(calendarEventsTable).omit({ id: true, createdAt: true });
export type InsertCalendarEvent = z.infer<typeof insertCalendarEventSchema>;
export type CalendarEvent = typeof calendarEventsTable.$inferSelect;

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: text("is_read").notNull().default("false"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertNotificationSchema = createInsertSchema(notificationsTable).omit({ id: true, createdAt: true });
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notificationsTable.$inferSelect;

export const uploadRecordsTable = pgTable("upload_records", {
  id: serial("id").primaryKey(),
  enterpriseId: integer("enterprise_id").notNull(),
  userId: integer("user_id").notNull(),
  filename: text("filename").notNull(),
  uploadType: text("upload_type").notNull().default("combined"),
  recordsInserted: integer("records_inserted").notNull().default(0),
  status: text("status").notNull().default("success"),
  uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUploadRecordSchema = createInsertSchema(uploadRecordsTable).omit({ id: true, uploadedAt: true });
export type InsertUploadRecord = z.infer<typeof insertUploadRecordSchema>;
export type UploadRecord = typeof uploadRecordsTable.$inferSelect;
