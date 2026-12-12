import express from "express";
import {
  me,
  onboarding,
  requestOtp,
  requireAuth,
  verifyOtp,
} from "../controllers/authController.js";

const router = express.Router();

router.post("/request-otp", requestOtp);
router.post("/verify-otp", verifyOtp);
router.post("/onboarding", requireAuth, onboarding);
router.get("/me", requireAuth, me);

export default router;
