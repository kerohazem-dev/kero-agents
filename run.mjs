// CLI:  node run.mjs "المهمة"   (used by GitHub Actions too)
import fs from "node:fs";
import { runTeam } from "./docs/engine.mjs";
import { envKeys } from "./api/run.mjs";

const task = process.argv.slice(2).join(" ") || process.env.TASK;
if (!task) { console.error('استخدام: node run.mjs "المهمة"'); process.exit(1); }
const config = JSON.parse(fs.readFileSync("agents.json", "utf8"));
const out = await runTeam({ config, task, keys: envKeys(), onStep: (s) => console.log(`\n=== ${s.name} ===\n${s.output}`) });
console.log("\n######## النتيجة النهائية ########\n" + out.final);
fs.writeFileSync("result.md", out.final);
