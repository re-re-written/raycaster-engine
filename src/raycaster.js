import { TILE_SIZE } from './map.js';

export function castRays(player, map, numRays, fov = Math.PI / 3, maxDist = 1600) {
  const rays = [];
  const startAngle = player.angle - fov / 2;
  const angleStep = fov / numRays;

  const mapRows = map.length;
  const mapCols = map[0].length;

  for (let i = 0; i < numRays; i++) {
    const rayAngle = startAngle + i * angleStep;
    const rayDirX = Math.cos(rayAngle);
    const rayDirY = Math.sin(rayAngle);

    let mapX = Math.floor(player.x / TILE_SIZE);
    let mapY = Math.floor(player.y / TILE_SIZE);

    const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(TILE_SIZE / rayDirX);
    const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(TILE_SIZE / rayDirY);

    let stepX;
    let sideDistX;
    if (rayDirX < 0) {
      stepX = -1;
      sideDistX = ((player.x - mapX * TILE_SIZE) / TILE_SIZE) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (((mapX + 1) * TILE_SIZE - player.x) / TILE_SIZE) * deltaDistX;
    }

    let stepY;
    let sideDistY;
    if (rayDirY < 0) {
      stepY = -1;
      sideDistY = ((player.y - mapY * TILE_SIZE) / TILE_SIZE) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (((mapY + 1) * TILE_SIZE - player.y) / TILE_SIZE) * deltaDistY;
    }

    let hit = false;
    let side = 0; // 0 = vertical grid line (East/West), 1 = horizontal (North/South)
    let wallType = 0;
    let steps = 0;
    const maxSteps = mapRows + mapCols + 32;

    while (!hit && steps < maxSteps) {
      steps++;
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }

      if (mapY < 0 || mapY >= mapRows || mapX < 0 || mapX >= mapCols) {
        hit = true;
        wallType = 1;
        break;
      }

      const tile = map[mapY][mapX];
      if (tile !== 0) {
        hit = true;
        wallType = tile;
      }
    }

    const rawDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
    const perpDist = Math.max(1, rawDist * Math.cos(rayAngle - player.angle));
    const hitX = player.x + rayDirX * rawDist;
    const hitY = player.y + rayDirY * rawDist;

    let wallX = side === 0 ? hitY / TILE_SIZE : hitX / TILE_SIZE;
    wallX -= Math.floor(wallX);

    rays.push({
      angle: rayAngle,
      rawDist: Math.min(rawDist, maxDist),
      perpDist: Math.min(perpDist, maxDist),
      side,
      wallType,
      hitX,
      hitY,
      wallX,
    });
  }

  return rays;
}
