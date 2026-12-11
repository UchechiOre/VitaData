import { Router } from "express";
import { registerUser, loginUser, requestPasswordReset, requestAdminOTP, verifyAdminOTP } from "../controllers/authController";
import { validateBody } from "../middleware/validationMiddleware";
import { userRegisterSchema, userLoginSchema } from "../schemas/zodSchemas";

const router = Router();

router.post("/register", validateBody(userRegisterSchema), registerUser);
router.post("/login", validateBody(userLoginSchema), loginUser);
router.post("/password-reset", requestPasswordReset);
router.post("/request-admin-otp", requestAdminOTP);
router.post("/verify-admin-otp", verifyAdminOTP);

export default router;

