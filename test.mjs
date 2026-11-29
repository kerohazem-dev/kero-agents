import { runTeam } from "./docs/engine.mjs";
import fs from "node:fs";
// Mock fetch: checks the plumbing of both modes without any key.
let n = 0;
const fake = async (url, o) => {
  n++;
  const b = JSON.parse(o.body);
  const txt = JSON.stringify(b);
  let out = "reply" + n;
  if (txt.includes("team lead")) out = n < 4 ? '{"next":"writer","instruction":"write"}' : '{"next":"FINISH","final":"DONE"}';
  const body = url.includes("googleapis") ? { candidates: [{ content: { parts: [{ text: out }] } }] } : { choices: [{ message: { content: out } }] };
  return { ok: true, status: 200, json: async () => body };
};
const cfg = JSON.parse(fs.readFileSync("agents.json", "utf8"));
const a = await runTeam({ config: cfg, task: "t", keys: { gemini: "x" }, fetchImpl: fake });
console.log(a.steps.length === 3 ? "pipeline OK" : "pipeline FAIL", a.final);
const b = await runTeam({ config: { ...cfg, mode: "auto", provider: "groq" }, task: "t", keys: { groq: "x" }, fetchImpl: fake });
console.log(b.final === "DONE" ? "auto OK" : "auto FAIL", b.steps.length);
