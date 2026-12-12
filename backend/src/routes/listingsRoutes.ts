import express from "express";
import {
  createListing,
  getListingById,
  listListings,
} from "../controllers/listingsController.js";
import { requireAuth, requireRoles } from "../lib/auth.js";

const router = express.Router();

router.get("/", listListings);
router.get("/:id", getListingById);
router.post("/", requireAuth, requireRoles(["PRODUCER"]), createListing);

export default router;
