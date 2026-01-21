import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // Database instances being monitored
  databases: defineTable({
    name: v.string(),
    type: v.string(), // postgres, mysql, mongodb, etc.
    connectionString: v.string(),
    isActive: v.boolean(),
    createdBy: v.id("users"),
  }).index("by_user", ["createdBy"]),

  // Performance metrics collected over time
  performanceMetrics: defineTable({
    databaseId: v.id("databases"),
    timestamp: v.number(),
    cpuUsage: v.number(),
    memoryUsage: v.number(),
    diskIO: v.number(),
    queryLatency: v.number(),
    throughput: v.number(),
    activeConnections: v.number(),
    cacheHitRatio: v.number(),
    indexUsage: v.object({
      totalIndexes: v.number(),
      unusedIndexes: v.number(),
      duplicateIndexes: v.number(),
    }),
  }).index("by_database_time", ["databaseId", "timestamp"]),

  // Query performance tracking
  queryPerformance: defineTable({
    databaseId: v.id("databases"),
    queryHash: v.string(),
    queryText: v.string(),
    executionTime: v.number(),
    frequency: v.number(),
    timestamp: v.number(),
    planCost: v.optional(v.number()),
    indexesUsed: v.array(v.string()),
  }).index("by_database_hash", ["databaseId", "queryHash"])
   .index("by_execution_time", ["executionTime"]),

  // AI predictions and recommendations
  predictions: defineTable({
    databaseId: v.id("databases"),
    type: v.string(), // "bottleneck", "performance_degradation", "resource_exhaustion"
    severity: v.string(), // "low", "medium", "high", "critical"
    prediction: v.string(),
    confidence: v.number(),
    predictedTime: v.number(),
    metrics: v.object({
      currentTrend: v.string(),
      projectedValue: v.number(),
      timeToThreshold: v.optional(v.number()),
    }),
    timestamp: v.number(),
  }).index("by_database_severity", ["databaseId", "severity"]),

  // Auto-tuning actions taken
  tuningActions: defineTable({
    databaseId: v.id("databases"),
    type: v.string(), // "index_creation", "index_removal", "cache_resize", "query_optimization"
    action: v.string(),
    parameters: v.object({
      tableName: v.optional(v.string()),
      indexName: v.optional(v.string()),
      columns: v.optional(v.array(v.string())),
      oldValue: v.optional(v.string()),
      newValue: v.optional(v.string()),
    }),
    reason: v.string(),
    status: v.string(), // "pending", "applied", "failed", "reverted"
    performanceImpact: v.optional(v.object({
      beforeMetrics: v.object({
        latency: v.number(),
        throughput: v.number(),
      }),
      afterMetrics: v.optional(v.object({
        latency: v.number(),
        throughput: v.number(),
      })),
      improvement: v.optional(v.number()),
    })),
    timestamp: v.number(),
  }).index("by_database_type", ["databaseId", "type"])
   .index("by_status", ["status"]),

  // Configuration settings for tuning engine
  tuningConfigs: defineTable({
    databaseId: v.id("databases"),
    autoTuningEnabled: v.boolean(),
    aggressiveness: v.string(), // "conservative", "moderate", "aggressive"
    thresholds: v.object({
      cpuThreshold: v.number(),
      memoryThreshold: v.number(),
      latencyThreshold: v.number(),
      cacheHitRatioThreshold: v.number(),
    }),
    allowedActions: v.array(v.string()),
    monitoringInterval: v.number(), // seconds
    predictionWindow: v.number(), // hours
  }).index("by_database", ["databaseId"]),

  // Alerts and notifications
  alerts: defineTable({
    databaseId: v.id("databases"),
    type: v.string(), // "performance_alert", "prediction_alert", "tuning_alert", "safety_alert"
    severity: v.string(),
    title: v.string(),
    message: v.string(),
    isRead: v.boolean(),
    timestamp: v.number(),
    relatedPredictionId: v.optional(v.id("predictions")),
    relatedActionId: v.optional(v.id("tuningActions")),
  }).index("by_database_unread", ["databaseId", "isRead"]),

  // Performance baselines for validation
  performanceBaselines: defineTable({
    databaseId: v.id("databases"),
    baseline: v.any(),
    establishedAt: v.number(),
    sampleSize: v.number(),
    validUntil: v.number(),
  }).index("by_database", ["databaseId"]),

  // Safety checkpoints for rollback capability
  safetyCheckpoints: defineTable({
    databaseId: v.id("databases"),
    actionId: v.id("tuningActions"),
    preActionMetrics: v.any(),
    createdAt: v.number(),
    status: v.string(),
    rollbackWindow: v.number(),
  }),

  // Workload profiles for workload awareness
  workloadProfiles: defineTable({
    databaseId: v.id("databases"),
    workloadType: v.string(),
    characteristics: v.any(),
    confidence: v.number(),
    profiledAt: v.number(),
    validUntil: v.number(),
  }),

  // Dependency graphs for root cause analysis
  dependencyGraphs: defineTable({
    databaseId: v.id("databases"),
    nodes: v.array(v.any()),
    edges: v.array(v.any()),
    generatedAt: v.number(),
    validUntil: v.number(),
  }),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
