import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Safety & Guardrails System
export const createSafetyCheckpoint = internalMutation({
  args: {
    databaseId: v.id("databases"),
    actionId: v.id("tuningActions"),
    preActionMetrics: v.object({
      cpuUsage: v.number(),
      memoryUsage: v.number(),
      queryLatency: v.number(),
      throughput: v.number(),
      cacheHitRatio: v.number(),
    }),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("safetyCheckpoints", {
      databaseId: args.databaseId,
      actionId: args.actionId,
      preActionMetrics: args.preActionMetrics,
      createdAt: Date.now(),
      status: "active",
      rollbackWindow: Date.now() + (2 * 60 * 60 * 1000), // 2 hour rollback window
    });
  },
});

export const evaluateActionSafety = internalQuery({
  args: {
    databaseId: v.id("databases"),
    actionId: v.id("tuningActions"),
  },
  handler: async (ctx, args) => {
    const checkpoint = await ctx.db
      .query("safetyCheckpoints")
      .filter((q) => q.eq(q.field("actionId"), args.actionId))
      .first();

    if (!checkpoint) {
      return { safe: false, reason: "No safety checkpoint found" };
    }

    // Get current metrics
    const currentMetrics = await ctx.db
      .query("performanceMetrics")
      .withIndex("by_database_time", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .first();

    if (!currentMetrics) {
      return { safe: false, reason: "No current metrics available" };
    }

    // Calculate performance degradation
    const degradation = {
      cpu: ((currentMetrics.cpuUsage - checkpoint.preActionMetrics.cpuUsage) / checkpoint.preActionMetrics.cpuUsage) * 100,
      memory: ((currentMetrics.memoryUsage - checkpoint.preActionMetrics.memoryUsage) / checkpoint.preActionMetrics.memoryUsage) * 100,
      latency: ((currentMetrics.queryLatency - checkpoint.preActionMetrics.queryLatency) / checkpoint.preActionMetrics.queryLatency) * 100,
      throughput: ((checkpoint.preActionMetrics.throughput - currentMetrics.throughput) / checkpoint.preActionMetrics.throughput) * 100,
    };

    // Safety thresholds
    const safetyViolations = [];
    if (degradation.cpu > 25) safetyViolations.push(`CPU increased by ${degradation.cpu.toFixed(1)}%`);
    if (degradation.memory > 20) safetyViolations.push(`Memory increased by ${degradation.memory.toFixed(1)}%`);
    if (degradation.latency > 50) safetyViolations.push(`Latency increased by ${degradation.latency.toFixed(1)}%`);
    if (degradation.throughput > 30) safetyViolations.push(`Throughput decreased by ${degradation.throughput.toFixed(1)}%`);

    const isSafe = safetyViolations.length === 0;

    return {
      safe: isSafe,
      degradation,
      violations: safetyViolations,
      recommendation: isSafe ? "CONTINUE" : "ROLLBACK_REQUIRED",
      rollbackWindowExpired: Date.now() > checkpoint.rollbackWindow,
    };
  },
});

export const initiateRollback = internalMutation({
  args: {
    actionId: v.id("tuningActions"),
    reason: v.string(),
  },
  handler: async (ctx, args) => {
    // Mark action as failed and requiring rollback
    await ctx.db.patch(args.actionId, {
      status: "rollback_required",
    });

    // Create rollback action
    const originalAction = await ctx.db.get(args.actionId);
    if (!originalAction) throw new Error("Original action not found");

    const rollbackActionId = await ctx.db.insert("tuningActions", {
      databaseId: originalAction.databaseId,
      type: `rollback_${originalAction.type}`,
      action: `Rollback: ${originalAction.action}`,
      parameters: originalAction.parameters,
      reason: `Safety rollback: ${args.reason}`,
      status: "pending",
      timestamp: Date.now(),
    });

    // Create critical alert
    await ctx.db.insert("alerts", {
      databaseId: originalAction.databaseId,
      type: "safety_alert",
      severity: "critical",
      title: "Automatic Rollback Initiated",
      message: `Action ${originalAction.type} rolled back due to: ${args.reason}`,
      isRead: false,
      timestamp: Date.now(),
      relatedActionId: rollbackActionId,
    });

    return rollbackActionId;
  },
});

export const getBlastRadiusAssessment = internalQuery({
  args: {
    databaseId: v.id("databases"),
    actionType: v.string(),
  },
  handler: async (ctx, args) => {
    // Assess potential blast radius based on action type and database state
    const blastRadius = {
      "index_creation": { scope: "table", impact: "medium", reversible: true },
      "index_removal": { scope: "table", impact: "high", reversible: false },
      "cache_resize": { scope: "instance", impact: "medium", reversible: true },
      "query_optimization": { scope: "query", impact: "low", reversible: true },
    }[args.actionType] || { scope: "unknown", impact: "high", reversible: false };

    // Get database workload characteristics
    const recentQueries = await ctx.db
      .query("queryPerformance")
      .withIndex("by_database_hash", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .take(100);

    const workloadRisk = recentQueries.length > 50 ? "high" : recentQueries.length > 20 ? "medium" : "low";

    return {
      ...blastRadius,
      workloadRisk,
      affectedQueries: recentQueries.length,
      riskScore: calculateBlastRadiusRisk(blastRadius, workloadRisk),
    };
  },
});

function calculateBlastRadiusRisk(blastRadius: any, workloadRisk: string): number {
  const scopeRisk = (blastRadius.scope === "query" ? 0.2 : 
                    blastRadius.scope === "table" ? 0.5 : 
                    blastRadius.scope === "instance" ? 0.8 : 1.0);
  const impactRisk = (blastRadius.impact === "low" ? 0.2 : 
                     blastRadius.impact === "medium" ? 0.5 : 0.8);
  const workloadMultiplier = (workloadRisk === "low" ? 1.0 : 
                             workloadRisk === "medium" ? 1.2 : 1.5);
  const reversibilityPenalty = blastRadius.reversible ? 0 : 0.3;

  return Math.min((scopeRisk + impactRisk + reversibilityPenalty) * workloadMultiplier, 1.0);
}

export const getSafetyStatus = mutation({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const activeCheckpoints = await ctx.db
      .query("safetyCheckpoints")
      .filter((q) => 
        q.and(
          q.eq(q.field("databaseId"), args.databaseId),
          q.eq(q.field("status"), "active")
        )
      )
      .collect();

    const rollbackActions = await ctx.db
      .query("tuningActions")
      .withIndex("by_database_type", (q) => q.eq("databaseId", args.databaseId))
      .filter((q) => q.eq(q.field("status"), "rollback_required"))
      .collect();

    return {
      activeCheckpoints: activeCheckpoints.length,
      pendingRollbacks: rollbackActions.length,
      safetyMode: rollbackActions.length > 0 ? "RESTRICTED" : "NORMAL",
    };
  },
});
