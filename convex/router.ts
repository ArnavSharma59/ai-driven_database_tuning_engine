import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const http = httpRouter();

// Webhook endpoint for external database monitoring systems
http.route({
  path: "/webhook/metrics",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const body = await request.json();
      const { databaseId, metrics } = body;

      if (!databaseId || !metrics) {
        return new Response("Missing required fields", { status: 400 });
      }

      // Store the metrics
      await ctx.runMutation(internal.monitoring.collectMetrics, {
        databaseId,
      });

      // Trigger AI analysis
      await ctx.runAction(internal.aiEngine.analyzePerformance, {
        databaseId,
      });

      return new Response(JSON.stringify({ status: "success" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Webhook error:", error);
      return new Response("Internal server error", { status: 500 });
    }
  }),
});

// Health check endpoint
http.route({
  path: "/health",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    return new Response(JSON.stringify({ 
      status: "healthy",
      timestamp: Date.now() 
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

export default http;
