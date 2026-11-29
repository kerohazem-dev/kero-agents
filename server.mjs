// Local / Termux runner:  node server.mjs   then open http://localhost:8787
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { handleRun } from "./api/run.mjs";

const PORT = process.env.PORT || 8787;
const types = { ".html": "text/html; charset=utf-8", ".mjs": "text/javascript", ".js": "text/javascript", ".json": "application/json" };

http.createServer(async (req, res) => {
  if (req.url === "/api/run" && req.method === "POST") {
    let data = "";
    for await (const c of req) data += c;
    let body = {};
    try { body = JSON.parse(data || "{}"); } catch {}
    const r = await handleRun(body, req.headers.authorization);
    res.writeHead(r.status, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(r.json));
  }
  const rel = req.url.split("?")[0] === "/" ? "/index.html" : req.url.split("?")[0];
  const file = path.join(process.cwd(), "docs", path.normalize(rel).replace(/^(\.\.[/\\])+/, ""));
  if (!file.startsWith(path.join(process.cwd(), "docs")) || !fs.existsSync(file)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "Content-Type": types[path.extname(file)] || "text/plain" });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log("Kero Agents شغال على http://localhost:" + PORT));
