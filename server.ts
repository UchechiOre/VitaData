import path from "path";
import express from "express";
import dotenv from "dotenv";
import app from "./server/app";

// Load configurations
dotenv.config();

const PORT = 3000;

async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    console.log("[VitaData Server] Initializing dynamic Vite development asset pipeline...");
    
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    
    // Mount Vite dev middlewares after registering our backend API routes
    app.use(vite.middlewares);
  } else {
    console.log("[VitaData Server] Server running in production mode. Binding static directories.");
    const distPath = path.join(process.cwd(), "dist");
    
    app.use(express.static(distPath));
    
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[VitaData Server] Smart Poverty Engine running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error("[Bootstrap Exception]: Failed starting Express master node:", error);
});
