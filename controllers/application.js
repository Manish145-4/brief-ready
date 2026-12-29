import { existsSync } from "node:fs";
export function serveApplication(file) {
  return (_req, res) => {
    if (!existsSync(file))
      return res
        .status(503)
        .type("text")
        .send("Build the site with npm run build, then reload.");
    res.set("Cache-Control", "no-cache");
    res.sendFile(file);
  };
}
