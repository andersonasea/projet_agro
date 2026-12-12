import dotenv from "dotenv";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import morgan from "morgan";
import compression from "compression";
import AuthRoutes from "./routes/authRoutes.js";
import ListingsRoutes from "./routes/listingsRoutes.js";
import OrdersRoutes from "./routes/ordersRoutes.js";
import AdminRoutes from "./routes/adminRoutes.js";
import ChatRoutes from "./routes/chatRoutes.js";
import { sendError, sendSuccess } from "./lib/response.js";

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required to start the backend API.");
}

const app = express();
app.set("trust proxy", 1);

const PORT = Number(process.env.PORT ?? process.env.API_PORT ?? 4000);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";
const PUBLIC_API_BASE_URL =
  process.env.PUBLIC_API_BASE_URL ?? `http://localhost:${PORT}`;
const BACKEND_ORIGIN = new URL(PUBLIC_API_BASE_URL).origin;

const ALLOWED_ORIGINS = Array.from(
  new Set(
    (
      process.env.ALLOWED_ORIGINS ??
      [FRONTEND_ORIGIN, "http://localhost:3000", BACKEND_ORIGIN].join(",")
    )
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
  )
);

function isOriginAllowed(origin: string) {
  const normalized = origin.replace(/\/$/, "");
  if (ALLOWED_ORIGINS.some((allowed) => allowed.replace(/\/$/, "") === normalized)) {
    return true;
  }
  return /^https:\/\/[\w.-]+\.vercel\.app$/i.test(normalized);
}

app.use(
  cors({
    origin(origin, callback) {
      // Mobile native clients usually do not send Origin.
      if (!origin) return callback(null, true);
      if (isOriginAllowed(origin)) return callback(null, true);
      console.warn(`CORS blocked origin: ${origin}`);
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(morgan("dev"));
app.use(compression());
app.use(express.json({ limit: "2mb" }));

// API versioning: expose v1 routes while keeping /api compatibility.
app.use((req, _res, next) => {
  if (req.url.startsWith("/api/v1/")) {
    req.url = req.url.replace("/api/v1/", "/api/");
  } else if (req.url === "/api/v1") {
    req.url = "/api";
  }
  next();
});

app.get("/api/health", (_req, res) => {
  return sendSuccess(res, { ok: true, service: "projet-agro-api" });
});

app.use("/api/auth", AuthRoutes);
app.use("/api/listings", ListingsRoutes);
app.use("/api/orders", OrdersRoutes);
app.use("/api/conversations", ChatRoutes);
app.use("/api/admin", AdminRoutes);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  sendError(res, 500, "INTERNAL_SERVER_ERROR", "Erreur serveur");
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Projet Agro API listening on port ${PORT}`);
  console.log(`CORS allowed origins: ${ALLOWED_ORIGINS.join(", ")}`);
});
