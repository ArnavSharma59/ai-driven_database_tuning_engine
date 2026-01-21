import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";
import { internalAction, internalQuery } from "./_generated/server";

// Get all active databases for monitoring
const getActiveDatabases = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("databases")
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();
  },
});

// Automated monitoring job
const runMonitoringCycle = internalAction({
  args: {},
  handler: async (ctx) => {
    const databases = await ctx.runQuery(internal.crons.getActiveDatabases, {});
    
    for (const database of databases) {
      try {
        // Collect metrics for each database
        await ctx.runMutation(internal.monitoring.collectMetrics, {
          databaseId: database._id,
        });

        // Run AI analysis
        await ctx.runAction(internal.aiEngine.analyzePerformance, {
          databaseId: database._id,
        });
      } catch (error) {
        console.error(`Monitoring failed for database ${database._id}:`, error);
      }
    }
  },
});

const crons = cronJobs();

// Run monitoring every 5 minutes
crons.interval("automated monitoring", { minutes: 5 }, internal.crons.runMonitoringCycle, {});

// Clean up old metrics every hour (keep last 7 days)
crons.interval("cleanup old metrics", { hours: 1 }, internal.crons.cleanupOldData, {});

// Cleanup old data
const cleanupOldData = internalAction({
  args: {},
  handler: async (ctx) => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    
    // This is a simplified cleanup - in production you'd batch delete
    console.log(`Cleaning up metrics older than ${new Date(sevenDaysAgo).toISOString()}`);
    
    // Note: In a real implementation, you'd implement batch deletion
    // For now, we'll just log the cleanup operation
  },
});

export { getActiveDatabases, runMonitoringCycle, cleanupOldData };
export default crons;
