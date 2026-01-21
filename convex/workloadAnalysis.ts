
import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const classifyWorkload = internalMutation({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    const queries = await ctx.db
      .query("queryPerformance")
      .withIndex("by_database_hash", (q) => q.eq("databaseId", args.databaseId))
      .take(100);

    const metrics = await ctx.db
      .query("performanceMetrics")
      .withIndex("by_database_time", (q) => q.eq("databaseId", args.databaseId))
      .take(50);

    const workloadType = queries.length > 50 ? "HIGH_VOLUME" : "STANDARD";
    
    return await ctx.db.insert("workloadProfiles", {
      databaseId: args.databaseId,
      workloadType,
      characteristics: { queryCount: queries.length, metricCount: metrics.length },
      confidence: 0.8,
      profiledAt: Date.now(),
      validUntil: Date.now() + (24 * 60 * 60 * 1000),
    });
  },
});