import { internalQuery, internalMutation, query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Ground-Truth & Validation Layer
export const establishBaseline = internalMutation({
  args: { 
    databaseId: v.id("databases"),
    duration: v.number(), // hours to collect baseline
  },
  handler: async (ctx, args) => {
    const endTime = Date.now();
    const startTime = endTime - (args.duration * 60 * 60 * 1000);
    
    // Get metrics from baseline period
    const baselineMetrics = await ctx.db
      .query("performanceMetrics")
      .withIndex("by_database_time", (q) => 
        q.eq("databaseId", args.databaseId)
         .gte("timestamp", startTime)
         .lte("timestamp", endTime)
      )
      .collect();

    if (baselineMetrics.length === 0) {
      throw new Error("Insufficient data for baseline establishment");
    }

    // Calculate statistical baselines
    const baseline = {
      cpuUsage: {
        mean: baselineMetrics.reduce((sum, m) => sum + m.cpuUsage, 0) / baselineMetrics.length,
        p95: calculatePercentile(baselineMetrics.map(m => m.cpuUsage), 95),
        p99: calculatePercentile(baselineMetrics.map(m => m.cpuUsage), 99),
      },
      memoryUsage: {
        mean: baselineMetrics.reduce((sum, m) => sum + m.memoryUsage, 0) / baselineMetrics.length,
        p95: calculatePercentile(baselineMetrics.map(m => m.memoryUsage), 95),
        p99: calculatePercentile(baselineMetrics.map(m => m.memoryUsage), 99),
      },
      queryLatency: {
        mean: baselineMetrics.reduce((sum, m) => sum + m.queryLatency, 0) / baselineMetrics.length,
        p95: calculatePercentile(baselineMetrics.map(m => m.queryLatency), 95),
        p99: calculatePercentile(baselineMetrics.map(m => m.queryLatency), 99),
      },
      throughput: {
        mean: baselineMetrics.reduce((sum, m) => sum + m.throughput, 0) / baselineMetrics.length,
        p5: calculatePercentile(baselineMetrics.map(m => m.throughput), 5),
        p10: calculatePercentile(baselineMetrics.map(m => m.throughput), 10),
      },
    };

    return await ctx.db.insert("performanceBaselines", {
      databaseId: args.databaseId,
      baseline,
      establishedAt: Date.now(),
      sampleSize: baselineMetrics.length,
      validUntil: Date.now() + (30 * 24 * 60 * 60 * 1000), // 30 days
    });
  },
});

function calculatePercentile(values: number[], percentile: number): number {
  const sorted = values.sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return sorted[index] || 0;
}

export const validateTuningAction = internalQuery({
  args: {
    databaseId: v.id("databases"),
    actionType: v.string(),
    expectedImprovement: v.number(),
  },
  handler: async (ctx, args) => {
    // Get current baseline
    const baseline = await ctx.db
      .query("performanceBaselines")
      .withIndex("by_database", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .first();

    if (!baseline) {
      return { valid: false, reason: "No baseline established" };
    }

    // Check if baseline is still valid
    if (Date.now() > baseline.validUntil) {
      return { valid: false, reason: "Baseline expired, re-establishment required" };
    }

    // Validate against historical success rates
    const historicalActions = await ctx.db
      .query("tuningActions")
      .withIndex("by_database_type", (q) => 
        q.eq("databaseId", args.databaseId).eq("type", args.actionType)
      )
      .filter((q) => q.neq(q.field("performanceImpact"), undefined))
      .collect();

    const successRate = historicalActions.length > 0 
      ? historicalActions.filter(a => a.performanceImpact!.improvement! > 0).length / historicalActions.length
      : 0.5; // Default 50% if no history

    const riskScore = calculateRiskScore(args.actionType, args.expectedImprovement, successRate);

    return {
      valid: riskScore < 0.7, // Threshold for high-risk actions
      riskScore,
      successRate,
      recommendation: riskScore > 0.8 ? "REJECT" : riskScore > 0.5 ? "HUMAN_REVIEW" : "APPROVE",
    };
  },
});

function calculateRiskScore(actionType: string, expectedImprovement: number, successRate: number): number {
  const typeRisk = {
    "index_creation": 0.2,
    "index_removal": 0.6,
    "cache_resize": 0.4,
    "query_optimization": 0.3,
  }[actionType] || 0.5;

  const improvementRisk = expectedImprovement > 50 ? 0.8 : expectedImprovement > 20 ? 0.4 : 0.2;
  const historyRisk = 1 - successRate;

  return (typeRisk + improvementRisk + historyRisk) / 3;
}

export const getValidationStatus = query({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const baseline = await ctx.db
      .query("performanceBaselines")
      .withIndex("by_database", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .first();

    return {
      hasBaseline: !!baseline,
      baselineValid: baseline ? Date.now() < baseline.validUntil : false,
      baselineAge: baseline ? Date.now() - baseline.establishedAt : null,
      sampleSize: baseline?.sampleSize || 0,
    };
  },
});
