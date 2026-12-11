import { doc, setDoc, collection, getDocs, addDoc, query, orderBy, limit } from "firebase/firestore";
import { db, isRealFirebase } from "../config/firebase";

export interface AuditLog {
  logId: string;
  userId: string;
  userEmail: string;
  role: string;
  action: string;
  resource: string;
  details?: string;
  timestamp: string;
}

// In-memory fallback logs for sandbox
const localAuditLogs: AuditLog[] = [];

export async function logAuditEvent(
  userId: string,
  userEmail: string,
  role: string,
  action: string,
  resource: string,
  details?: string
): Promise<void> {
  const log: AuditLog = {
    logId: "log_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
    userId,
    userEmail,
    role,
    action,
    resource,
    details,
    timestamp: new Date().toISOString()
  };

  if (isRealFirebase && db) {
    try {
      await setDoc(doc(db, "auditLogs", log.logId), {
        ...log,
        timestamp: new Date() // store native timestamp
      });
    } catch (e) {
      console.error("[Audit Service Exception]: Unable to record write log", e);
    }
  } else {
    localAuditLogs.unshift(log);
    // Boundary constraint to avoid memory heap leak
    if (localAuditLogs.length > 300) {
      localAuditLogs.pop();
    }
    console.log(`[Audit Trail]: ${log.action} on ${log.resource} by User ${log.userEmail} (Role: ${log.role})`);
  }
}

export async function fetchAuditLogs(maxCount = 100): Promise<AuditLog[]> {
  if (isRealFirebase && db) {
    try {
      const q = query(collection(db, "auditLogs"), orderBy("timestamp", "desc"), limit(maxCount));
      const snap = await getDocs(q);
      const items: AuditLog[] = [];
      snap.forEach(d => {
        const item = d.data();
        items.push({
          logId: d.id,
          userId: item.userId,
          userEmail: item.userEmail,
          role: item.role,
          action: item.action,
          resource: item.resource,
          details: item.details,
          timestamp: item.timestamp?.toDate?.() ? item.timestamp.toDate().toISOString() : item.timestamp
        });
      });
      return items;
    } catch (e) {
      console.error("[Audit Service Exception]: Failed listing logs", e);
      return [];
    }
  } else {
    return [...localAuditLogs].slice(0, maxCount);
  }
}
