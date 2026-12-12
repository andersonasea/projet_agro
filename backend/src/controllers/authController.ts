import type { Response } from "express";
import {
  onboardingSchema,
  requestOtpSchema,
  verifyOtpSchema,
} from "../models/schemas.js";
import { getPrismaClient } from "../lib/prisma.js";
import { isValidCongolesePhone, normalizePhone } from "../lib/phone.js";
import {
  requireAuth,
  signToken,
  toPublicUser,
  type AuthRequest,
  type UserRole,
} from "../lib/auth.js";
import { sendError, sendSuccess } from "../lib/response.js";
import { generateOtp } from "../services/otp.js";

export async function requestOtp(req: AuthRequest, res: Response) {
  const parsed = requestOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "Numéro invalide");
  }

  const phone = normalizePhone(parsed.data.phone);
  if (!isValidCongolesePhone(phone)) {
    return sendError(
      res,
      400,
      "INVALID_PHONE",
      "Utilise un numéro RDC valide (+243...)"
    );
  }

  const code = generateOtp();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const prisma = getPrismaClient();

  await prisma.otpCode.create({
    data: { phone, code, expiresAt },
  });

  const payload: { ok: true; phone: string; devCode?: string } = {
    ok: true,
    phone,
  };
  if (process.env.NODE_ENV !== "production") {
    payload.devCode = code;
  }

  return sendSuccess(res, payload);
}

export async function verifyOtp(req: AuthRequest, res: Response) {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "Données invalides");
  }

  const phone = normalizePhone(parsed.data.phone);
  if (!isValidCongolesePhone(phone)) {
    return sendError(res, 400, "INVALID_PHONE", "Numéro invalide");
  }

  const prisma = getPrismaClient();
  const otp = await prisma.otpCode.findFirst({
    where: {
      phone,
      code: parsed.data.code,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otp) {
    return sendError(res, 401, "INVALID_OTP", "Code OTP incorrect ou expiré");
  }

  let user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    user = await prisma.user.create({ data: { phone } });
  }

  const token = signToken({
    id: user.id,
    role: (user.role as UserRole | null) ?? null,
  });

  return sendSuccess(res, {
    token,
    needsOnboarding: !user.role || !user.name,
    user: toPublicUser(user),
  });
}

export async function onboarding(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const parsed = onboardingSchema.safeParse(req.body);
  if (!parsed.success) {
    return sendError(res, 400, "VALIDATION_ERROR", "Profil incomplet");
  }

  const prisma = getPrismaClient();
  const updated = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      name: parsed.data.name,
      role: parsed.data.role,
      city: parsed.data.city,
      province: parsed.data.province,
    },
  });

  const token = signToken({
    id: updated.id,
    role: updated.role as UserRole,
  });

  return sendSuccess(res, {
    token,
    user: toPublicUser(updated),
  });
}

export async function me(req: AuthRequest, res: Response) {
  if (!req.user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non authentifié");
  }

  const prisma = getPrismaClient();
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) {
    return sendError(res, 404, "USER_NOT_FOUND", "Utilisateur introuvable");
  }

  return sendSuccess(res, { user: toPublicUser(user) });
}

export { requireAuth };
