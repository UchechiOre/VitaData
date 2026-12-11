import { Router } from "express";
import { fetchStatistics } from "../controllers/dashboardController";

const router = Router();

router.get("/stats", fetchStatistics);

export default router;
