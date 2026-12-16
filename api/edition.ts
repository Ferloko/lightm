import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { editionHtml, editionOrigin } from "../server/editionEmbed.js";

export default async function handler(req: IncomingMessage & { query: Record<string, string> }, res: ServerResponse) {
  const template = await readFile("dist/public/index.html", "utf8");
  const origin = editionOrigin("https://" + process.env.VERCEL_URL);
  const result = await editionHtml(template, origin, String(req.query.number || ""), req.query.embed === "1");
  res.writeHead(result.status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "private, no-store",
  });
  res.end(result.html);
}
