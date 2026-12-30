import { LEVEL_MAP, SPAWN } from './map.js';
import { Player } from './player.js';
import { castRays } from './raycaster.js';
import { Renderer } from './renderer.js';
import { createTextures, createSpriteTextures } from './textures.js';
import { SPRITES, updateSprites } from './sprites.js';

const canvas = document.getElementById('viewport');
const ctx = canvas.getContext('2d');
const hud = document.getElementById('hud');

const stickZone = document.getElementById('stickZone');
const stickKnob = document.getElementById('stickKnob');
const btnMap = document.getElementById('btnMap');
const btnRays = document.getElementById('btnRays');
const btnTex = document.getElementById('btnTex');

const player = new Player(SPAWN.x, SPAWN.y, SPAWN.angle);
const wallTextures = createTextures();
const spriteTextures = createSpriteTextures();
const renderer = new Renderer(canvas.width, canvas.height, wallTextures, spriteTextures);

const FOV = Math.PI / 3;

const options = {
  showMinimap: true,
  showRays: true,
  useTextures: true,
  fov: FOV,
};

const input = {
  forward: false,
  backward: false,
  strafeLeft: false,
  strafeRight: false,
  turnLeft: false,
  turnRight: false,
  moveForward: 0,
  moveStrafe: 0,
};

function syncButtons() {
  btnMap.classList.toggle('active', options.showMinimap);
  btnRays.classList.toggle('active', options.showRays);
  btnTex.classList.toggle('active', options.useTextures);
}

btnMap.addEventListener('click', () => {
  options.showMinimap = !options.showMinimap;
  syncButtons();
});
btnRays.addEventListener('click', () => {
  options.showRays = !options.showRays;
  syncButtons();
});
btnTex.addEventListener('click', () => {
  options.useTextures = !options.useTextures;
  syncButtons();
});

function resizeViewport() {
  const rect = canvas.getBoundingClientRect();
  const aspect = rect.width > 0 && rect.height > 0 ? rect.width / rect.height : 16 / 9;
  const maxRenderWidth = window.innerWidth < 700 ? 640 : 960;
  const targetW = Math.max(320, Math.min(maxRenderWidth, Math.round(rect.width || maxRenderWidth)));
  const targetH = Math.max(200, Math.round(targetW / aspect));

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
    renderer.resize(targetW, targetH);
  }
}

window.addEventListener('resize', resizeViewport);
resizeViewport();

const KEY_MAP = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'strafeLeft',
  KeyD: 'strafeRight',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
};

window.addEventListener('keydown', (e) => {
  const action = KEY_MAP[e.code];
  if (action) {
    e.preventDefault();
    input[action] = true;
    return;
  }
  if (e.code === 'KeyM') { options.showMinimap = !options.showMinimap; syncButtons(); }
  if (e.code === 'KeyR') { options.showRays = !options.showRays; syncButtons(); }
  if (e.code === 'KeyT') { options.useTextures = !options.useTextures; syncButtons(); }
});

window.addEventListener('keyup', (e) => {
  const action = KEY_MAP[e.code];
  if (action) input[action] = false;
});

// Desktop pointer lock + touch/drag look
let lookPointerId = null;
let lastLookX = 0;

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && canvas.requestPointerLock) {
    canvas.requestPointerLock();
    return;
  }
  if (lookPointerId === null) {
    lookPointerId = e.pointerId;
    lastLookX = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (document.pointerLockElement === canvas && e.pointerType === 'mouse') {
    player.angle += e.movementX * 0.0025;
    return;
  }
  if (e.pointerId === lookPointerId) {
    const dx = e.clientX - lastLookX;
    lastLookX = e.clientX;
    player.angle += dx * 0.0075;
  }
});

function releaseLook(e) {
  if (e.pointerId === lookPointerId) {
    lookPointerId = null;
  }
}
canvas.addEventListener('pointerup', releaseLook);
canvas.addEventListener('pointercancel', releaseLook);

// Virtual left thumbstick
let stickPointerId = null;
const maxStickRadius = 40;

function resetStick() {
  stickPointerId = null;
  input.moveForward = 0;
  input.moveStrafe = 0;
  stickKnob.style.transform = 'translate(0px, 0px)';
}

stickZone.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  stickPointerId = e.pointerId;
  stickZone.setPointerCapture(e.pointerId);
  updateStick(e);
});

function updateStick(e) {
  const rect = stickZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxStickRadius) {
    dx = (dx / dist) * maxStickRadius;
    dy = (dy / dist) * maxStickRadius;
  }
  stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  input.moveStrafe = dx / maxStickRadius;
  input.moveForward = -dy / maxStickRadius;
}

stickZone.addEventListener('pointermove', (e) => {
  if (e.pointerId === stickPointerId) updateStick(e);
});
stickZone.addEventListener('pointerup', (e) => {
  if (e.pointerId === stickPointerId) resetStick();
});
stickZone.addEventListener('pointercancel', resetStick);

let lastTime = performance.now();
let fpsSmooth = 60;

function loop(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const instantFps = dt > 0 ? 1 / dt : 60;
  fpsSmooth = fpsSmooth * 0.9 + instantFps * 0.1;

  player.update(dt, input, LEVEL_MAP);
  updateSprites(SPRITES, now / 1000);

  const rays = castRays(player, LEVEL_MAP, canvas.width, FOV);
  renderer.render(ctx, player, LEVEL_MAP, rays, SPRITES, options);

  hud.textContent = `${fpsSmooth.toFixed(0)} FPS · ${canvas.width}x${canvas.height}`;
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
