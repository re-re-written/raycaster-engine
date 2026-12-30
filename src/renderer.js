import { TILE_SIZE } from './map.js';
import { TEX_SIZE } from './textures.js';

const WALL_PALETTE = {
  1: [100, 116, 139],
  2: [217, 119, 6],
  3: [13, 148, 136],
  4: [124, 58, 237],
};

const SPRITE_DOT_COLORS = {
  orb: '#38bdf8',
  pillar: '#94a3b8',
  lamp: '#fde047',
};

export class Renderer {
  constructor(width, height, wallTextures, spriteTextures = {}) {
    this.width = width;
    this.height = height;
    this.textures = wallTextures;
    this.spriteTextures = spriteTextures;
    this.frame = new ImageData(width, height);
    this.zBuffer = new Float32Array(width);
  }

    resize(width, height) {
    this.width = width;
    this.height = height;
    this.frame = new ImageData(width, height);
    this.zBuffer = new Float32Array(width);
    }

  render(ctx, player, map, rays, sprites = [], options = {}) {
    const {
      showMinimap = true,
      showRays = true,
      useTextures = true,
      fov = Math.PI / 3,
    } = options;

    const { width, height, frame, textures, zBuffer } = this;
    const pixels = frame.data;
    const halfH = Math.floor(height / 2);

    // 1. Ceiling & floor gradient
    for (let y = 0; y < height; y++) {
      const isFloor = y >= halfH;
      const t = isFloor ? (y - halfH) / Math.max(1, height - halfH) : 1 - y / Math.max(1, halfH);
      const r = isFloor ? Math.round(12 + t * 14) : Math.round(4 + (1 - t) * 14);
      const g = isFloor ? Math.round(18 + t * 18) : Math.round(7 + (1 - t) * 20);
      const b = isFloor ? Math.round(32 + t * 22) : Math.round(17 + (1 - t) * 32);

      const rowStart = y * width * 4;
      for (let x = 0; x < width; x++) {
        const idx = rowStart + x * 4;
        pixels[idx] = r;
        pixels[idx + 1] = g;
        pixels[idx + 2] = b;
        pixels[idx + 3] = 255;
      }
    }

    // 2. Textured wall strips + fill 1D z-buffer
    const numRays = rays.length;
    const stripWidth = width / numRays;
    const projPlaneDist = (width / 2) / Math.tan(fov / 2);

    for (let i = 0; i < numRays; i++) {
      const ray = rays[i];
      const wallHeight = (TILE_SIZE / ray.perpDist) * projPlaneDist;
      const drawStart = Math.max(0, Math.floor((height - wallHeight) / 2));
      const drawEnd = Math.min(height - 1, Math.ceil((height + wallHeight) / 2));

      const sideShade = ray.side === 1 ? 0.72 : 1.0;
      const fogFactor = Math.max(0.16, 1 - ray.perpDist / 920);
      const shade = sideShade * fogFactor;

      const xStart = Math.floor(i * stripWidth);
      const xEnd = Math.min(width, Math.ceil((i + 1) * stripWidth));

      for (let x = xStart; x < xEnd; x++) {
        zBuffer[x] = ray.perpDist;
      }

      const tex = textures[ray.wallType] || textures[1];
      let texX = Math.floor(ray.wallX * TEX_SIZE);
      if (ray.side === 0 && Math.cos(ray.angle) < 0) texX = TEX_SIZE - texX - 1;
      if (ray.side === 1 && Math.sin(ray.angle) > 0) texX = TEX_SIZE - texX - 1;
      texX = Math.max(0, Math.min(TEX_SIZE - 1, texX));

      const fallbackRgb = WALL_PALETTE[ray.wallType] || WALL_PALETTE[1];
      const step = TEX_SIZE / Math.max(1, wallHeight);
      let texPos = (drawStart - (height - wallHeight) / 2) * step;

      for (let y = drawStart; y <= drawEnd; y++) {
        let r;
        let g;
        let b;

        if (useTextures && tex) {
          const texY = Math.max(0, Math.min(TEX_SIZE - 1, Math.floor(texPos)));
          const tIdx = (texY * TEX_SIZE + texX) * 4;
          r = tex[tIdx] * shade;
          g = tex[tIdx + 1] * shade;
          b = tex[tIdx + 2] * shade;
        } else {
          r = fallbackRgb[0] * shade;
          g = fallbackRgb[1] * shade;
          b = fallbackRgb[2] * shade;
        }
        texPos += step;

        const pRow = y * width * 4;
        for (let x = xStart; x < xEnd; x++) {
          const idx = pRow + x * 4;
          pixels[idx] = r;
          pixels[idx + 1] = g;
          pixels[idx + 2] = b;
          pixels[idx + 3] = 255;
        }
      }
    }

    // 3. Depth-sorted billboard sprites
    this.renderSprites(player, sprites, fov, projPlaneDist);

    ctx.putImageData(frame, 0, 0);

    // 4. Minimap overlay
    if (showMinimap) {
      drawMinimapOverlay(ctx, player, map, rays, sprites, showRays);
    }
  }

  renderSprites(player, sprites, fov, projPlaneDist) {
    if (!sprites || sprites.length === 0) return;

    const { width, height, frame, spriteTextures, zBuffer } = this;
    const pixels = frame.data;

    const dirX = Math.cos(player.angle);
    const dirY = Math.sin(player.angle);
    const planeLen = Math.tan(fov / 2);
    const planeX = -dirY * planeLen;
    const planeY = dirX * planeLen;
    const invDet = 1.0 / (planeX * dirY - dirX * planeY);

    // Sort far -> near
    const sorted = [...sprites].sort((a, b) => {
      const da = (a.x - player.x) ** 2 + (a.y - player.y) ** 2;
      const db = (b.x - player.x) ** 2 + (b.y - player.y) ** 2;
      return db - da;
    });

    for (const s of sorted) {
      const tex = spriteTextures[s.type];
      if (!tex) continue;

      const relX = s.x - player.x;
      const relY = s.y - player.y;

      const transformX = invDet * (dirY * relX - dirX * relY);
      const transformY = invDet * (-planeY * relX + planeX * relY);
      if (transformY <= 8) continue; // Behind camera or too close

      const screenX = Math.floor((width / 2) * (1 + transformX / transformY));
      const baseSize = (TILE_SIZE / transformY) * projPlaneDist;
      const spriteH = Math.abs(Math.floor(baseSize * (s.scale || 1)));
      const spriteW = spriteH;

      const verticalShift = Math.floor((s.zOffset || 0) * baseSize);
      const drawStartY = Math.max(0, Math.floor(height / 2 - spriteH / 2 + verticalShift));
      const drawEndY = Math.min(height - 1, Math.floor(height / 2 + spriteH / 2 + verticalShift));
      const drawStartX = Math.max(0, Math.floor(screenX - spriteW / 2));
      const drawEndX = Math.min(width - 1, Math.floor(screenX + spriteW / 2));

      const fogFactor = Math.max(0.2, 1 - transformY / 920);

      for (let x = drawStartX; x <= drawEndX; x++) {
        if (transformY >= zBuffer[x]) continue; // Hidden behind wall

        const texX = Math.floor(((x - (screenX - spriteW / 2)) * TEX_SIZE) / Math.max(1, spriteW));
        if (texX < 0 || texX >= TEX_SIZE) continue;

        for (let y = drawStartY; y <= drawEndY; y++) {
          const d = y - (height / 2 - spriteH / 2 + verticalShift);
          const texY = Math.floor((d * TEX_SIZE) / Math.max(1, spriteH));
          if (texY < 0 || texY >= TEX_SIZE) continue;

          const tIdx = (texY * TEX_SIZE + texX) * 4;
          const alpha = tex[tIdx + 3] / 255;
          if (alpha < 0.05) continue;

          const pIdx = (y * width + x) * 4;
          pixels[pIdx] = Math.round(pixels[pIdx] * (1 - alpha) + tex[tIdx] * fogFactor * alpha);
          pixels[pIdx + 1] = Math.round(pixels[pIdx + 1] * (1 - alpha) + tex[tIdx + 1] * fogFactor * alpha);
          pixels[pIdx + 2] = Math.round(pixels[pIdx + 2] * (1 - alpha) + tex[tIdx + 2] * fogFactor * alpha);
        }
      }
    }
  }
}

function drawMinimapOverlay(ctx, player, map, rays, sprites, showRays) {
  const scale = 0.22;
  const tilePx = TILE_SIZE * scale;
  const pad = 14;
  const mapW = map[0].length * tilePx;
  const mapH = map.length * tilePx;

  ctx.save();
  ctx.translate(pad, pad);

  ctx.fillStyle = 'rgba(5, 8, 17, 0.82)';
  ctx.fillRect(-4, -4, mapW + 8, mapH + 8);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-4, -4, mapW + 8, mapH + 8);

  for (let row = 0; row < map.length; row++) {
    for (let col = 0; col < map[row].length; col++) {
      const tile = map[row][col];
      if (tile === 0) continue;
      const [r, g, b] = WALL_PALETTE[tile] || WALL_PALETTE[1];
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillRect(col * tilePx, row * tilePx, tilePx - 0.5, tilePx - 0.5);
    }
  }

  if (showRays && rays.length > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    const step = Math.max(1, Math.floor(rays.length / 60));
    for (let i = 0; i < rays.length; i += step) {
      const ray = rays[i];
      ctx.beginPath();
      ctx.moveTo(player.x * scale, player.y * scale);
      ctx.lineTo(ray.hitX * scale, ray.hitY * scale);
      ctx.stroke();
    }
  }

  // Sprite dots on minimap
  for (const s of sprites) {
    ctx.fillStyle = SPRITE_DOT_COLORS[s.type] || '#f8fafc';
    ctx.beginPath();
    ctx.arc(s.x * scale, s.y * scale, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(player.x * scale, player.y * scale, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
