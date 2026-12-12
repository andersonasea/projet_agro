import type { Response } from "express";
import {
  sendMessageSchema,
  startConversationSchema,
} from "../models/schemas.js";
import type { AuthRequest } from "../lib/auth.js";
import { getPrismaClient } from "../lib/prisma.js";
import { sendError, sendSuccess } from "../lib/response.js";
import { containsContactShare } from "../services/moderation.js";

const participantSelect = {
  id: true,
  name: true,
  role: true,
  city: true,
} as const;

export async function startConversation(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const parsed = startConversationSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "listingId requis");
  }

  const prisma = getPrismaClient();
  const listing = await prisma.listing.findUnique({
    where: { id: parsed.data.listingId },
  });

  if (!listing || !listing.active) {
    return sendError(res, 404, "LISTING_NOT_FOUND", "Annonce introuvable");
  }

  if (listing.sellerId === req.user.id) {
    return sendError(
      res,
      400,
      "SELF_CHAT_FORBIDDEN",
      "Tu ne peux pas démarrer un chat sur ta propre annonce"
    );
  }

  // Buyer starts the conversation; seller can reply later.
  if (req.user.role !== "BUYER" && req.user.role !== "ADMIN") {
    return sendError(
      res,
      403,
      "FORBIDDEN",
      "Seuls les acheteurs peuvent contacter un vendeur depuis une annonce"
    );
  }

  const conversation = await prisma.conversation.upsert({
    where: {
      listingId_buyerId: {
        listingId: listing.id,
        buyerId: req.user.id,
      },
    },
    update: { updatedAt: new Date() },
    create: {
      listingId: listing.id,
      buyerId: req.user.id,
      sellerId: listing.sellerId,
    },
    include: {
      listing: { select: { id: true, title: true, city: true } },
      buyer: { select: participantSelect },
      seller: { select: participantSelect },
    },
  });

  return sendSuccess(res, { conversation }, 201);
}

export async function listConversations(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const prisma = getPrismaClient();
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ buyerId: req.user.id }, { sellerId: req.user.id }],
    },
    include: {
      listing: { select: { id: true, title: true, city: true } },
      buyer: { select: participantSelect },
      seller: { select: participantSelect },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          body: true,
          flagged: true,
          createdAt: true,
          senderId: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return sendSuccess(res, {
    conversations: conversations.map((c) => ({
      ...c,
      lastMessage: c.messages[0] ?? null,
      messages: undefined,
    })),
  });
}

export async function getMessages(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const id = String(req.params.id);
  const prisma = getPrismaClient();

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      listing: { select: { id: true, title: true, city: true } },
      buyer: { select: participantSelect },
      seller: { select: participantSelect },
    },
  });

  if (!conversation) {
    return sendError(res, 404, "CONVERSATION_NOT_FOUND", "Conversation introuvable");
  }

  const isParticipant =
    conversation.buyerId === req.user.id ||
    conversation.sellerId === req.user.id ||
    req.user.role === "ADMIN";

  if (!isParticipant) {
    return sendError(res, 403, "FORBIDDEN", "Accès non autorisé");
  }

  const messages = await prisma.message.findMany({
    where: { conversationId: id },
    orderBy: { createdAt: "asc" },
    include: {
      sender: { select: { id: true, name: true, role: true } },
    },
    take: 200,
  });

  return sendSuccess(res, { conversation, messages });
}

export async function sendMessage(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const parsed = sendMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "Message invalide");
  }

  const id = String(req.params.id);
  const prisma = getPrismaClient();

  const conversation = await prisma.conversation.findUnique({
    where: { id },
  });

  if (!conversation) {
    return sendError(res, 404, "CONVERSATION_NOT_FOUND", "Conversation introuvable");
  }

  const isParticipant =
    conversation.buyerId === req.user.id ||
    conversation.sellerId === req.user.id;

  if (!isParticipant) {
    return sendError(res, 403, "FORBIDDEN", "Accès non autorisé");
  }

  if (containsContactShare(parsed.data.body)) {
    return sendError(
      res,
      400,
      "CONTACT_SHARE_FORBIDDEN",
      "Partage de numéro / WhatsApp interdit dans le chat. Utilise la commande et le paiement sur la plateforme."
    );
  }

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: req.user.id,
      body: parsed.data.body,
      flagged: false,
    },
    include: {
      sender: { select: { id: true, name: true, role: true } },
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { updatedAt: new Date() },
  });

  return sendSuccess(res, { message }, 201);
}
