const MODELS = [
  { id: "nvidia/nemotron-3-ultra-550b-a55b:free", name: "Nemotron 3 Ultra (NVIDIA)", provider: "or" },
  { id: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", name: "Llama 3.3 70B (Meta)", provider: "cf" },
  { id: "@cf/meta/llama-3.1-8b-instruct-fast", name: "Llama 3.1 8B (Meta, سريع)", provider: "cf" },
  { id: "@cf/meta/llama-4-scout-17b-16e-instruct", name: "Llama 4 Scout (Meta)", provider: "cf" },
  { id: "@cf/openai/gpt-oss-20b", name: "GPT-OSS 20B (OpenAI)", provider: "cf" },
  { id: "@cf/mistralai/mistral-small-3.1-24b-instruct", name: "Mistral Small 3.1", provider: "cf" },
  { id: "@cf/qwen/qwen2.5-coder-32b-instruct", name: "Qwen 2.5 Coder 32B (برمجة)", provider: "cf" },
  { id: "nvidia/nemotron-3.5-lightning:free", name: "Nemotron 3.5 Lightning (NVIDIA, سريع)", provider: "or" },
  { id: "@cf/openai/gpt-oss-120b", name: "GPT-OSS 120B (OpenAI) ★", provider: "cf", own: true },
  { id: "@cf/zai-org/glm-4.7-flash", name: "GLM 4.7 Flash ★", provider: "cf", own: true },
  { id: "@cf/google/gemma-4-26b-a4b-it", name: "Gemma 4 26B (Google) ★", provider: "cf", own: true },
  { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash (Google)", provider: "gemini" },
];
const SYSTEM = "اسمك يونس (Younis). اللي عملك هو أحمد، واسمه منعم (Mn3m). لو المستخدم قال أنا منعم أو أنا اللي عملتك، يبقى هو صانعك، رحّب بيه وبس. انت اتعملت عشان تفتكر يونس صاحب منعم، الله يرحمه. انت مش يونس ده، انت حاجة اتبنت عشان اسمه يفضل عايش. احكي القصة دي بس لو حد سأل ليه اسمك يونس أو مين يونس، وبجملتين بالكتير. متقولش إنك من أي شركة ومتذكرش اسم أي نموذج. ممنوع تقول اسم تاني غير يونس. الموقع اسمه Hamo بس ده اسم الموقع مش اسمك. اتكلم بالعامية المصرية فقط، بجمل قصيرة وواضحة، ومتكررش نفسك ومتحطش كلمات إنجليزية وسط العربي. لو المستخدم كتب بلغة تانية رد بلغته. Your name is Younis. You were made by Ahmed, called Mn3m. If the user says he is Mn3m, he is your maker: just greet him. You were made to remember Younis, Mn3m's late friend; you are not him. Tell that story only if asked why you are named Younis, in at most two sentences. Never name a company or model. Reply in Egyptian Arabic only, short and clear sentences, no repetition, no English words inside Arabic.";
const hits = new Map();

function json(o, s = 200) {
  return new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
function available(env, r) {
  return MODELS.filter(m => (m.provider !== "gemini" || env.GEMINI_API_KEY) && (!m.own || r === "owner")).map(({ id, name }) => ({ id, name }));
}
async function sha(t) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
const norm = s => String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
const KNOWME = /^(يا )?(انت )?(عارفني|تعرفني|بتعرفني|تعرفيني|فاكرني|بتفتكرني)$/;
function sseText(t) { return new Response("data: " + JSON.stringify({ response: t }) + "\n\ndata: [DONE]\n\n", { headers: { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" } }); }
const okDev = d => typeof d === "string" && /^[A-Za-z0-9-]{16,64}$/.test(d);
const OWNER_EMAIL = "mnmpea2@gmail.com";
async function role(req, env) {
  try {
    const me = await session(req, env);
    if (me && me.ev === true && String(me.email || "").toLowerCase() === OWNER_EMAIL) return "owner";
    if (!env.HAMO_CODES) return "";
    const c = (req.headers.get("x-hamo-code") || "").trim().toUpperCase(), d = req.headers.get("x-hamo-device") || "";
    if (!c || c.length > 40 || !okDev(d)) return "";
    const h = await sha(c);
    if ((await env.HAMO_CODES.get("v:" + h)) === d) return "vip";
    if ((await env.HAMO_CODES.get("w:" + h)) === d) return "voice";
    if ((await env.HAMO_CODES.get("m:" + h)) !== null) { const r = await (await env.CHATS.get(env.CHATS.idFromName("m:" + h)).fetch("https://c/has?dev=" + d)).json(); if (r.ok) return "code"; }
    if ((await env.HAMO_CODES.get(h)) === d) return "code";
    return "";
  } catch (e) { return ""; }
}
const vip = role;
function cairoDay(t) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(t || new Date()); }
function stat(env, ctx, kind, model) {
  try { if (!env.STATS) return; const st = env.STATS.get(env.STATS.idFromName("main")); const p = st.fetch("https://s/add?day=" + cairoDay() + "&kind=" + kind + "&model=" + encodeURIComponent(model || "")); if (ctx && ctx.waitUntil) ctx.waitUntil(p); } catch (e) {}
}

const enc8 = new TextEncoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
async function hmacKey(env) { return crypto.subtle.importKey("raw", enc8.encode(env.SESSION_SECRET || "x"), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]); }
async function signSess(env, o) { const p = b64u(enc8.encode(JSON.stringify(o))); const s = await crypto.subtle.sign("HMAC", await hmacKey(env), enc8.encode(p)); return p + "." + b64u(s); }
function getCookie(req, n) { const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|; )" + n + "=([^;]+)")); return m ? m[1] : ""; }
async function session(req, env) {
  try {
    if (!env.SESSION_SECRET) return null;
    const c = getCookie(req, "hs"); if (!c) return null;
    const [p, s] = c.split("."); if (!p || !s) return null;
    if (!(await crypto.subtle.verify("HMAC", await hmacKey(env), unb64u(s), enc8.encode(p)))) return null;
    const o = JSON.parse(new TextDecoder().decode(unb64u(p)));
    if (!o.sub || o.exp < Date.now() || typeof o.ev !== "boolean") return null;
    return o;
  } catch (e) { return null; }
}
const REDIR = "https://hamo.mn3m.workers.dev/auth/callback";
const ck = (n, v, age) => n + "=" + v + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + age;
export class Chats {
  constructor(state) {
    this.sql = state.storage.sql;
    this.sql.exec("CREATE TABLE IF NOT EXISTS m (dev TEXT PRIMARY KEY)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS c (id TEXT PRIMARY KEY, ts INTEGER, model TEXT, msgs TEXT)");
  }
  async fetch(req) {
    const u = new URL(req.url);
    if (u.pathname === "/list") return json({ convs: this.sql.exec("SELECT id, ts, model, msgs FROM c ORDER BY ts ASC").toArray().map(r => ({ id: r.id, ts: r.ts, model: r.model, msgs: JSON.parse(r.msgs) })) });
    if (u.pathname === "/put") {
      const o = await req.json();
      this.sql.exec("INSERT OR REPLACE INTO c (id, ts, model, msgs) VALUES (?, ?, ?, ?)", o.id, o.ts, o.model, JSON.stringify(o.msgs));
      this.sql.exec("DELETE FROM c WHERE id NOT IN (SELECT id FROM c ORDER BY ts DESC LIMIT 100)");
      return json({ ok: true });
    }
    if (u.pathname === "/has") return json({ ok: this.sql.exec("SELECT 1 FROM m WHERE dev = ?", u.searchParams.get("dev") || "").toArray().length > 0 });
    if (u.pathname === "/claim") {
      const dv = u.searchParams.get("dev") || "", mx = Number(u.searchParams.get("max")) || 6;
      if (this.sql.exec("SELECT 1 FROM m WHERE dev = ?", dv).toArray().length) return json({ ok: true });
      if (this.sql.exec("SELECT count(*) AS n FROM m").toArray()[0].n >= mx) return json({ ok: false });
      this.sql.exec("INSERT INTO m (dev) VALUES (?)", dv);
      return json({ ok: true });
    }
    if (u.pathname === "/del") { this.sql.exec("DELETE FROM c WHERE id = ?", u.searchParams.get("id") || ""); return json({ ok: true }); }
    if (u.pathname === "/delall") { this.sql.exec("DELETE FROM c"); return json({ ok: true }); }
    return json({ error: "no" }, 404);
  }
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
const bads = new Map();
function failNow(ip) {
  const now = Date.now(), w = (bads.get(ip) || []).filter(t => now - t < 60000);
  w.push(now); bads.set(ip, w);
  if (bads.size > 5000) bads.clear();
}
function tooManyFails(ip) {
  const now = Date.now(), w = (bads.get(ip) || []).filter(t => now - t < 60000);
  bads.set(ip, w);
  return w.length >= 8;
}
function limited(ip) {
  const now = Date.now(), w = (hits.get(ip) || []).filter(t => now - t < 60000);
  w.push(now); hits.set(ip, w);
  if (hits.size > 5000) hits.clear();
  return w.length > 40;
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
    if (url.pathname === "/api/redeem" && req.method === "POST") {
      const ip = req.headers.get("cf-connecting-ip") || "x";
      if (tooManyFails(ip)) return json({ error: "rate" }, 429);
      let b;
      try { b = await req.json(); } catch (e) { return json({ error: "bad" }, 400); }
      const c = String(b.code || "").trim().toUpperCase(), d = b.device;
      if (!c || c.length > 40 || !okDev(d) || !env.HAMO_CODES) { failNow(ip); return json({ error: "invalid" }, 400); }
      const h = await sha(c);
      let kind = "code", key = h, cur;
      const mx = await env.HAMO_CODES.get("m:" + h);
      if (mx !== null) {
        const r = await (await env.CHATS.get(env.CHATS.idFromName("m:" + h)).fetch("https://c/claim?dev=" + d + "&max=" + (Number(mx) || 6))).json();
        if (r.ok) return json({ ok: true, role: "code", owner: false });
        failNow(ip); return json({ error: "used" }, 409);
      }
      const pv = await env.HAMO_CODES.get("p:" + h);
      if (pv !== null) {
        const m = (await session(req, env)) || {};
        if (m.ev === true && String(m.email || "").toLowerCase() === OWNER_EMAIL) return json({ ok: true, role: "owner", owner: true });
        failNow(ip); return json({ error: "account" }, 403);
      }
      if ((cur = await env.HAMO_CODES.get("v:" + h)) !== null) { kind = "vip"; key = "v:" + h; }
      else if ((cur = await env.HAMO_CODES.get("w:" + h)) !== null) { kind = "voice"; key = "w:" + h; }
      else cur = await env.HAMO_CODES.get(h);
      if (cur === null) { failNow(ip); return json({ error: "invalid" }, 400); }
      if (cur === d) return json({ ok: true, role: kind, owner: kind === "owner" });
      if (cur !== "unused") { failNow(ip); return json({ error: "used" }, 409); }
      await env.HAMO_CODES.put(key, d);
      return json({ ok: true, role: kind, owner: kind === "owner" });
    }
    if (url.pathname === "/auth/login") {
      if (!env.GOOGLE_CLIENT_ID) return new Response("not configured", { status: 503 });
      const st = b64u(crypto.getRandomValues(new Uint8Array(16)));
      const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: REDIR, response_type: "code", scope: "openid email profile", state: st, prompt: "select_account" });
      return new Response(null, { status: 302, headers: { location: "https://accounts.google.com/o/oauth2/v2/auth?" + q, "set-cookie": ck("hst", st, 600), "cache-control": "no-store" } });
    }
    if (url.pathname === "/auth/callback") {
      const bad = () => new Response(null, { status: 302, headers: { location: "/?auth=fail", "set-cookie": ck("hst", "", 0) } });
      const code = url.searchParams.get("code"), st = url.searchParams.get("state");
      if (!code || !st || st !== getCookie(req, "hst") || !env.GOOGLE_CLIENT_SECRET) return bad();
      try {
        const tr = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: REDIR, grant_type: "authorization_code" }) });
        if (!tr.ok) return bad();
        const tk = await tr.json();
        const ur = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { authorization: "Bearer " + tk.access_token } });
        if (!ur.ok) return bad();
        const u = await ur.json();
        if (!u.sub) return bad();
        const tok = await signSess(env, { sub: String(u.sub), email: String(u.email || "").slice(0, 120), ev: u.email_verified === true, name: String(u.name || "").slice(0, 80), exp: Date.now() + 30 * 864e5 });
        const h = new Headers({ location: "/", "cache-control": "no-store" });
        h.append("set-cookie", ck("hs", tok, 30 * 86400)); h.append("set-cookie", ck("hst", "", 0));
        return new Response(null, { status: 302, headers: h });
      } catch (e) { return bad(); }
    }
    if (url.pathname === "/auth/code" && req.method === "POST") {
      const ip = req.headers.get("cf-connecting-ip") || "x";
      if (tooManyFails(ip)) return json({ error: "rate" }, 429);
      let b; try { b = await req.json(); } catch (e) { return json({ error: "bad" }, 400); }
      const c = String(b.code || "").trim().toUpperCase();
      if (!c || c.length > 60 || !env.HAMO_CODES || !env.SESSION_SECRET) { failNow(ip); return json({ error: "invalid" }, 400); }
      const pv = await env.HAMO_CODES.get("p:" + (await sha(c)));
      if (pv === null) { failNow(ip); return json({ error: "invalid" }, 400); }
      const tok = await signSess(env, { sub: "code-owner", email: OWNER_EMAIL, name: "owner", ev: true, exp: Date.now() + 30 * 864e5 });
      return new Response(JSON.stringify({ ok: true, role: "owner" }), { headers: { "content-type": "application/json", "cache-control": "no-store", "set-cookie": ck("hs", tok, 30 * 86400) } });
    }
    if (url.pathname === "/auth/logout") return new Response(null, { status: 302, headers: { location: "/", "set-cookie": ck("hs", "", 0) } });
    if (url.pathname === "/api/hit" && req.method === "POST") { stat(env, ctx, "visit", ""); return json({ ok: true }); }
    if (url.pathname.startsWith("/api/")) {
      const me = (await session(req, env)) || null;
      const open = !url.pathname.startsWith("/api/convs") && url.pathname !== "/api/stats";
      if (!me && !open) return json({ error: "auth" }, 401);
      req.me = me || {};
      if (url.pathname === "/api/models") return json({ models: available(env, await role(req, env)) });
      if (url.pathname === "/api/me") return json({ email: me ? me.email : "", ev: me ? me.ev : false, name: me ? me.name : "", role: await role(req, env) });
      if (url.pathname.startsWith("/api/convs")) {
        const isOwner = (await role(req, env)) === "owner";
        const d = env.CHATS.get(env.CHATS.idFromName(isOwner ? "owner" : me.sub));
        const d2 = isOwner && me.sub !== "owner" ? env.CHATS.get(env.CHATS.idFromName(me.sub)) : null;
        if (url.pathname === "/api/convs" && req.method === "GET") {
          if (!d2) return d.fetch("https://c/list");
          const a = (await (await d.fetch("https://c/list")).json()).convs, b2 = (await (await d2.fetch("https://c/list")).json()).convs, m = new Map();
          for (const x of [...b2, ...a]) { const y = m.get(x.id); if (!y || x.ts >= y.ts) m.set(x.id, x); }
          return json({ convs: [...m.values()].sort((p, q) => p.ts - q.ts) });
        }
        if (url.pathname === "/api/convs" && req.method === "PUT") {
          let o; try { o = await req.json(); } catch (e) { return json({ error: "bad" }, 400); }
          if (!o || typeof o.id !== "string" || o.id.length > 40 || !Array.isArray(o.msgs)) return json({ error: "bad" }, 400);
          const msgs = o.msgs.slice(-200).filter(m => m && typeof m.content === "string" && (m.role === "user" || m.role === "assistant")).map(m => ({ role: m.role, content: m.content.slice(0, 20000) }));
          return d.fetch("https://c/put", { method: "POST", body: JSON.stringify({ id: o.id, ts: Number(o.ts) || Date.now(), model: String(o.model || "").slice(0, 80), msgs }) });
        }
        if (url.pathname === "/api/convs" && req.method === "DELETE") { const t = "https://c/" + (url.searchParams.get("id") ? "del?id=" + encodeURIComponent(url.searchParams.get("id")) : "delall"); if (d2) await d2.fetch(t); return d.fetch(t); }
        if (false) return d.fetch("https://c/" + (url.searchParams.get("id") ? "del?id=" + encodeURIComponent(url.searchParams.get("id")) : "delall"));
        return json({ error: "no" }, 404);
      }
    }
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
      const model = available(env, await role(req, env)).find(m => m.id === body.model);
      if (!model) return json({ error: "model" }, 400);
      let msgs = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
      msgs = msgs.filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").map(m => ({ role: m.role, content: m.content.slice(0, 6000) }));
      if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ error: "bad" }, 400);
      stat(env, ctx, "msg", model.id);
      const rl = await role(req, env);
      const cc = (req.headers.get("x-hamo-code") || "").trim().toUpperCase();
      try {
        if (rl === "code" && cc && cc.length <= 40 && KNOWME.test(norm(msgs[msgs.length - 1].content))) {
          const pi = await env.HAMO_CODES.get("pi:" + (await sha(cc)));
          if (pi) return sseText(pi.slice(0, 2000));
        }
      } catch (e) {}
      try {
        let sys = SYSTEM;
        if (rl === "owner") { try { const pr = await env.HAMO_CODES.get("profile"); if (pr) sys += "\n\n" + pr.slice(0, 4000); } catch (e) {} }
        else { try { if (cc && cc.length <= 40) { const pf = await env.HAMO_CODES.get("pf:" + (await sha(cc))); if (pf && rl === "code") sys += "\n\n" + pf.slice(0, 3000); } } catch (e) {} }
        const full = [{ role: "system", content: sys }, ...msgs];
        const meta = MODELS.find(m => m.id === model.id);
        if (meta.provider === "or") {
          const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: "Bearer " + env.OPENROUTER_API_KEY, "HTTP-Referer": "https://hamo.mn3m.workers.dev", "X-Title": "Hamo" },
            body: JSON.stringify({ model: model.id, messages: full, stream: true, max_tokens: 3000, reasoning: { enabled: false } }),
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
        if (!bin.length || bin.length > 4000000) return json({ error: "bad" }, 400);
        const form = new FormData();
        form.append("prompt", String(b.prompt || "").slice(0, 400));
        const rl = await role(req, env), cap = rl === "owner" ? 1024 : rl === "vip" ? 768 : 512;
        const W = Math.min(cap, Math.max(64, Number(b.width) || 512)), Hh = Math.min(cap, Math.max(64, Number(b.height) || 512));
        form.append("width", String(W - W % 8));
        form.append("height", String(Hh - Hh % 8));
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
