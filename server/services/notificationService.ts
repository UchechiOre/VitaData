import { doc, setDoc, collection, getDocs, orderBy, query, limit } from "firebase/firestore";
import { db, isRealFirebase } from "../config/firebase";

export interface SystemNotification {
  notificationId: string;
  title: string;
  message: string;
  type: "critical_warning" | "system_alert" | "info";
  targetUsers?: string[]; // Empty means all users/broadcast
  deliveryStatus: "queued" | "sent" | "failed";
  createdAt: string;
}

const localNotifications: SystemNotification[] = [
  {
    notificationId: "notif-1",
    title: "Urgent Food Insecurity Alert",
    message: "Kano Municipal risk levels surged past Critical barrier. Local depots inventory review scheduled.",
    type: "critical_warning",
    deliveryStatus: "sent",
    createdAt: new Date().toISOString()
  }
];

export async function sendSystemNotification(
  title: string,
  message: string,
  type: "critical_warning" | "system_alert" | "info",
  targetUsers?: string[]
): Promise<string> {
  const notificationId = "notif_" + Date.now();
  const notification: SystemNotification = {
    notificationId,
    title,
    message,
    type,
    targetUsers,
    deliveryStatus: "sent",
    createdAt: new Date().toISOString()
  };

  if (isRealFirebase && db) {
    try {
      await setDoc(doc(db, "notifications", notificationId), {
        ...notification,
        createdAt: new Date()
      });
    } catch (e) {
      console.error("[Notification Service Exception]: Unable to log notification to database", e);
    }
  } else {
    localNotifications.unshift(notification);
    if (localNotifications.length > 200) localNotifications.pop();
  }

  return notificationId;
}

export async function getAllNotifications(limitCount = 20): Promise<SystemNotification[]> {
  if (isRealFirebase && db) {
    try {
      const snap = await getDocs(query(collection(db, "notifications"), orderBy("createdAt", "desc"), limit(limitCount)));
      const items: SystemNotification[] = [];
      snap.forEach(d => {
        const item = d.data();
        items.push({
          notificationId: d.id,
          title: item.title,
          message: item.message,
          type: item.type,
          targetUsers: item.targetUsers,
          deliveryStatus: item.deliveryStatus,
          createdAt: item.createdAt?.toDate?.() ? item.createdAt.toDate().toISOString() : item.createdAt
        });
      });
      return items;
    } catch (e) {
      console.error("[Notification Service Exception]: Failed getting, using fallback", e);
      return localNotifications.slice(0, limitCount);
    }
  } else {
    return localNotifications.slice(0, limitCount);
  }
}
