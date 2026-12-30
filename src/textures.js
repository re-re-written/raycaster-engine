export const TEX_SIZE = 64;

function makeBuffer(drawPixel) {
  const data = new Uint8ClampedArray(TEX_SIZE * TEX_SIZE * 4);
  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const [r, g, b, a = 255] = drawPixel(x, y);
      const idx = (y * TEX_SIZE + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  return data;
}

function hash2d(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function createTextures() {
  // 1: Slate brick wall
  const brick = makeBuffer((x, y) => {
    const row = Math.floor(y / 16);
    const offsetX = (row % 2) * 16;
    const bx = (x + offsetX) % 32;
    const by = y % 16;
    if (by === 0 || bx === 0) return [30, 41, 59];
    const grain = (hash2d(x, y) - 0.5) * 20;
    return [
      Math.min(255, Math.max(0, 100 + grain)),
      Math.min(255, Math.max(0, 116 + grain)),
      Math.min(255, Math.max(0, 139 + grain)),
    ];
  });

  // 2: Amber industrial tiles
  const amber = makeBuffer((x, y) => {
    const border = x % 32 === 0 || y % 32 === 0;
    const rivet = (x % 32 === 4 || x % 32 === 28) && (y % 32 === 4 || y % 32 === 28);
    if (border) return [69, 26, 3];
    if (rivet) return [254, 243, 199];
    const stripe = ((x + y) % 16 < 2) ? -18 : 0;
    const grain = (hash2d(x, y) - 0.5) * 16;
    return [
      Math.min(255, Math.max(0, 217 + stripe + grain)),
      Math.min(255, Math.max(0, 119 + stripe * 0.6 + grain)),
      Math.min(255, Math.max(0, 6 + grain * 0.3)),
    ];
  });

  // 3: Teal lab panels
  const teal = makeBuffer((x, y) => {
    const frame = x < 2 || x >= TEX_SIZE - 2 || y < 2 || y >= TEX_SIZE - 2;
    const vent = y >= 22 && y <= 42 && x % 6 === 0 && x > 8 && x < 56;
    if (frame) return [15, 23, 42];
    if (vent) return [6, 32, 34];
    const glow = (y === 12 || y === 52) ? 35 : 0;
    return [
      Math.min(255, 13 + glow * 0.4),
      Math.min(255, 148 + glow),
      Math.min(255, 136 + glow * 0.8),
    ];
  });

  // 4: Violet neon circuit wall
  const circuit = makeBuffer((x, y) => {
    const traceH = y === 16 || y === 48;
    const traceV = (x === 16 && y < 48) || (x === 48 && y > 16);
    const node = (x === 16 && y === 16) || (x === 48 && y === 48) || (x === 32 && y === 32);
    if (node) return [244, 114, 182];
    if (traceH || traceV) return [192, 132, 252];
    const noise = (hash2d(x, y) - 0.5) * 10;
    return [
      Math.min(255, Math.max(0, 38 + noise)),
      Math.min(255, Math.max(0, 20 + noise)),
      Math.min(255, Math.max(0, 72 + noise)),
    ];
  });

  return {
    1: brick,
    2: amber,
    3: teal,
    4: circuit,
  };
}

export function createSpriteTextures() {
  // Glowing cyan energy orb (transparent outside circle)
  const orb = makeBuffer((x, y) => {
    const dx = x - TEX_SIZE / 2;
    const dy = y - TEX_SIZE / 2;
    const dist = Math.hypot(dx, dy);
    if (dist > 20) return [0, 0, 0, 0];
    if (dist < 8) return [224, 242, 254, 255];
    const glow = Math.max(0, 1 - (dist - 8) / 12);
    return [
      Math.round(56 + glow * 168),
      Math.round(189 + glow * 53),
      248,
      Math.round(110 + glow * 145),
    ];
  });

  // Heavy industrial metal pillar
  const pillar = makeBuffer((x, y) => {
    const left = 18;
    const right = TEX_SIZE - 18;
    if (x < left || x >= right) return [0, 0, 0, 0];
    if (y < 4 || y >= TEX_SIZE - 2) return [30, 41, 59, 255];

    const u = (x - left) / (right - left); // 0..1 across cylinder
    const cylShade = Math.sin(u * Math.PI); // bright in middle, dark at edges
    const band = (y >= 10 && y <= 14) || (y >= 50 && y <= 54);
    const base = band ? [217, 119, 6] : [100, 116, 139];

    return [
      Math.round(base[0] * (0.35 + 0.65 * cylShade)),
      Math.round(base[1] * (0.35 + 0.65 * cylShade)),
      Math.round(base[2] * (0.35 + 0.65 * cylShade)),
      255,
    ];
  });

  // Retro standing floor lamp
  const lamp = makeBuffer((x, y) => {
    const dx = x - TEX_SIZE / 2;
    // Glowing bulb head
    if (y >= 10 && y <= 24 && Math.abs(dx) <= 9) {
      const dist = Math.hypot(dx, y - 17);
      if (dist <= 9) return [254, 240, 138, 255];
    }
    // Thin dark pole
    if (y > 24 && y < 58 && Math.abs(dx) <= 2) return [51, 65, 85, 255];
    // Wide base
    if (y >= 58 && y < 63 && Math.abs(dx) <= 12) return [71, 85, 105, 255];
    return [0, 0, 0, 0];
  });

  return { orb, pillar, lamp };
}

