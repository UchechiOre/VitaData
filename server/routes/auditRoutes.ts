import { Router } from "express";
import { getLogs } from "../controllers/auditController";
import { authMiddleware } from "../middleware/authMiddleware";
import { rbacMiddleware } from "../middleware/rbacMiddleware";

const router = Router();

router.get(
  "/", 
  authMiddleware as any, 
  rbacMiddleware(["admin"]), 
  getLogs
);

export default router;
export {};
