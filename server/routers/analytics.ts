import { z } from "zod";
import { and, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { adminOnlyProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { deliveries, notifications, referralInvites, users } from "../../drizzle/schema";

function requireTenant(ctx: any): number {
  const tenantId = Number(ctx.user?.tenantId || 0);
  if (!tenantId) throw new TRPCError({ code: "FORBIDDEN", message: "Conta sem empresa vinculada." });
  return tenantId;
}

function scopeClause(ctx: any) {
  if (ctx.user?.role === "owner") return eq(notifications.createdBy, Number(ctx.user.id));
  return and(
    eq(notifications.tenantId, requireTenant(ctx)),
    eq(notifications.createdBy, Number(ctx.user.id)),
  );
}

const periodSchema = z.enum(["7", "30", "90", "all"]).default("30");

export const analyticsRouter = router({
  overview: adminOnlyProcedure
    .input(z.object({ period: periodSchema }))
    .query(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Banco indisponível." });

      const since = input.period === "all"
        ? null
        : new Date(Date.now() - Number(input.period) * 24 * 60 * 60 * 1000);

      const notificationWhere = since
        ? and(scopeClause(ctx), gte(notifications.createdAt, since))
        : scopeClause(ctx);

      const scopedNotifications = await db
        .select({
          id: notifications.id,
          title: notifications.title,
          createdAt: notifications.createdAt,
          feedbackOptions: notifications.feedbackOptions,
        })
        .from(notifications)
        .where(notificationWhere)
        .orderBy(desc(notifications.createdAt));

      const notificationIds = scopedNotifications.map((row) => Number(row.id));
      if (!notificationIds.length) {
        return {
          period: input.period,
          summary: { campaigns: 0, sent: 0, delivered: 0, read: 0, unread: 0, failed: 0, reactions: 0, openRate: 0, reactionRate: 0 },
          funnel: [], campaigns: [], reactions: [], referrals: { total: 0, opened: 0, accepted: 0, pending: 0, conversionRate: 0 },
          engagedUsers: [], recentReads: [],
        };
      }

      const deliveryRows = await db
        .select({
          notificationId: deliveries.notificationId,
          userId: deliveries.userId,
          status: deliveries.status,
          isRead: deliveries.isRead,
          deliveredAt: deliveries.deliveredAt,
          readAt: deliveries.readAt,
          feedback: deliveries.feedback,
          feedbackAt: deliveries.feedbackAt,
        })
        .from(deliveries)
        .where(inArray(deliveries.notificationId, notificationIds));

      const byNotification = new Map<number, { total: number; delivered: number; read: number; failed: number; reactions: number }>();
      const reactionCounts = new Map<string, number>();
      const userStats = new Map<number, { read: number; reactions: number; lastReadAt: Date | null }>();

      let delivered = 0;
      let read = 0;
      let failed = 0;
      let reactions = 0;

      for (const row of deliveryRows as any[]) {
        const nid = Number(row.notificationId);
        const current = byNotification.get(nid) ?? { total: 0, delivered: 0, read: 0, failed: 0, reactions: 0 };
        current.total += 1;
        const isFailed = String(row.status) === "failed";
        const isRead = Boolean(row.isRead) || String(row.status) === "read";
        const isDelivered = !isFailed && (Boolean(row.deliveredAt) || ["sent", "delivered", "read"].includes(String(row.status)));
        if (isFailed) { failed += 1; current.failed += 1; }
        if (isDelivered) { delivered += 1; current.delivered += 1; }
        if (isRead) {
          read += 1; current.read += 1;
          const uid = Number(row.userId);
          const stats = userStats.get(uid) ?? { read: 0, reactions: 0, lastReadAt: null };
          stats.read += 1;
          if (row.readAt && (!stats.lastReadAt || new Date(row.readAt) > stats.lastReadAt)) stats.lastReadAt = new Date(row.readAt);
          userStats.set(uid, stats);
        }
        if (row.feedback) {
          reactions += 1; current.reactions += 1;
          const key = String(row.feedback);
          reactionCounts.set(key, (reactionCounts.get(key) ?? 0) + 1);
          const uid = Number(row.userId);
          const stats = userStats.get(uid) ?? { read: 0, reactions: 0, lastReadAt: null };
          stats.reactions += 1;
          userStats.set(uid, stats);
        }
        byNotification.set(nid, current);
      }

      const total = deliveryRows.length;
      const unread = Math.max(0, delivered - read);
      const optionLabels = new Map<string, { label: string; emoji: string }>();
      for (const notification of scopedNotifications as any[]) {
        const options = Array.isArray(notification.feedbackOptions) ? notification.feedbackOptions : [];
        for (const option of options) {
          if (option?.key && !optionLabels.has(String(option.key))) {
            optionLabels.set(String(option.key), { label: String(option.label || option.key), emoji: String(option.emoji || "💬") });
          }
        }
      }

      const topCampaigns = scopedNotifications.slice(0, 100).map((notification: any) => {
        const stats = byNotification.get(Number(notification.id)) ?? { total: 0, delivered: 0, read: 0, failed: 0, reactions: 0 };
        return {
          id: Number(notification.id), title: notification.title, createdAt: notification.createdAt, ...stats,
          openRate: stats.delivered ? Math.round((stats.read / stats.delivered) * 1000) / 10 : 0,
          reactionRate: stats.read ? Math.round((stats.reactions / stats.read) * 1000) / 10 : 0,
        };
      }).sort((a, b) => b.read - a.read).slice(0, 10);

      const topUserIds = Array.from(userStats.entries())
        .sort((a, b) => (b[1].read + b[1].reactions * 2) - (a[1].read + a[1].reactions * 2))
        .slice(0, 10)
        .map(([id]) => id);
      const userRows = topUserIds.length
        ? await db.select({ id: users.id, name: users.name, email: users.email, openId: users.openId }).from(users).where(inArray(users.id, topUserIds))
        : [];
      const usersById = new Map(userRows.map((u: any) => [Number(u.id), u]));
      const engagedUsers = topUserIds.map((id) => ({
        userId: id,
        name: usersById.get(id)?.name || usersById.get(id)?.openId || `Usuário #${id}`,
        email: usersById.get(id)?.email || null,
        ...userStats.get(id)!,
      }));

      const latestReadRows = (deliveryRows as any[])
        .filter((row) => row.readAt)
        .sort((a, b) => new Date(b.readAt).getTime() - new Date(a.readAt).getTime())
        .slice(0, 15);
      const latestUserIds = Array.from(new Set(latestReadRows.map((row) => Number(row.userId))));
      const latestUsers = latestUserIds.length
        ? await db.select({ id: users.id, name: users.name, openId: users.openId }).from(users).where(inArray(users.id, latestUserIds))
        : [];
      const latestUsersById = new Map(latestUsers.map((u: any) => [Number(u.id), u]));
      const notificationById = new Map(scopedNotifications.map((n: any) => [Number(n.id), n]));
      const recentReads = latestReadRows.map((row) => ({
        userId: Number(row.userId),
        userName: latestUsersById.get(Number(row.userId))?.name || latestUsersById.get(Number(row.userId))?.openId || `Usuário #${row.userId}`,
        notificationId: Number(row.notificationId),
        notificationTitle: notificationById.get(Number(row.notificationId))?.title || "Notificação",
        readAt: row.readAt,
      }));

      let referrals = { total: 0, opened: 0, accepted: 0, pending: 0, conversionRate: 0 };
      if (ctx.user?.role !== "owner" && ctx.user?.tenantId) {
        const referralWhere = since
          ? and(eq(referralInvites.tenantId, Number(ctx.user.tenantId)), eq(referralInvites.adminId, Number(ctx.user.id)), gte(referralInvites.createdAt, since))
          : and(eq(referralInvites.tenantId, Number(ctx.user.tenantId)), eq(referralInvites.adminId, Number(ctx.user.id)));
        const referralRows = await db.select({ status: referralInvites.status, openedAt: referralInvites.openedAt }).from(referralInvites).where(referralWhere);
        const accepted = referralRows.filter((r: any) => r.status === "accepted").length;
        const opened = referralRows.filter((r: any) => Boolean(r.openedAt)).length;
        referrals = {
          total: referralRows.length,
          opened,
          accepted,
          pending: referralRows.filter((r: any) => ["pending", "opened"].includes(String(r.status))).length,
          conversionRate: referralRows.length ? Math.round((accepted / referralRows.length) * 1000) / 10 : 0,
        };
      }

      return {
        period: input.period,
        summary: {
          campaigns: scopedNotifications.length,
          sent: total,
          delivered,
          read,
          unread,
          failed,
          reactions,
          openRate: delivered ? Math.round((read / delivered) * 1000) / 10 : 0,
          reactionRate: read ? Math.round((reactions / read) * 1000) / 10 : 0,
        },
        funnel: [
          { name: "Enviadas", value: total },
          { name: "Entregues", value: delivered },
          { name: "Lidas", value: read },
          { name: "Reagiram", value: reactions },
        ],
        campaigns: topCampaigns,
        reactions: Array.from(reactionCounts.entries())
          .map(([key, count]) => ({ key, count, label: optionLabels.get(key)?.label || key, emoji: optionLabels.get(key)?.emoji || "💬" }))
          .sort((a, b) => b.count - a.count),
        referrals,
        engagedUsers,
        recentReads,
      };
    }),
});
