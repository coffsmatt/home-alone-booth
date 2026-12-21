(() => {
  'use strict';

  /* ========================================================================
     Configuration & Pose Mode Metadata
     ======================================================================== */
  const CONFIG = {
    API_ENDPOINT: '/api/generatePoster',
    INSTRUCTIONS_DURATION_MS: 3000,
    COUNTDOWN_START: 5,
    AUTO_RESET_SECONDS: 30,
    ERROR_RESET_SECONDS: 5,
    MAX_CAPTURE_WIDTH: 1280,
    JPEG_QUALITY: 0.88,
    REQUEST_TIMEOUT_MS: 115000,
  };

  const GROUP_ORDER = ['1', '2', '3', 'group'];

  const BACKGROUNDS = {
    random: 'Surprise Scene',
    'snowy-house': 'Snowy House',
    'nyc-plaza': 'NYC Christmas',
    'booby-living-room': 'Booby-Trapped Room',
    'airport-dash': 'Airport Dash',
    'toy-chest': 'Toy Store',
    'aussie-housewarming': 'Aussie BBQ',
    'vhs-store': '90s Video Store',
    'ohkay-driveway': 'Oh-Kay Van',
    'plaza-hotel': 'Plaza Hotel',
    'central-park': 'Central Park',
  };

  const POSE_MODES = {
    // ── 1 Person (Solo) ──
    'solo-scream': {
      group: '1',
      badge: '1 Person',
      badgeColor: 'blue',
      label: 'Classic Solo Scream',
      desc: 'Iconic blockbuster close-up — slap both hands on your cheeks with your biggest shocked scream!',
      overlay: 'overlays/solo-scream.svg',
      coach: 'Hands on your cheeks, eyes wide open, and give us your biggest scream!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <ellipse cx="120" cy="56" rx="26" ry="31" fill="#38BDF8" fill-opacity="0.22" stroke="#7DD3FC" stroke-width="3"/>
        <circle cx="110" cy="50" r="3.2" fill="#E0F2FE"/><circle cx="130" cy="50" r="3.2" fill="#E0F2FE"/>
        <ellipse cx="120" cy="68" rx="6" ry="9" fill="#FEF08A" fill-opacity="0.7"/>
        <path d="M88 84 C82 70 84 54 92 50 C96 48 99 54 98 66 C97 75 94 84 91 90 Z" fill="#F59E0B" fill-opacity="0.38" stroke="#FDE047" stroke-width="2.5"/>
        <path d="M152 84 C158 70 156 54 148 50 C144 48 141 54 142 66 C143 75 146 84 149 90 Z" fill="#F59E0B" fill-opacity="0.38" stroke="#FDE047" stroke-width="2.5"/>
        <path d="M72 132 C76 102 92 92 120 92 C148 92 164 102 168 132" fill="#38BDF8" fill-opacity="0.16" stroke="#7DD3FC" stroke-width="3"/>
      </svg>`,
    },
    'solo-trapmaster': {
      group: '1',
      badge: '1 Person',
      badgeColor: 'gold',
      label: 'Master of Traps',
      desc: 'Mischievous prank mastermind with a cheeky smirk, battle-plan blueprint & swinging paint cans!',
      overlay: 'overlays/solo-trapmaster.svg',
      coach: 'Give us your best sneaky prankster smirk — hands on hips or rubbing hands!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <ellipse cx="112" cy="56" rx="24" ry="29" fill="#F59E0B" fill-opacity="0.22" stroke="#FDE047" stroke-width="3"/>
        <path d="M100 66 Q112 76 125 63" stroke="#FEF08A" stroke-width="3" stroke-linecap="round"/>
        <path d="M66 132 C70 102 86 92 112 92 C138 92 154 102 158 132" fill="#F59E0B" fill-opacity="0.16" stroke="#FDE047" stroke-width="3"/>
        <line x1="184" y1="8" x2="176" y2="54" stroke="#7DD3FC" stroke-width="2.5" stroke-dasharray="4 4"/>
        <rect x="160" y="54" width="32" height="36" rx="5" fill="#38BDF8" fill-opacity="0.25" stroke="#7DD3FC" stroke-width="2.5"/>
      </svg>`,
    },
    'solo-boss': {
      group: '1',
      badge: '1 Person',
      badgeColor: 'red',
      label: 'Birthday VIP Boss',
      desc: 'Whole house to yourself! Cool movie-star celebration with cheese pizza, sundae & golden sparklers.',
      overlay: 'overlays/solo-boss.svg',
      coach: 'Strike your coolest VIP pose — big smile, finger guns, or arms wide!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <ellipse cx="120" cy="56" rx="25" ry="30" fill="#EF4444" fill-opacity="0.2" stroke="#FCA5A5" stroke-width="3"/>
        <rect x="100" y="47" width="17" height="10" rx="3" fill="#FDE047" fill-opacity="0.45" stroke="#FEF08A" stroke-width="2"/>
        <rect x="123" y="47" width="17" height="10" rx="3" fill="#FDE047" fill-opacity="0.45" stroke="#FEF08A" stroke-width="2"/>
        <path d="M70 132 C74 102 90 92 120 92 C150 92 166 102 170 132" fill="#EF4444" fill-opacity="0.16" stroke="#FCA5A5" stroke-width="3"/>
        <path d="M46 40 L52 52 L64 52 L54 60 L58 72 L46 64 L34 72 L38 60 L28 52 L40 52 Z" fill="#FDE047" fill-opacity="0.5"/>
        <path d="M194 34 L198 44 L208 44 L200 50 L203 60 L194 54 L185 60 L188 50 L180 44 L190 44 Z" fill="#FDE047" fill-opacity="0.5"/>
      </svg>`,
    },
    'solo-tarantula': {
      group: '1',
      badge: '1 Person',
      badgeColor: 'green',
      label: "Buzz's Tarantula!",
      desc: 'Frozen silent-scream close-up with a giant fuzzy tarantula perched right on your cheek!',
      overlay: 'overlays/solo-tarantula.svg',
      coach: 'Freeze in silent terror — eyes wide, mouth open, do NOT move!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <ellipse cx="116" cy="58" rx="25" ry="30" fill="#EF4444" fill-opacity="0.18" stroke="#FCA5A5" stroke-width="3"/>
        <circle cx="136" cy="60" r="8" fill="#FDE047" fill-opacity="0.45" stroke="#FEF08A" stroke-width="2"/>
        <path d="M128 56 L118 48 M128 60 L116 60 M128 64 L118 72 M144 56 L154 48 M144 60 L156 60 M144 64 L154 72" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>
        <path d="M68 132 C72 102 88 92 116 92 C144 92 160 102 164 132" stroke="#FCA5A5" stroke-width="3"/>
      </svg>`,
    },
    'solo-concierge': {
      group: '1',
      badge: 'HA2 10/10',
      badgeColor: 'red',
      label: "Tim Curry's Sinister Grin",
      desc: 'Plaza Hotel concierge coat & bow tie — flash Mr. Hector’s legendary wicked Grinch grin!',
      overlay: 'overlays/solo-concierge.svg',
      coach: 'Lean in slightly & flash your widest, most wicked Tim Curry grin!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <ellipse cx="120" cy="54" rx="25" ry="29" fill="#EF4444" fill-opacity="0.2" stroke="#FDE047" stroke-width="2.8"/>
        <path d="M104 64 Q120 78 136 64" stroke="#FEF08A" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M110 92 L120 98 L130 92 L120 86 Z" fill="#FDE047" fill-opacity="0.7"/>
        <path d="M72 132 C76 102 92 92 120 92 C148 92 164 102 168 132" stroke="#FDE047" stroke-width="2.8"/>
      </svg>`,
    },
    'solo-pepsi': {
      group: '1',
      badge: 'HA1 Cult Hit',
      badgeColor: 'blue',
      label: "Fuller's Pepsi Smile",
      desc: 'Retro glasses, cozy holiday sweater & a frosted Pepsi — give us Fuller’s knowing smirk!',
      overlay: 'overlays/solo-pepsi.svg',
      coach: 'Raise a drink & give a cheeky, knowing Fuller side-eye smile!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <ellipse cx="114" cy="54" rx="24" ry="28" fill="#38BDF8" fill-opacity="0.2" stroke="#7DD3FC" stroke-width="2.8"/>
        <circle cx="104" cy="50" r="8" stroke="#FEF08A" stroke-width="2.2"/><circle cx="124" cy="50" r="8" stroke="#FEF08A" stroke-width="2.2"/>
        <rect x="162" y="54" width="24" height="46" rx="4" fill="#38BDF8" fill-opacity="0.28" stroke="#7DD3FC" stroke-width="2.4"/>
        <line x1="176" y1="54" x2="184" y2="34" stroke="#FCA5A5" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`,
    },

    // ── 2 People (Duo) ──
    'split-bandits': {
      group: '2',
      badge: '2 People',
      badgeColor: 'gold',
      label: 'Wet Bandits Before & After',
      desc: 'Split-screen poster: clean scheming burglars on the left, soot & feather-blasted aftermath on the right!',
      overlay: 'overlays/split-bandits.svg',
      coach: 'Stand close in the center and give us your best sneaky bandit smirk!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <rect x="16" y="14" width="98" height="108" rx="10" fill="#38BDF8" fill-opacity="0.12" stroke="#7DD3FC" stroke-width="2"/>
        <rect x="126" y="14" width="98" height="108" rx="10" fill="#FB923C" fill-opacity="0.15" stroke="#FDBA74" stroke-width="2"/>
        <line x1="120" y1="8" x2="120" y2="128" stroke="#FDE047" stroke-width="3" stroke-dasharray="6 5"/>
        <circle cx="52" cy="62" r="14" stroke="#7DD3FC" stroke-width="2.4" fill="#7DD3FC" fill-opacity="0.18"/>
        <circle cx="82" cy="56" r="14" stroke="#7DD3FC" stroke-width="2.4" fill="#7DD3FC" fill-opacity="0.18"/>
        <text x="65" y="108" text-anchor="middle" fill="#BAE6FD" font-size="11" font-weight="800" font-family="system-ui">BEFORE</text>
        <circle cx="158" cy="62" r="14" stroke="#FDBA74" stroke-width="2.4" fill="#FB923C" fill-opacity="0.22"/>
        <circle cx="188" cy="56" r="14" stroke="#FDBA74" stroke-width="2.4" fill="#FB923C" fill-opacity="0.22"/>
        <text x="175" y="108" text-anchor="middle" fill="#FED7AA" font-size="11" font-weight="800" font-family="system-ui">AFTER</text>
      </svg>`,
    },
    'duo-sneak': {
      group: '2',
      badge: '2 People',
      badgeColor: 'blue',
      label: 'Partners in Crime',
      desc: 'Classic Wet Bandits heist duo — knit beanies, wool coats, flashlight & crowbar peering around the corner.',
      overlay: 'overlays/duo-sneak.svg',
      coach: 'Lean in shoulder-to-shoulder with your sneakiest troublemaker grins!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <path d="M54 44 C56 26 68 18 82 19 C96 20 106 28 107 44 Z" fill="#F59E0B" fill-opacity="0.35" stroke="#FDE047" stroke-width="2.5"/>
        <circle cx="80" cy="64" r="20" fill="#FDE047" fill-opacity="0.2" stroke="#FDE047" stroke-width="2.5"/>
        <path d="M40 132 C44 98 58 88 80 88 C100 88 112 98 118 118" stroke="#FDE047" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M134 38 C136 20 148 12 162 13 C176 14 186 22 187 38 Z" fill="#F59E0B" fill-opacity="0.35" stroke="#FDE047" stroke-width="2.5"/>
        <circle cx="160" cy="58" r="20" fill="#FDE047" fill-opacity="0.2" stroke="#FDE047" stroke-width="2.5"/>
        <path d="M200 132 C196 96 182 84 160 84 C140 84 128 96 122 118" stroke="#FDE047" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`,
    },
    'duo-busted': {
      group: '2',
      badge: '2 People',
      badgeColor: 'red',
      label: 'Caught in the Trap!',
      desc: 'Slapstick mid-disaster duo: paint splatters, tangled fairy lights & exploding pillow feathers everywhere!',
      overlay: 'overlays/duo-busted.svg',
      coach: 'Hands up in total shock — give us your best stunned wide-eyed faces!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="82" cy="64" r="21" fill="#FB923C" fill-opacity="0.24" stroke="#FDBA74" stroke-width="2.8"/>
        <circle cx="158" cy="64" r="21" fill="#FB923C" fill-opacity="0.24" stroke="#FDBA74" stroke-width="2.8"/>
        <path d="M44 132 C48 100 62 90 82 90 C102 90 114 100 120 120" stroke="#FDBA74" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M196 132 C192 100 178 90 158 90 C138 90 126 100 120 120" stroke="#FDBA74" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M120 14 L120 32 M100 22 L110 36 M140 22 L130 36" stroke="#FEF08A" stroke-width="3" stroke-linecap="round"/>
      </svg>`,
    },
    'duo-doorknob': {
      group: '2',
      badge: '2 People',
      badgeColor: 'green',
      label: 'Hot Doorknob & Blowtorch',
      desc: 'Classic slapstick trap duo — one recoils from the red-hot M doorknob while the other’s beanie smokes!',
      overlay: 'overlays/duo-doorknob.svg',
      coach: 'Left: shake your burnt hand! Right: wide-eyed shock with smoking beanie!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="82" cy="64" r="20" fill="#FB923C" fill-opacity="0.22" stroke="#FDBA74" stroke-width="2.6"/>
        <circle cx="158" cy="64" r="20" fill="#EF4444" fill-opacity="0.22" stroke="#FCA5A5" stroke-width="2.6"/>
        <path d="M144 36 Q152 22 158 32 Q166 20 172 36" stroke="#FEF08A" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="54" cy="96" r="10" fill="#EF4444" fill-opacity="0.45" stroke="#FDE047" stroke-width="2.2"/>
        <text x="54" y="100" text-anchor="middle" fill="#FEF08A" font-size="10" font-weight="900">M</text>
      </svg>`,
    },
    'duo-bricks': {
      group: '2',
      badge: 'HA2 10/10',
      badgeColor: 'red',
      label: 'Suck Brick, Kid! (4 Bricks)',
      desc: 'One dazed bandit dodging tumbling NYC bricks while their partner ducks in total horror!',
      overlay: 'overlays/duo-bricks.svg',
      coach: 'Left: cross-eyed dazed look! Right: duck and cringe out of the way!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <rect x="64" y="14" width="32" height="16" rx="3" transform="rotate(-12 64 14)" fill="#EF4444" fill-opacity="0.45" stroke="#FCA5A5" stroke-width="2"/>
        <circle cx="84" cy="68" r="20" fill="#FB923C" fill-opacity="0.22" stroke="#FDBA74" stroke-width="2.6"/>
        <circle cx="158" cy="76" r="20" fill="#FDE047" fill-opacity="0.18" stroke="#FDE047" stroke-width="2.6"/>
      </svg>`,
    },
    'duo-skeleton': {
      group: '2',
      badge: 'HA2 10/10',
      badgeColor: 'blue',
      label: 'Electrified Sink Skeleton!',
      desc: 'Cartoon electric shock — wild hair, blue lightning arcs & glowing X-ray shimmer!',
      overlay: 'overlays/duo-skeleton.svg',
      coach: 'Left: jaw-dropped electric scream! Right: jump back in shock!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <path d="M84 10 L72 34 L88 34 L76 54" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="84" cy="74" r="19" fill="#38BDF8" fill-opacity="0.25" stroke="#7DD3FC" stroke-width="2.6"/>
        <circle cx="158" cy="74" r="19" fill="#FDE047" fill-opacity="0.18" stroke="#FEF08A" stroke-width="2.6"/>
      </svg>`,
    },
    'duo-fishtruck': {
      group: '2',
      badge: 'HA2 Escape',
      badgeColor: 'blue',
      label: 'Escaping in the Fish Truck!',
      desc: 'Marv & Harry poking their heads above crates of frozen fish & ice in the NYC seafood truck!',
      overlay: 'overlays/duo-fishtruck.svg',
      coach: 'Shiver, hold your nose & peek slyly above the frozen fish crates!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="86" cy="48" r="18" fill="#38BDF8" fill-opacity="0.22" stroke="#7DD3FC" stroke-width="2.6"/>
        <circle cx="154" cy="48" r="18" fill="#38BDF8" fill-opacity="0.22" stroke="#7DD3FC" stroke-width="2.6"/>
        <rect x="34" y="74" width="172" height="46" rx="8" fill="#0EA5E9" fill-opacity="0.18" stroke="#FDE047" stroke-width="2.4"/>
        <path d="M62 96 Q84 82 106 96 Q84 110 62 96 Z M134 96 Q156 82 178 96 Q156 110 134 96 Z" stroke="#BAE6FD" stroke-width="2.2"/>
      </svg>`,
    },
    'duo-dollhouse': {
      group: '2',
      badge: 'Toy Store',
      badgeColor: 'gold',
      label: 'Poking Out of the Dollhouse!',
      desc: 'Marv & Harry hilariously crammed inside Duncan’s Toy Chest dollhouse with their heads poking out!',
      overlay: 'overlays/duo-dollhouse.svg',
      coach: 'Lean in close & peek out of the tiny dollhouse with cheeky grins!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="92" cy="44" r="17" fill="#F472B6" fill-opacity="0.22" stroke="#F9A8D4" stroke-width="2.6"/>
        <circle cx="148" cy="44" r="17" fill="#F472B6" fill-opacity="0.22" stroke="#F9A8D4" stroke-width="2.6"/>
        <path d="M44 78 L120 46 L196 78" stroke="#FDE047" stroke-width="2.8"/>
        <rect x="56" y="78" width="128" height="44" rx="6" fill="#F472B6" fill-opacity="0.16" stroke="#F9A8D4" stroke-width="2.4"/>
      </svg>`,
    },

    // ── 3 People (Trio) ──
    'trio-bandits': {
      group: '3',
      badge: '3 People',
      badgeColor: 'red',
      label: 'Wet Bandits Holding the Kid',
      desc: 'Two sneaky burglars on the outside hoisting a shocked hands-on-cheeks guest in the middle.',
      overlay: 'overlays/trio-bandits.svg',
      coach: 'Two sneaky bandits on the sides, shocked hands-on-cheeks in the middle!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <path d="M40 46 C42 28 54 20 68 21 C82 22 92 30 93 46 Z" fill="#F59E0B" fill-opacity="0.35" stroke="#FDE047" stroke-width="2.5"/>
        <circle cx="66" cy="64" r="18" fill="#FDE047" fill-opacity="0.2" stroke="#FDE047" stroke-width="2.5"/>
        <path d="M148 42 C150 22 162 14 176 15 C190 16 200 26 201 42 Z" fill="#F59E0B" fill-opacity="0.35" stroke="#FDE047" stroke-width="2.5"/>
        <circle cx="174" cy="60" r="18" fill="#FDE047" fill-opacity="0.2" stroke="#FDE047" stroke-width="2.5"/>
        <circle cx="120" cy="76" r="19" fill="#EF4444" fill-opacity="0.28" stroke="#FCA5A5" stroke-width="3"/>
      </svg>`,
    },
    'trio-showdown': {
      group: '3',
      badge: '3 People',
      badgeColor: 'green',
      label: 'Kid vs. The Bandits',
      desc: 'Center hero crosses arms with a smug smirk while two soot-covered bandits recoil in panic behind!',
      overlay: 'overlays/trio-showdown.svg',
      coach: 'Center: cross arms & smirk! Outer two: act terrified behind them!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="62" cy="54" r="16" fill="#F59E0B" fill-opacity="0.18" stroke="#FDE047" stroke-width="2.3"/>
        <circle cx="178" cy="54" r="16" fill="#F59E0B" fill-opacity="0.18" stroke="#FDE047" stroke-width="2.3"/>
        <circle cx="120" cy="68" r="21" fill="#22C55E" fill-opacity="0.26" stroke="#86EFAC" stroke-width="3"/>
      </svg>`,
    },
    'trio-flight': {
      group: '3',
      badge: '3 People',
      badgeColor: 'blue',
      label: 'Missed the Flight!',
      desc: 'Frantic 90s holiday panic — all three sprinting with flying boarding passes & popping suitcases!',
      overlay: 'overlays/trio-flight.svg',
      coach: 'Lean forward in panic — point at your wrist and gasp like you missed the plane!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="64" cy="64" r="17" fill="#38BDF8" fill-opacity="0.2" stroke="#7DD3FC" stroke-width="2.5"/>
        <circle cx="120" cy="54" r="18" fill="#FDE047" fill-opacity="0.2" stroke="#FEF08A" stroke-width="2.5"/>
        <circle cx="176" cy="64" r="17" fill="#38BDF8" fill-opacity="0.2" stroke="#7DD3FC" stroke-width="2.5"/>
      </svg>`,
    },
    'trio-sled': {
      group: '3',
      badge: '3 People',
      badgeColor: 'gold',
      label: 'Sledding Down the Stairs!',
      desc: 'All three crammed on a wooden toboggan zooming straight out the front door with snow flying!',
      overlay: 'overlays/trio-sled.svg',
      coach: 'Crowd in tight, throw your hands up & scream like you’re on a rollercoaster!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="76" cy="60" r="16" fill="#38BDF8" fill-opacity="0.2" stroke="#7DD3FC" stroke-width="2.4"/>
        <circle cx="120" cy="50" r="18" fill="#FDE047" fill-opacity="0.22" stroke="#FEF08A" stroke-width="2.6"/>
        <circle cx="164" cy="60" r="16" fill="#38BDF8" fill-opacity="0.2" stroke="#7DD3FC" stroke-width="2.4"/>
        <path d="M40 110 Q120 128 200 110" stroke="#FDE047" stroke-width="4" stroke-linecap="round"/>
      </svg>`,
    },
    'trio-roomservice': {
      group: '3',
      badge: 'HA2 Classic',
      badgeColor: 'red',
      label: '$967 Room Service Bill!',
      desc: 'Center guest horrified by the giant hotel receipt while the other two smugly eat sundaes & pizza!',
      overlay: 'overlays/trio-roomservice.svg',
      coach: 'Center: jaw on the floor! Sides: smug ice cream & bathrobe grins!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="64" cy="62" r="16" fill="#22C55E" fill-opacity="0.2" stroke="#86EFAC" stroke-width="2.4"/>
        <circle cx="120" cy="52" r="18" fill="#EF4444" fill-opacity="0.22" stroke="#FCA5A5" stroke-width="2.6"/>
        <circle cx="176" cy="62" r="16" fill="#22C55E" fill-opacity="0.2" stroke="#86EFAC" stroke-width="2.4"/>
        <rect x="104" y="84" width="32" height="40" rx="4" fill="#FEF08A" fill-opacity="0.22" stroke="#FDE047" stroke-width="2"/>
        <text x="120" y="109" text-anchor="middle" fill="#FEF08A" font-size="10" font-weight="900">$967</text>
      </svg>`,
    },
    'trio-polka': {
      group: '3',
      badge: 'Gus Polinski',
      badgeColor: 'gold',
      label: 'Polka Kings of the Midwest',
      desc: 'John Candy’s legendary traveling polka band — winter parkas, accordions & brass horns ("Big in Sheboygan!").',
      overlay: 'overlays/trio-flight.svg',
      coach: 'Squeeze in close & play imaginary accordion, trumpet & clarinet with big grins!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="66" cy="58" r="17" fill="#F59E0B" fill-opacity="0.22" stroke="#FDE047" stroke-width="2.4"/>
        <circle cx="120" cy="52" r="19" fill="#F59E0B" fill-opacity="0.26" stroke="#FEF08A" stroke-width="2.6"/>
        <circle cx="174" cy="58" r="17" fill="#F59E0B" fill-opacity="0.22" stroke="#FDE047" stroke-width="2.4"/>
        <rect x="96" y="88" width="48" height="28" rx="5" fill="#EF4444" fill-opacity="0.28" stroke="#FCA5A5" stroke-width="2.2"/>
      </svg>`,
    },

    // ── Group (4+) ──
    'group-plaza': {
      group: 'group',
      badge: 'HA2 10/10',
      badgeColor: 'red',
      label: 'Plaza Hotel Staff Surrender!',
      desc: 'Fancy hotel concierges & bellmen dropping to their knees with hands up while the gangster movie plays!',
      overlay: 'overlays/group-plaza.svg',
      coach: 'Crouch low, throw both hands in the air & give us terrified surrender faces!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="58" cy="64" r="15" stroke="#FDE047" stroke-width="2.4" fill="#EF4444" fill-opacity="0.2"/>
        <circle cx="120" cy="58" r="17" stroke="#FEF08A" stroke-width="2.6" fill="#EF4444" fill-opacity="0.25"/>
        <circle cx="182" cy="64" r="15" stroke="#FDE047" stroke-width="2.4" fill="#EF4444" fill-opacity="0.2"/>
        <path d="M36 44 V72 M80 44 V72 M160 44 V72 M204 44 V72" stroke="#FEF08A" stroke-width="2.8" stroke-linecap="round"/>
      </svg>`,
    },
    'group-mannequin': {
      group: 'group',
      badge: 'HA1 Classic',
      badgeColor: 'blue',
      label: 'Dancing Mannequin Party!',
      desc: 'Strike stiff, goofy frozen party poses alongside the Michael Jordan cutout on a toy train track!',
      overlay: 'overlays/group-family.svg',
      coach: 'Freeze in hilarious stiff, awkward mannequin dance poses!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="56" cy="58" r="15" stroke="#7DD3FC" stroke-width="2.4" fill="#38BDF8" fill-opacity="0.18"/>
        <circle cx="120" cy="48" r="18" stroke="#FDE047" stroke-width="2.6" fill="#F59E0B" fill-opacity="0.2"/>
        <circle cx="184" cy="58" r="15" stroke="#7DD3FC" stroke-width="2.4" fill="#38BDF8" fill-opacity="0.18"/>
        <path d="M34 114 H206" stroke="#FDE047" stroke-width="3" stroke-dasharray="8 6"/>
      </svg>`,
    },
    'group-filthy': {
      group: 'group',
      badge: 'Noir Comedy',
      badgeColor: 'red',
      label: 'Keep the Change, Ya Filthy Animals',
      desc: '1990s noir gangster-comedy cast — fedoras, holiday sweaters, Little Nero’s pizza & tough-guy smirks!',
      overlay: 'overlays/group-filthy.svg',
      coach: 'Give us your best 1990s gangster smirks, raised eyebrows & finger guns!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <path d="M52 46 H108 M62 46 L68 30 H92 L98 46" stroke="#FDE047" stroke-width="2.5"/>
        <path d="M132 46 H188 M142 46 L148 30 H172 L178 46" stroke="#FDE047" stroke-width="2.5"/>
        <circle cx="80" cy="66" r="16" fill="#EF4444" fill-opacity="0.18" stroke="#FCA5A5" stroke-width="2.4"/>
        <circle cx="160" cy="66" r="16" fill="#EF4444" fill-opacity="0.18" stroke="#FCA5A5" stroke-width="2.4"/>
        <circle cx="120" cy="76" r="18" fill="#FDE047" fill-opacity="0.2" stroke="#FEF08A" stroke-width="2.6"/>
      </svg>`,
    },
    'group-family': {
      group: 'group',
      badge: '4+ Group',
      badgeColor: 'green',
      label: 'Family Shot with Buzz & Siblings',
      desc: 'Chaotic holiday portrait — front person crosses arms with a smug scowl while everyone pulls funny faces.',
      overlay: 'overlays/group-family.svg',
      coach: 'Front person cross arms & scowl — everyone else crowd in with funny faces!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="48" cy="62" r="14" stroke="#FDE047" stroke-width="2.2" fill="#FDE047" fill-opacity="0.14"/>
        <circle cx="84" cy="46" r="15" stroke="#FDE047" stroke-width="2.2" fill="#FDE047" fill-opacity="0.14"/>
        <circle cx="156" cy="46" r="15" stroke="#FDE047" stroke-width="2.2" fill="#FDE047" fill-opacity="0.14"/>
        <circle cx="192" cy="62" r="14" stroke="#FDE047" stroke-width="2.2" fill="#FDE047" fill-opacity="0.14"/>
        <circle cx="120" cy="68" r="20" fill="#22C55E" fill-opacity="0.24" stroke="#86EFAC" stroke-width="3"/>
      </svg>`,
    },
    'group-housewarming': {
      group: 'group',
      badge: '4+ Group',
      badgeColor: 'gold',
      label: 'Full House Party Finale',
      desc: 'Epic Matt’s 55th & Housewarming cast poster — everyone cheering with raised cups, sparklers & confetti!',
      overlay: 'overlays/group-family.svg',
      coach: 'Crowd in tight, raise your hands & give a huge birthday housewarming cheer!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <circle cx="52" cy="64" r="14" stroke="#FDE047" stroke-width="2.4" fill="#F59E0B" fill-opacity="0.2"/>
        <circle cx="94" cy="52" r="15" stroke="#FCA5A5" stroke-width="2.4" fill="#EF4444" fill-opacity="0.2"/>
        <circle cx="146" cy="52" r="15" stroke="#86EFAC" stroke-width="2.4" fill="#22C55E" fill-opacity="0.2"/>
        <circle cx="188" cy="64" r="14" stroke="#7DD3FC" stroke-width="2.4" fill="#38BDF8" fill-opacity="0.2"/>
      </svg>`,
    },
    'group-polka-van': {
      group: 'group',
      badge: 'Budget Van',
      badgeColor: 'gold',
      label: 'Inside the Budget Polka Van!',
      desc: 'Crammed inside Gus Polinski’s Budget moving van with accordions, brass horns & winter parkas!',
      overlay: 'overlays/group-polka-van.svg',
      coach: 'Squeeze into the van & play air accordion, trumpet or clarinet with huge grins!',
      art: `<svg viewBox="0 0 240 135" fill="none">
        <rect x="24" y="18" width="192" height="100" rx="12" fill="#F59E0B" fill-opacity="0.1" stroke="#FDE047" stroke-width="2.4"/>
        <circle cx="64" cy="62" r="15" stroke="#FEF08A" stroke-width="2.2" fill="#F59E0B" fill-opacity="0.22"/>
        <circle cx="120" cy="54" r="17" stroke="#FDE047" stroke-width="2.4" fill="#EF4444" fill-opacity="0.22"/>
        <circle cx="176" cy="62" r="15" stroke="#FEF08A" stroke-width="2.2" fill="#F59E0B" fill-opacity="0.22"/>
        <text x="120" y="106" text-anchor="middle" fill="#FEF08A" font-size="11" font-weight="900" font-family="system-ui">BUDGET VAN</text>
      </svg>`,
    },
  };

  const LOADING_MESSAGES = [
    'Hiding Buzz’s tarantula…',
    'Dodging four falling bricks…',
    'Practising Tim Curry’s sinister grin…',
    'Telling Fuller to go easy on the Pepsi…',
    'Ordering $967 of Plaza Hotel room service…',
    'Tipping Cedric with a stick of chewing gum…',
    'Spooling up the Talkboy cassette…',
    'Checking if Uncle Frank paid for the pizza…',
    'Polishing the Michael Jordan cutout…',
    'Printing your movie poster…',
  ];

  /* ========================================================================
     DOM References
     ======================================================================== */
  const dom = {
    kiosk: document.getElementById('kiosk'),
    webcam: document.getElementById('webcam'),
    snowCanvas: document.getElementById('snowCanvas'),
    captureFlash: document.getElementById('captureFlash'),
    captureCanvas: document.getElementById('captureCanvas'),

    screens: {
      SCREEN_1: document.getElementById('SCREEN_1'),
      SCREEN_2: document.getElementById('SCREEN_2'),
      SCREEN_3: document.getElementById('SCREEN_3'),
      SCREEN_4: document.getElementById('SCREEN_4'),
      SCREEN_5: document.getElementById('SCREEN_5'),
      SCREEN_6: document.getElementById('SCREEN_6'),
      SCREEN_ERROR: document.getElementById('SCREEN_ERROR'),
    },

    startBtn: document.getElementById('startBtn'),
    cameraStatus: document.getElementById('cameraStatus'),
    cameraStatusText: document.getElementById('cameraStatusText'),
    retryCameraBtn: document.getElementById('retryCameraBtn'),

    instructionsProgress: document.getElementById('instructionsProgress'),
    instructionsTimer: document.getElementById('instructionsTimer'),

    groupTabs: Array.from(document.querySelectorAll('.group-tab')),
    bgChips: Array.from(document.querySelectorAll('.bg-chip')),
    poseCardsGrid: document.getElementById('poseCardsGrid'),
    backToStartBtn: document.getElementById('backToStartBtn'),
    luckyBtn: document.getElementById('luckyBtn'),

    poseOverlay: document.getElementById('poseOverlay'),
    captureModeLabel: document.getElementById('captureModeLabel'),
    captureCoachText: document.getElementById('captureCoachText'),
    countdownNumber: document.getElementById('countdownNumber'),
    countdownSub: document.getElementById('countdownSub'),
    cancelCaptureBtn: document.getElementById('cancelCaptureBtn'),

    loadingPreviewImg: document.getElementById('loadingPreviewImg'),
    loadingMessage: document.getElementById('loadingMessage'),

    finalPosterImg: document.getElementById('finalPosterImg'),
    qrcode: document.getElementById('qrcode'),
    retakeSameBtn: document.getElementById('retakeSameBtn'),
    doneBtn: document.getElementById('doneBtn'),
    resetSeconds: document.getElementById('resetSeconds'),
    resetProgress: document.getElementById('resetProgress'),

    errorMessage: document.getElementById('errorMessage'),
    errorRetryBtn: document.getElementById('errorRetryBtn'),
    errorSeconds: document.getElementById('errorSeconds'),
  };

  /* ========================================================================
     State & Active Timer Handles
     ======================================================================== */
  const state = {
    currentScreen: 'SCREEN_1',
    selectedGroup: '1',
    selectedBackground: 'random',
    selectedPose: 'solo-scream',
    webcamReady: false,
    mediaStream: null,
    isDemoFallback: new URLSearchParams(window.location.search).get('demo') === '1',

    // Cleanly tracked timers & abort controller so transitions never leak
    timers: new Set(),
    intervals: new Set(),
    rafIds: new Set(),
    activeAbortController: null,
    audioCtx: null,
  };

  function setManagedTimeout(fn, delay) {
    const id = window.setTimeout(() => {
      state.timers.delete(id);
      fn();
    }, delay);
    state.timers.add(id);
    return id;
  }

  function setManagedInterval(fn, interval) {
    const id = window.setInterval(fn, interval);
    state.intervals.add(id);
    return id;
  }

  function clearAllFlowTimers() {
    for (const id of state.timers) window.clearTimeout(id);
    state.timers.clear();

    for (const id of state.intervals) window.clearInterval(id);
    state.intervals.clear();

    for (const id of state.rafIds) window.cancelAnimationFrame(id);
    state.rafIds.clear();

    if (state.activeAbortController) {
      state.activeAbortController.abort();
      state.activeAbortController = null;
    }
  }

  /* ========================================================================
     Web Audio API Synthesizer (Zero External Audio Asset Dependencies)
     ======================================================================== */
  function ensureAudioContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!state.audioCtx) {
      state.audioCtx = new AudioCtx();
    }
    if (state.audioCtx.state === 'suspended') {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  }

  function playCountdownBeep(count) {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Rising festive pitch on the final countdown beat
    const freq = count === 1 ? 1046.5 : count === 2 ? 784 : 659.25;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.24);
  }

  function playShutterSound() {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Short crisp white-noise burst simulating a mechanical DSLR shutter click
    const bufferSize = Math.floor(ctx.sampleRate * 0.14);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.028));
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, now);
    filter.Q.setValueAtTime(1.2, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, now);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);

    // 2. Subtle high metallic snap
    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snapOsc.type = 'triangle';
    snapOsc.frequency.setValueAtTime(1400, now);
    snapOsc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
    snapGain.gain.setValueAtTime(0.18, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    snapOsc.connect(snapGain);
    snapGain.connect(ctx.destination);
    snapOsc.start(now);
    snapOsc.stop(now + 0.07);
  }

  function playRevealChime() {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const base = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = base + idx * 0.075;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  /* ========================================================================
     Webcam Initialization & Un-Mirrored Capture
     ======================================================================== */
  async function initWebcam() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      state.webcamReady = false;
      showCameraStatus('Camera API requires HTTPS or localhost.');
      return false;
    }

    try {
      if (state.mediaStream) {
        state.mediaStream.getTracks().forEach((t) => t.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      state.mediaStream = stream;
      dom.webcam.srcObject = stream;
      await dom.webcam.play();

      state.webcamReady = true;
      hideCameraStatus();
      return true;
    } catch (err) {
      state.webcamReady = false;
      const reason =
        err && err.name === 'NotAllowedError'
          ? 'Camera permission blocked — allow webcam access to start.'
          : 'No webcam detected — connect a camera and tap Retry.';
      showCameraStatus(reason);
      return false;
    }
  }

  function showCameraStatus(message) {
    if (state.isDemoFallback) {
      dom.cameraStatus.classList.add('is-hidden');
      return;
    }
    dom.cameraStatusText.textContent = message;
    dom.cameraStatus.classList.remove('is-hidden');
  }

  function hideCameraStatus() {
    dom.cameraStatus.classList.add('is-hidden');
  }

  /**
   * Draws the current live webcam frame onto a hidden canvas UN-MIRRORED
   * (normal orientation) scaled to max width 1280px and returns JPEG data URL.
   */
  function captureUnmirroredFrame() {
    const canvas = dom.captureCanvas;
    const ctx = canvas.getContext('2d');

    if (state.webcamReady && dom.webcam.videoWidth > 0 && dom.webcam.videoHeight > 0) {
      const srcW = dom.webcam.videoWidth;
      const srcH = dom.webcam.videoHeight;
      const scale = Math.min(1, CONFIG.MAX_CAPTURE_WIDTH / srcW);

      canvas.width = Math.round(srcW * scale);
      canvas.height = Math.round(srcH * scale);

      // Draw directly without scaleX(-1) so the captured photo is un-mirrored
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(dom.webcam, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      return canvas.toDataURL('image/jpeg', CONFIG.JPEG_QUALITY);
    }

    // Optional explicit ?demo=1 fallback for headless/no-webcam UI testing
    if (state.isDemoFallback) {
      canvas.width = 960;
      canvas.height = 720;
      const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
      grad.addColorStop(0, '#1e3a8a');
      grad.addColorStop(1, '#0f172a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText("DEMO SNAPSHOT — MATT'S 55TH", canvas.width / 2, canvas.height / 2);
      return canvas.toDataURL('image/jpeg', CONFIG.JPEG_QUALITY);
    }

    throw new Error('Webcam is not ready. Please check the camera connection and try again.');
  }

  /* ========================================================================
     Screen State Machine (SCREEN_1 through SCREEN_6 + SCREEN_ERROR)
     ======================================================================== */
  function showScreen(screenId) {
    state.currentScreen = screenId;
    dom.kiosk.dataset.screen = screenId;

    Object.entries(dom.screens).forEach(([id, el]) => {
      if (!el) return;
      el.classList.toggle('is-active', id === screenId);
    });

    resumeSnow();
  }

  function goToScreen1() {
    clearAllFlowTimers();
    showScreen('SCREEN_1');
  }

  function goToScreen2() {
    clearAllFlowTimers();
    ensureAudioContext();
    showScreen('SCREEN_2');

    const startTime = performance.now();
    const totalMs = CONFIG.INSTRUCTIONS_DURATION_MS;
    dom.instructionsProgress.style.transform = 'scaleX(1)';
    dom.instructionsTimer.textContent = String(Math.ceil(totalMs / 1000));

    function tick(now) {
      if (state.currentScreen !== 'SCREEN_2') return;
      const elapsed = now - startTime;
      const remaining = Math.max(0, totalMs - elapsed);
      const ratio = remaining / totalMs;
      dom.instructionsProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
      dom.instructionsTimer.textContent = String(Math.max(1, Math.ceil(remaining / 1000)));

      if (remaining > 0) {
        const rafId = window.requestAnimationFrame(tick);
        state.rafIds.add(rafId);
      }
    }

    const initialRaf = window.requestAnimationFrame(tick);
    state.rafIds.add(initialRaf);

    setManagedTimeout(() => {
      if (state.currentScreen === 'SCREEN_2') {
        goToScreen3();
      }
    }, totalMs);
  }

  function getPosesForGroup(groupKey) {
    return Object.entries(POSE_MODES)
      .filter(([, meta]) => meta.group === groupKey)
      .map(([id, meta]) => ({ id, ...meta }));
  }

  function renderPoseCards() {
    if (!dom.poseCardsGrid) return;
    const poses = getPosesForGroup(state.selectedGroup);
    dom.poseCardsGrid.classList.toggle('pose-cards--two', poses.length === 2);
    dom.poseCardsGrid.classList.toggle('pose-cards--three', poses.length === 3);
    dom.poseCardsGrid.classList.toggle('pose-cards--four', poses.length > 6);
    dom.poseCardsGrid.innerHTML = poses
      .map(
        (pose, idx) => `
        <button class="pose-card" type="button" data-pose="${pose.id}" data-key="${idx + 1}" role="listitem">
          <div class="pose-card__top">
            <span class="hotkey-badge">${idx + 1}</span>
            <span class="player-badge player-badge--${pose.badgeColor}">${pose.badge}</span>
          </div>
          <div class="pose-card__art" aria-hidden="true">${pose.art}</div>
          <h3 class="pose-card__title">${pose.label}</h3>
          <p class="pose-card__desc">${pose.desc}</p>
        </button>`
      )
      .join('');
  }

  function selectGroup(groupKey) {
    if (!GROUP_ORDER.includes(groupKey)) return;
    state.selectedGroup = groupKey;
    dom.groupTabs.forEach((tab) => {
      const active = tab.dataset.group === groupKey;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    renderPoseCards();
  }

  function selectBackground(bgKey) {
    if (!BACKGROUNDS[bgKey]) return;
    state.selectedBackground = bgKey;
    dom.bgChips.forEach((chip) => {
      const active = chip.dataset.bg === bgKey;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-checked', String(active));
    });
  }

  function goToScreen3() {
    clearAllFlowTimers();
    renderPoseCards();
    showScreen('SCREEN_3');
  }

  function goToScreen4(poseMode) {
    if (!POSE_MODES[poseMode]) return;

    clearAllFlowTimers();
    ensureAudioContext();
    state.selectedPose = poseMode;

    const meta = POSE_MODES[poseMode];
    const bgLabel = BACKGROUNDS[state.selectedBackground] || 'Surprise Scene';
    dom.poseOverlay.src = meta.overlay;
    dom.captureModeLabel.textContent = `${meta.label} • ${bgLabel}`;
    dom.captureCoachText.textContent = meta.coach;

    showScreen('SCREEN_4');

    let remaining = CONFIG.COUNTDOWN_START;

    const renderTick = (num) => {
      dom.countdownNumber.textContent = String(num);
      // Retrigger pop animation
      dom.countdownNumber.style.animation = 'none';
      void dom.countdownNumber.offsetWidth;
      dom.countdownNumber.style.animation = '';

      dom.countdownSub.textContent =
        num >= 4 ? 'STRIKE YOUR POSE!' : num >= 2 ? 'HOLD IT RIGHT THERE!' : 'FREEZE! 📸';

      playCountdownBeep(num);
    };

    renderTick(remaining);

    setManagedInterval(() => {
      if (state.currentScreen !== 'SCREEN_4') return;
      remaining -= 1;

      if (remaining >= 1) {
        renderTick(remaining);
      } else {
        clearAllFlowTimers();
        triggerFlashAndCapture();
      }
    }, 1000);
  }

  function triggerFlashAndCapture() {
    playShutterSound();

    // Trigger white camera flash overlay
    dom.captureFlash.classList.remove('is-flashing');
    void dom.captureFlash.offsetWidth;
    dom.captureFlash.classList.add('is-flashing');

    let imageBase64;
    try {
      imageBase64 = captureUnmirroredFrame();
    } catch (err) {
      goToErrorScreen(err.message || 'Could not capture photo from webcam.');
      return;
    }

    // Brief beat so the flash registers before entering Screen 5
    setManagedTimeout(() => {
      goToScreen5(imageBase64, state.selectedPose);
    }, 240);
  }

  async function goToScreen5(imageBase64, poseMode) {
    clearAllFlowTimers();
    dom.loadingPreviewImg.src = imageBase64;

    let msgIndex = 0;
    dom.loadingMessage.textContent = LOADING_MESSAGES[msgIndex];
    showScreen('SCREEN_5');

    setManagedInterval(() => {
      msgIndex = (msgIndex + 1) % LOADING_MESSAGES.length;
      dom.loadingMessage.textContent = LOADING_MESSAGES[msgIndex];
    }, 2600);

    const controller = new AbortController();
    state.activeAbortController = controller;

    const timeoutId = setManagedTimeout(() => {
      controller.abort();
    }, CONFIG.REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(CONFIG.API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64,
          poseMode,
          backgroundMode: state.selectedBackground,
        }),
        signal: controller.signal,
      });

      window.clearTimeout(timeoutId);
      state.timers.delete(timeoutId);

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok || !payload || !payload.success) {
        const serverMsg =
          (payload && payload.error) ||
          `Studio server returned status ${response.status}.`;
        throw new Error(serverMsg);
      }

      if (state.currentScreen !== 'SCREEN_5') {
        return; // Guest cancelled via Escape while request was in flight
      }

      goToScreen6(payload);
    } catch (err) {
      if (state.currentScreen !== 'SCREEN_5') {
        return; // User intentionally cancelled
      }

      const friendly =
        err && err.name === 'AbortError'
          ? 'The movie studio took a little too long! Let’s try another quick pose.'
          : (err && err.message) || 'Could not reach the poster studio. Please try again!';

      goToErrorScreen(friendly);
    }
  }

  function renderQrCode(targetUrl) {
    dom.qrcode.innerHTML = '';

    if (typeof window.QRCode === 'function' && targetUrl) {
      new window.QRCode(dom.qrcode, {
        text: targetUrl,
        width: 240,
        height: 240,
        colorDark: '#0f172a',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel ? window.QRCode.CorrectLevel.M : 0,
      });
    } else {
      dom.qrcode.textContent = targetUrl || 'QR unavailable';
    }
  }

  function goToScreen6(result) {
    clearAllFlowTimers();

    const posterSrc = result.imageBase64 || result.posterUrl || '';
    const qrTarget = result.sharePath
      ? new URL(result.sharePath, window.location.origin).href
      : result.downloadUrl || result.posterUrl || '';

    dom.finalPosterImg.src = posterSrc;
    renderQrCode(qrTarget);

    showScreen('SCREEN_6');
    playRevealChime();

    const totalMs = CONFIG.AUTO_RESET_SECONDS * 1000;
    const startTime = performance.now();

    dom.resetSeconds.textContent = String(CONFIG.AUTO_RESET_SECONDS);
    dom.resetProgress.style.transform = 'scaleX(1)';

    function tick(now) {
      if (state.currentScreen !== 'SCREEN_6') return;
      const elapsed = now - startTime;
      const remaining = Math.max(0, totalMs - elapsed);
      const ratio = remaining / totalMs;
      dom.resetProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
      dom.resetSeconds.textContent = String(Math.ceil(remaining / 1000));

      if (remaining > 0) {
        const rafId = window.requestAnimationFrame(tick);
        state.rafIds.add(rafId);
      }
    }

    const rafId = window.requestAnimationFrame(tick);
    state.rafIds.add(rafId);

    setManagedTimeout(() => {
      if (state.currentScreen === 'SCREEN_6') {
        goToScreen1();
      }
    }, totalMs);
  }

  function goToErrorScreen(message) {
    clearAllFlowTimers();
    dom.errorMessage.textContent =
      message || 'Something went sideways in the editing room. Let’s try again!';

    let remaining = CONFIG.ERROR_RESET_SECONDS;
    dom.errorSeconds.textContent = String(remaining);
    showScreen('SCREEN_ERROR');

    setManagedInterval(() => {
      if (state.currentScreen !== 'SCREEN_ERROR') return;
      remaining -= 1;
      dom.errorSeconds.textContent = String(Math.max(0, remaining));
      if (remaining <= 0) {
        goToScreen1();
      }
    }, 1000);
  }

  /* ========================================================================
     Ambient Falling Snow Particle Loop
     ======================================================================== */
  function startSnowAnimation() {
    const canvas = dom.snowCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const flakeCount = 72;
    const flakes = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 3.2,
      speedY: 0.45 + Math.random() * 1.15,
      drift: (Math.random() - 0.5) * 0.5,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.3 + Math.random() * 0.55,
    }));

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    let running = false;

    function shouldPause() {
      return document.hidden || state.currentScreen === 'SCREEN_4';
    }

    function drawSnow() {
      if (shouldPause()) {
        ctx.clearRect(0, 0, width, height);
        running = false;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.y += f.speedY;
        f.phase += 0.015;
        f.x += f.drift + Math.sin(f.phase) * 0.35;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x < -8) f.x = width + 8;
        if (f.x > width + 8) f.x = -8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 253, 245, ${f.alpha})`;
        ctx.fill();
      }

      window.requestAnimationFrame(drawSnow);
    }

    // Restart the loop whenever it was paused and conditions allow it again.
    resumeSnow = () => {
      if (running || shouldPause()) return;
      running = true;
      window.requestAnimationFrame(drawSnow);
    };

    document.addEventListener('visibilitychange', resumeSnow);
    resumeSnow();
  }

  let resumeSnow = () => {};

  /* ========================================================================
     Click / Touch & Keyboard Controls
     ======================================================================== */
  function bindEvents() {
    // Screen 1: Tap anywhere on Ready Screen (or CTA button) to start
    dom.screens.SCREEN_1.addEventListener('click', (e) => {
      if (e.target.closest('#retryCameraBtn')) return;
      goToScreen2();
    });

    dom.retryCameraBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      initWebcam();
    });

    // Screen 2: Tap anywhere to skip instructions
    dom.screens.SCREEN_2.addEventListener('click', () => {
      if (state.currentScreen === 'SCREEN_2') {
        goToScreen3();
      }
    });

    // Screen 3: Group-size tabs
    dom.groupTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        if (state.currentScreen !== 'SCREEN_3') return;
        selectGroup(tab.dataset.group);
      });
    });

    // Screen 3: Background scene chips
    dom.bgChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        if (state.currentScreen !== 'SCREEN_3') return;
        selectBackground(chip.dataset.bg);
      });
    });

    // Screen 3: Dynamic Pose Mode cards (event delegation)
    if (dom.poseCardsGrid) {
      dom.poseCardsGrid.addEventListener('click', (e) => {
        if (state.currentScreen !== 'SCREEN_3') return;
        const card = e.target.closest('.pose-card');
        if (!card) return;
        goToScreen4(card.dataset.pose);
      });
    }

    dom.backToStartBtn.addEventListener('click', () => {
      goToScreen1();
    });

    if (dom.luckyBtn) {
      dom.luckyBtn.addEventListener('click', () => {
        if (state.currentScreen !== 'SCREEN_3') return;
        const poses = getPosesForGroup(state.selectedGroup);
        if (!poses.length) return;
        const randomPose = poses[Math.floor(Math.random() * poses.length)];
        selectBackground('random');
        goToScreen4(randomPose.id);
      });
    }

    // Screen 4: Cancel capture
    dom.cancelCaptureBtn.addEventListener('click', () => {
      goToScreen3();
    });

    // Screen 6: Retake Same Pose or Done
    if (dom.retakeSameBtn) {
      dom.retakeSameBtn.addEventListener('click', () => {
        goToScreen4(state.selectedPose);
      });
    }

    dom.doneBtn.addEventListener('click', () => {
      goToScreen1();
    });

    // Error Screen: Immediate Retry
    dom.errorRetryBtn.addEventListener('click', () => {
      goToScreen1();
    });

    // Global Keyboard Shortcuts (Enter, 1-4, Left/Right Arrows, R, Escape)
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      const key = e.key;

      if (key === 'Escape') {
        e.preventDefault();
        goToScreen1();
        return;
      }

      switch (state.currentScreen) {
        case 'SCREEN_1':
          if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            goToScreen2();
          }
          break;

        case 'SCREEN_2':
          if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            goToScreen3();
          }
          break;

        case 'SCREEN_3': {
          if (key === 'ArrowRight' || key === 'ArrowLeft') {
            e.preventDefault();
            const idx = GROUP_ORDER.indexOf(state.selectedGroup);
            const nextIdx =
              key === 'ArrowRight'
                ? (idx + 1) % GROUP_ORDER.length
                : (idx - 1 + GROUP_ORDER.length) % GROUP_ORDER.length;
            selectGroup(GROUP_ORDER[nextIdx]);
          } else if (key >= '1' && key <= '8') {
            const poses = getPosesForGroup(state.selectedGroup);
            const chosen = poses[Number(key) - 1];
            if (chosen) {
              e.preventDefault();
              goToScreen4(chosen.id);
            }
          }
          break;
        }

        case 'SCREEN_6':
          if (key === 'r' || key === 'R') {
            e.preventDefault();
            goToScreen4(state.selectedPose);
          } else if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            goToScreen1();
          }
          break;

        case 'SCREEN_ERROR':
          if (key === 'Enter' || key === ' ') {
            e.preventDefault();
            goToScreen1();
          }
          break;

        default:
          break;
      }
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  function init() {
    renderPoseCards();
    bindEvents();
    startSnowAnimation();
    initWebcam();
    showScreen('SCREEN_1');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
