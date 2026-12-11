import { Router } from "express";
import { createReport, getAllReports, getReportById, updateReport, deleteReportSoft, restoreReport, analyzeReportApi } from "../controllers/reportController";
import { authMiddleware } from "../middleware/authMiddleware";
import { rbacMiddleware } from "../middleware/rbacMiddleware";
import { validateBody } from "../middleware/validationMiddleware";
import { reportCreateSchema, reportUpdateSchema } from "../schemas/zodSchemas";

const router = Router();

router.use(authMiddleware as any);

router.post(
  "/analyze",
  analyzeReportApi
);

router.post(
  "/", 
  rbacMiddleware(["admin", "govt_analyst", "contributor", "community_reporter"]), 
  validateBody(reportCreateSchema), 
  createReport
);

router.get("/", getAllReports);
router.get("/:id", getReportById);

router.patch(
  "/:id", 
  rbacMiddleware(["admin", "govt_analyst"]), 
  validateBody(reportUpdateSchema), 
  updateReport
);

router.delete(
  "/:id", 
  rbacMiddleware(["admin", "govt_analyst"]), 
  deleteReportSoft
);

router.post(
  "/:id/restore", 
  rbacMiddleware(["admin", "govt_analyst"]), 
  restoreReport
);

export default router;
