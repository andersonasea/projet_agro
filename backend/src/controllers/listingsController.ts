import type { Response } from "express";
import { createListingSchema } from "../models/schemas.js";
import { parseAuthUser, type AuthRequest } from "../lib/auth.js";
import { getPrismaClient } from "../lib/prisma.js";
import { sendError, sendSuccess } from "../lib/response.js";

function mapPublicListing<T extends { seller: { phone: string } }>(
  listing: T,
  revealPhone: boolean
) {
  return {
    ...listing,
    seller: {
      ...listing.seller,
      phone: revealPhone ? listing.seller.phone : null,
    },
  };
}

export async function listListings(req: AuthRequest, res: Response) {
  const q = String(req.query.q ?? "").trim();
  const city = String(req.query.city ?? "").trim();
  const prisma = getPrismaClient();

  const listings = await prisma.listing.findMany({
    where: {
      active: true,
      ...(city
        ? { city: { contains: city, mode: "insensitive" as const } }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" as const } },
              { productType: { contains: q, mode: "insensitive" as const } },
              { description: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    include: {
      seller: { select: { id: true, name: true, city: true, phone: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return sendSuccess(res, {
    listings: listings.map((listing) => mapPublicListing(listing, false)),
  });
}

export async function getListingById(req: AuthRequest, res: Response) {
  const id = String(req.params.id);
  const prisma = getPrismaClient();
  const user = parseAuthUser(req);

  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      seller: { select: { id: true, name: true, city: true, phone: true } },
    },
  });

  if (!listing || !listing.active) {
    return sendError(res, 404, "LISTING_NOT_FOUND", "Annonce introuvable");
  }

  let revealPhone = user?.role === "ADMIN";
  if (user && !revealPhone) {
    const paidOrder = await prisma.order.findFirst({
      where: {
        listingId: listing.id,
        buyerId: user.id,
        status: {
          in: ["PAID", "PREPARING", "DELIVERED", "CONFIRMED", "CLOSED"],
        },
      },
    });
    revealPhone = !!paidOrder;
  }

  return sendSuccess(res, { listing: mapPublicListing(listing, revealPhone) });
}

export async function createListing(req: AuthRequest, res: Response) {
  if (!req.user || req.user.role !== "PRODUCER") {
    return sendError(res, 403, "FORBIDDEN", "Accès réservé aux producteurs");
  }

  const parsed = createListingSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "Annonce invalide", parsed.error.issues);
  }

  const prisma = getPrismaClient();
  const listing = await prisma.listing.create({
    data: {
      ...parsed.data,
      imageUrl: parsed.data.imageUrl || null,
      sellerId: req.user.id,
    },
  });

  return sendSuccess(res, { listing }, 201);
}
