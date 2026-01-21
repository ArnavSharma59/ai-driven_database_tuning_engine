"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

export const analyzePerformance = internalAction({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    // Get recent performance data
    const metrics = await ctx.runQuery(internal.aiHelpers.getRecentMetrics, {
      databaseId: args.databaseId,
    });

    if (!metrics || metrics.length === 0) return null;

    // Prepare data for AI analysis
    const metricsData = metrics.map(m => ({
      timestamp: new Date(m.timestamp).toISOString(),
      cpu: m.cpuUsage,
      memory: m.memoryUsage,
      latency: m.queryLatency,
      throughput: m.throughput,
      cacheHit: m.cacheHitRatio,
    }));

    const prompt = `
Analyze this database performance data and predict potential bottlenecks:

${JSON.stringify(metricsData, null, 2)}

Based on the trends, identify:
1. Current performance issues
2. Predicted bottlenecks in the next 24 hours
3. Recommended tuning actions

Respond in JSON format:
{
  "predictions": [
    {
      "type": "bottleneck_type",
      "severity": "low|medium|high|critical",
      "description": "detailed description",
      "confidence": 0.85,
      "timeToImpact": "hours_until_issue",
      "recommendations": ["action1", "action2"]
    }
  ],
  "tuningActions": [
    {
      "type": "index_creation|cache_resize|query_optimization",
      "priority": "low|medium|high",
      "action": "specific action to take",
      "expectedImprovement": "percentage improvement expected"
    }
  ]
}`;

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4.1-nano",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
      });

      const analysis = JSON.parse(response.choices[0].message.content || "{}");

      // Store predictions
      for (const prediction of analysis.predictions || []) {
        await ctx.runMutation(internal.aiHelpers.storePrediction, {
          databaseId: args.databaseId,
          prediction,
        });
      }

      // Execute auto-tuning actions if enabled
      const config = await ctx.runQuery(internal.aiHelpers.getTuningConfig, {
        databaseId: args.databaseId,
      });

      if (config?.autoTuningEnabled) {
        for (const action of analysis.tuningActions || []) {
          if (action.priority === "high" || action.priority === "medium") {
            await ctx.runMutation(internal.aiHelpers.executeTuningAction, {
              databaseId: args.databaseId,
              action,
            });
          }
        }
      }

      return analysis;
    } catch (error) {
      console.error("AI analysis failed:", error);
      return null;
    }
  },
});
