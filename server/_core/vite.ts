import { editionHtml, editionOEmbed, editionOrigin } from "../editionEmbed";
import { storyHtml } from "../storyHtml";
import { originalStory } from "../../shared/storyMetadata";
import express, { type Express } from "express";
import fs from "fs";
import { type Server } from "http";
import { nanoid } from "nanoid";
import path from "path";
import { createServer as createViteServer } from "vite";
import viteConfig from "../../vite.config";

export async function setupVite(app: Express, server: Server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true as const,
  };

  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: serverOptions,
    appType: "custom",
  });

  app.use(vite.middlewares);
  app.use("*", async (req, res, next) => {
    const url = req.originalUrl;

    try {
      const clientTemplate = path.resolve(
        import.meta.dirname,
        "../..",
        "client",
        "index.html"
      );

      // always reload the index.html file from disk incase it changes
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  app.use(express.static(distPath));

  app.get("/api/oembed", async (req, res, next) => {
    try {
      const origin = editionOrigin(req.protocol + "://" + req.get("host"));
      const result = await editionOEmbed(origin, req.query);
      res.status(result.status).set("Access-Control-Allow-Origin", "*").json(result.body);
    } catch (error) { next(error); }
  });

  app.get(["/revista/:number", "/embed/revista/:number"], async (req, res, next) => {
    try {
      const template = await fs.promises.readFile(path.join(distPath, "index.html"), "utf8");
      const origin = editionOrigin(req.protocol + "://" + req.get("host"));
      const result = await editionHtml(template, origin, req.params.number, req.path.startsWith("/embed/"));
      res.status(result.status).set("Cache-Control", "private, no-store").type("html").send(result.html);
    } catch (error) { next(error); }
  });

  app.get(["/historias/:slug", originalStory.path], async (req, res, next) => {
    try {
      const template = await fs.promises.readFile(path.join(distPath, "index.html"), "utf8");
      const result = await storyHtml(template, req.params.slug ?? null, req.protocol + "://" + req.get("host"));
      res.status(result.status).set("Cache-Control", "private, no-store").type("html").send(result.html);
    } catch (error) { next(error); }
  });

  // the app's not-found page keeps a real 404 status for crawlers
  app.get("/404", (_req, res) => {
    res.status(404).sendFile(path.resolve(distPath, "index.html"));
  });

  // fall through to index.html if the file doesn't exist
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}
