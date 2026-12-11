import { Router } from "express";
import { getNotifications, createBroadcastNotification } from "../controllers/notificationController";
import { authMiddleware } from "../middleware/authMiddleware";
import { rbacMiddleware } from "../middleware/rbacMiddleware";
import { validateBody } from "../middleware/validationMiddleware";
import { notificationSendSchema } from "../schemas/zodSchemas";

const router = Router();

router.get("/", getNotifications);

router.post(
  "/broadcast", 
  authMiddleware as any, 
  rbacMiddleware(["admin", "govt_analyst"]), 
  validateBody(notificationSendSchema), 
  createBroadcastNotification as any
);

export default router;
