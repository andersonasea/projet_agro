import type { Response } from "express";
import type { AuthRequest } from "../lib/auth.js";
import { getPrismaClient } from "../lib/prisma.js";
import { sendError, sendSuccess } from "../lib/response.js";

export async function getDashboard(req: AuthRequest, res: Response) {
  if (!req.user || req.user.role !== "ADMIN") {
    return sendError(res, 403, "FORBIDDEN", "Accès admin requis");
  }

  const prisma = getPrismaClient();
  const [users, listings, orders, recentOrders] = await Promise.all([
    prisma.user.count(),
    prisma.listing.count(),
    prisma.order.count(),
    prisma.order.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: {
        listing: { select: { title: true } },
        buyer: { select: { name: true, phone: true } },
        seller: { select: { name: true, phone: true } },
      },
    }),
  ]);

  return sendSuccess(res, {
    stats: { users, listings, orders },
    recentOrders,
  });
}
