import { Router } from "express";
import { getAlerts, createAlert, updateAlert } from "../controllers/alertController";
import { authMiddleware } from "../middleware/authMiddleware";
import { rbacMiddleware } from "../middleware/rbacMiddleware";
import { validateBody } from "../middleware/validationMiddleware";
import { alertCreateSchema, alertUpdateSchema } from "../schemas/zodSchemas";

const router = Router();

router.use(authMiddleware as any);

router.get("/", getAlerts);

router.post(
  "/", 
  rbacMiddleware(["admin", "govt_analyst"]), 
  validateBody(alertCreateSchema), 
  createAlert
);

router.patch(
  "/:id", 
  rbacMiddleware(["admin", "govt_analyst"]), 
  validateBody(alertUpdateSchema), 
  updateAlert
);

export default router;
export {};
