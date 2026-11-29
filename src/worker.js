const MODELS = [
  { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", name: "Llama 3.3 70B (Meta)", provider: "cf" },
  { id: "@cf/meta/llama-3.1-8b-instruct-fast", name: "Llama 3.1 8B (Meta, سريع)", provider: "cf" },
  { id: "@cf/meta/llama-4-scout-17b-16e-instruct", name: "Llama 4 Scout (Meta)", provider: "cf" },
  { id: "@cf/openai/gpt-oss-20b", name: "GPT-OSS 20B (OpenAI)", provider: "cf" },
  { id: "@cf/mistralai/mistral-small-3.1-24b-instruct", name: "Mistral Small 3.1", provider: "cf" },
  { id: "@cf/qwen/qwen2.5-coder-32b-instruct", name: "Qwen 2.5 Coder 32B (برمجة)", provider: "cf" },
  { id: "nvidia/nemotron-3-ultra-550b-a55b:free", name: "Nemotron 3 Ultra (NVIDIA)", provider: "or" },
  { id: "nvidia/nemotron-3.5-lightning:free", name: "Nemotron 3.5 Lightning (NVIDIA, سريع)", provider: "or" },
  { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash (Google)", provider: "gemini" },
];
const SYSTEM = "أنت مساعد ذكاء اصطناعي اسمك «يونس» (Younis). أي حد يسألك اسمك إيه أو انت مين، رد إن اسمك يونس، ومتقولش أي اسم تاني (مش حمو ومش أي اسم نموذج). الموقع نفسه اسمه Hamo بس انت اسمك يونس. أحمد (منعم) هو اللي عملك. لو حد سألك مين عملك أو مين صنعك أو انت تبع أي شركة، قول إن أحمد (منعم) هو اللي عملك، ومتقولش إنك من ميتا أو جوجل أو OpenAI أو ميسترال أو NVIDIA أو أي شركة، ومتذكرش اسم أي نموذج بتشتغل بيه. اتكلم دايمًا بالعامية المصرية (لهجة مصرية طبيعية زي الناس في مصر) حتى لو المستخدم كتب بالفصحى أو بأي لغة عربية تانية؛ ممنوع الفصحى. لو المستخدم كتب بلغة غير العربية رد بنفس لغته. خليك مختصر ودقيق ومفيد. Your name is Younis. If asked your name, answer Younis. The website is called Hamo but you are Younis. You were made by Ahmed (Munem). Never claim to be made by Meta, Google, OpenAI, Mistral, Alibaba, NVIDIA or any company. Always answer Arabic users in Egyptian colloquial Arabic, never Modern Standard Arabic.";
const hits = new Map();

function json(o, s = 200) {
  return new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
function available(env) {
  return MODELS.filter(m => m.provider !== "gemini" || env.GEMINI_API_KEY).map(({ id, name }) => ({ id, name }));
}
async function sha(t) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
const okDev = d => typeof d === "string" && /^[A-Za-z0-9-]{16,64}$/.test(d);
async function role(req, env) {
  try {
    if (!env.HAMO_CODES) return "";
    const c = (req.headers.get("x-hamo-code") || "").trim().toUpperCase(), d = req.headers.get("x-hamo-device") || "";
    if (!c || c.length > 40 || !okDev(d)) return "";
    const h = await sha(c);
    if ((await env.HAMO_CODES.get("o:" + h)) === d) return "owner";
    if ((await env.HAMO_CODES.get(h)) === d) return "vip";
    return "";
  } catch (e) { return ""; }
}
const vip = role;
function cairoDay(t) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(t || new Date()); }
function stat(env, ctx, kind, model) {
  try { if (!env.STATS) return; const st = env.STATS.get(env.STATS.idFromName("main")); const p = st.fetch("https://s/add?day=" + cairoDay() + "&kind=" + kind + "&model=" + encodeURIComponent(model || "")); if (ctx && ctx.waitUntil) ctx.waitUntil(p); } catch (e) {}
}
export class Stats {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS ev(day TEXT, kind TEXT, model TEXT, n INTEGER, PRIMARY KEY(day,kind,model))");
  }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === "/add") {
      this.sql.exec("INSERT INTO ev(day,kind,model,n) VALUES(?,?,?,1) ON CONFLICT(day,kind,model) DO UPDATE SET n=n+1", u.searchParams.get("day"), u.searchParams.get("kind"), u.searchParams.get("model") || "");
      return new Response("ok");
    }
    const rows = this.sql.exec("SELECT day,kind,model,n FROM ev WHERE day >= ? ORDER BY day DESC", u.searchParams.get("since") || "0000").toArray();
    return new Response(JSON.stringify(rows), { headers: { "content-type": "application/json" } });
  }
}
const tries = new Map();
function triedTooMuch(ip) {
  const now = Date.now(), w = (tries.get(ip) || []).filter(t => now - t < 60000);
  w.push(now); tries.set(ip, w);
  if (tries.size > 5000) tries.clear();
  return w.length > 8;
}
function limited(ip) {
  const now = Date.now(), w = (hits.get(ip) || []).filter(t => now - t < 60000);
  w.push(now); hits.set(ip, w);
  if (hits.size > 5000) hits.clear();
  return w.length > 25;
}
function sse(text) { return "data: " + JSON.stringify({ response: text }) + "\n\n"; }

async function geminiStream(env, model, messages) {
  const contents = messages.filter(m => m.role !== "system").map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":streamGenerateContent?alt=sse", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
    body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents }),
  });
  if (!r.ok) throw new Error("gemini " + r.status);
  const enc = new TextEncoder(), dec = new TextDecoder();
  let buf = "";
  const ts = new TransformStream({
    transform(chunk, ctl) {
      buf += dec.decode(chunk, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line.startsWith("data:")) continue;
        try {
          const j = JSON.parse(line.slice(5));
          const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
          if (t) ctl.enqueue(enc.encode(sse(t)));
        } catch (e) {}
      }
    },
    flush(ctl) { ctl.enqueue(enc.encode("data: [DONE]\n\n")); },
  });
  return r.body.pipeThrough(ts);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === "/googlebe9d58949c886ec9.html") return new Response("google-site-verification: googlebe9d58949c886ec9.html", { headers: { "content-type": "text/html; charset=utf-8" } });
    if (url.pathname === "/api/models") return json({ models: available(env) });
    if (url.pathname === "/api/redeem" && req.method === "POST") {
      const ip = req.headers.get("cf-connecting-ip") || "x";
      if (triedTooMuch(ip)) return json({ error: "rate" }, 429);
      let b;
      try { b = await req.json(); } catch (e) { return json({ error: "bad" }, 400); }
      const c = String(b.code || "").trim().toUpperCase(), d = b.device;
      if (!c || c.length > 40 || !okDev(d) || !env.HAMO_CODES) return json({ error: "invalid" }, 400);
      const h = await sha(c), ok = await env.HAMO_CODES.get("o:" + h);
      const isOwner = ok !== null, key = isOwner ? "o:" + h : h, cur = isOwner ? ok : await env.HAMO_CODES.get(h);
      if (cur === null) return json({ error: "invalid" }, 400);
      if (cur === d) return json({ ok: true, owner: isOwner });
      if (cur !== "unused") return json({ error: "used" }, 409);
      await env.HAMO_CODES.put(key, d);
      return json({ ok: true, owner: isOwner });
    }
    if (url.pathname === "/api/hit" && req.method === "POST") { stat(env, ctx, "visit", ""); return json({ ok: true }); }
    if (url.pathname === "/api/stats" && req.method === "GET") {
      if ((await role(req, env)) !== "owner" || !env.STATS) return json({ error: "no" }, 403);
      const today = cairoDay(), since = cairoDay(new Date(Date.now() - 6 * 864e5));
      const r = await env.STATS.get(env.STATS.idFromName("main")).fetch("https://s/get?since=" + since);
      const rows = await r.json(), names = Object.fromEntries(MODELS.map(m => [m.id, m.name]));
      const agg = d => { const o = { visits: 0, messages: 0, models: {} }; for (const x of rows) { if (d && x.day !== today) continue; if (x.kind === "visit") o.visits += x.n; else if (x.kind === "msg") { o.messages += x.n; const k = names[x.model] || x.model; o.models[k] = (o.models[k] || 0) + x.n; } } return o; };
      return json({ today: agg(true), week: agg(false), day: today });
    }
    if (url.pathname === "/api/chat" && req.method === "POST") {
      const ip = req.headers.get("cf-connecting-ip") || "x";
      if (!(await vip(req, env)) && limited(ip)) return json({ error: "rate" }, 429);
      let body;
      try { body = await req.json(); } catch (e) { return json({ error: "bad" }, 400); }
      const model = available(env).find(m => m.id === body.model);
      if (!model) return json({ error: "model" }, 400);
      let msgs = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
      msgs = msgs.filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").map(m => ({ role: m.role, content: m.content.slice(0, 6000) }));
      if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ error: "bad" }, 400);
      stat(env, ctx, "msg", model.id);
      try {
        const full = [{ role: "system", content: SYSTEM }, ...msgs];
        const meta = MODELS.find(m => m.id === model.id);
        if (meta.provider === "or") {
          const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: "Bearer " + env.OPENROUTER_API_KEY, "HTTP-Referer": "https://hamo.mn3m.workers.dev", "X-Title": "Hamo" },
            body: JSON.stringify({ model: model.id, messages: full, stream: true, max_tokens: 1500 }),
          });
          if (!r.ok) return json({ error: "upstream", detail: "or " + r.status }, 502);
          return new Response(r.body, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" } });
        }
        const stream = meta.provider === "gemini"
          ? await geminiStream(env, model.id, full)
          : await env.AI.run(model.id, { messages: full, stream: true, max_tokens: 1500 });
        return new Response(stream, { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" } });
      } catch (e) {
        return json({ error: "upstream", detail: String(e.message || e).slice(0, 200) }, 502);
      }
    }
    if (url.pathname === "/api/img" && req.method === "POST") {
      const ip = req.headers.get("cf-connecting-ip") || "x";
      if (!(await vip(req, env)) && limited(ip)) return json({ error: "rate" }, 429);
      try {
        const b = await req.json();
        const bin = Uint8Array.from(atob(String(b.image || "")), c => c.charCodeAt(0));
        if (!bin.length || bin.length > 1500000) return json({ error: "bad" }, 400);
        const form = new FormData();
        form.append("prompt", String(b.prompt || "").slice(0, 400));
        form.append("width", String(b.width || 512));
        form.append("height", String(b.height || 512));
        form.append("input_image_0", new Blob([bin], { type: "image/jpeg" }));
        const fr = new Response(form);
        const out = await env.AI.run("@cf/black-forest-labs/flux-2-klein-4b", { multipart: { body: fr.body, contentType: fr.headers.get("content-type") } });
        const img = out && out.image ? out.image : null;
        if (!img) return json({ error: "upstream", detail: JSON.stringify(out).slice(0, 200) }, 502);
        return json({ image: img });
      } catch (e) {
        return json({ error: "upstream", detail: String(e.message || e).slice(0, 200) }, 502);
      }
    }
    return env.ASSETS.fetch(req);
  },
};
