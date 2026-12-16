import type { IncomingMessage, ServerResponse } from "node:http";
import { editionOEmbed, editionOrigin } from "../server/editionEmbed.js";

export default async function handler(req: IncomingMessage & { query: Record<string, string> }, res: ServerResponse) {
  const origin = editionOrigin("https://" + process.env.VERCEL_URL);
  const result = await editionOEmbed(origin, req.query);
  res.writeHead(result.status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": result.status === 200 ? "public, max-age=60" : "no-store",
  });
  res.end(JSON.stringify(result.body));
}
