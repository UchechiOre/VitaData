import { Request, Response } from "express";
import { getActiveRiskAlerts } from "../services/alertPredictionService";
import { getRisksSummary } from "../services/riskScoringService";
import { isRealFirebase, db } from "../config/firebase";
import { collection, getDocs } from "firebase/firestore";

export async function fetchStatistics(req: Request, res: Response): Promise<void> {
  try {
    const alerts = await getActiveRiskAlerts();
    const risks = await getRisksSummary();

    let reportsCount = 0;
    let aiVerifiedCount = 0;

    if (isRealFirebase && db) {
      try {
        const reportsSnap = await getDocs(collection(db, "reports"));
        reportsSnap.forEach(d => {
          const r = d.data();
          if (!r.isDeleted) {
            reportsCount++;
            if (r.verifiedByAI) {
              aiVerifiedCount++;
            }
          }
        });
      } catch (e) {
        console.warn("Error reading reports for dashboard stats:", e);
      }
    } else {
      reportsCount = 5; // Default fallback stats
      aiVerifiedCount = 4;
    }

    // Calculations
    const avgRiskScore = risks.reduce((sum, item) => sum + item.overallRisk, 0) / (risks.length || 1);
    const activeAlertsCount = alerts.filter(a => a.status === "active").length;
    const criticalAlertsCount = alerts.filter(a => a.status === "active" && a.severity === "Critical").length;

    const stats = {
      avgRiskScore: Math.round(avgRiskScore),
      avgRiskScoreDelta: -3, // simulated delta trend
      areasMonitoredCount: risks.length,
      activeAlertsCount,
      criticalAlertsCount,
      reportsTodayCount: reportsCount,
      reportsTodayDelta: 12,
      aiVerifiedCount,
      aiVerifiedPercent: Math.round((aiVerifiedCount / (reportsCount || 1)) * 100),
      freshnessPercent: 98
    };

    res.json(stats);
  } catch (error) {
    console.error("[Dashboard Controller fetchStatistics error]:", error);
    res.status(500).json({ error: "Failed compiling aggregated stats." });
  }
}
