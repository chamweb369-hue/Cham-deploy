// Serves deployed sites at /s/<name>.
import { getStore } from "@netlify/blobs";

export default async (req) => {
  const name = new URL(req.url).pathname.replace(/^\/s\//, "").replace(/\/$/, "").toLowerCase();
  const page = (body, status) =>
    new Response(`<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:system-ui;text-align:center;padding:70px 20px">${body}`, {
      status, headers: { "Content-Type": "text/html; charset=utf-8" },
    });

  if (!/^[a-z0-9-]{3,40}$/.test(name)) return page("<h1>Site not found</h1>", 404);
  const site = await getStore("sites").get(name, { type: "json" });
  if (!site) return page("<h1>Site not found</h1><p>This address has not been deployed yet.</p>", 404);

  return new Response(site.html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // Runs the site in an isolated sandbox so it cannot touch the Cham Deploy dashboard.
      "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
};

export const config = { path: "/s/*" };
