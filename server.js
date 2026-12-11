import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBoothHandler } from './api/booth.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.m4a': 'audio/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const boothHandler = createBoothHandler();

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (url.pathname === '/api/booth') {
      await boothHandler(req, res);
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.statusCode = 405;
      res.end('Method not allowed');
      return;
    }

    let relPath = decodeURIComponent(url.pathname);
    if (relPath === '/') relPath = '/index.html';

    // Block access to server code, hidden dirs, and storage folders
    const normalized = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
    const firstSeg = normalized.split(/[/\\]/).filter(Boolean)[0] || '';
    if (
      firstSeg.startsWith('.') ||
      firstSeg === 'api' ||
      firstSeg === 'tests' ||
      firstSeg === 'node_modules' ||
      firstSeg === 'scripts' ||
      normalized === '\\server.js' ||
      normalized === '/server.js'
    ) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    const filePath = path.join(ROOT, normalized);
    if (!filePath.startsWith(ROOT)) {
      res.statusCode = 403;
      res.end('Forbidden');
      return;
    }

    const stat = await fs.stat(filePath).catch(() => null);
    if (!stat || !stat.isFile()) {
      res.statusCode = 404;
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.statusCode = 200;
    res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Protect private booth links from indexing
    if (url.pathname === '/' && url.searchParams.has('b')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    if (ext === '.html' || relPath === '/sw.js') {
      res.setHeader('Cache-Control', 'no-cache');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=300');
    }

    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const content = await fs.readFile(filePath);
    res.end(content);
  } catch (err) {
    console.error('[dev-server]', err);
    res.statusCode = 500;
    res.end('Internal server error');
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\n🎄 other half dev server running at http://${HOST}:${PORT}`);
  console.log(`   storage adapter: ${process.env.STORAGE_ADAPTER || (process.env.BLOB_READ_WRITE_TOKEN ? 'vercel-blob' : 'local-file')}\n`);
});
