import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const getUnreadAlerts = query({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("alerts")
      .withIndex("by_database_unread", (q) => 
        q.eq("databaseId", args.databaseId).eq("isRead", false)
      )
      .order("desc")
      .collect();
  },
});

export const markAsRead = mutation({
  args: { alertId: v.id("alerts") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    await ctx.db.patch(args.alertId, { isRead: true });
    return null;
  },
});

export const getAllAlerts = query({
  args: { databaseId: v.id("databases") },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    return await ctx.db
      .query("alerts")
      .withIndex("by_database_unread", (q) => q.eq("databaseId", args.databaseId))
      .order("desc")
      .take(50);
  },
});
