import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

// Routers
import authRouter from "./routes/authRoutes";
import reportRouter from "./routes/reportRoutes";
import alertRouter from "./routes/alertRoutes";
import riskRouter from "./routes/riskRoutes";
import dashboardRouter from "./routes/dashboardRoutes";
import notificationRouter from "./routes/notificationRoutes";
import auditRouter from "./routes/auditRoutes";
import systemRouter from "./routes/systemRoutes";

const app = express();

// 1. Security Enhancements
app.use(helmet({
  contentSecurityPolicy: false, // Turn off CSP so Vite static resources don't conflict in iFrame dev
}));

app.use(cors({
  origin: "*", // Permit universal requests in staging
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-dev-email"]
}));

// 2. HTTP Request Logger
app.use(morgan("dev"));

// 3. Rate Throttler Throttling
const apiThrottler = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please slow down and try again later." }
});
app.use("/api", apiThrottler);

// 4. Request Parsers
app.use(express.json({ limit: "15mb" })); // supports larger base64 attachments securely
app.use(express.urlencoded({ extended: true, limit: "15mb" }));

// 5. Mount API Endpoints
app.use("/api/auth", authRouter);
app.use("/api/reports", reportRouter);
app.use("/api/alerts", alertRouter);
app.use("/api/risks", riskRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/audit", auditRouter);
app.use("/api/system", systemRouter);

// Base Express API health check
app.get("/api/health", (req: Request, res: Response) => {
  res.status(200).json({
    status: "healthy",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    system: {
      memoryUsage: `${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`,
      nodeVersion: process.version,
      platform: process.platform,
      arch: process.arch,
      env: process.env.NODE_ENV || "development"
    }
  });
});

// 6. Centralized Error Recovery Fallback Handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error("[Unhooked Application Server Error]:", err.stack);
  res.status(500).json({
    error: "Something went wrong on the server.",
    details: process.env.NODE_ENV !== "production" ? err.message : undefined
  });
});

export default app;
