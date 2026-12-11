import { Request, Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { getAllNotifications, sendSystemNotification } from "../services/notificationService";
import { broadcastEmergencyAlert, sendPushNotification } from "../services/pushNotificationService";
import { logAuditEvent } from "../services/auditService";

export async function getNotifications(req: Request, res: Response): Promise<void> {
  try {
    const limitCount = req.query.limit ? parseInt(String(req.query.limit)) : 30;
    const items = await getAllNotifications(limitCount);
    res.json(items);
  } catch (error) {
    console.error("[Notification Controller getNotifications error]:", error);
    res.status(500).json({ error: "Failed listing notifications feed." });
  }
}

export async function createBroadcastNotification(req: AuthRequest, res: Response): Promise<void> {
  const user = req.user!;
  const { title, message, type } = req.body;

  try {
    const notifId = await sendSystemNotification(title, message, type);
    
    // Broadcast push message via FCM simulator to Topic
    await sendPushNotification({
      title,
      body: message,
      topic: type === "critical_warning" ? "emergency" : "general_broadcast"
    });

    await logAuditEvent(
      user.uid,
      user.email,
      user.role,
      "NOTIFICATION_BROADCAST",
      `notifications/${notifId}`,
      `Dispatched broadcast bulletin: "${title}"`
    );

    res.status(201).json({
      message: "Broadcast bulletin sent out successfully.",
      notificationId: notifId
    });
  } catch (error) {
    console.error("[Notification Controller createBroadcastNotification error]:", error);
    res.status(500).json({ error: "Failed to broadcast notification bulletin." });
  }
}
