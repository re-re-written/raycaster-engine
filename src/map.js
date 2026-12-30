export const TILE_SIZE = 64;

// 0 = empty floor, 1..4 = wall types (ready for Module 2/3)
export const LEVEL_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 2, 2, 0, 0, 0, 3, 3, 0, 0, 1],
  [1, 0, 2, 0, 0, 0, 0, 0, 3, 0, 0, 1],
  [1, 0, 0, 0, 0, 4, 4, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 1, 0, 0, 0, 0, 0, 2, 0, 0, 1],
  [1, 0, 1, 0, 0, 0, 0, 0, 2, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

export const SPAWN = {
  x: 1.5 * TILE_SIZE,
  y: 1.5 * TILE_SIZE,
  angle: 0.35, // radians
};

export function isWallAtWorld(map, worldX, worldY) {
  const col = Math.floor(worldX / TILE_SIZE);
  const row = Math.floor(worldY / TILE_SIZE);
  if (row < 0 || row >= map.length || col < 0 || col >= map[0].length) {
    return true;
  }
  return map[row][col] !== 0;
}

export function getTileAtWorld(map, worldX, worldY) {
  const col = Math.floor(worldX / TILE_SIZE);
  const row = Math.floor(worldY / TILE_SIZE);
  if (row < 0 || row >= map.length || col < 0 || col >= map[0].length) {
    return 1;
  }
  return map[row][col];
}
