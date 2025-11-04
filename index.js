import http from 'node:http';
import httpProxy from 'http-proxy';

const PORT = Number(process.env.PORT || 8080);
const ORIGIN_HOST = process.env.ORIGIN_HOST;
const ACCESS_CLIENT_ID = process.env.ACCESS_CLIENT_ID;
const ACCESS_CLIENT_SECRET = process.env.ACCESS_CLIENT_SECRET;
const ALLOW_ORIGIN = process.env.ALLOW_ORIGIN || '*';

if (!ORIGIN_HOST) {
  // Fail fast so misconfigurations are obvious in logs
  throw new Error('Missing required env ORIGIN_HOST');
}

const TARGET = `https://${ORIGIN_HOST}`;

const proxy = httpProxy.createProxyServer({
  target: TARGET,
  changeOrigin: true, // set Host to ORIGIN_HOST
  ws: true,
  secure: true,
  ignorePath: false,
  preserveHeaderKeyCase: true,
  xfwd: true,
});

// Attach Access service-token headers if configured
proxy.on('proxyReq', (proxyReq, req, res) => {
  // Do not remove Host; http-proxy sets it correctly when changeOrigin=true
  if (ACCESS_CLIENT_ID && ACCESS_CLIENT_SECRET) {
    proxyReq.setHeader('CF-Access-Client-Id', ACCESS_CLIENT_ID);
    proxyReq.setHeader('CF-Access-Client-Secret', ACCESS_CLIENT_SECRET);
  }
});

// Add CORS headers on the way back
proxy.on('proxyRes', (proxyRes, req, res) => {
  try {
    res.setHeader('Access-Control-Allow-Origin', ALLOW_ORIGIN);
    // Let proxies vary on Origin if you later reflect a specific origin
    res.setHeader('Vary', 'Origin');
  } catch (_) {}
});

proxy.on('error', (err, req, res) => {
  if (!res.headersSent) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'proxy_error', message: err.message }));
  } else {
    try { res.end(); } catch (_) {}
  }
});

function handlePreflight(req, res) {
  const allowHeaders = req.headers['access-control-request-headers'] || '*';
  res.statusCode = 204;
  res.setHeader('Access-Control-Allow-Origin', ALLOW_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', Array.isArray(allowHeaders) ? allowHeaders.join(',') : String(allowHeaders));
  res.setHeader('Access-Control-Max-Age', '86400');
  res.end();
}

const server = http.createServer((req, res) => {
  // Optional example path rewrite similar to the Worker (commented)
  // if (req.url && req.url.startsWith('/api/')) {
  //   req.url = req.url.replace(/^\/api\//, '/backend/');
  // }

  if (req.method === 'OPTIONS') {
    return handlePreflight(req, res);
  }

  // Proxy HTTP
  proxy.web(req, res, { target: TARGET });
});

// Proxy WebSocket upgrades
server.on('upgrade', (req, socket, head) => {
  proxy.ws(req, socket, head, { target: TARGET });
});

server.listen(PORT, () => {
  console.log(`Reverse proxy listening on :${PORT}, upstream => ${TARGET}`);
});
