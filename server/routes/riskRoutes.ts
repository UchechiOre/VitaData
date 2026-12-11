import { Router } from "express";
import { getRisks, editRiskMetric } from "../controllers/riskController";
import { authMiddleware } from "../middleware/authMiddleware";
import { rbacMiddleware } from "../middleware/rbacMiddleware";

const router = Router();

router.get("/summary", getRisks);

router.patch(
  "/:id", 
  authMiddleware as any, 
  rbacMiddleware(["admin", "govt_analyst"]), 
  editRiskMetric
);

export default router;
