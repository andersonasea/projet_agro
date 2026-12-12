import { z } from "zod";

export const requestOtpSchema = z.object({
  phone: z.string().min(8),
});

export const verifyOtpSchema = z.object({
  phone: z.string().min(8),
  code: z.string().length(6),
});

export const onboardingSchema = z.object({
  name: z.string().min(2).max(80),
  role: z.enum(["BUYER", "PRODUCER"]),
  city: z.string().min(2).max(80),
  province: z.string().min(2).max(80).optional(),
});

export const createListingSchema = z.object({
  title: z.string().min(3).max(120),
  productType: z.string().min(2).max(60),
  quantity: z.coerce.number().positive(),
  unit: z.string().min(1).max(20),
  priceUsd: z.coerce.number().positive(),
  city: z.string().min(2).max(80),
  description: z.string().max(500).optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
});

export const createOrderSchema = z.object({
  listingId: z.string().min(1),
  quantity: z.coerce.number().positive(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["PREPARING", "DELIVERED", "CONFIRMED", "DISPUTE", "CLOSED"]),
});

export const payOrderSchema = z.object({
  method: z.enum(["MPESA", "AIRTEL_MONEY", "ORANGE_MONEY"]).optional(),
  phoneNumber: z.string().min(8).optional(),
});

export const startConversationSchema = z.object({
  listingId: z.string().min(1),
});

export const sendMessageSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});
