import express from "express";
import {
  getMessages,
  listConversations,
  sendMessage,
  startConversation,
} from "../controllers/chatController.js";
import { requireAuth } from "../lib/auth.js";

const router = express.Router();

router.use(requireAuth);
router.get("/", listConversations);
router.post("/", startConversation);
router.get("/:id/messages", getMessages);
router.post("/:id/messages", sendMessage);

export default router;
