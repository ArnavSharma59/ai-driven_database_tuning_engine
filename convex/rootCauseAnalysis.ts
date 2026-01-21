import { internalQuery, internalMutation } from "./_generated/server";
import { v } from "convex/values";

// Root Cause Analysis Graph System
export const buildDependencyGraph = internalMutation({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    // Get all recent performance events
    const recentMetrics = await ctx.db
      .query("performanceMetrics")
      .withIndex("by_database_time", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .take(100);

    const recentActions = await ctx.db
      .query("tuningActions")
      .withIndex("by_database_type", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .take(50);

    const recentQueries = await ctx.db
      .query("queryPerformance")
      .withIndex("by_database_hash", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .take(200);

    // Build correlation matrix
    const correlations = analyzeCorrelations(recentMetrics, recentActions, recentQueries);
    
    // Create dependency nodes and edges
    const nodes = [
      ...recentActions.map(action => ({
        id: `action_${action._id}`,
        type: "action",
        timestamp: action.timestamp,
        data: action,
      })),
      ...identifyPerformanceEvents(recentMetrics).map(event => ({
        id: `event_${event.timestamp}`,
        type: "performance_event",
        timestamp: event.timestamp,
        data: event,
      })),
    ];

    const edges = correlations.map(corr => ({
      source: corr.source,
      target: corr.target,
      weight: corr.strength,
      type: corr.type,
    }));

    return await ctx.db.insert("dependencyGraphs", {
      databaseId: args.databaseId,
      nodes,
      edges,
      generatedAt: Date.now(),
      validUntil: Date.now() + (6 * 60 * 60 * 1000), // 6 hours
    });
  },
});

function analyzeCorrelations(metrics: any[], actions: any[], queries: any[]) {
  const correlations = [];
  
  // Analyze action-performance correlations
  for (const action of actions) {
    const preActionMetrics = metrics.filter(m => 
      m.timestamp >= action.timestamp - (30 * 60 * 1000) && 
      m.timestamp < action.timestamp
    );
    
    const postActionMetrics = metrics.filter(m => 
      m.timestamp >= action.timestamp && 
      m.timestamp <= action.timestamp + (60 * 60 * 1000)
    );

    if (preActionMetrics.length > 0 && postActionMetrics.length > 0) {
      const correlation = calculatePerformanceCorrelation(preActionMetrics, postActionMetrics);
      if (Math.abs(correlation) > 0.3) { // Significant correlation threshold
        correlations.push({
          source: `action_${action._id}`,
          target: `event_${postActionMetrics[0].timestamp}`,
          strength: Math.abs(correlation),
          type: correlation > 0 ? "positive_impact" : "negative_impact",
        });
      }
    }
  }

  return correlations;
}

function identifyPerformanceEvents(metrics: any[]) {
  const events = [];
  
  for (let i = 1; i < metrics.length; i++) {
    const current = metrics[i];
    const previous = metrics[i - 1];
    
    // Detect significant changes
    const cpuChange = Math.abs(current.cpuUsage - previous.cpuUsage);
    const latencyChange = Math.abs(current.queryLatency - previous.queryLatency);
    
    if (cpuChange > 20 || latencyChange > 100) {
      events.push({
        timestamp: current.timestamp,
        type: "performance_anomaly",
        severity: cpuChange > 30 || latencyChange > 200 ? "high" : "medium",
        metrics: current,
      });
    }
  }
  
  return events;
}

function calculatePerformanceCorrelation(before: any[], after: any[]): number {
  const beforeAvg = before.reduce((sum, m) => sum + m.cpuUsage + m.queryLatency, 0) / before.length;
  const afterAvg = after.reduce((sum, m) => sum + m.cpuUsage + m.queryLatency, 0) / after.length;
  
  return (afterAvg - beforeAvg) / beforeAvg;
}

export const performRootCauseAnalysis = internalQuery({
  args: {
    databaseId: v.id("databases"),
    anomalyTimestamp: v.number(),
  },
  handler: async (ctx, args) => {
    // Get the dependency graph
    const graph = await ctx.db
      .query("dependencyGraphs")
      .filter((q) => q.eq(q.field("databaseId"), args.databaseId))
      .order("desc")
      .first();

    if (!graph) {
      return { rootCauses: [], confidence: 0 };
    }

    // Find nodes around the anomaly time
    const relevantNodes = graph.nodes.filter(node => 
      Math.abs(node.timestamp - args.anomalyTimestamp) < (2 * 60 * 60 * 1000) // 2 hours
    );

    // Trace back through the dependency graph
    const rootCauses = [];
    
    for (const node of relevantNodes) {
      if (node.type === "action") {
        // Check if this action has strong correlations to performance events
        const outgoingEdges = graph.edges.filter(edge => edge.source === node.id);
        const strongImpacts = outgoingEdges.filter(edge => edge.weight > 0.5);
        
        if (strongImpacts.length > 0) {
          rootCauses.push({
            type: "tuning_action",
            actionId: node.data._id,
            actionType: node.data.type,
            confidence: Math.max(...strongImpacts.map(e => e.weight)),
            impact: strongImpacts[0].type,
            timestamp: node.timestamp,
          });
        }
      }
    }

    // Sort by confidence and recency
    rootCauses.sort((a, b) => {
      const confidenceDiff = b.confidence - a.confidence;
      if (Math.abs(confidenceDiff) < 0.1) {
        return Math.abs(a.timestamp - args.anomalyTimestamp) - Math.abs(b.timestamp - args.anomalyTimestamp);
      }
      return confidenceDiff;
    });

    return {
      rootCauses: rootCauses.slice(0, 5), // Top 5 candidates
      confidence: rootCauses.length > 0 ? rootCauses[0].confidence : 0,
      analysisTimestamp: Date.now(),
    };
  },
});

export const getImpactAnalysis = internalQuery({
  args: {
    databaseId: v.id("databases"),
    actionId: v.id("tuningActions"),
  },
  handler: async (ctx, args) => {
    const graph = await ctx.db
      .query("dependencyGraphs")
      .filter((q) => q.eq(q.field("databaseId"), args.databaseId))
      .order("desc")
      .first();

    if (!graph) {
      return { impactedComponents: [], riskScore: 0 };
    }

    const actionNodeId = `action_${args.actionId}`;
    const impactedComponents = [];

    // Find all nodes affected by this action
    const directImpacts = graph.edges.filter(edge => edge.source === actionNodeId);
    
    for (const edge of directImpacts) {
      const targetNode = graph.nodes.find(n => n.id === edge.target);
      if (targetNode) {
        impactedComponents.push({
          component: targetNode.type,
          impactStrength: edge.weight,
          impactType: edge.type,
          timestamp: targetNode.timestamp,
        });
      }
    }

    // Calculate cascading effects
    const cascadingEffects = findCascadingEffects(graph, directImpacts);
    
    const totalRiskScore = (
      impactedComponents.reduce((sum, comp) => sum + comp.impactStrength, 0) +
      cascadingEffects.length * 0.1
    ) / (impactedComponents.length + 1);

    return {
      impactedComponents,
      cascadingEffects,
      riskScore: Math.min(totalRiskScore, 1.0),
      totalAffectedSystems: impactedComponents.length + cascadingEffects.length,
    };
  },
});

function findCascadingEffects(graph: any, directImpacts: any[]): any[] {
  const cascading = [];
  
  for (const impact of directImpacts) {
    const secondaryImpacts = graph.edges.filter((edge: any) => edge.source === impact.target);
    cascading.push(...secondaryImpacts);
  }
  
  return cascading;
}
