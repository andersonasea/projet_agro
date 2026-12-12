import express from "express";
import { getDashboard } from "../controllers/adminController.js";
import { requireAuth, requireRoles } from "../lib/auth.js";

const router = express.Router();

router.get("/dashboard", requireAuth, requireRoles(["ADMIN"]), getDashboard);

export default router;
