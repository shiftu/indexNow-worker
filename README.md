```markdown
# IndexNow Cloudflare Worker

A minimal Cloudflare Worker that accepts page update POSTs and forwards them to the IndexNow API.

## How it works

Send a POST request with JSON containing:
- host: your site host (e.g. "https://example.com" or "example.com")
- key: your IndexNow key (the key you host on your site)
- urls: an array of URLs to submit
- keyLocation: optional URL where the key is hosted (if omitted the worker will use `https://<host>/<key>.txt`)

The worker builds the IndexNow payload and POSTs it to https://api.indexnow.org/indexnow.

## Example request (curl)

Replace values before running.

```bash
curl -X POST "https://<your-worker-subdomain>.workers.dev/" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "key": "00000000000000000000000000000000",
    "urls": ["https://example.com/page1","https://example.com/page2"]
  }'
```

Response example:

{
  "indexnow_status": 200,
  "indexnow_ok": true,
  "indexnow_response": "...",
  "submitted": 2
}

## Deployment

1. Install Wrangler: https://developers.cloudflare.com/workers/cli-wrangler/
2. Update `wrangler.toml` with your account_id and other configuration.
3. Publish:

```bash
wrangler publish
```

## Hosting the key

IndexNow requires that the key be hosted so search engines can verify it. Host a plain text file at the URL you provide as `keyLocation` (or at the default `https://<host>/<key>.txt`). The file should contain just the key.

Example:
- Upload a file accessible at: `https://example.com/00000000000000000000000000000000.txt`
- The file contents: `00000000000000000000000000000000`

## Notes and considerations

- IndexNow allows up to 10,000 URLs per request. This worker enforces that limit but you can change `MAX_URLS` in the worker code.
- You can secure the worker by requiring an authentication header or by using Cloudflare Access. This example is intentionally minimal.
- For large-scale sites, consider batching updates and adding retry/backoff on 5xx responses.

## Next steps / suggestions

- Add authentication (e.g. bearer token) to protect the endpoint.
- Store the IndexNow key in Workers KV or Secrets, so clients don't need to send it.
- Integrate with your CMS/webhook to automatically POST updates when pages change.
```