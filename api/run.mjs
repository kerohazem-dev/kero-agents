// Vercel serverless function: POST /api/run  { "task": "...", "config": {optional} }
import fs from "node:fs";
import path from "node:path";
import { runTeam, PROVIDERS } from "../docs/engine.mjs";

export function envKeys() {
  const k = {};
  for (const [name, p] of Object.entries(PROVIDERS)) if (process.env[p.env]) k[name] = process.env[p.env];
  return k;
}

export function defaultConfig() {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "agents.json"), "utf8"));
}

export async function handleRun(body, authHeader) {
  const token = process.env.KERO_API_TOKEN;
  if (token && authHeader !== "Bearer " + token) return { status: 401, json: { error: "unauthorized" } };
  if (!body || !body.task) return { status: 400, json: { error: "task is required" } };
  try {
    const out = await runTeam({ config: body.config || defaultConfig(), task: body.task, keys: envKeys() });
    return { status: 200, json: out };
  } catch (e) {
    return { status: 500, json: { error: String(e.message || e) } };
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "use POST" });
  const r = await handleRun(req.body, req.headers.authorization);
  res.status(r.status).json(r.json);
}
