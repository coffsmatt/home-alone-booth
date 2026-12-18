'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');
const { GoogleGenAI } = require('@google/genai');
const { drive: createDriveClient, auth: googleAuth } = require('@googleapis/drive');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
const PUBLIC_DIR = path.resolve(__dirname, 'public');

const ALLOWED_POSE_MODES = new Set([
  'trio-bandits',
  'group-family',
  'split-bandits',
  'solo-scream',
]);

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

// ~10 MB base64 cap (~7.5 MB binary image)
const MAX_BASE64_LENGTH = 10 * 1024 * 1024;
const MAX_BODY_BYTES = 12 * 1024 * 1024;

const STATIC_MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'Request body exceeds maximum allowed size.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new HttpError(400, 'Invalid JSON request payload.'));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function parseImageBase64(input) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new HttpError(400, 'Missing required field: imageBase64');
  }

  const trimmed = input.trim();
  let mimeType = 'image/jpeg';
  let rawBase64 = trimmed;

  const dataUrlMatch = /^data:([^;]+);base64,([\s\S]+)$/.exec(trimmed);
  if (dataUrlMatch) {
    mimeType = dataUrlMatch[1].toLowerCase();
    rawBase64 = dataUrlMatch[2].replace(/\s+/g, '');
  } else {
    rawBase64 = trimmed.replace(/\s+/g, '');
  }

  if (mimeType === 'image/jpg') {
    mimeType = 'image/jpeg';
  }
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new HttpError(400, `Unsupported image MIME type: ${mimeType}`);
  }
  if (!rawBase64 || rawBase64.length > MAX_BASE64_LENGTH) {
    throw new HttpError(413, 'Captured image exceeds maximum allowed size.');
  }
  if (!/^[A-Za-z0-9+/]+=*$/.test(rawBase64)) {
    throw new HttpError(400, 'Invalid base64 image payload.');
  }

  return { mimeType, rawBase64 };
}

function buildPosterPrompt(poseMode) {
  const sharedStyle = [
    'Generate a photorealistic 1990s theatrical Christmas comedy movie poster in vertical 2:3 portrait format, shot on 35mm cinema film with rich warm golden highlights, crisp winter moonlight rim-lighting, and vibrant holiday color grading.',
    'CRITICAL FACE PRESERVATION: Faithfully preserve the exact facial features, likenesses, skin tones, glasses, hairstyles, ages, and comedic expressions of every real person from the attached webcam photo so every guest is immediately recognizable.',
    'BACKGROUND LAYER: A classic snowy evening suburban red-brick two-story house adorned with glowing warm golden fairy lights, wreaths on the windows, snow-covered pine trees, a deep midnight winter blue sky, and softly falling snow.',
    'POSTER TYPOGRAPHY & GRAPHICS:',
    '- Across the upper portion, display the bold theatrical movie title "WE\'RE NOT HOME ALONE" in iconic classic chunky gold-and-yellow serif movie poster lettering (#F7C948 to #D98A16 gradient) with subtle snow caps and crisp dark drop shadow.',
    '- Directly beneath or arched above the title, add a festive crimson red (#B91C1C) and evergreen (#14532D) holiday ribbon banner reading "MATT\'S 55TH BIRTHDAY & HOUSEWARMING" in crisp warm ivory uppercase lettering.',
    '- At the very bottom edge, add authentic condensed silver-white movie poster billing-block credits featuring "STARRING MATT\'S FAMILY & FRIENDS" and "A 55TH BIRTHDAY & HOUSEWARMING PRODUCTION".',
    'Keep all faces unobstructed by text and ensure every word is spelled accurately with crisp, legible print typography.',
  ].join('\n');

  const modeInstructions = {
    'trio-bandits': [
      'FOREGROUND SCENE (WET BANDITS HOLDING THE KID — TRIO PARODY):',
      '- Feature the three people from the attached photo prominently in the foreground in front of the glowing snowy brick house.',
      '- Dress the two outer people as bumbling 1990s winter burglars ("Wet Bandits"): heavy dark wool winter overcoats, fingerless knit gloves, scarves, and dark knit beanies (one slightly taller/goofier, one shorter/scheming), leaning in playfully with sneaky mischievous grins as they grip and hoist/hold the center person.',
      '- Dress the center person in a bright festive red-and-green knit holiday sweater, preserving their wide-eyed shocked/screaming hands-on-cheeks comedic expression.',
      '- Add playful snowy footprints and warm porch lantern glow illuminating their faces.',
    ].join('\n'),

    'group-family': [
      'FOREGROUND SCENE (CHAOTIC HOLIDAY FAMILY GROUP PORTRAIT):',
      '- Feature EVERY person from the attached group photo clustered tightly together in a lively, chaotic 1990s holiday comedy ensemble portrait in front of the glowing snowy brick house.',
      '- Dress everyone in cozy, colorful 1990s winter holiday knit sweaters, plaid scarves, wool coats, and festive winter hats.',
      '- Highlight the front-center person crossing their arms with a hilarious smug scowl/smirk while the surrounding family and friends lean in closely pulling funny surprised, goofy, and joyful faces around them.',
      '- Warm golden window light spills across the snow and faces, with festive garlands and falling snowflakes framing the portrait.',
    ].join('\n'),

    'split-bandits': [
      'FOREGROUND SCENE (WET BANDITS BEFORE & AFTER — DRAMATIC VERTICAL SPLIT POSTER):',
      '- Divide the middle and lower scene cleanly down the vertical center with a bold lightning/sparked cinematic split-screen line showing the EXACT SAME people from the attached photo twice—Before on the Left, After on the Right:',
      '- LEFT HALF ("BEFORE"): The guests from the photo dressed as clean, dry, overly confident winter burglars in neat dark wool coats, gloves, and tidy knit beanies, smirking and sneaking past a warmly lit snow-dusted window with a flashlight or crowbar.',
      '- RIGHT HALF ("AFTER"): The exact same guests with the same recognizable faces, now hilariously disheveled from slapstick booby traps—covered in black soot smudges, singed wild hair, a charred smoking beanie, torn dusty winter coats, white pillow feathers bursting through the air, and wide-eyed comically stunned expressions.',
      '- Keep the unified "WE\'RE NOT HOME ALONE" title banner spanning cleanly across the top of both halves and the billing block across the bottom.',
    ].join('\n'),

    'solo-scream': [
      'FOREGROUND SCENE (ICONIC SOLO HOME ALONE SCREAM — INDIVIDUAL HERO POSTER):',
      '- Feature the SINGLE person from the attached photo prominently centered in a classic theatrical waist-up / close-up movie poster hero portrait in front of the glowing snowy suburban brick house.',
      '- Preserve their exact facial likeness, skin tone, glasses, hairstyle, and hilariously wide-eyed, open-mouthed shocked screaming expression with both hands pressed flat against their cheeks.',
      '- Dress them in a chunky classic 1990s festive red-and-green knit holiday sweater with winter snowflakes and warm porch lantern glow illuminating their face.',
      '- In the glowing snowy house windows behind them, add tiny playful silhouettes of two bumbling winter burglars peeking in while snow falls across the scene.',
    ].join('\n'),
  };

  return `${sharedStyle}\n\n${modeInstructions[poseMode]}`;
}

// Reuse clients across requests (avoids per-request auth/client setup).
let aiClient = null;
let aiClientKey = '';
function getAiClient(apiKey) {
  if (!aiClient || aiClientKey !== apiKey) {
    aiClient = new GoogleGenAI({ apiKey });
    aiClientKey = apiKey;
  }
  return aiClient;
}

let driveClient = null;
function getDriveClient() {
  if (!driveClient) {
    const auth = new googleAuth.GoogleAuth({
      scopes: ['https://www.googleapis.com/auth/drive'],
    });
    driveClient = createDriveClient({ version: 'v3', auth });
  }
  return driveClient;
}

async function generatePosterWithGemini({ apiKey, mimeType, rawBase64, poseMode }) {
  const ai = getAiClient(apiKey);
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3';
  const imageSize = process.env.GEMINI_IMAGE_SIZE || '1K';
  const prompt = buildPosterPrompt(poseMode);

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        inlineData: {
          mimeType,
          data: rawBase64,
        },
      },
      { text: prompt },
    ],
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: {
        aspectRatio: '2:3',
        imageSize,
      },
    },
  });

  const candidates = response?.candidates || [];
  const primaryCandidate = candidates[0];
  const parts = primaryCandidate?.content?.parts || [];

  // Filter out interim thought images (part.thought === true)
  const imagePart = parts.find(
    (part) => part?.inlineData?.data && !part.thought
  );

  if (!imagePart) {
    const finishReason = primaryCandidate?.finishReason || 'UNKNOWN';
    console.error('Gemini did not return an image part', {
      model,
      finishReason,
      partCount: parts.length,
    });
    throw new HttpError(
      502,
      `Image generation did not return a poster (finishReason: ${finishReason}). Please try again!`
    );
  }

  const outMimeType = imagePart.inlineData.mimeType || 'image/png';
  const outBase64 = imagePart.inlineData.data;
  const imageBuffer = Buffer.from(outBase64, 'base64');

  return { imageBuffer, outMimeType, outBase64 };
}

async function uploadPosterToDrive({ imageBuffer, mimeType, poseMode, folderId }) {
  const drive = getDriveClient();

  const ext = mimeType === 'image/jpeg' ? 'jpg' : 'png';
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `not-home-alone-${poseMode}-${stamp}.${ext}`;

  const createRes = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [folderId],
      mimeType,
      description: `We're Not Home Alone - Matt's 55th Birthday & Housewarming (${poseMode})`,
    },
    media: {
      mimeType,
      body: Readable.from(imageBuffer),
    },
    fields: 'id, name, webViewLink, webContentLink',
    supportsAllDrives: true,
  });

  const fileId = createRes?.data?.id;
  if (!fileId) {
    throw new HttpError(502, 'Google Drive upload succeeded without returning a file ID.');
  }

  await drive.permissions.create({
    fileId,
    requestBody: {
      role: 'reader',
      type: 'anyone',
    },
    supportsAllDrives: true,
  });

  return {
    fileId,
    posterUrl: `https://drive.google.com/uc?export=view&id=${fileId}`,
    downloadUrl: `https://drive.google.com/file/d/${fileId}/view?usp=sharing`,
  };
}

async function handleGeneratePoster(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, {
      success: false,
      error: 'Method not allowed. Use POST.',
    });
    return;
  }

  try {
    const body = await readJsonBody(req);
    const { imageBase64, poseMode } = body || {};

    if (!ALLOWED_POSE_MODES.has(poseMode)) {
      throw new HttpError(
        400,
        'Invalid poseMode. Expected one of: trio-bandits, group-family, split-bandits, solo-scream.'
      );
    }

    const { mimeType, rawBase64 } = parseImageBase64(imageBase64);

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      throw new HttpError(500, 'Server configuration error: GEMINI_API_KEY is not configured.');
    }

    const driveFolderId = (process.env.DRIVE_FOLDER_ID || '').trim();
    if (!driveFolderId) {
      throw new HttpError(500, 'Server configuration error: DRIVE_FOLDER_ID is not configured.');
    }

    console.log(
      JSON.stringify({
        severity: 'INFO',
        message: 'Generating poster',
        poseMode,
        inputMimeType: mimeType,
        inputBytesApprox: Math.round((rawBase64.length * 3) / 4),
      })
    );

    const { imageBuffer, outMimeType, outBase64 } = await generatePosterWithGemini({
      apiKey,
      mimeType,
      rawBase64,
      poseMode,
    });

    const { fileId, posterUrl, downloadUrl } = await uploadPosterToDrive({
      imageBuffer,
      mimeType: outMimeType,
      poseMode,
      folderId: driveFolderId,
    });

    sendJson(res, 200, {
      success: true,
      fileId,
      posterUrl,
      downloadUrl,
      imageBase64: `data:${outMimeType};base64,${outBase64}`,
    });
  } catch (err) {
    const status = err instanceof HttpError ? err.status : 500;
    console.error(
      JSON.stringify({
        severity: 'ERROR',
        message: 'generatePoster failed',
        status,
        error: err?.message || String(err),
      })
    );

    sendJson(res, status, {
      success: false,
      error:
        status < 500
          ? err.message
          : 'Our holiday movie studio hit a snag generating your poster. Please try again!',
    });
  }
}

function serveStaticFile(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let relPath = pathname === '/' ? '/index.html' : pathname;
  relPath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const filePath = path.join(PUBLIC_DIR, relPath);

  if (
    !filePath.startsWith(PUBLIC_DIR) ||
    !fs.existsSync(filePath) ||
    fs.statSync(filePath).isDirectory()
  ) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = STATIC_MIME[ext] || 'application/octet-stream';
  const cacheControl =
    ext === '.html' || ext === '.css' || ext === '.js'
      ? 'no-cache, must-revalidate'
      : 'public, max-age=3600';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (url.pathname === '/api/health') {
    sendJson(res, 200, {
      status: 'ok',
      hasGeminiKey: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      hasDriveFolder: Boolean((process.env.DRIVE_FOLDER_ID || '').trim()),
      model: process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3',
    });
    return;
  }

  if (url.pathname === '/api/generatePoster') {
    handleGeneratePoster(req, res);
    return;
  }

  serveStaticFile(req, res, url.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`We're Not Home Alone kiosk running at http://localhost:${PORT}`);
});
