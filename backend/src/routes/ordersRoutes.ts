import express from "express";
import {
  createOrder,
  listOrders,
  payOrder,
  updateOrderStatus,
} from "../controllers/ordersController.js";
import { requireAuth, requireRoles } from "../lib/auth.js";

const router = express.Router();

router.use(requireAuth);
router.get("/", listOrders);
router.post("/", requireRoles(["BUYER"]), createOrder);
router.post("/:id/pay", payOrder);
router.patch("/:id/status", updateOrderStatus);

export default router;
