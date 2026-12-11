import { Request, Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { getRisksSummary, updateRiskData } from "../services/riskScoringService";
import { getCached, setCached, invalidateCache } from "../services/cacheService";
import { logAuditEvent } from "../services/auditService";

const CACHE_KEY = "poverty_risks_summary";

export async function getRisks(req: Request, res: Response): Promise<void> {
  try {
    // 1. Try reading from memory cache
    const cached = getCached<any>(CACHE_KEY);
    if (cached) {
      console.log("[Cache Hit] Serving analytical summary risks data from in-memory cache.");
      res.json(cached);
      return;
    }

    // 2. Cache miss - query database
    console.log("[Cache Miss] Loading analytical poverty risks data from DB engine.");
    const data = await getRisksSummary();

    // 3. Store to cache
    setCached(CACHE_KEY, data);

    res.json(data);
  } catch (error) {
    console.error("[Risk Controller getRisks error]:", error);
    res.status(500).json({ error: "Failed listing poverty metrics." });
  }
}

export async function editRiskMetric(req: AuthRequest, res: Response): Promise<void> {
  const { id } = req.params;
  const user = req.user!;
  const { foodSecurity, health, education, income, overallRisk } = req.body;

  try {
    const updates: any = {};
    if (typeof foodSecurity === "number") updates.foodSecurity = foodSecurity;
    if (typeof health === "number") updates.health = health;
    if (typeof education === "number") updates.education = education;
    if (typeof income === "number") updates.income = income;
    if (typeof overallRisk === "number") updates.overallRisk = overallRisk;

    // Invalidate the cache to guarantee fresh results on the next call!
    invalidateCache(CACHE_KEY);
    
    await updateRiskData(id, updates);

    await logAuditEvent(
      user.uid,
      user.email,
      user.role,
      "RISK_METRIC_UPDATE",
      `historicalRisks/${id}`,
      `Modified area index properties: ${Object.keys(updates).join(", ")}`
    );

    res.json({ message: "Vulnerability indexes adjusted successfully. Caches flushed." });
  } catch (error) {
    console.error("[Risk Controller editRiskMetric error]:", error);
    res.status(500).json({ error: "Could not modify area metrics." });
  }
}
