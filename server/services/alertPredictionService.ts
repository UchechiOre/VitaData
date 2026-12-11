import { getRisksSummary, HistoricalRisk } from "./riskScoringService";
import { doc, setDoc, collection, getDocs, updateDoc, addDoc } from "firebase/firestore";
import { db, isRealFirebase } from "../config/firebase";

export interface RiskAlert {
  alertId: string;
  areaName: string;
  incidentType: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  description: string;
  createdAt: string;
  score: number;
  status: "active" | "acknowledged" | "resolved";
  acknowledgedBy?: string;
}

const mockAlerts: RiskAlert[] = [
  {
    alertId: "alt-1",
    areaName: "Kano Municipal",
    incidentType: "Acute Food Shortage",
    severity: "Critical",
    description: "Severe inflation spikes on basic grains. Families report relying on survival foraging strategies in outer wards.",
    createdAt: new Date(Date.now() - 300000).toISOString(),
    score: 92,
    status: "active"
  },
  {
    alertId: "alt-2",
    areaName: "Kano North",
    incidentType: "Water Source Failure",
    severity: "Critical",
    description: "Clean bore water supply lines offline in surrounding neighborhoods. High sanitation risk indicators.",
    createdAt: new Date(Date.now() - 900000).toISOString(),
    score: 88,
    status: "active"
  }
];

export async function getActiveRiskAlerts(): Promise<RiskAlert[]> {
  if (isRealFirebase && db) {
    try {
      const snap = await getDocs(collection(db, "alerts"));
      if (snap.empty) {
        // Boostrap warnings
        for (const item of mockAlerts) {
          await setDoc(doc(db, "alerts", item.alertId), item);
        }
        return mockAlerts;
      }
      const data: RiskAlert[] = [];
      snap.forEach((d) => {
        const item = d.data() as RiskAlert;
        data.push({
          ...item,
          alertId: d.id,
          createdAt: (item.createdAt as any)?.toDate?.() ? (item.createdAt as any).toDate().toISOString() : item.createdAt
        });
      });
      return data;
    } catch (e) {
      console.error("[Prediction Service Exception]: Could not load alerts from DB, using mock", e);
      return mockAlerts;
    }
  } else {
    return mockAlerts;
  }
}

export async function createRiskAlert(alert: Omit<RiskAlert, "alertId" | "createdAt" | "status">): Promise<string> {
  const alertId = "alt_" + Date.now();
  const newAlert: RiskAlert = {
    ...alert,
    alertId,
    createdAt: new Date().toISOString(),
    status: "active"
  };

  if (isRealFirebase && db) {
    try {
      await setDoc(doc(db, "alerts", alertId), {
        ...newAlert,
        createdAt: new Date()
      });
    } catch (e) {
      console.error("[Prediction Service Exception]: Could not publish alert", e);
    }
  } else {
    mockAlerts.unshift(newAlert);
  }
  return alertId;
}

export async function evaluateThresholdBreaches(): Promise<void> {
  // Evaluates risk scores and triggers alerts automatically
  try {
    const historicals = await getRisksSummary();
    const alerts = await getActiveRiskAlerts();

    for (const h of historicals) {
      if (h.overallRisk >= 85) {
        // Check if an active alert for overall poverty crisis already exists in this areaName
        const exists = alerts.some((a) => a.areaName === h.areaName && a.status === "active" && a.incidentType === "Poverty Threshold Breach");
        if (!exists) {
          await createRiskAlert({
            areaName: h.areaName,
            incidentType: "Poverty Threshold Breach",
            severity: "Critical",
            description: `Automatic detection: The aggregated vulnerability risk score has spiked to ${h.overallRisk} in ${h.areaName}. Instant field intervention and buffer supply distribution suggested.`,
            score: h.overallRisk
          });
        }
      }
    }
  } catch (e) {
    console.error("[Prediction Engine Exception]: Auto calculation threshold scanner failure", e);
  }
}
