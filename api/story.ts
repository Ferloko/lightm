import { readFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { storyHtml } from "../server/storyHtml.js";

type StoryRequest = IncomingMessage & {
  query: { slug?: string; original?: string };
};

export default async function handler(req: StoryRequest, res: ServerResponse) {
  const template = await readFile("dist/public/index.html", "utf8");
  const slug = req.query.original === "1" ? null : String(req.query.slug || "");
  const result = await storyHtml(
    template,
    slug,
    "https://" + process.env.VERCEL_URL
  );
  res.writeHead(result.status, {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "private, no-store",
  });
  res.end(result.html);
}
