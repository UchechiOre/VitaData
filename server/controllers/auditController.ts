import { Response } from "express";
import { AuthRequest } from "../middleware/authMiddleware";
import { fetchAuditLogs } from "../services/auditService";

export async function getLogs(req: AuthRequest, res: Response): Promise<void> {
  try {
    const limitCount = req.query.limit ? parseInt(String(req.query.limit)) : 100;
    const logs = await fetchAuditLogs(limitCount);
    res.json(logs);
  } catch (error) {
    console.error("[Audit Controller getLogs error]:", error);
    res.status(500).json({ error: "Failed listing audit trails." });
  }
}
