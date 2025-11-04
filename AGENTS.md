# AGENTS.md

Guidance for agents working in this repository. Applies to the entire repo unless overridden by a nested AGENTS.md.

## Project Overview

- Purpose: Minimal HTTP + WebSocket reverse proxy that mirrors a common Cloudflare Worker pattern, packaged for Google Cloud Run.
- Entry point: `index.js` (Node.js, ESM).
- Core lib: `http-proxy` for HTTP and WS proxying.
- Behavior: Proxies all paths to `https://${ORIGIN_HOST}` with optional Cloudflare Access service-token headers and basic CORS.

## Repo Layout

- `index.js` — main server and proxy wiring.
- `package.json` — Node 18+, ESM (`type: module`).
- `Dockerfile` — Cloud Run container image.
- `README.md` — user-facing run and deploy instructions.

## Environment Variables

- Required: `ORIGIN_HOST` (e.g., `www.example.com`).
- Optional: `ACCESS_CLIENT_ID`, `ACCESS_CLIENT_SECRET` — add Cloudflare Access service-token headers to upstream requests.
- Optional: `ALLOW_ORIGIN` — CORS allow-origin value (default `*`).

## Conventions

- Runtime: Node >= 18. Keep ESM style imports.
- Dependencies: Avoid new deps unless essential. Prefer small, well-maintained libs.
- Style: Keep changes minimal and focused. No license headers. Preserve existing logging style.
- Security: Do not log secrets. Keep CORS defaults secure-by-config (wide open by default for simplicity; allow narrowing via env).
- Errors: Return structured 502 JSON on proxy errors; do not leak internals.

## Local Development

- Install: `npm i --omit=dev`
- Run: `ORIGIN_HOST=<host> npm start` then hit `http://localhost:8080`.
- WebSockets: Upgrade events are proxied; test with a WS client pointed to the local port.

## Docker / Cloud Run

- Build: `docker build -t reverse-proxy:local .`
- Run: `docker run -p 8080:8080 -e ORIGIN_HOST=<host> reverse-proxy:local`
- Deploy: Follow `README.md` for `gcloud builds submit` and `gcloud run deploy`.

## Extending the Proxy

- Path rewrites: Use the commented example in `index.js` as a template; keep logic minimal.
- Headers: Add request headers in the `proxyReq` listener; add response headers in `proxyRes`.
- CORS: Preflight handled in `handlePreflight`; adjust allow lists conservatively.
- Timeouts: Prefer Cloud Run defaults; avoid custom buffering/caching here.

## Testing Changes

- Basic HTTP: `curl -i http://localhost:8080/health`
- Preflight: `curl -i -X OPTIONS http://localhost:8080 -H "Origin: https://example.com" -H "Access-Control-Request-Method: GET"`
- WebSocket: Connect via a client to `ws://localhost:8080/…` and verify upgrade succeeds.

## Do / Don’t

- Do: Update `README.md` if envs/behavior change. Keep the image small and stateless.
- Don’t: Introduce breaking behavior, add heavy dependencies, or log secrets.

