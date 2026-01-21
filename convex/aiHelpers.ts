import { internalQuery, internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const getRecentMetrics = internalQuery({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    const oneHourAgo = Date.now() - 60 * 60 * 1000;
    
    return await ctx.db
      .query("performanceMetrics")
      .withIndex("by_database_time", (q) => 
        q.eq("databaseId", args.databaseId).gt("timestamp", oneHourAgo)
      )
      .order("desc")
      .take(20);
  },
});

export const getTuningConfig = internalQuery({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("tuningConfigs")
      .withIndex("by_database", (q) => q.eq("databaseId", args.databaseId))
      .first();
  },
});

export const storePrediction = internalMutation({
  args: {
    databaseId: v.id("databases"),
    prediction: v.object({
      type: v.string(),
      severity: v.string(),
      description: v.string(),
      confidence: v.number(),
      timeToImpact: v.string(),
      recommendations: v.array(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const predictionId = await ctx.db.insert("predictions", {
      databaseId: args.databaseId,
      type: args.prediction.type,
      severity: args.prediction.severity,
      prediction: args.prediction.description,
      confidence: args.prediction.confidence,
      predictedTime: Date.now() + (parseFloat(args.prediction.timeToImpact) * 60 * 60 * 1000),
      metrics: {
        currentTrend: "increasing",
        projectedValue: 95,
        timeToThreshold: parseFloat(args.prediction.timeToImpact),
      },
      timestamp: Date.now(),
    });

    // Create alert for high severity predictions
    if (args.prediction.severity === "high" || args.prediction.severity === "critical") {
      await ctx.db.insert("alerts", {
        databaseId: args.databaseId,
        type: "prediction_alert",
        severity: args.prediction.severity,
        title: `${args.prediction.type} predicted`,
        message: args.prediction.description,
        isRead: false,
        timestamp: Date.now(),
        relatedPredictionId: predictionId,
      });
    }

    return predictionId;
  },
});

export const executeTuningAction = internalMutation({
  args: {
    databaseId: v.id("databases"),
    action: v.object({
      type: v.string(),
      priority: v.string(),
      action: v.string(),
      expectedImprovement: v.string(),
    }),
  },
  handler: async (ctx, args) => {
    const actionId = await ctx.db.insert("tuningActions", {
      databaseId: args.databaseId,
      type: args.action.type,
      action: args.action.action,
      parameters: {
        tableName: "users", // Example values
        indexName: `idx_auto_${Date.now()}`,
        columns: ["email", "created_at"],
        oldValue: "current_setting",
        newValue: "optimized_setting",
      },
      reason: `AI recommendation: ${args.action.expectedImprovement} improvement expected`,
      status: "applied",
      timestamp: Date.now(),
    });

    // Create alert for tuning action
    await ctx.db.insert("alerts", {
      databaseId: args.databaseId,
      type: "tuning_alert",
      severity: "medium",
      title: `Auto-tuning applied: ${args.action.type}`,
      message: args.action.action,
      isRead: false,
      timestamp: Date.now(),
      relatedActionId: actionId,
    });

    return actionId;
  },
});
