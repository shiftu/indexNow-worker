/**
 * Cloudflare Worker: IndexNow submitter
 *
 * POST JSON to this Worker with:
 * {
 *   "host": "example.com",
 *   "key": "YOUR_INDEXNOW_KEY",
 *   "urls": ["https://example.com/page1","https://example.com/page2"],
 *   // optional: "keyLocation": "https://example.com/yourkey.txt"
 * }
 *
 * Worker forwards a POST to https://api.indexnow.org/indexnow
 */

const MAX_URLS = 10000; // IndexNow maximum (change if needed)
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (request.method === "GET") {
        return new Response("IndexNow worker — POST JSON to submit updates.", {
          status: 200,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      }

      if (request.method !== "POST") {
        return new Response("Method Not Allowed", { status: 405 });
      }

      // Accept application/json body
      const contentType = request.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        return new Response(
          JSON.stringify({ error: "Content-Type must be application/json" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      const body = await request.json().catch(() => null);
      if (!body) {
        return new Response(
          JSON.stringify({ error: "Invalid or missing JSON body" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      const { host, key, urls, keyLocation } = body;

      if (!host || typeof host !== "string") {
        return new Response(
          JSON.stringify({ error: "Missing required field: host" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      if (!Array.isArray(urls) || urls.length === 0) {
        return new Response(
          JSON.stringify({ error: "Missing required field: urls (non-empty array)" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      if (!key || typeof key !== "string") {
        return new Response(
          JSON.stringify({ error: "Missing required field: key (IndexNow key)" }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      if (urls.length > MAX_URLS) {
        return new Response(
          JSON.stringify({ error: `Too many URLs: maximum is ${MAX_URLS}` }),
          { status: 400, headers: { "Content-Type": "application/json" } }
        );
      }

      // Build keyLocation if not provided: recommend hosting at site root: https://<host>/<key>.txt
      let resolvedKeyLocation = keyLocation;
      if (!resolvedKeyLocation) {
        // default: host at root with file name <key>.txt
        const sanitizedHost = host.replace(/^https?:\/\//, "");
        resolvedKeyLocation = `https://${sanitizedHost}/${key}.txt`;
      }

      const payload = {
        host: host.replace(/^https?:\/\//, ""),
        key,
        keyLocation: resolvedKeyLocation,
        urlList: urls,
      };

      // Send to IndexNow
      const res = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "Cloudflare-IndexNow-Worker/1.0",
        },
        body: JSON.stringify(payload),
      });

      const text = await res.text();

      // Return a helpful JSON response with status and provider response body
      return new Response(
        JSON.stringify({
          indexnow_status: res.status,
          indexnow_ok: res.ok,
          indexnow_response: text,
          submitted: urls.length,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    } catch (err) {
      return new Response(
        JSON.stringify({ error: "Internal worker error", detail: String(err) }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }
  },
};