import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { sendError } from "./response.js";

export type UserRole = "BUYER" | "PRODUCER" | "ADMIN";

export type AuthUser = {
  id: string;
  role: UserRole | null;
};

export type AuthRequest = Request & { user?: AuthUser };

function getJwtSecret(): string {
  return process.env.JWT_SECRET ?? "change-me";
}

export function signToken(user: AuthUser): string {
  return jwt.sign(
    { id: user.id, role: user.role },
    getJwtSecret(),
    { expiresIn: "30d" }
  );
}

export function parseAuthUser(req: Request): AuthUser | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return null;

  try {
    const payload = jwt.verify(authHeader.slice(7), getJwtSecret()) as {
      id: string;
      role?: UserRole | null;
    };
    return {
      id: payload.id,
      role: payload.role ?? null,
    };
  } catch {
    return null;
  }
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const user = parseAuthUser(req);
  if (!user) {
    return sendError(res, 401, "UNAUTHORIZED", "Non autorisé");
  }
  req.user = user;
  return next();
}

export function requireRoles(roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, 401, "UNAUTHORIZED", "Non autorisé");
    }
    if (!req.user.role || !roles.includes(req.user.role)) {
      return sendError(res, 403, "FORBIDDEN", "Accès non autorisé");
    }
    return next();
  };
}

export function toPublicUser(user: {
  id: string;
  phone: string;
  name: string | null;
  role: string | null;
  city: string | null;
  province: string | null;
}) {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    role: user.role,
    city: user.city,
    province: user.province,
  };
}
