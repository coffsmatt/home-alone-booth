#!/usr/bin/env node
/**
 * Local preview server for testing the 6-screen kiosk flow without deploying.
 * Serves ./public on http://localhost:8080 and mocks POST /api/generatePoster
 * (pass ?mockError=1 on the page or X-Mock-Error header to test error recovery).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
};

function buildMockPosterSvg(poseMode) {
  const modeLabels = {
    'trio-bandits': 'WET BANDITS HOLDING THE KID',
    'group-family': 'FAMILY GROUP SHOT WITH BUZZ &amp; SIBLINGS',
    'split-bandits': 'WET BANDITS BEFORE &amp; AFTER',
    'solo-scream': 'CLASSIC SOLO SCREAM',
  };
  const label = modeLabels[poseMode] || 'HOLIDAY EDITION';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200" viewBox="0 0 800 1200">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0a162e"/>
        <stop offset="55%" stop-color="#17305c"/>
        <stop offset="100%" stop-color="#0b1526"/>
      </linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fffbeb"/>
        <stop offset="48%" stop-color="#fde047"/>
        <stop offset="100%" stop-color="#d97706"/>
      </linearGradient>
    </defs>
    <rect width="800" height="1200" fill="url(#sky)"/>
    <rect x="24" y="24" width="752" height="1152" rx="18" fill="none" stroke="#fde047" stroke-opacity="0.45" stroke-width="4"/>
    <rect x="115" y="74" width="570" height="48" rx="24" fill="#b91c1c" stroke="#fde047" stroke-width="3"/>
    <text x="400" y="105" text-anchor="middle" fill="#fffdf5" font-family="system-ui, sans-serif" font-size="21" font-weight="800" letter-spacing="3">MATT'S 55TH BIRTHDAY &amp; HOUSEWARMING</text>
    <text x="400" y="210" text-anchor="middle" fill="url(#gold)" font-family="Georgia, serif" font-size="64" font-weight="900">WE'RE NOT</text>
    <text x="400" y="294" text-anchor="middle" fill="url(#gold)" font-family="Georgia, serif" font-size="88" font-weight="900">HOME ALONE</text>
    <!-- Glowing Brick House Silhouette -->
    <polygon points="160,650 400,480 640,650" fill="#7f1d1d" stroke="#fde047" stroke-width="4"/>
    <rect x="200" y="650" width="400" height="290" fill="#991b1b" stroke="#fde047" stroke-width="3"/>
    <rect x="245" y="695" width="75" height="90" rx="6" fill="#fef08a"/>
    <rect x="480" y="695" width="75" height="90" rx="6" fill="#fef08a"/>
    <rect x="358" y="750" width="84" height="190" rx="8" fill="#14532d" stroke="#fde047" stroke-width="3"/>
    <circle cx="400" cy="835" r="24" fill="#dc2626" stroke="#86efac" stroke-width="6"/>
    <!-- Snow ground -->
    <ellipse cx="400" cy="960" rx="390" ry="60" fill="#f8fafc" fill-opacity="0.92"/>
    <rect x="120" y="998" width="560" height="44" rx="22" fill="#0f172a" fill-opacity="0.88" stroke="#fde047" stroke-width="2"/>
    <text x="400" y="1026" text-anchor="middle" fill="#fde047" font-family="system-ui, sans-serif" font-size="18" font-weight="800" letter-spacing="2">${label}</text>
    <text x="400" y="1110" text-anchor="middle" fill="#e2e8f0" font-family="system-ui, sans-serif" font-size="16" font-weight="700" letter-spacing="4">STARRING MATT'S FAMILY &amp; FRIENDS</text>
    <text x="400" y="1142" text-anchor="middle" fill="#94a3b8" font-family="system-ui, sans-serif" font-size="13" letter-spacing="2">LOCAL PREVIEW POSTER (CONNECT GEMINI + DRIVE ON DEPLOY)</text>
  </svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (url.pathname === '/api/generatePoster' && req.method === 'POST') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      let body = {};
      try {
        body = JSON.parse(raw || '{}');
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Invalid JSON body' }));
        return;
      }

      if (url.searchParams.get('error') === '1' || req.headers['x-mock-error'] === '1') {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'Simulated studio error for kiosk recovery test.' }));
        return;
      }

      const poseMode = body.poseMode || 'trio-bandits';
      const mockFileId = '1MockDriveFileIdForLocalPreview';
      const delayMs = Number(process.env.MOCK_DELAY_MS || 1500);

      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            success: true,
            fileId: mockFileId,
            posterUrl: `https://drive.google.com/uc?export=view&id=${mockFileId}`,
            downloadUrl: `https://drive.google.com/file/d/${mockFileId}/view?usp=sharing`,
            imageBase64: buildMockPosterSvg(poseMode),
          })
        );
      }, delayMs);
    });
    return;
  }

  let relPath = url.pathname === '/' ? '/index.html' : url.pathname;
  relPath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const filePath = path.join(PUBLIC_DIR, relPath);

  if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Kiosk preview listening at http://localhost:${PORT}`);
});
