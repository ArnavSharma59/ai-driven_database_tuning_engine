import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("databases")
      .withIndex("by_user", (q) => q.eq("createdBy", userId))
      .collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    type: v.string(),
    connectionString: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const databaseId = await ctx.db.insert("databases", {
      name: args.name,
      type: args.type,
      connectionString: args.connectionString,
      isActive: true,
      createdBy: userId,
    });

    // Create default tuning configuration
    await ctx.db.insert("tuningConfigs", {
      databaseId,
      autoTuningEnabled: true,
      aggressiveness: "moderate",
      thresholds: {
        cpuThreshold: 80,
        memoryThreshold: 85,
        latencyThreshold: 1000,
        cacheHitRatioThreshold: 90,
      },
      allowedActions: ["index_creation", "cache_resize", "query_optimization"],
      monitoringInterval: 60,
      predictionWindow: 24,
    });

    return databaseId;
  },
});

export const getMetrics = query({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    // Get latest metrics (last 24 hours)
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
    
    return await ctx.db
      .query("performanceMetrics")
      .withIndex("by_database_time", (q) => 
        q.eq("databaseId", args.databaseId).gt("timestamp", oneDayAgo)
      )
      .order("desc")
      .take(100);
  },
});

export const getCurrentStatus = query({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    // Get latest metrics
    const latestMetrics = await ctx.db
      .query("performanceMetrics")
      .withIndex("by_database_time", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .first();

    // Get active predictions
    const predictions = await ctx.db
      .query("predictions")
      .withIndex("by_database_severity", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .take(5);

    // Get recent tuning actions
    const recentActions = await ctx.db
      .query("tuningActions")
      .withIndex("by_database_type", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .take(10);

    // Get unread alerts
    const unreadAlerts = await ctx.db
      .query("alerts")
      .withIndex("by_database_unread", (q) => 
        q.eq("databaseId", args.databaseId).eq("isRead", false)
      )
      .collect();

    return {
      latestMetrics,
      predictions,
      recentActions,
      unreadAlerts,
    };
  },
});
