import { pgTable, serial, integer, numeric, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const simulationRunsTable = pgTable("simulation_runs", {
  id: serial("id").primaryKey(),
  enterpriseId: integer("enterprise_id").notNull(),
  userId: integer("user_id").notNull(),
  basePrice: numeric("base_price", { precision: 12, scale: 2 }).notNull(),
  marketingBudget: numeric("marketing_budget", { precision: 12, scale: 2 }).notNull(),
  productionCapacity: numeric("production_capacity", { precision: 12, scale: 2 }).notNull(),
  operatingCost: numeric("operating_cost", { precision: 12, scale: 2 }).notNull(),
  resourceAllocation: numeric("resource_allocation", { precision: 12, scale: 2 }).notNull(),
  projectedSales: numeric("projected_sales", { precision: 12, scale: 2 }).notNull(),
  projectedRevenue: numeric("projected_revenue", { precision: 12, scale: 2 }).notNull(),
  projectedProfit: numeric("projected_profit", { precision: 12, scale: 2 }).notNull(),
  riskLevel: text("risk_level").notNull().default("low"),
  aiRecommendation: text("ai_recommendation").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSimulationRunSchema = createInsertSchema(simulationRunsTable).omit({ id: true, createdAt: true });
export type InsertSimulationRun = z.infer<typeof insertSimulationRunSchema>;
export type SimulationRun = typeof simulationRunsTable.$inferSelect;

export const riskAssessmentsTable = pgTable("risk_assessments", {
  id: serial("id").primaryKey(),
  enterpriseId: integer("enterprise_id").notNull(),
  simulationRunId: integer("simulation_run_id"),
  score: numeric("score", { precision: 5, scale: 2 }).notNull(),
  level: text("level").notNull(),
  explanation: text("explanation").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRiskAssessmentSchema = createInsertSchema(riskAssessmentsTable).omit({ id: true, createdAt: true });
export type InsertRiskAssessment = z.infer<typeof insertRiskAssessmentSchema>;
export type RiskAssessment = typeof riskAssessmentsTable.$inferSelect;

export const marketImpactRunsTable = pgTable("market_impact_runs", {
  id: serial("id").primaryKey(),
  enterpriseId: integer("enterprise_id").notNull(),
  userId: integer("user_id").notNull(),
  competitorPriceChange: numeric("competitor_price_change", { precision: 8, scale: 2 }).notNull(),
  marketDemandChange: numeric("market_demand_change", { precision: 8, scale: 2 }).notNull(),
  ourPriceResponse: numeric("our_price_response", { precision: 8, scale: 2 }),
  estimatedSalesImpact: numeric("estimated_sales_impact", { precision: 8, scale: 2 }).notNull(),
  estimatedRevenueImpact: numeric("estimated_revenue_impact", { precision: 8, scale: 2 }).notNull(),
  estimatedProfitImpact: numeric("estimated_profit_impact", { precision: 8, scale: 2 }).notNull(),
  estimatedMarketShareChange: numeric("estimated_market_share_change", { precision: 8, scale: 2 }).notNull(),
  riskLevel: text("risk_level").notNull(),
  analysis: text("analysis").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMarketImpactRunSchema = createInsertSchema(marketImpactRunsTable).omit({ id: true, createdAt: true });
export type InsertMarketImpactRun = z.infer<typeof insertMarketImpactRunSchema>;
export type MarketImpactRun = typeof marketImpactRunsTable.$inferSelect;
