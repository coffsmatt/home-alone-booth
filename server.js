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
  // 1 Person (Solo)
  'solo-scream',
  'solo-tarantula',
  'solo-concierge',
  'solo-pepsi',
  'solo-trapmaster',
  'solo-boss',
  // 2 People (Duo)
  'split-bandits',
  'duo-bricks',
  'duo-skeleton',
  'duo-doorknob',
  'duo-busted',
  'duo-sneak',
  'duo-fishtruck',
  'duo-dollhouse',
  // 3 People (Trio)
  'trio-bandits',
  'trio-roomservice',
  'trio-polka',
  'trio-showdown',
  'trio-sled',
  'trio-flight',
  // Group (4+)
  'group-plaza',
  'group-mannequin',
  'group-filthy',
  'group-family',
  'group-housewarming',
  'group-polka-van',
]);

const BACKGROUND_KEYS = [
  'snowy-house',
  'plaza-hotel',
  'nyc-plaza',
  'booby-living-room',
  'central-park',
  'toy-chest',
  'airport-dash',
  'vhs-store',
  'ohkay-driveway',
  'aussie-housewarming',
];

const ALLOWED_BACKGROUNDS = new Set(['random', ...BACKGROUND_KEYS]);

const POSE_TAGLINES = {
  // 1 Person (Solo)
  'solo-scream': [
    'I MADE MY FAMILY DISAPPEAR!',
    'AHHHH! SOMEBODY FORGOT THE AFTERSHAVE!',
    '55 YEARS OLD. NEW HOUSE. STILL HOME ALONE!',
  ],
  'solo-tarantula': [
    'DON’T MOVE… BUZZ’S TARANTULA IS RIGHT THERE!',
    'MARV! THERE’S A SPIDER ON YOUR FACE!',
    'THE LOUDEST SCREAM OF THE HOLIDAY SEASON!',
  ],
  'solo-concierge': [
    'A STOLEN CREDIT CARD? HOW DELIGHTFULLY NAUGHTY.',
    'HAVE A LOVELY DAY… AT THE PLAZA HOTEL.',
    'THAT SMILE MEANS TROUBLE AT CHECK-IN!',
  ],
  'solo-pepsi': [
    'FULLER! GO EASY ON THE PEPSI!',
    'WHO NEEDS SLEEP WHEN YOU’VE GOT PEPSI?',
    'THE MOST MISCHIEVOUS SMIRK AT THE PARTY!',
  ],
  'solo-trapmaster': [
    'THIS IS MATT’S NEW HOUSE. HE HAS TO DEFEND IT.',
    'FORGET THE HOUSEWARMING GIFT — BRING A HELMET!',
    'BATTLE PLAN READY. WET BANDITS BEWARE!',
  ],
  'solo-boss': [
    'TWO SCOOPS? MAKE IT THREE. I’M NOT DRIVING.',
    '55 YEARS OLD. NEW HOUSE. STILL NO ADULT SUPERVISION.',
    'A LOVELY CHEESE PIZZA, JUST FOR ME!',
  ],

  // 2 People (Duo)
  'split-bandits': [
    'WE’RE THE WET BANDITS… UNTIL THE BOOBY TRAPS HIT!',
    'BEFORE THE HOUSEWARMING… AND FIVE MINUTES AFTER!',
    'THEY CAME FOR THE SILVER. THEY LEFT IN FEATHERS.',
  ],
  'duo-bricks': [
    'SUCK BRICK, KID!',
    'FOUR BRICKS LATER… STILL STANDING!',
    'WATCH OUT BELOW — IT’S RAINING BRICKS!',
  ],
  'duo-skeleton': [
    'SHOCKINGLY BAD BURGLARS!',
    'DON’T TOUCH THAT SINK — HIGH VOLTAGE HOLIDAY!',
    'THE MOST ELECTRIFYING DUO IN NEW YORK!',
  ],
  'duo-doorknob': [
    'HEATED DOORKNOB. TOASTED BEANIE. CLASSIC TRAP!',
    'WHY IS THE DOORKNOB GLOWING RED?!',
    'TOO HOT TO HANDLE — LITERALLY!',
  ],
  'duo-busted': [
    'WOW! WHAT A HOLE!',
    'TANGLED IN LIGHTS. COVERED IN FEATHERS.',
    'THIS HOUSEWARMING JUST GOT MESSY!',
  ],
  'duo-sneak': [
    'WE’RE THE WET BANDITS — IT’S OUR CALLING CARD!',
    'SILVER TUNA TONIGHT… WHAT COULD GO WRONG?',
    'TWO BURGLARS. ZERO BRAINS.',
  ],
  'duo-fishtruck': [
    'SOMETHING SMELLS FISHY IN NEW YORK!',
    'THE STICKY BANDITS — FRESH OFF THE FISH TRUCK!',
    'WE’RE OUT OF JAIL… AND SMELLING LIKE TUNA!',
  ],
  'duo-dollhouse': [
    'BIGGEST BURGLARS IN THE SMALLEST HOUSE!',
    'HIDING OUT AT DUNCAN’S TOY CHEST!',
    'WE’RE NOT HOME ALONE… WE’RE IN THE DOLLHOUSE!',
  ],

  // 3 People (Trio)
  'trio-bandits': [
    'WE’RE NOT HOME ALONE… AND WE’VE GOT THE KID!',
    'HANDS OFF THE BIRTHDAY BOY, YA WET BANDITS!',
    'TWO SNEAKY BANDITS. ONE VERY LOUD SCREAM.',
  ],
  'trio-roomservice': [
    '$967 ON ROOM SERVICE?! PUT IT ON UNCLE FRANK’S TAB!',
    'TWO SCOOPS? MAKE IT THREE — WE’RE NOT DRIVING!',
    'ROOM SERVICE JUST BROKE THE CREDIT CARD!',
  ],
  'trio-polka': [
    'WE’RE THE POLKA KINGS OF THE MIDWEST — BIG IN SHEBOYGAN!',
    'POLKA, POLKA, POLKA — ALL THE WAY TO MATT’S 55TH!',
    'NEED A RIDE HOME FOR CHRISTMAS? HOP IN THE VAN!',
  ],
  'trio-showdown': [
    'THIS IS MY HOUSE. I HAVE TO DEFEND IT.',
    'ONE PRANK MASTER. TWO VERY SORRY BANDITS.',
    'THEY PICKED THE WRONG HOUSEWARMING TO CRASH!',
  ],
  'trio-sled': [
    'CLEAR THE STAIRS — SLEDDING STRAIGHT TO THE PARTY!',
    'NO BRAKES! NO HELMETS! PURE 90S CHAOS!',
    'FASTEST ENTRANCE TO MATT’S HOUSEWARMING!',
  ],
  'trio-flight': [
    'KEVIN!! …WAIT, DID WE FORGET SOMEBODY?!',
    'THE FAMILY IS LATE… AGAIN!',
    'I FORGOT MY READING GLASSES… RUN FOR THE GATE!',
  ],

  // Group (4+)
  'group-plaza': [
    'KEEP THE CHANGE, YA FILTHY ANIMAL!',
    'I’M GONNA GIVE YOU TO THE COUNT OF TEN…',
    'EVERYBODY DOWN — THE GANGSTER MOVIE IS ON!',
  ],
  'group-mannequin': [
    'ROCKIN’ AROUND THE CHRISTMAS TREE… WITH MICHAEL JORDAN!',
    'THE GREATEST FAKE CHRISTMAS PARTY EVER THROWN!',
    'NOBODY’S HOME? TELL THAT TO THE DANCE FLOOR!',
  ],
  'group-filthy': [
    'MERRY CHRISTMAS, YA FILTHY ANIMAL!',
    'KEEP THE CHANGE, YA FILTHY PARTY ANIMALS!',
    'AND A HAPPY NEW HOUSE, YA FILTHY ANIMALS!',
  ],
  'group-family': [
    'BUZZ, YOUR GIRLFRIEND… WOOF!',
    'LOOK WHAT YOU DID, YOU LITTLE JERK!',
    'THE WHOLE FAMILY IS HERE — WHETHER MATT LIKES IT OR NOT!',
  ],
  'group-housewarming': [
    'ONE NEW HOUSE. FIFTY-FIVE YEARS. ZERO QUIET NEIGHBORS!',
    'MERRY CHRISTMAS & HAPPY 55TH — NOBODY IS HOME ALONE TONIGHT!',
    'THE BIGGEST HOUSEWARMING BLOCKBUSTER OF THE YEAR!',
  ],
  'group-polka-van': [
    'INSIDE THE BUDGET VAN — VERY BIG IN SHEBOYGAN!',
    'POLKA, POLKA, POLKA — ALL THE WAY TO MATT’S 55TH!',
    'NO FLIGHTS LEFT? HOP IN THE BUDGET POLKA VAN!',
  ],
};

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

const BACKGROUND_PROMPTS = {
  'snowy-house':
    'BACKGROUND LAYER (CLASSIC SNOWY SUBURBAN HOUSE): A classic snowy evening 1990s red-brick two-story suburban house adorned with glowing warm golden fairy lights, wreaths on the windows, snow-covered pine trees, a deep midnight winter blue sky, and softly falling snow.',
  'nyc-plaza':
    'BACKGROUND LAYER (NEW YORK CITY CHRISTMAS PLAZA): Iconic 1990s New York City Christmas night at Rockefeller Center and The Plaza — a towering glittering Christmas tree draped in warm golden lights, a glowing ice-skating rink, classic yellow 1990s taxi cabs on snowy Fifth Avenue, Art Deco skyscrapers, and gently falling snowflakes.',
  'booby-living-room':
    'BACKGROUND LAYER (BOOBY-TRAPPED HOLIDAY LIVING ROOM): A cozy yet chaotic 1990s Christmas living room rigged with hilarious slapstick booby traps — a glowing fireplace with stockings, a towering lit Christmas tree, swinging paint cans suspended on ropes, scattered shiny ornaments and colorful Micro Machines toy cars on the hardwood floor, and snow visible through the frosted bay window.',
  'airport-dash':
    'BACKGROUND LAYER (HOLIDAY AIRPORT DASH): A bustling 1990s Christmas airport terminal — glowing retro flight departure boards flashing "FINAL CALL", twinkling holiday garlands draped over the gates, rolling tartan luggage carts, dramatic golden terminal lighting, and snow swirling outside the huge runway windows.',
  'toy-chest':
    'BACKGROUND LAYER (MAGICAL CHRISTMAS TOY STORE): A grand, enchanting 1990s Christmas toy emporium ("Duncan\'s Toy Chest" style) — towering warm wooden shelves packed with classic vintage toys, giant painted nutcrackers, glowing model train tracks overhead, a sparkling central Christmas tree, and golden festive fairy lights.',
  'aussie-housewarming':
    'BACKGROUND LAYER (AUSSIE TWILIGHT HOUSEWARMING PARTY): A vibrant, cinematic Australian summer twilight backyard housewarming celebration for Matt\'s 55th — a stunning modern home glowing with warm festoon fairy lights and festive holiday decorations under a deep starlit dusk sky, shimmering illuminated backyard pool, patio BBQ glow, palm silhouettes, and subtle golden party sparkles.',
  'vhs-store':
    'BACKGROUND LAYER (1990s RETRO VIDEO RENTAL STORE): An authentic, glowing 1990s blue-and-gold video rental store (Blockbuster-era nostalgia) packed with aisles of VHS movie cases, glowing neon "NEW RELEASES" signs, festive Christmas tinsel draped over the shelves, and a small playful yellow retro sticker in the corner reading "BE KIND, PLEASE REWIND".',
  'ohkay-driveway':
    'BACKGROUND LAYER (OH-KAY PLUMBING VAN SNOWY DRIVEWAY): A snowy 1990s suburban driveway at night in front of a glowing lit-up brick house, featuring the iconic beat-up white panel van with "OH-KAY PLUMBING & HEATING" painted on the side, warm headlights blazing through falling snow, and icy snow-covered front steps.',
  'plaza-hotel':
    'BACKGROUND LAYER (THE PLAZA HOTEL NEW YORK AT CHRISTMAS): Opulent, glittering 1990s luxury lobby of The Plaza Hotel in New York City decorated for Christmas — towering gold-and-crimson Christmas trees, grand crystal chandeliers, polished marble columns, ornate brass bellman luggage carts, and warm golden holiday elegance.',
  'central-park':
    'BACKGROUND LAYER (CENTRAL PARK PIGEONS AT TWILIGHT): Iconic snowy evening in New York\'s Central Park — snow-dusted stone archways and vintage streetlamps glowing against the sparkling Manhattan skyline, with a hilarious swirling cloud of friendly winter pigeons fluttering dramatically through the snow.',
};

function resolveBackground(backgroundMode) {
  if (!backgroundMode || backgroundMode === 'random') {
    return BACKGROUND_KEYS[Math.floor(Math.random() * BACKGROUND_KEYS.length)];
  }
  return ALLOWED_BACKGROUNDS.has(backgroundMode) ? backgroundMode : 'snowy-house';
}

function pickTagline(poseMode) {
  const pool = POSE_TAGLINES[poseMode] || POSE_TAGLINES['group-housewarming'];
  return pool[Math.floor(Math.random() * pool.length)];
}

function buildPosterPrompt(poseMode, backgroundKey) {
  const bgPrompt = BACKGROUND_PROMPTS[backgroundKey] || BACKGROUND_PROMPTS['snowy-house'];
  const isSummerBg = backgroundKey === 'aussie-housewarming';
  const tagline = pickTagline(poseMode);

  const sharedStyle = [
    isSummerBg
      ? 'Generate a photorealistic 1990s theatrical holiday comedy movie poster in vertical 2:3 portrait format, shot on 35mm cinema film with rich warm golden twilight highlights, cinematic rim-lighting, and vibrant festive color grading.'
      : 'Generate a photorealistic 1990s theatrical Christmas comedy movie poster in vertical 2:3 portrait format, shot on 35mm cinema film with rich warm golden highlights, crisp winter moonlight rim-lighting, and vibrant holiday color grading.',
    'CRITICAL FACE PRESERVATION: Faithfully preserve the exact facial features, likenesses, skin tones, glasses, hairstyles, ages, and comedic expressions of every real person from the attached webcam photo so every guest is immediately recognizable. NEVER invent extra foreground people beyond the real people in the photo (unless tiny distant background silhouettes are explicitly requested).',
    bgPrompt,
    'POSTER TYPOGRAPHY & GRAPHICS (KEEP EVERY WORD 100% CLEAN REAL ENGLISH):',
    `- At the very top above the title, include a crisp uppercase theatrical movie tagline reading: "${tagline}"`,
    '- Across the upper portion, display the bold theatrical movie title "WE\'RE NOT HOME ALONE" in iconic classic chunky gold-and-yellow serif movie poster lettering (#F7C948 to #D98A16 gradient) with crisp dark drop shadow.',
    '- Directly beneath the title, add a festive crimson red (#B91C1C) and evergreen (#14532D) holiday ribbon banner reading "MATT\'S 55TH BIRTHDAY & HOUSEWARMING" in crisp warm ivory uppercase lettering.',
    '- At the very bottom edge, render ONLY these exact clean condensed silver-white billing-block lines (DO NOT invent any extra fake cast or crew names or gibberish words):',
    '  Line 1: "STARRING MATT\'S FAMILY & FRIENDS"',
    '  Line 2: "CATERING BY LITTLE NERO\'S PIZZA  •  STUNTS BY THE WET BANDITS"',
    '  Line 3: "A 55TH BIRTHDAY & HOUSEWARMING PRODUCTION" alongside a small classic 1990s white-bordered movie rating box reading "PG".',
    'Keep all faces unobstructed by text and ensure every single word is spelled accurately with zero gibberish.',
  ].join('\n');

  const modeInstructions = {
    // ── 1 PERSON (SOLO) ───────────────────────────────────────────────────────
    'solo-scream': [
      'FOREGROUND SCENE (ICONIC SOLO HOME ALONE SCREAM — 1-PERSON HERO POSTER):',
      '- Feature the SINGLE person from the attached photo prominently centered in a classic theatrical waist-up / close-up movie poster hero portrait.',
      '- Preserve their exact facial likeness, skin tone, glasses, hairstyle, and hilariously wide-eyed, open-mouthed shocked screaming expression with both hands pressed flat against their cheeks.',
      '- Dress them in a chunky classic 1990s festive red-and-green knit holiday sweater with warm golden key light illuminating their face, and a playful vintage glass aftershave bottle sitting nearby.',
      '- In the distant background behind them, include tiny playful silhouettes of two bumbling burglars peeking in.',
    ].join('\n'),

    'solo-trapmaster': [
      'FOREGROUND SCENE (MASTER OF TRAPS — 1-PERSON SCHEMING HERO POSTER):',
      '- Feature the SINGLE person from the attached photo centered as the clever, mischievous 1990s holiday prank mastermind.',
      '- Preserve their exact face and cheeky confident smirk, wearing a cozy 1990s plaid flannel shirt under a festive puffer vest.',
      '- Surround them with hilarious slapstick booby-trap props: a rolled-up hand-drawn house "BATTLE PLAN" blueprint, a classic silver 1990s Talkboy cassette recorder, a dangling swinging paint can, colorful Micro Machines toy cars, and a couple of floating white pillow feathers.',
      '- Dramatic warm cinematic backlighting makes them look like an unstoppable comedic action hero.',
    ].join('\n'),

    'solo-boss': [
      'FOREGROUND SCENE (BIRTHDAY VIP BOSS — 1-PERSON CELEBRATION POSTER):',
      '- Feature the SINGLE person from the attached photo as the ultimate "got the whole house to myself!" 1990s movie star.',
      '- Preserve their exact face and joyful, triumphant party expression, dressed in a sharp festive 1990s velvet/holiday blazer over a fun knit sweater with cool sunglasses tucked in or perched on their head.',
      '- Include iconic celebratory props naturally integrated into the scene: a classic red-and-white "LITTLE NERO\'S PIZZA" box, a giant ice cream sundae, a festive birthday cake with lit "55" candles, golden sparklers, and confetti.',
    ].join('\n'),

    'solo-tarantula': [
      'FOREGROUND SCENE (BUZZ\'S TARANTULA — 1-PERSON SILENT SCREAM POSTER):',
      '- Feature the SINGLE person from the attached photo prominently centered in a hilarious close-up comedic horror-comedy portrait.',
      '- Preserve their exact face with a frozen wide-eyed, open-mouthed terrified silent-scream expression, wearing a cozy 1990s holiday sweater or winter coat.',
      '- Perched playfully right on their cheek or shoulder is a dramatic, fuzzy, slightly oversized tarantula spider (like Buzz\'s escaped pet tarantula!) casting a funny shadow while Christmas lights twinkle behind them.',
    ].join('\n'),

    'solo-concierge': [
      'FOREGROUND SCENE (TIM CURRY\'S SINISTER CONCIERGE GRIN — 1-PERSON HA2 PARODY):',
      '- Feature the SINGLE person from the attached photo dressed as an opulent 1990s Plaza Hotel concierge (Mr. Hector) in a sharp burgundy-and-gold double-breasted tuxedo coat with brass buttons and crisp white bow tie.',
      '- Preserve their exact face and exaggerate their wicked, suspicious, overly polite Grinch-like sinister grin as they lean slightly forward holding a suspicious silver hotel tray and a glowing "STOLEN CREDIT CARD" slip.',
      '- Dramatic warm hotel chandelier rim-lighting makes their mischievous scheming expression unforgettable.',
    ].join('\n'),

    'solo-pepsi': [
      'FOREGROUND SCENE (FULLER\'S MISCHIEVOUS PEPSI SMILE — 1-PERSON HA1 CULT CLASSIC):',
      '- Feature the SINGLE person from the attached photo in a hilarious knowing close-up portrait parodying Fuller McCallister.',
      '- Preserve their exact face and mischievous, wide-eyed, cheeky knowing smirk, wearing a cozy 1990s red-and-green knit holiday sweater and playful retro oversized tortoiseshell glasses (if they aren\'t already wearing glasses).',
      '- They are raising a tall, frosted glass of fizzy dark cola (Pepsi) with a striped straw right toward the camera while a half-eaten cheese pizza box sits beside them.',
    ].join('\n'),

    // ── 2 PEOPLE (DUO) ────────────────────────────────────────────────────────
    'split-bandits': [
      'FOREGROUND SCENE (WET BANDITS BEFORE & AFTER — 2-PERSON VERTICAL SPLIT POSTER):',
      '- Divide the middle and lower scene cleanly down the vertical center with a bold lightning/sparked cinematic split-screen line showing the EXACT SAME people from the attached photo twice—Before on the Left, After on the Right:',
      '- LEFT HALF ("BEFORE"): The guests from the photo dressed as clean, dry, overly confident burglars in neat dark wool coats, gloves, and tidy knit beanies, smirking and sneaking with a flashlight and crowbar.',
      '- RIGHT HALF ("AFTER"): The exact same guests with the same recognizable faces, now hilariously disheveled from slapstick booby traps—covered in black soot smudges, singed wild hair, a charred smoking beanie, torn dusty coats, white pillow feathers bursting through the air, and wide-eyed comically stunned expressions.',
      '- Keep the unified "WE\'RE NOT HOME ALONE" title banner spanning cleanly across the top of both halves and the clean billing block across the bottom.',
    ].join('\n'),

    'duo-sneak': [
      'FOREGROUND SCENE (PARTNERS IN CRIME — 2-PERSON WET BANDITS DUO POSTER):',
      '- Feature the TWO people from the attached photo prominently as the iconic bumbling 1990s burglar duo.',
      '- Dress them in classic dark wool overcoats, patterned scarves, fingerless knit gloves, and knit beanies (one slightly taller/goofier holding a vintage flashlight, one scheming with a shiny crowbar), leaning in shoulder-to-shoulder with sneaky mischievous grins.',
      '- Warm dramatic light spills across their faces from the side as they peek around a festive holiday corner.',
    ].join('\n'),

    'duo-busted': [
      'FOREGROUND SCENE (CAUGHT IN THE TRAP! — 2-PERSON SLAPSTICK DISASTER POSTER):',
      '- Feature the TWO people from the attached photo caught hilariously mid-disaster after triggering a ridiculous booby trap!',
      '- Preserve both of their exact recognizable faces and wide-eyed comically stunned expressions.',
      '- Dress them in disheveled winter coats/holiday outfits dusted with colorful paint splatters, soot smudges, tangled glowing Christmas fairy lights wrapped around them, a swinging paint can splashing color, and a burst of white pillow feathers floating dramatically through the air.',
    ].join('\n'),

    'duo-doorknob': [
      'FOREGROUND SCENE (HOT DOORKNOB & BLOWTORCH — 2-PERSON CLASSIC TRAP POSTER):',
      '- Feature the TWO people from the attached photo dressed as bumbling Wet Bandits in dark winter coats, scarves, and knit beanies, mid-slapstick disaster!',
      '- One guest is dramatically recoiling with a comically shocked expression while blowing on their hand next to a glowing bright red-hot brass doorknob stamped with the letter "M".',
      '- The second guest stands right beside them with wide-eyed stunned shock as the top of their knit beanie smokes and glows from a cartoon-realistic blowtorch blast, with wisps of smoke curling upward.',
    ].join('\n'),

    'duo-bricks': [
      'FOREGROUND SCENE (FOUR FALLING BRICKS — "SUCK BRICK, KID!" 2-PERSON HA2 SLAPSTICK):',
      '- Feature the TWO people from the attached photo dressed as the Sticky Bandits in dark 1990s winter overcoats, scarves, and knit beanies.',
      '- One guest looks hilariously dazed and dizzy with cartoon-realistic red bricks tumbling down through the snowy air right above their head (and a tiny puff of brick dust), while the second guest ducks dramatically out of the way looking exasperated and horrified!',
      '- Crisp snowy night lighting and flying snow flurries make it look like a classic slapstick movie still.',
    ].join('\n'),

    'duo-skeleton': [
      'FOREGROUND SCENE (THE ELECTRIFIED SINK SKELETON — 2-PERSON HA2 CARTOON COMEDY):',
      '- Feature the TWO people from the attached photo dressed as bumbling winter burglars in dark coats.',
      '- One guest is mid-slapstick electric shock — hair standing wildly straight up on end, glowing bright electric-blue cartoon lightning arcs crackling around their hands and a hilarious faint glowing X-ray skeleton shimmer across their torso while keeping their real shocked face 100% recognizable!',
      '- The second guest stands right next to them recoiling backward with jaw-dropped comic terror.',
    ].join('\n'),

    // ── 3 PEOPLE (TRIO) ───────────────────────────────────────────────────────
    'trio-bandits': [
      'FOREGROUND SCENE (WET BANDITS HOLDING THE KID — 3-PERSON TRIO PARODY):',
      '- Feature the THREE people from the attached photo prominently in the foreground.',
      '- Dress the two outer people as bumbling 1990s burglars ("Wet Bandits"): heavy dark wool overcoats, fingerless knit gloves, scarves, and dark knit beanies (one slightly taller/goofier, one shorter/scheming), leaning in playfully with sneaky mischievous grins as they grip and hoist/hold the center person.',
      '- Dress the center person in a bright festive red-and-green knit holiday sweater, preserving their wide-eyed shocked/screaming hands-on-cheeks comedic expression.',
      '- Warm golden cinema light illuminates all three faces cleanly.',
    ].join('\n'),

    'trio-showdown': [
      'FOREGROUND SCENE (KID VS. THE BANDITS — 3-PERSON ACTION COMEDY POSTER):',
      '- Feature the THREE people from the attached photo in a hilarious hero-vs-villains showdown.',
      '- The CENTER person stands boldly in front with arms crossed and a triumphant, cheeky smirk, dressed in a festive holiday sweater as the unstoppable prank hero.',
      '- The TWO outer people stand slightly behind them dressed as soot-smudged, feather-dusted bumbling burglars in dark coats and beanies, recoiling in comical shock as a swinging paint can and festive ornaments fly past!',
    ].join('\n'),

    'trio-flight': [
      'FOREGROUND SCENE (MISSED THE FLIGHT! — 3-PERSON HOLIDAY PANIC POSTER):',
      '- Feature the THREE people from the attached photo in a hilarious frantic 1990s holiday sprint!',
      '- Preserve all three faces with wide-eyed panicked, gasping, or laughing expressions—dressed in cozy 1990s travel coats, scarves, and holiday sweaters.',
      '- Surround them with comedic travel chaos: flying paper boarding passes, a tilted tartan suitcase popping open with a holiday sweater peeking out, and one person pointing frantically at a wristwatch.',
    ].join('\n'),

    'trio-sled': [
      'FOREGROUND SCENE (SLEDDING DOWN THE STAIRS! — 3-PERSON ACTION COMEDY POSTER):',
      '- Feature the THREE people from the attached photo crammed together on a classic wooden snow toboggan sled, zooming straight toward the camera in thrilling, hilarious 1990s action-comedy motion!',
      '- Preserve all three faces with wild laughing, screaming, and exhilarated expressions—dressed in colorful 1990s winter hats, scarves, and holiday sweaters.',
      '- Dynamic motion blur, spraying snow powder, flying gift ribbons, and dramatic cinema lighting make it feel like a blockbuster stunt shot.',
    ].join('\n'),

    'trio-roomservice': [
      'FOREGROUND SCENE ($967 ROOM SERVICE BILL! — 3-PERSON HA2 LUXURY COMEDY):',
      '- Feature the THREE people from the attached photo in a hilarious Plaza Hotel room-service comedy scene.',
      '- The CENTER person holds up a comically long, unfurling paper hotel receipt clearly reading "$967.43 ROOM SERVICE" with their jaw dropped in total horror!',
      '- The TWO outer people stand smugly beside them dressed in plush white hotel bathrobes over holiday pajamas, happily digging into giant towering ice cream sundaes, silver cloche room-service platters, and a cheese pizza.',
    ].join('\n'),

    'trio-polka': [
      'FOREGROUND SCENE (POLKA KINGS OF THE MIDWEST — 3-PERSON GUS POLINSKI CAMEO):',
      '- Feature the THREE people from the attached photo as John Candy\'s legendary 1990s traveling polka band ("Very Big in Sheboygan!").',
      '- Dress them in cozy oversized 1990s mustard/plaid winter parkas, earflap hats, and festive scarves, cheerfully playing a vintage accordion, a shiny brass tuba/trumpet, and a clarinet.',
      '- Frame them squeezed warmly together in front of wooden band crates and twinkling holiday lights with joyful, deadpan comedic grins.',
    ].join('\n'),

    // ── GROUP (4+) ────────────────────────────────────────────────────────────
    'group-family': [
      'FOREGROUND SCENE (CHAOTIC HOLIDAY FAMILY GROUP PORTRAIT):',
      '- Feature ONLY the real people from the attached photo (do NOT invent extra strangers) clustered tightly together in a lively, chaotic 1990s holiday comedy ensemble portrait.',
      '- Dress everyone in cozy, colorful 1990s holiday knit sweaters, plaid scarves, coats, and festive hats.',
      '- Highlight the front-center person crossing their arms with a hilarious smug scowl/smirk while the others lean in closely pulling funny surprised, goofy, and joyful faces around them.',
    ].join('\n'),

    'group-housewarming': [
      'FOREGROUND SCENE (FULL HOUSE PARTY FINALE — BIG GROUP CELEBRATION POSTER):',
      '- Feature ONLY the real people from the attached photo together in an epic, joyful 1990s comedy blockbuster ensemble poster celebrating Matt\'s 55th Birthday & Housewarming!',
      '- Dress everyone in festive party attire, colorful holiday sweaters, and fun celebration accessories, cheering with big beaming smiles, raised party cups, and golden sparklers.',
      '- Frame the whole crew with warm cinematic lighting, festive garlands, and floating golden confetti.',
    ].join('\n'),

    'group-filthy': [
      'FOREGROUND SCENE (KEEP THE CHANGE, YA FILTHY ANIMALS — 1990s NOIR COMEDY CAST):',
      '- Feature ONLY the real people from the attached photo dressed as a hilariously dramatic 1990s holiday gangster-comedy movie cast (parodying "Angels with Filthy Souls")!',
      '- Dress everyone in sharp vintage fedoras, classy trench coats layered over festive Christmas sweaters, and dramatic smirks or raised-eyebrow gangster poses, holding a classic "LITTLE NERO\'S PIZZA" box and party glasses.',
      '- Add moody golden-and-crimson noir cinema lighting with playful confetti and glowing holiday lights behind them.',
    ].join('\n'),

    'group-plaza': [
      'FOREGROUND SCENE (PLAZA HOTEL STAFF SURRENDER! — BIG GROUP HA2 CLASSIC):',
      '- Feature ONLY the real people from the attached photo dressed as fancy 1990s Plaza Hotel staff (burgundy-and-gold concierge coats, pillbox bellman hats, and crisp hotel uniforms).',
      '- Everyone is hilariously dropping low / raising both hands high in comical dramatic surrender with wide-eyed terrified expressions, while a glowing retro black-and-white gangster movie flickers on a vintage hotel TV behind them!',
    ].join('\n'),

    'group-mannequin': [
      'FOREGROUND SCENE (DANCING MANNEQUIN CHRISTMAS PARTY! — BIG GROUP HA1 CLASSIC):',
      '- Feature ONLY the real people from the attached photo throwing the ultimate fake 1990s Christmas house party!',
      '- Dress everyone in colorful retro holiday sweaters and party hats striking hilariously stiff, goofy dancing poses next to a life-size cardboard cutout of a 1990s basketball legend on a miniature toy train track, surrounded by glowing string lights and party punch cups.',
    ].join('\n'),

    'group-polka-van': [
      'FOREGROUND SCENE (INSIDE THE BUDGET POLKA VAN — BIG GROUP HA1 ROAD-TRIP CLASSIC):',
      '- Feature ONLY the real people from the attached photo crammed happily together inside the cozy wooden-slatted cargo back of a 1990s orange-and-white "BUDGET" rental moving van with Gus Polinski\'s polka band!',
      '- Dress everyone in cozy 1990s mustard/plaid winter parkas, earflap hats, knitted scarves, and holiday sweaters, sitting on wooden instrument crates and folding chairs while joyfully playing accordions, brass tubas, trumpets, and clarinets.',
      '- Show the rolled-up back van door framing the snowy holiday night outside, with warm overhead cargo-lamp lighting, festive travel suitcases, and beaming road-trip comedy smiles.',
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

async function generatePosterWithGemini({ apiKey, mimeType, rawBase64, poseMode, backgroundKey }) {
  const ai = getAiClient(apiKey);
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3';
  const imageSize = process.env.GEMINI_IMAGE_SIZE || '1K';
  const prompt = buildPosterPrompt(poseMode, backgroundKey);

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
    const { imageBase64, poseMode, backgroundMode } = body || {};

    if (!ALLOWED_POSE_MODES.has(poseMode)) {
      throw new HttpError(
        400,
        `Invalid poseMode. Expected one of: ${Array.from(ALLOWED_POSE_MODES).join(', ')}.`
      );
    }

    if (backgroundMode !== undefined && !ALLOWED_BACKGROUNDS.has(backgroundMode)) {
      throw new HttpError(
        400,
        `Invalid backgroundMode. Expected one of: ${Array.from(ALLOWED_BACKGROUNDS).join(', ')}.`
      );
    }

    const backgroundKey = resolveBackground(backgroundMode);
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
        backgroundKey,
        inputMimeType: mimeType,
        inputBytesApprox: Math.round((rawBase64.length * 3) / 4),
      })
    );

    const genStart = Date.now();
    const { imageBuffer, outMimeType, outBase64 } = await generatePosterWithGemini({
      apiKey,
      mimeType,
      rawBase64,
      poseMode,
      backgroundKey,
    });

    const { fileId, posterUrl, downloadUrl } = await uploadPosterToDrive({
      imageBuffer,
      mimeType: outMimeType,
      poseMode: `${poseMode}-${backgroundKey}`,
      folderId: driveFolderId,
    });

    const durationMs = Date.now() - genStart;
    runtimeMetrics.count += 1;
    runtimeMetrics.totalMs += durationMs;
    galleryCache.ts = 0;
    statsCache.ts = 0;

    sendJson(res, 200, {
      success: true,
      fileId,
      posterUrl,
      downloadUrl,
      sharePath: `/p/${encodeURIComponent(fileId)}`,
      backgroundKey,
      durationMs,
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

const FILE_ID_RE = /^[A-Za-z0-9_-]{10,80}$/;
let galleryCache = { ts: 0, items: [] };
const GALLERY_CACHE_MS = 10_000;
let statsCache = { ts: 0, data: null };
const STATS_CACHE_MS = 20_000;
const runtimeMetrics = { count: 0, totalMs: 0, startedAt: new Date().toISOString() };

const POSE_LIST_BY_LEN = Array.from(ALLOWED_POSE_MODES).sort((a, b) => b.length - a.length);

function parsePosterFilename(name) {
  const clean = String(name || '')
    .replace(/^not-home-alone-/, '')
    .replace(/-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.(jpg|jpeg|png|webp)$/i, '');

  let poseMode = 'unknown';
  let backgroundKey = 'snowy-house';

  for (const mode of POSE_LIST_BY_LEN) {
    if (clean === mode) {
      poseMode = mode;
      break;
    }
    if (clean.startsWith(`${mode}-`)) {
      poseMode = mode;
      const rest = clean.slice(mode.length + 1);
      if (ALLOWED_BACKGROUNDS.has(rest)) {
        backgroundKey = rest;
      }
      break;
    }
  }

  let group = '1';
  let estimatedGuests = 1;
  if (poseMode.startsWith('duo-') || poseMode === 'split-bandits') {
    group = '2';
    estimatedGuests = 2;
  } else if (poseMode.startsWith('trio-')) {
    group = '3';
    estimatedGuests = 3;
  } else if (poseMode.startsWith('group-')) {
    group = '4+';
    estimatedGuests = 5;
  }

  return { poseMode, backgroundKey, group, estimatedGuests };
}

async function handleStats(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { success: false, error: 'Method not allowed.' });
    return;
  }

  const driveFolderId = (process.env.DRIVE_FOLDER_ID || '').trim();
  if (!driveFolderId) {
    sendJson(res, 500, { success: false, error: 'DRIVE_FOLDER_ID is not configured.' });
    return;
  }

  try {
    const now = Date.now();
    if (now - statsCache.ts < STATS_CACHE_MS && statsCache.data) {
      sendJson(res, 200, statsCache.data);
      return;
    }

    const drive = getDriveClient();
    const files = [];
    let pageToken = undefined;

    for (let page = 0; page < 5; page += 1) {
      const listRes = await drive.files.list({
        q: `'${driveFolderId}' in parents and trashed = false and mimeType contains 'image/'`,
        orderBy: 'createdTime desc',
        pageSize: 100,
        pageToken,
        fields: 'nextPageToken, files(id, name, createdTime, size)',
        includeItemsFromAllDrives: true,
        supportsAllDrives: true,
      });
      files.push(...(listRes?.data?.files || []));
      pageToken = listRes?.data?.nextPageToken;
      if (!pageToken) break;
    }

    const byPose = {};
    const byBackground = {};
    const byGroup = { '1': 0, '2': 0, '3': 0, '4+': 0 };
    const byHour = {};
    let totalGuestsEst = 0;
    let totalBytes = 0;

    const records = files.map((f) => {
      const meta = parsePosterFilename(f.name);
      byPose[meta.poseMode] = (byPose[meta.poseMode] || 0) + 1;
      byBackground[meta.backgroundKey] = (byBackground[meta.backgroundKey] || 0) + 1;
      byGroup[meta.group] = (byGroup[meta.group] || 0) + 1;
      totalGuestsEst += meta.estimatedGuests;
      const sizeBytes = Number(f.size || 0);
      totalBytes += sizeBytes;

      if (f.createdTime) {
        const hourBucket = f.createdTime.slice(0, 13) + ':00Z';
        byHour[hourBucket] = (byHour[hourBucket] || 0) + 1;
      }

      return {
        id: f.id,
        name: f.name,
        createdTime: f.createdTime,
        sizeBytes,
        ...meta,
        imageUrl: `/api/poster/${encodeURIComponent(f.id)}`,
        sharePath: `/p/${encodeURIComponent(f.id)}`,
      };
    });

    const hourEntries = Object.entries(byHour)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([hour, count]) => ({ hour, count }));
    const peakPerHour = hourEntries.reduce((max, e) => Math.max(max, e.count), 0);
    const activeHours = hourEntries.length;

    const toSortedList = (map) =>
      Object.entries(map)
        .sort(([, a], [, b]) => b - a)
        .map(([key, count]) => ({ key, count }));

    const totalPosters = files.length;
    const estCostPerPosterUsd = 0.04;

    const payload = {
      success: true,
      generatedAt: new Date().toISOString(),
      model: process.env.GEMINI_IMAGE_MODEL || 'gemini-nano-banana-3',
      imageSize: process.env.GEMINI_IMAGE_SIZE || '1K',
      summary: {
        totalPosters,
        estimatedGuestsEngaged: totalGuestsEst,
        peakPostersPerHour: peakPerHour,
        activeHours,
        avgFileSizeMb: totalPosters ? Number((totalBytes / totalPosters / (1024 * 1024)).toFixed(2)) : 0,
        totalStorageMb: Number((totalBytes / (1024 * 1024)).toFixed(1)),
        estAiCostUsd: Number((totalPosters * estCostPerPosterUsd).toFixed(2)),
        estCostPerPosterUsd,
        avgLatencySec: runtimeMetrics.count
          ? Number((runtimeMetrics.totalMs / runtimeMetrics.count / 1000).toFixed(1))
          : 19.5,
      },
      byGroup,
      topPoses: toSortedList(byPose),
      topBackgrounds: toSortedList(byBackground),
      timeline: hourEntries,
      recentPosters: records.slice(0, 8),
      allRecords: records,
    };

    statsCache = { ts: now, data: payload };
    sendJson(res, 200, payload);
  } catch (err) {
    console.error('handleStats failed:', err?.message || err);
    sendJson(res, 502, { success: false, error: 'Could not compute analytics from Drive.' });
  }
}

async function handleGallery(req, res) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { success: false, error: 'Method not allowed.' });
    return;
  }

  const driveFolderId = (process.env.DRIVE_FOLDER_ID || '').trim();
  if (!driveFolderId) {
    sendJson(res, 500, { success: false, error: 'DRIVE_FOLDER_ID is not configured.' });
    return;
  }

  try {
    const now = Date.now();
    if (now - galleryCache.ts < GALLERY_CACHE_MS && galleryCache.items.length > 0) {
      sendJson(res, 200, { success: true, items: galleryCache.items });
      return;
    }

    const drive = getDriveClient();
    const listRes = await drive.files.list({
      q: `'${driveFolderId}' in parents and trashed = false and mimeType contains 'image/'`,
      orderBy: 'createdTime desc',
      pageSize: 30,
      fields: 'files(id, name, createdTime, mimeType)',
      includeItemsFromAllDrives: true,
      supportsAllDrives: true,
    });

    const items = (listRes?.data?.files || []).map((f) => ({
      id: f.id,
      name: f.name,
      createdTime: f.createdTime,
      imageUrl: `/api/poster/${encodeURIComponent(f.id)}`,
      sharePath: `/p/${encodeURIComponent(f.id)}`,
    }));

    galleryCache = { ts: now, items };
    sendJson(res, 200, { success: true, items });
  } catch (err) {
    console.error('handleGallery failed:', err?.message || err);
    sendJson(res, 502, { success: false, error: 'Could not load gallery from Drive.' });
  }
}

async function handlePosterProxy(req, res, fileId, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  if (!FILE_ID_RE.test(fileId)) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Invalid poster ID');
    return;
  }

  const driveFolderId = (process.env.DRIVE_FOLDER_ID || '').trim();
  if (!driveFolderId) {
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Drive folder not configured');
    return;
  }

  try {
    const drive = getDriveClient();
    const metaRes = await drive.files.get({
      fileId,
      fields: 'id, name, mimeType, driveId, parents, trashed',
      supportsAllDrives: true,
    });
    const meta = metaRes?.data || {};
    const inPartyDrive =
      meta.driveId === driveFolderId ||
      (Array.isArray(meta.parents) && meta.parents.includes(driveFolderId));

    if (!inPartyDrive || meta.trashed) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Poster not found');
      return;
    }

    const mimeType = meta.mimeType || 'image/jpeg';
    const isDownload = url.searchParams.get('download') === '1';
    const safeName = (meta.name || `not-home-alone-${fileId}.jpg`).replace(/[^A-Za-z0-9._-]/g, '_');

    const headers = {
      'Content-Type': mimeType,
      'Cache-Control': 'public, max-age=86400',
    };
    if (isDownload) {
      headers['Content-Disposition'] = `attachment; filename="${safeName}"`;
    }

    if (req.method === 'HEAD') {
      res.writeHead(200, headers);
      res.end();
      return;
    }

    const mediaRes = await drive.files.get(
      { fileId, alt: 'media', supportsAllDrives: true },
      { responseType: 'stream' }
    );

    res.writeHead(200, headers);
    mediaRes.data.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(502);
      }
      res.end();
    });
    mediaRes.data.pipe(res);
  } catch (err) {
    const code = err?.code === 404 ? 404 : 502;
    res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(code === 404 ? 'Poster not found' : 'Could not load poster');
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

  if (url.pathname === '/api/gallery') {
    handleGallery(req, res);
    return;
  }

  if (url.pathname === '/api/stats') {
    handleStats(req, res);
    return;
  }

  const posterMatch = /^\/api\/poster\/([^/]+)$/.exec(url.pathname);
  if (posterMatch) {
    handlePosterProxy(req, res, decodeURIComponent(posterMatch[1]), url);
    return;
  }

  if (url.pathname === '/wall' || url.pathname === '/wall/') {
    serveStaticFile(req, res, '/wall.html');
    return;
  }

  if (url.pathname === '/stats' || url.pathname === '/stats/') {
    serveStaticFile(req, res, '/stats.html');
    return;
  }

  if (/^\/p\/[A-Za-z0-9_-]{10,80}\/?$/.test(url.pathname)) {
    serveStaticFile(req, res, '/share.html');
    return;
  }

  serveStaticFile(req, res, url.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`We're Not Home Alone kiosk running at http://localhost:${PORT}`);
});
