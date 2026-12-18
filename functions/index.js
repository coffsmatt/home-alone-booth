'use strict';

const { Readable } = require('stream');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');
const { GoogleGenAI } = require('@google/genai');
const { google } = require('googleapis');

const geminiApiKey = defineSecret('GEMINI_API_KEY');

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

// ~10 MB base64 cap (~7.5 MB binary image) to prevent oversized payloads
const MAX_BASE64_LENGTH = 10 * 1024 * 1024;

let firestoreInstance = null;
function getFirestoreIfEnabled() {
  if (process.env.ENABLE_FIRESTORE_LOG !== 'true') {
    return null;
  }
  if (!admin.apps.length) {
    admin.initializeApp();
  }
  if (!firestoreInstance) {
    firestoreInstance = admin.firestore();
  }
  return firestoreInstance;
}

/**
 * Strips a data URL prefix if present and returns { mimeType, rawBase64 }.
 */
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

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Builds a structured 1990s theatrical Christmas comedy movie poster prompt
 * ordered from camera/lighting -> background -> foreground -> typography.
 */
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

/**
 * Generates the custom movie poster PNG via the unified @google/genai SDK.
 */
async function generatePosterWithGemini({ apiKey, mimeType, rawBase64, poseMode }) {
  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3';
  const imageSize = process.env.GEMINI_IMAGE_SIZE || '2K';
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

  // Skip interim thought images (part.thought === true) and pick the final rendered image
  const imagePart = parts.find(
    (part) => part?.inlineData?.data && !part.thought
  );

  if (!imagePart) {
    const finishReason = primaryCandidate?.finishReason || 'UNKNOWN';
    logger.error('Gemini did not return an image part', {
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

  return {
    imageBuffer,
    outMimeType,
    outBase64,
  };
}

/**
 * Uploads the generated poster to Google Drive and grants anyone-with-link reader access.
 */
async function uploadPosterToDrive({ imageBuffer, mimeType, poseMode, folderId }) {
  const auth = new google.auth.GoogleAuth({
    scopes: [
      'https://www.googleapis.com/auth/drive.file',
      'https://www.googleapis.com/auth/drive',
    ],
  });

  const drive = google.drive({ version: 'v3', auth });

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

/**
 * Optional non-blocking session logging to Google Sheets and/or Firestore.
 */
async function logSessionOptional({ poseMode, fileId, downloadUrl }) {
  const timestamp = new Date().toISOString();

  if (process.env.GOOGLE_SHEET_ID) {
    try {
      const auth = new google.auth.GoogleAuth({
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });
      const sheets = google.sheets({ version: 'v4', auth });
      await sheets.spreadsheets.values.append({
        spreadsheetId: process.env.GOOGLE_SHEET_ID,
        range: 'A:D',
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [[timestamp, poseMode, fileId, downloadUrl]],
        },
      });
    } catch (err) {
      logger.warn('Optional Google Sheets logging failed', { message: err.message });
    }
  }

  const db = getFirestoreIfEnabled();
  if (db) {
    try {
      await db.collection('poster_sessions').add({
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        timestamp,
        poseMode,
        fileId,
        downloadUrl,
      });
    } catch (err) {
      logger.warn('Optional Firestore logging failed', { message: err.message });
    }
  }
}

exports.generatePoster = onRequest(
  {
    region: 'us-central1',
    timeoutSeconds: 120,
    memory: '1GiB',
    maxInstances: 10,
    cors: true,
    secrets: [geminiApiKey],
  },
  async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({
        success: false,
        error: 'Method not allowed. Use POST.',
      });
      return;
    }

    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const { imageBase64, poseMode } = body;

      if (!ALLOWED_POSE_MODES.has(poseMode)) {
        throw new HttpError(
          400,
          'Invalid poseMode. Expected one of: trio-bandits, group-family, split-bandits, solo-scream.'
        );
      }

      const { mimeType, rawBase64 } = parseImageBase64(imageBase64);

      const apiKey = geminiApiKey.value();
      if (!apiKey) {
        throw new HttpError(500, 'Server configuration error: GEMINI_API_KEY secret is not configured.');
      }

      const driveFolderId = (process.env.DRIVE_FOLDER_ID || '').trim();
      if (!driveFolderId) {
        throw new HttpError(500, 'Server configuration error: DRIVE_FOLDER_ID is not configured.');
      }

      logger.info('Generating poster', {
        poseMode,
        inputMimeType: mimeType,
        inputBytesApprox: Math.round((rawBase64.length * 3) / 4),
      });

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

      // Fire optional session logging without delaying or failing guest delivery
      await logSessionOptional({ poseMode, fileId, downloadUrl });

      res.status(200).json({
        success: true,
        fileId,
        posterUrl,
        downloadUrl,
        imageBase64: `data:${outMimeType};base64,${outBase64}`,
      });
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      logger.error('generatePoster failed', {
        status,
        message: err?.message || String(err),
      });

      res.status(status).json({
        success: false,
        error:
          status < 500
            ? err.message
            : 'Our holiday movie studio hit a snag generating your poster. Please try again!',
      });
    }
  }
);
