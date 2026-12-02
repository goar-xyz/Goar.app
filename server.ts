import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { createForgeRouter, hasGeminiKey } from "./server/forgeApi";
import { createPlaydropMcpRouter } from "./server/playdropMcp";

const rootDir = process.cwd();

async function startServer(): Promise<void> {
  const app = express();
  app.set("trust proxy", 2);
  app.use(cors());
  app.use(express.json({ limit: "12mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      hasApiKey: hasGeminiKey(),
      playdropMcp: "/api/mcp",
    });
  });

  app.use("/api/forge", createForgeRouter());
  app.use("/api/mcp", createPlaydropMcpRouter());

  const distDir = path.join(rootDir, "dist");
  const distIndexHtml = path.join(distDir, "index.html");
  const isBundledServer = Boolean(process.argv[1]?.endsWith("server.cjs"));
  const useStaticDist =
    (process.env.NODE_ENV === "production" || isBundledServer) &&
    fs.existsSync(distIndexHtml);

  if (useStaticDist) {
    app.use(["/server.cjs", "/server.cjs.map"], (_req, res) => res.status(404).end());
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(distIndexHtml);
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      root: rootDir,
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || "0.0.0.0";

  app.listen(port, host, () => {
    console.log(`[threeforge] listening on http://${host}:${port}`);
  });
}

startServer().catch((err) => {
  console.error("[threeforge] Fatal startup error:", err);
  process.exit(1);
});
