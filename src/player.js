import { isWallAtWorld } from './map.js';

export class Player {
  constructor(x, y, angle = 0) {
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.radius = 10;
    this.moveSpeed = 180; // px/sec
    this.turnSpeed = 2.6; // rad/sec
  }

  update(dt, input, map) {
    let turn = 0;
    if (input.turnLeft) turn -= 1;
    if (input.turnRight) turn += 1;
    this.angle += turn * this.turnSpeed * dt;

    let forward = input.moveForward || 0;
    let strafe = input.moveStrafe || 0;
    if (input.forward) forward += 1;
    if (input.backward) forward -= 1;
    if (input.strafeRight) strafe += 1;
    if (input.strafeLeft) strafe -= 1;

    if (forward !== 0 || strafe !== 0) {
      const cos = Math.cos(this.angle);
      const sin = Math.sin(this.angle);
      const rightX = -sin;
      const rightY = cos;

      let vx = cos * forward + rightX * strafe;
      let vy = sin * forward + rightY * strafe;
      const mag = Math.hypot(vx, vy);
      if (mag > 1) {
        vx /= mag;
        vy /= mag;
      }

      this.moveWithCollision(vx * this.moveSpeed * dt, vy * this.moveSpeed * dt, map);
    }
  }

  moveWithCollision(dx, dy, map) {
    const r = this.radius;

    const nextX = this.x + dx;
    if (
      !isWallAtWorld(map, nextX - r, this.y - r) &&
      !isWallAtWorld(map, nextX + r, this.y - r) &&
      !isWallAtWorld(map, nextX - r, this.y + r) &&
      !isWallAtWorld(map, nextX + r, this.y + r)
    ) {
      this.x = nextX;
    }

    const nextY = this.y + dy;
    if (
      !isWallAtWorld(map, this.x - r, nextY - r) &&
      !isWallAtWorld(map, this.x + r, nextY - r) &&
      !isWallAtWorld(map, this.x - r, nextY + r) &&
      !isWallAtWorld(map, this.x + r, nextY + r)
    ) {
      this.y = nextY;
    }
  }
}
