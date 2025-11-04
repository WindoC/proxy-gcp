# Google Cloud Run Reverse Proxy

Reverse proxy (HTTP + WebSocket) that mirrors your Cloudflare Worker behavior, containerized for Google Cloud Run. Adds optional Cloudflare Access service‑token headers and basic CORS.

## Features

- Proxies all paths to `https://${ORIGIN_HOST}`
- WebSocket upgrades supported
- Optional `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers
- Basic CORS preflight handling and response headers

## Configure

- Required env: `ORIGIN_HOST` (e.g., `www.example.com`)
- Optional env: `ACCESS_CLIENT_ID`, `ACCESS_CLIENT_SECRET`
- Optional env: `ALLOW_ORIGIN` (default `*`)

## Run Locally

```bash
npm i --omit=dev
ORIGIN_HOST=www.example.com npm start
# open http://localhost:8080 -> proxies to https://www.example.com
```

## Deploy to Cloud Run

```bash
gcloud config set project PROJECT_ID
gcloud auth login

gcloud services enable run.googleapis.com cloudbuild.googleapis.com containerregistry.googleapis.com

gcloud builds submit --tag gcr.io/PROJECT_ID/reverse-proxy

gcloud run deploy reverse-proxy \
  --image gcr.io/PROJECT_ID/reverse-proxy \
  --region REGION \
  --allow-unauthenticated \
  --set-env-vars ORIGIN_HOST=www.example.com

# If using Cloudflare Access service tokens (recommended when origin is Access-protected):
# Store secrets in Secret Manager, then inject into Cloud Run
# gcloud secrets create ACCESS_CLIENT_ID   --data-file=- <<<"<client_id>"
# gcloud secrets create ACCESS_CLIENT_SECRET --data-file=- <<<"<client_secret>"
# gcloud run deploy reverse-proxy \
#   --image gcr.io/PROJECT_ID/reverse-proxy \
#   --region REGION \
#   --allow-unauthenticated \
#   --set-env-vars ORIGIN_HOST=www.example.com \
#   --set-secrets ACCESS_CLIENT_ID=ACCESS_CLIENT_ID:latest,ACCESS_CLIENT_SECRET=ACCESS_CLIENT_SECRET:latest
```

## Notes

- Regional vs Edge: Cloud Run is regional; add Cloud CDN + External HTTP(S) Load Balancer for edge presence if needed.
- Timeouts: Cloud Run supports long‑lived WebSockets within the service timeout (up to 60m).
- Host header: `changeOrigin: true` ensures upstream sees `Host: ${ORIGIN_HOST}`.
- Optional path rewrites can be added where noted in `index.js`.

