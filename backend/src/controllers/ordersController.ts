import type { Response } from "express";
import {
  createOrderSchema,
  payOrderSchema,
  updateOrderStatusSchema,
} from "../models/schemas.js";
import type { AuthRequest } from "../lib/auth.js";
import { computeCommission } from "../lib/commission.js";
import { getPrismaClient } from "../lib/prisma.js";
import { sendError, sendSuccess } from "../lib/response.js";
import { initiateSimulatedPayment } from "../services/payment.js";

export async function listOrders(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const prisma = getPrismaClient();
  const orders = await prisma.order.findMany({
    where: {
      OR: [{ buyerId: req.user.id }, { sellerId: req.user.id }],
    },
    include: {
      listing: true,
      buyer: { select: { id: true, name: true, phone: true } },
      seller: { select: { id: true, name: true, phone: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return sendSuccess(res, { orders });
}

export async function createOrder(req: AuthRequest, res: Response) {
  if (!req.user || req.user.role !== "BUYER") {
    return sendError(res, 403, "FORBIDDEN", "Accès réservé aux acheteurs");
  }

  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "Commande invalide");
  }

  const prisma = getPrismaClient();
  const listing = await prisma.listing.findUnique({
    where: { id: parsed.data.listingId },
  });

  if (!listing || !listing.active) {
    return sendError(res, 404, "LISTING_UNAVAILABLE", "Annonce indisponible");
  }
  if (listing.quantity < parsed.data.quantity) {
    return sendError(res, 400, "QUANTITY_TOO_HIGH", "Quantité demandée trop élevée");
  }
  if (listing.sellerId === req.user.id) {
    return sendError(
      res,
      400,
      "SELF_PURCHASE_FORBIDDEN",
      "Impossible d'acheter sa propre annonce"
    );
  }

  const totalUsd = listing.priceUsd * parsed.data.quantity;
  const commissionUsd = computeCommission(totalUsd);

  const order = await prisma.order.create({
    data: {
      listingId: listing.id,
      buyerId: req.user.id,
      sellerId: listing.sellerId,
      quantity: parsed.data.quantity,
      totalUsd,
      commissionUsd,
      status: "PENDING_PAYMENT",
    },
  });

  return sendSuccess(res, { order }, 201);
}

export async function payOrder(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const parsed = payOrderSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "Paiement invalide");
  }

  const id = String(req.params.id);
  const prisma = getPrismaClient();
  const order = await prisma.order.findUnique({ where: { id } });

  if (!order) {
    return sendError(res, 404, "ORDER_NOT_FOUND", "Commande introuvable");
  }
  if (order.buyerId !== req.user.id) {
    return sendError(res, 403, "FORBIDDEN", "Action non autorisée");
  }
  if (order.status !== "PENDING_PAYMENT") {
    return sendError(res, 400, "INVALID_ORDER_STATUS", "Commande déjà payée ou clôturée");
  }

  const payment = await initiateSimulatedPayment({
    amountUsd: order.totalUsd,
    method: parsed.data.method,
    phoneNumber: parsed.data.phoneNumber,
  });

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: "PAID",
      paymentRef: payment.paymentRef,
    },
  });

  return sendSuccess(res, {
    order: updated,
    payment,
    message: payment.message,
  });
}

export async function updateOrderStatus(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const parsed = updateOrderStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "Statut invalide");
  }

  const id = String(req.params.id);
  const prisma = getPrismaClient();
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) {
    return sendError(res, 404, "ORDER_NOT_FOUND", "Commande introuvable");
  }

  const nextStatus = parsed.data.status;
  const isBuyer = order.buyerId === req.user.id;
  const isSeller = order.sellerId === req.user.id;

  const allowed =
    (isSeller && nextStatus === "PREPARING" && order.status === "PAID") ||
    (isSeller && nextStatus === "DELIVERED" && order.status === "PREPARING") ||
    (isBuyer && nextStatus === "CONFIRMED" && order.status === "DELIVERED") ||
    (isBuyer &&
      nextStatus === "DISPUTE" &&
      ["DELIVERED", "PAID"].includes(order.status)) ||
    (isBuyer && nextStatus === "CLOSED" && order.status === "CONFIRMED") ||
    (isSeller && nextStatus === "CLOSED" && order.status === "CONFIRMED");

  if (!allowed && req.user.role !== "ADMIN") {
    return sendError(
      res,
      403,
      "STATUS_TRANSITION_FORBIDDEN",
      "Transition de statut non autorisée"
    );
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { status: nextStatus },
  });

  return sendSuccess(res, { order: updated });
}
