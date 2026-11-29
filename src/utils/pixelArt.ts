/**
 * pixelArt.ts
 * Dedicated 16-bit retro pixel-art character rendering engine.
 * Replaces stickman figures with detailed, expressive pixel art for all school events,
 * sports periods, pranks, and campus encounters.
 */

export interface PixelCharacterOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  type: 'ren' | 'takeshi' | 'maya' | 'brenda' | 'guard' | 'teacher' | 'soccer_blue' | 'soccer_red';
  action?: 'idle' | 'run' | 'jump' | 'slide' | 'tackle' | 'crouch';
  animTick?: number;
  dir?: 'left' | 'right';
  label?: string;
  badge?: string;
  hasPopsicle?: boolean;
  hasGum?: boolean;
}

export const drawPixelCharacter = ({
  ctx,
  x,
  y,
  type,
  action = 'idle',
  animTick = 0,
  dir = 'right',
  label,
  badge,
  hasPopsicle,
  hasGum,
}: PixelCharacterOptions) => {
  ctx.save();

  // If facing left, flip horizontally around the center
  const flip = dir === 'left';
  if (flip) {
    ctx.translate(x * 2, 0);
    ctx.scale(-1, 1);
  }

  // Shadow under character
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  if (action === 'slide') {
    ctx.ellipse(x + 12, y + 44, 18, 5, 0, 0, Math.PI * 2);
  } else if (action === 'jump') {
    ctx.ellipse(x + 10, y + 54, 8, 3, 0, 0, Math.PI * 2); // smaller shadow when airborne
  } else {
    ctx.ellipse(x + 10, y + 42, 12, 4, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  const isRunning = action === 'run';
  const isJumping = action === 'jump';
  const isSliding = action === 'slide';
  const legCycle = isRunning ? Math.sin(animTick * 0.25) * 6 : 0;
  const armCycle = isRunning ? Math.cos(animTick * 0.25) * 5 : 0;

  // Render character by type
  if (type === 'ren' || type === 'soccer_blue') {
    drawRenSprite(ctx, x, y, action, legCycle, armCycle, type === 'soccer_blue');
  } else if (type === 'takeshi' || type === 'soccer_red') {
    drawTakeshiSprite(ctx, x, y, action, legCycle, armCycle, type === 'soccer_red');
  } else if (type === 'maya') {
    drawMayaSprite(ctx, x, y, action, legCycle, hasPopsicle);
  } else if (type === 'brenda') {
    drawBrendaSprite(ctx, x, y, action, legCycle, hasGum);
  } else if (type === 'guard') {
    drawGuardSprite(ctx, x, y, action, legCycle);
  } else if (type === 'teacher') {
    drawTeacherSprite(ctx, x, y, action);
  }

  ctx.restore();

  // Labels and badges are drawn after restore so text is not reversed
  if (label) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 10, y - 8);
  }

  if (badge) {
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(badge, x + 10, y - 18);
  }
};

/**
 * Ren - Shadow Tactician Hero
 */
function drawRenSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  action: string,
  legCycle: number,
  armCycle: number,
  isSoccer: boolean
) {
  const isSliding = action === 'slide';
  const isJumping = action === 'jump';

  if (isSliding) {
    // Sliding pose: low to ground, legs forward, dust clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.fillRect(x - 12, y + 36, 10, 4);
    ctx.fillRect(x - 22, y + 38, 8, 3);

    // Torso angled
    ctx.fillStyle = isSoccer ? '#2563eb' : '#1e3a8a';
    ctx.fillRect(x - 2, y + 26, 18, 10);
    // Legs outstretched forward
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 14, y + 32, 14, 6);
    // Red sneaker
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 26, y + 30, 8, 8);
    // Head lowered
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x - 10, y + 16, 14, 12);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(x - 4, y + 20, 8, 8);
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(x - 2, y + 22, 2, 2);
    return;
  }

  const yOffset = isJumping ? -14 : 0;

  // Hair - Spiky Anime Black/Navy
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 2, y + yOffset, 16, 12);
  ctx.fillRect(x + 14, y + 2 + yOffset, 5, 5); // back spike
  ctx.fillRect(x, y + 4 + yOffset, 4, 6); // front bangs

  // Face
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x + 3, y + 8 + yOffset, 13, 10);

  // Eyes - Determined blue
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(x + 10, y + 11 + yOffset, 3, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 11, y + 11 + yOffset, 1, 1);

  // Smirk
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(x + 11, y + 16 + yOffset, 3, 1);

  // Clothes
  if (isSoccer) {
    // Blue Soccer Jersey #7
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(x + 1, y + 18 + yOffset, 16, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 7, y + 21 + yOffset, 4, 7); // #7
    // Soccer shorts
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 2, y + 31 + yOffset, 14, 6);
  } else {
    // Navy School Blazer & Red Tie
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(x + 1, y + 18 + yOffset, 16, 14);
    // White shirt collar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 6, y + 18 + yOffset, 6, 4);
    // Red necktie
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(x + 8, y + 20 + yOffset, 3, 8);
    // Grey school trousers
    ctx.fillStyle = '#334155';
    ctx.fillRect(x + 2, y + 31 + yOffset, 14, 6);
  }

  // Arms
  ctx.fillStyle = isSoccer ? '#2563eb' : '#1e3a8a';
  ctx.fillRect(x - 2, y + 19 + yOffset - armCycle, 4, 10);
  ctx.fillRect(x + 16, y + 19 + yOffset + armCycle, 4, 10);
  ctx.fillStyle = '#fed7aa'; // hands
  ctx.fillRect(x - 2, y + 28 + yOffset - armCycle, 3, 3);
  ctx.fillRect(x + 17, y + 28 + yOffset + armCycle, 3, 3);

  // Legs & Boots
  if (isJumping) {
    // Vault / Jump legs tucked
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 2, y + 36 + yOffset, 6, 6);
    ctx.fillRect(x + 10, y + 34 + yOffset, 7, 5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 2, y + 41 + yOffset, 6, 4);
    ctx.fillRect(x + 11, y + 38 + yOffset, 7, 4);
  } else {
    // Running/Walking legs
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x + 3, y + 36, 4, 6 - legCycle * 0.4);
    ctx.fillRect(x + 11, y + 36, 4, 6 + legCycle * 0.4);
    // Sneakers
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 2, y + 41 - legCycle * 0.4, 6, 4);
    ctx.fillRect(x + 10, y + 41 + legCycle * 0.4, 6, 4);
  }
}

/**
 * Takeshi - School Delinquent / Rival Captain
 */
function drawTakeshiSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  action: string,
  legCycle: number,
  armCycle: number,
  isSoccer: boolean
) {
  // Hair - Fiery Spiky Delinquent Auburn
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(x + 2, y, 16, 12);
  ctx.fillRect(x + 1, y - 2, 4, 4); // top spike
  ctx.fillRect(x + 8, y - 3, 5, 4); // mid spike
  ctx.fillRect(x + 15, y - 2, 4, 4); // rear spike

  // Face - Scowling
  ctx.fillStyle = '#fbcfe8'; // slightly tanned/flush
  ctx.fillRect(x + 3, y + 8, 14, 10);

  // Angled angry brows & eyes
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(x + 8, y + 9, 7, 2);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 10, y + 11, 3, 3);

  // Grunt mouth
  ctx.fillStyle = '#450a0a';
  ctx.fillRect(x + 9, y + 16, 5, 1);

  // Clothes
  if (isSoccer) {
    // Red Soccer Jersey #10
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 1, y + 18, 17, 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 7, y + 21, 5, 7); // #10
    // Black soccer shorts
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 2, y + 31, 15, 6);
  } else {
    // Red Delinquent Bomber Jacket
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(x + 1, y + 18, 17, 14);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x + 7, y + 18, 4, 13); // Black t-shirt underneath
    // Dark denim pants
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(x + 2, y + 31, 15, 6);
  }

  // Arms
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(x - 2, y + 19 - armCycle, 4, 11);
  ctx.fillRect(x + 17, y + 19 + armCycle, 4, 11);
  ctx.fillStyle = '#fbcfe8';
  ctx.fillRect(x - 2, y + 29 - armCycle, 3, 3);
  ctx.fillRect(x + 18, y + 29 + armCycle, 3, 3);

  // Legs & Heavy Boots
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 3, y + 36, 4, 6 - legCycle * 0.4);
  ctx.fillRect(x + 12, y + 36, 4, 6 + legCycle * 0.4);
  // Gold-accented boots
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(x + 2, y + 41 - legCycle * 0.4, 6, 4);
  ctx.fillRect(x + 11, y + 41 + legCycle * 0.4, 6, 4);
}

/**
 * Maya - Cute Tuition Crush with Twintails
 */
function drawMayaSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  action: string,
  legCycle: number,
  hasPopsicle?: boolean
) {
  // Hair - Brown with cute twintails
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x + 3, y + 1, 14, 12);
  // Twin pigtails with pink ribbons
  ctx.fillRect(x - 3, y + 8, 5, 14);
  ctx.fillRect(x + 18, y + 8, 5, 14);
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(x - 2, y + 6, 3, 3);
  ctx.fillRect(x + 17, y + 6, 3, 3);

  // Face
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(x + 4, y + 8, 12, 10);

  // Warm gentle eyes
  ctx.fillStyle = '#047857';
  ctx.fillRect(x + 10, y + 11, 3, 3);
  // Blushing cheeks
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(x + 6, y + 14, 2, 2);
  ctx.fillRect(x + 12, y + 14, 2, 2);

  // Pink Cardigan
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(x + 2, y + 18, 16, 13);
  // White blouse ribbon
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 7, y + 18, 4, 4);

  // Pleated Navy Skirt
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(x + 3, y + 30, 14, 7);

  // Legs with white knee socks & brown school loafers
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 4, y + 36, 4, 5);
  ctx.fillRect(x + 11, y + 36, 4, 5);
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x + 3, y + 41, 5, 3);
  ctx.fillRect(x + 10, y + 41, 5, 3);

  // Strawberry Popsicle
  if (hasPopsicle) {
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(x + 17, y + 18, 5, 9);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(x + 19, y + 27, 2, 5); // stick
  }
}

/**
 * Brenda - Tattletale Girl
 */
function drawBrendaSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  action: string,
  legCycle: number,
  hasGum?: boolean
) {
  // Golden blonde hair in twin high buns
  ctx.fillStyle = '#eab308';
  ctx.fillRect(x + 3, y + 1, 14, 12);
  ctx.fillRect(x - 2, y - 1, 6, 6);
  ctx.fillRect(x + 16, y - 1, 6, 6);
  // Yellow ribbon bows
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(x, y + 3, 3, 3);
  ctx.fillRect(x + 17, y + 3, 3, 3);

  // Face - Snobbish tilted nose
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(x + 4, y + 8, 12, 10);
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(x + 10, y + 11, 3, 3);

  // Purple school vest
  ctx.fillStyle = '#7e22ce';
  ctx.fillRect(x + 2, y + 18, 16, 13);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 7, y + 18, 4, 3);

  // Skirt
  ctx.fillStyle = '#581c87';
  ctx.fillRect(x + 3, y + 30, 14, 7);

  // Legs & patent leather shoes
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 4, y + 36, 4, 5);
  ctx.fillRect(x + 11, y + 36, 4, 5);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 3, y + 41, 5, 3);
  ctx.fillRect(x + 10, y + 41, 5, 3);

  // Pink Sticky Bubblegum stuck in hair!
  if (hasGum) {
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(x + 18, y + 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(x + 15, y + 6, 8, 5); // gooey drip
  }
}

/**
 * Officer Bruce - Campus Guard
 */
function drawGuardSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  action: string,
  legCycle: number
) {
  // Dark Navy Security Officer Cap with Gold Badge
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 1, y, 18, 9);
  ctx.fillRect(x + 6, y + 8, 13, 3); // cap brim
  ctx.fillStyle = '#eab308';
  ctx.fillRect(x + 7, y + 2, 4, 4); // gold shield badge

  // Face with bushy mustache
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x + 3, y + 9, 13, 9);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 11, y + 11, 3, 2); // eyes
  ctx.fillStyle = '#451a03';
  ctx.fillRect(x + 8, y + 14, 8, 3); // big brown mustache

  // Navy Guard Uniform with gold buttons & walkie talkie
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 1, y + 18, 18, 14);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(x + 9, y + 20, 2, 2);
  ctx.fillRect(x + 9, y + 24, 2, 2);

  // Black utility belt with silver buckle
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 1, y + 31, 18, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x + 8, y + 31, 4, 4);

  // Legs & Shiny Boots
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 3, y + 35, 5, 6 - legCycle * 0.3);
  ctx.fillRect(x + 11, y + 35, 5, 6 + legCycle * 0.3);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 2, y + 41 - legCycle * 0.3, 7, 4);
  ctx.fillRect(x + 10, y + 41 + legCycle * 0.3, 7, 4);
}

/**
 * Mrs. Vance - Faculty Teacher
 */
function drawTeacherSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  action: string
) {
  // Neat hair bun
  ctx.fillStyle = '#57300a';
  ctx.fillRect(x + 3, y + 2, 14, 11);
  ctx.fillRect(x + 1, y - 2, 7, 6); // top bun

  // Face with spectacles
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(x + 4, y + 9, 12, 9);
  // Gold wire glasses
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 7, y + 11, 4, 3);
  ctx.strokeRect(x + 12, y + 11, 4, 3);

  // Emerald Teacher Blazer & white shirt
  ctx.fillStyle = '#047857';
  ctx.fillRect(x + 2, y + 18, 16, 14);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 7, y + 18, 5, 4);

  // Grey long skirt
  ctx.fillStyle = '#475569';
  ctx.fillRect(x + 3, y + 31, 14, 9);

  // Loafers
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 4, y + 40, 5, 4);
  ctx.fillRect(x + 10, y + 40, 5, 4);

  // Clipboard / Attendance Book
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x + 15, y + 22, 6, 8);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 16, y + 23, 4, 6);
}
