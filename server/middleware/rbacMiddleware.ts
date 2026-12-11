import { Response, NextFunction } from "express";
import { AuthRequest } from "./authMiddleware";

export function rbacMiddleware(allowedRoles: ("admin" | "govt_analyst" | "contributor" | "beneficiary" | "community_reporter")[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      res.status(401).json({ error: "Access Denied. User session must be authenticated." });
      return;
    }

    const hasAccess = allowedRoles.includes(user.role);

    if (!hasAccess) {
      console.warn(`[RBAC Violation]: User ${user.email} (Role: ${user.role}) attempted unauthorized access to ${req.method} ${req.url}`);
      res.status(403).json({ 
        error: `Access Forbidden. This endpoint requires role context: [${allowedRoles.join(", ")}]. Your current role is: [${user.role}].` 
      });
      return;
    }

    next();
  };
}
