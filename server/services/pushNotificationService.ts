import { sendSystemNotification } from "./notificationService";

export interface PushMessagePayload {
  title: string;
  body: string;
  topic?: string;
  token?: string;
  data?: Record<string, string>;
}

export async function sendPushNotification(payload: PushMessagePayload): Promise<boolean> {
  try {
    const isTopic = !!payload.topic;
    const destination = payload.topic ? `Topic "${payload.topic}"` : `Device token "${payload.token?.substring(0, 10)}..."`;
    
    console.log(`[FCM Client Simulator] Sending Push payload to ${destination}:`, {
      title: payload.title,
      body: payload.body,
      data: payload.data,
    });

    // Mirror to system-wide database notification feed
    await sendSystemNotification(
      payload.title,
      payload.body,
      payload.topic === "emergency" ? "critical_warning" : "system_alert"
    );

    // If real credentials existed, we would execute standard cloud request or REST dispatch
    // fetch('https://fcm.googleapis.com/fcm/send', { headers: { Authorization: `key=${process.env.FCM_SERVER_KEY}` } })
    return true;
  } catch (error) {
    console.error("[FCM Push Service Exception]: Message delivery failure:", error);
    return false;
  }
}

export async function broadcastEmergencyAlert(title: string, message: string): Promise<boolean> {
  return sendPushNotification({
    title: `🚨 EMERGENCY: ${title}`,
    body: message,
    topic: "emergency",
    data: { severity: "Critical", type: "emergency_broadcast" }
  });
}
