// Cham Deploy API: stores deployed sites in Netlify Blobs.
import { getStore } from "@netlify/blobs";

const J = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });
const RESERVED = ["api", "s", "home", "deploy", "sites", "docs", "admin", "assets"];
const MAX_HTML = 1500000;

const sha = async (t) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))]
    .map((b) => b.toString(16).padStart(2, "0")).join("");

export default async (req) => {
  const url = new URL(req.url);
  const store = getStore("sites");
  const passcode = Netlify.env.get("DEPLOY_PASSCODE");

  if (req.method === "GET" && url.pathname === "/api/config") {
    return J({ passcode: !!passcode });
  }

  if (req.method === "POST" && url.pathname === "/api/deploy") {
    let b;
    try { b = await req.json(); } catch { return J({ error: "bad_request" }, 400); }
    if (passcode && b.passcode !== passcode) return J({ error: "passcode" }, 401);

    const name = String(b.name || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
    const html = String(b.html || "");
    if (name.length < 3 || RESERVED.includes(name)) return J({ error: "bad_name" }, 400);
    if (!html.trim()) return J({ error: "empty" }, 400);
    if (html.length > MAX_HTML) return J({ error: "too_large" }, 413);

    const token = String(b.token || "");
    const existing = await store.get(name, { type: "json" });
    if (existing && existing.key !== (await sha(token))) return J({ error: "taken" }, 409);

    const owner = token || crypto.randomUUID();
    await store.setJSON(name, { html, key: await sha(owner), updated: Date.now() });
    return J({ ok: true, name, token: owner, url: `${url.origin}/s/${name}` });
  }

  const m = url.pathname.match(/^\/api\/site\/([a-z0-9-]+)$/);
  if (req.method === "DELETE" && m) {
    const existing = await store.get(m[1], { type: "json" });
    if (!existing) return J({ ok: true });
    if (existing.key !== (await sha(req.headers.get("x-token") || ""))) return J({ error: "forbidden" }, 403);
    await store.delete(m[1]);
    return J({ ok: true });
  }

  return J({ error: "not_found" }, 404);
};

export const config = { path: ["/api/config", "/api/deploy", "/api/site/*"] };
