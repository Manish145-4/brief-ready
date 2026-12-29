import express from "express";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { headers } from "./middleware/headers.js";
import { serveApplication } from "./controllers/application.js";

const app = express();
const dev = process.argv.includes("--dev");
const root = fileURLToPath(new URL(".", import.meta.url));
app.disable("x-powered-by");
app.use(headers(dev));
app.get("/health", (_req, res) => res.json({ status: "ok" }));
if (dev) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root,
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  app.get("/", serveApplication(path.join(root, "dist", "index.html")));
  app.use(express.static(path.join(root, "dist"), { index: false }));
}
const port = Number(process.env.PORT || 3000);
if (!process.env.VERCEL)
  app.listen(port, () => console.log("BriefReady → http://localhost:" + port));
export default app;
