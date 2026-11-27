'use strict';

// Small, dependency-free Node.js server for the portfolio.
// It serves the website and tracks anonymous link-key counts (no IP or user-agent data).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const LINKS_FILE = path.join(ROOT, 'links.json');
const LOG_FILE = process.env.CLICK_LOG_PATH || path.join(ROOT, 'clicks.log');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};
const BLOCKED_FILES = new Set([
  'server.js', 'package.json', 'package-lock.json', 'render.yaml',
  'links.json', 'clicks.log', 'README.md', '.gitignore'
]);

function loadLinks() {
  try {
    const parsed = JSON.parse(fs.readFileSync(LINKS_FILE, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    console.error('Could not read links.json:', error.message);
    return {};
  }
}

function send(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': type,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function recordClick(key) {
  // Deliberately store only timestamp + configured link key. No visitor identifiers.
  const line = `${new Date().toISOString()}\t${key}\n`;
  fs.appendFile(LOG_FILE, line, (error) => {
    if (error) console.error('Click could not be recorded:', error.message);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return send(res, 405, 'Method not allowed');
  }

  let url;
  try {
    url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  } catch {
    return send(res, 400, 'Bad request');
  }

  if (url.pathname === '/health') {
    return send(res, 200, JSON.stringify({ status: 'ok' }), 'application/json; charset=utf-8');
  }

  if (url.pathname.startsWith('/go/')) {
    let key;
    try { key = decodeURIComponent(url.pathname.slice(4)); }
    catch { return send(res, 400, 'Invalid link key'); }

    if (!/^[a-z0-9-]{1,50}$/i.test(key)) return send(res, 400, 'Invalid link key');
    const link = loadLinks()[key];
    if (!link || typeof link.url !== 'string') return send(res, 404, 'Unknown link');

    let destination;
    try { destination = new URL(link.url); }
    catch { return send(res, 500, 'Invalid destination configured'); }
    if (!['http:', 'https:', 'mailto:'].includes(destination.protocol)) {
      return send(res, 400, 'Unsupported destination');
    }

    recordClick(key);
    res.writeHead(302, {
      Location: destination.href,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer'
    });
    return res.end();
  }

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { return send(res, 400, 'Invalid path'); }
  if (pathname === '/') pathname = '/index.html';

  const requested = path.resolve(ROOT, `.${pathname}`);
  if (!requested.startsWith(ROOT + path.sep) && requested !== ROOT) {
    return send(res, 404, 'Not found');
  }
  const basename = path.basename(requested);
  const ext = path.extname(requested).toLowerCase();
  if (BLOCKED_FILES.has(basename) || basename.startsWith('.') || !MIME[ext]) {
    return send(res, 404, 'Not found');
  }

  fs.stat(requested, (statError, stat) => {
    if (statError || !stat.isFile()) return send(res, 404, 'Not found');
    fs.readFile(requested, (readError, data) => {
      if (readError) return send(res, 500, 'Could not read file');
      res.writeHead(200, {
        'Content-Type': MIME[ext],
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Frame-Options': 'SAMEORIGIN',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
      });
      if (req.method === 'HEAD') return res.end();
      res.end(data);
    });
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Portfolio server ready at http://localhost:${PORT}`);
  console.log(`Click log: ${LOG_FILE}`);
});

process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));
