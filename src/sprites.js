import { TILE_SIZE } from './map.js';

export const SPRITES = [
  { id: 'orb1', type: 'orb', x: 3.5 * TILE_SIZE, y: 1.5 * TILE_SIZE, scale: 0.45, bob: true, zOffset: 0 },
  { id: 'orb2', type: 'orb', x: 9.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, scale: 0.45, bob: true, zOffset: 0 },
  { id: 'orb3', type: 'orb', x: 5.5 * TILE_SIZE, y: 7.5 * TILE_SIZE, scale: 0.45, bob: true, zOffset: 0 },
  { id: 'pillar1', type: 'pillar', x: 5.5 * TILE_SIZE, y: 2.5 * TILE_SIZE, scale: 0.95, bob: false, zOffset: 0 },
  { id: 'pillar2', type: 'pillar', x: 6.5 * TILE_SIZE, y: 6.5 * TILE_SIZE, scale: 0.95, bob: false, zOffset: 0 },
  { id: 'lamp1', type: 'lamp', x: 2.5 * TILE_SIZE, y: 5.5 * TILE_SIZE, scale: 0.75, bob: false, zOffset: 0 },
];

export function updateSprites(sprites, timeSec) {
  for (const s of sprites) {
    if (s.bob) {
      s.zOffset = Math.sin(timeSec * 3.2 + s.x * 0.05) * 0.12;
    }
  }
}
