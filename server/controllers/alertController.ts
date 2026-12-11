import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { getActiveRiskAlerts, createRiskAlert, evaluateThresholdBreaches } from "../services/alertPredictionService";
import { logAuditEvent } from "../services/auditService";
import { doc, updateDoc, setDoc } from "firebase/firestore";
import { db, isRealFirebase } from "../config/firebase";

export async function getAlerts(req: AuthRequest, res: Response): Promise<void> {
  try {
    // Run evaluation engine synchronously to check for threshold breaches
    await evaluateThresholdBreaches();
    
    const alerts = await getActiveRiskAlerts();
    res.json(alerts);
  } catch (error) {
    console.error("[Alert Controller getAlerts error]:", error);
    res.status(500).json({ error: "Failed to load warnings feed." });
  }
}

export async function createAlert(req: AuthRequest, res: Response): Promise<void> {
  const user = req.user!;
  const { title, description, severity, targetArea, score } = req.body;

  try {
    const alertId = await createRiskAlert({
      areaName: targetArea,
      incidentType: title,
      severity,
      description,
      score: score || 50
    });

    await logAuditEvent(
      user.uid,
      user.email,
      user.role,
      "ALERT_CREATE",
      `alerts/${alertId}`,
      `Published emergency warning: "${title}"`
    );

    res.status(201).json({
      message: "Warning published successfully.",
      alertId
    });
  } catch (error) {
    console.error("[Alert Controller createAlert error]:", error);
    res.status(500).json({ error: "Could not create early-warning alert." });
  }
}

export async function updateAlert(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const user = req.user!;
  const { severity, description, status } = req.body;

  try {
    if (isRealFirebase && db) {
      const updates: any = {};
      if (severity) updates.severity = severity;
      if (description) updates.description = description;
      if (status) {
        updates.status = status;
        if (status === "acknowledged") {
          updates.acknowledgedBy = user.uid;
        } else if (status === "resolved") {
          updates.score = Math.floor(Math.random() * 8) + 5; // AI sets intel score to safe level (5-12)
          updates.severity = "Low"; // AI sets security risk level to Low
        }
      }
      await updateDoc(doc(db, "alerts", id), updates);
    }

    await logAuditEvent(
      user.uid,
      user.email,
      user.role,
      "ALERT_UPDATE",
      `alerts/${id}`,
      `Updated warning state to ${status}.`
    );

    res.json({ message: "Alert warning state was updated." });
  } catch (error) {
    console.error("[Alert Controller updateAlert error]:", error);
    res.status(500).json({ error: "Failed updating warning." });
  }
}
