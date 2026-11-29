// Kero Agents - engine. Works in the browser and in Node 18+. No dependencies.

export const PROVIDERS = {
  gemini: { kind: "gemini", model: "gemini-2.5-flash", env: "GEMINI_API_KEY" },
  groq: { kind: "openai", baseUrl: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile", env: "GROQ_API_KEY" },
  openrouter: { kind: "openai", baseUrl: "https://openrouter.ai/api/v1", model: "meta-llama/llama-3.3-70b-instruct:free", env: "OPENROUTER_API_KEY" },
  openai: { kind: "openai", baseUrl: "https://api.openai.com/v1", model: "gpt-4o-mini", env: "OPENAI_API_KEY" },
  custom: { kind: "openai", baseUrl: "", model: "", env: "CUSTOM_API_KEY" },
};

export async function callLLM({ provider = "gemini", model, apiKey, baseUrl, system, messages, temperature = 0.7, fetchImpl }) {
  const f = fetchImpl || fetch;
  const p = PROVIDERS[provider];
  if (!p) throw new Error("مزود غير معروف: " + provider);
  if (!apiKey) throw new Error("مفيش مفتاح API للمزود: " + provider);
  const m = model || p.model;
  if (p.kind === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
    const body = {
      contents: messages.map((x) => ({ role: x.role === "assistant" ? "model" : "user", parts: [{ text: x.content }] })),
      generationConfig: { temperature },
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    const r = await f(url, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error("Gemini " + r.status + ": " + (j.error?.message || JSON.stringify(j)).slice(0, 300));
    const t = (j.candidates?.[0]?.content?.parts || []).map((x) => x.text || "").join("");
    if (!t) throw new Error("Gemini رجّع رد فاضي");
    return t;
  }
  const base = (baseUrl || p.baseUrl || "").replace(/\/$/, "");
  if (!base) throw new Error("لازم تحدد baseUrl للمزود " + provider);
  const msgs = (system ? [{ role: "system", content: system }] : []).concat(messages);
  const r = await f(base + "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
    body: JSON.stringify({ model: m, messages: msgs, temperature }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(provider + " " + r.status + ": " + (j.error?.message || JSON.stringify(j)).slice(0, 300));
  const t = j.choices?.[0]?.message?.content;
  if (!t) throw new Error(provider + " رجّع رد فاضي");
  return t;
}

function agentSystem(a, team) {
  const mates = team.filter((x) => x.id !== a.id).map((x) => `${x.name} (${x.goal})`).join(" | ") || "لا يوجد";
  return `You are "${a.name}", one agent in a team of AI agents.\nYour goal: ${a.goal}\nTeammates: ${mates}\nDo only your part, be concrete and useful. Reply in the same language as the task unless told otherwise.`;
}

function transcriptText(steps) {
  return steps.map((s) => `### ${s.name}\n${s.output}`).join("\n\n");
}

function parseJSON(t) {
  const m = t.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

/**
 * config: { provider, model, baseUrl, mode: "pipeline"|"auto", maxRounds, agents:[{id,name,goal,provider?,model?}] }
 * keys: { gemini, groq, openrouter, openai, custom }
 * onStep(step) is called after each agent finishes.
 */
export async function runTeam({ config, task, keys = {}, onStep = () => {}, fetchImpl }) {
  const agents = config.agents || [];
  if (!agents.length) throw new Error("لازم يكون فيه Agent واحد على الأقل");
  const steps = [];
  const call = (a, system, content) => {
    const provider = a.provider || config.provider || "gemini";
    return callLLM({ provider, model: a.model || config.model, baseUrl: a.baseUrl || config.baseUrl, apiKey: keys[provider], system, messages: [{ role: "user", content }], fetchImpl });
  };
  const record = (a, output) => { const s = { agent: a.id, name: a.name, output }; steps.push(s); onStep(s); };

  if ((config.mode || "pipeline") === "pipeline") {
    for (const a of agents) {
      const prior = steps.length ? `\n\nWork done so far by teammates:\n${transcriptText(steps)}` : "";
      record(a, await call(a, agentSystem(a, agents), `Task: ${task}${prior}\n\nNow do your part.`));
    }
    return { final: steps[steps.length - 1].output, steps };
  }

  // auto mode: the first agent is the lead and decides who works next.
  const lead = agents[0];
  const maxRounds = config.maxRounds || 6;
  const roster = agents.map((a) => `- id: ${a.id} | ${a.name} | goal: ${a.goal}`).join("\n");
  for (let i = 0; i < maxRounds; i++) {
    const ask = `You are the team lead. Task: ${task}\n\nAgents:\n${roster}\n\nWork so far:\n${transcriptText(steps) || "(nothing yet)"}\n\nDecide the next step. Reply with ONLY JSON: {"next":"<agent id or FINISH>","instruction":"<what that agent should do>","final":"<the final answer, only when next is FINISH>"}`;
    const d = parseJSON(await call(lead, agentSystem(lead, agents), ask));
    if (!d || d.next === "FINISH" || !agents.find((a) => a.id === d.next)) {
      if (d && d.final) return { final: d.final, steps };
      break;
    }
    const a = agents.find((x) => x.id === d.next);
    record(a, await call(a, agentSystem(a, agents), `Task: ${task}\n\nLead instruction: ${d.instruction}\n\nWork so far:\n${transcriptText(steps)}`));
  }
  const final = await call(lead, agentSystem(lead, agents), `Task: ${task}\n\nWork so far:\n${transcriptText(steps)}\n\nWrite the final complete answer for the user.`);
  return { final, steps };
}
