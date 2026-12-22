// Sunset Cay Kart Grand Prix — a pseudo-3D kart racer on a coastal circuit
// at golden hour. Eight karts, three laps, drift mini-turbos and four items:
// Ember Pepper boost, Tide Bubble shield, Mango Peel slip, Seeker Coconut.

import { buildTrack, findSegment, trackOutline, SEG_LEN, ROAD_W, TOTAL_LAPS } from './track.js';
import { RACERS, makeKartSprite, makeScenery, makeItemCrate, makePeel, ITEM_NAMES } from './sprites.js';
import { SoundBank } from './audio.js';
import { drawHud, drawCountdown, drawTitle, drawFinish, W, H } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const track = buildTrack();
const outline = trackOutline(track);
const scenery = makeScenery();
const crateSprite = makeItemCrate();
const peelSprite = makePeel();
const kartSprites = RACERS.map((r, i) => makeKartSprite(r, i + 1));
const SPRITE_WORLD_W = { palm: 1500, torch: 520, umbrella: 1350, rock: 1150, sign: 820, arrow: 1050, stand: 3800, banner: 950 };

const CAMERA_H = 1150;
const CAMERA_DEPTH = 0.84;
const PLAYER_Z = CAMERA_H * CAMERA_DEPTH;
const DRAW_DIST = 92;
const MAX_SPEED = SEG_LEN * 56;
const START_Z = 3 * SEG_LEN;
const FINISH_PROGRESS = START_Z + TOTAL_LAPS * track.length;
const ITEM_LANES = [-0.55, 0, 0.55];

const sound = new SoundBank();
const keys = {};
let state;

function makeRivals() {
  return RACERS.slice(1).map((racer, i) => ({
    racer,
    sprite: kartSprites[i + 1],
    progress: 420 + i * 260,
    lane: [-0.5, 0.45, -0.15, 0.6, -0.62, 0.1, 0.35][i],
    skill: 0.865 + i * 0.016,
    phase: i * 1.7,
    spin: 0,
    boost: 0,
    shield: false,
    finishedAt: null,
  }));
}

function resetRace() {
  state = {
    phase: 'title',           // title | countdown | race | finish
    time: 0,
    raceTime: 0,
    camAbs: 120 - PLAYER_Z,
    playerX: 0,
    speed: 0,
    lap: 1,
    rank: 8,
    item: null,
    boost: 0,
    shield: 0,
    spin: 0,
    spinAngle: 0,
    driftDir: 0,
    driftCharge: 0,
    countdown: 3.4,
    lastBeep: 4,
    message: '',
    messageT: 0,
    rivals: makeRivals(),
    peels: [],
    coconuts: [],
    particles: [],
    crateCooldown: new Map(),
    bumpCooldown: 0,
    skyOffset: 0,
    hillOffset: 0,
    standings: [],
    minimapDots: [],
    speedRatio: 0,
    boosting: false,
    paused: false,
    shot: 0,
  };
}
resetRace();

const playerProgress = () => state.camAbs + PLAYER_Z;
const wrapZ = z => ((z % track.length) + track.length) % track.length;

function say(message, seconds = 1.6) {
  state.message = message;
  state.messageT = seconds;
  statusEl.textContent = message;
}

function startCountdown() {
  resetRace();
  state.phase = 'countdown';
  sound.ensure();
}

function grantItem() {
  const rank = state.rank;
  const table = rank <= 2
    ? ['peel', 'bubble', 'peel', 'pepper']
    : rank <= 5
      ? ['pepper', 'bubble', 'peel', 'coconut', 'pepper']
      : ['pepper', 'coconut', 'pepper', 'coconut', 'bubble'];
  state.item = table[Math.floor(Math.random() * table.length)];
  say(ITEM_NAMES[state.item] + '!', 1.2);
  sound.pickup();
}

function useItem() {
  if (!state.item || state.phase !== 'race' || state.spin > 0) return;
  const item = state.item;
  state.item = null;
  if (item === 'pepper') {
    state.boost = 2.6;
    say('EMBER PEPPER!', 1.1);
    sound.boost();
  } else if (item === 'bubble') {
    state.shield = 9;
    say('TIDE BUBBLE UP!', 1.1);
    sound.shieldPop();
  } else if (item === 'peel') {
    state.peels.push({ progress: playerProgress() - 500, lane: state.playerX, owner: 'you' });
    say('PEEL DROPPED!', 1.0);
    sound.tone(500, 0.15, 'sine', 0.18, 300);
  } else if (item === 'coconut') {
    const ahead = state.rivals
      .filter(r => r.progress > playerProgress() + 200)
      .sort((a, b) => a.progress - b.progress)[0];
    state.coconuts.push({ progress: playerProgress() + 400, lane: state.playerX, target: ahead || null });
    say('SEEKER COCONUT AWAY!', 1.1);
    sound.tone(900, 0.35, 'sine', 0.18, 1400);
  }
}

function spinPlayer(cause) {
  if (state.shield > 0) {
    state.shield = 0;
    say('BUBBLE POPPED — SAVED!', 1.3);
    sound.shieldPop();
    return;
  }
  state.spin = 1.15;
  state.boost = 0;
  say(cause, 1.3);
  sound.spin();
}

function updateRivals(dt) {
  const pp = playerProgress();
  for (const r of state.rivals) {
    if (r.spin > 0) r.spin -= dt;
    if (r.boost > 0) r.boost -= dt;
    let target = MAX_SPEED * r.skill;
    const gap = r.progress - pp;
    if (gap > 9000) target *= 0.93;              // leaders ease off a touch
    if (gap < -9000) target *= 1.045;            // trailers fight back
    if (r.spin > 0) target *= 0.22;
    if (r.boost > 0) target *= 1.32;
    r.speed = (r.speed ?? 0) + Math.sign(target - (r.speed ?? 0)) * Math.min(Math.abs(target - (r.speed ?? 0)), MAX_SPEED * 0.32 * dt);
    r.progress += r.speed * dt;
    const wantLane = Math.sin(r.progress * 0.00035 + r.phase) * 0.58;
    r.lane += Math.max(-dt * 0.7, Math.min(dt * 0.7, (wantLane - r.lane) * dt * 1.4));
    if (r.progress >= FINISH_PROGRESS && r.finishedAt === null) r.finishedAt = state.raceTime;
    // Occasional rival mischief: a peel for whoever follows, a pepper dash.
    if (state.phase === 'race' && Math.random() < dt * 0.012 && gap > 600 && gap < 7000) {
      state.peels.push({ progress: r.progress - 500, lane: r.lane, owner: r.racer.name });
    }
    if (state.phase === 'race' && Math.random() < dt * 0.01 && r.spin <= 0) r.boost = 1.6;
  }
}

function updateHazards(dt) {
  const pp = playerProgress();
  state.peels = state.peels.filter(peel => {
    if (Math.abs(peel.progress - pp) < 190 && Math.abs(peel.lane - state.playerX) < 0.34 && state.phase === 'race') {
      spinPlayer('SLIPPED ON A PEEL!');
      return false;
    }
    for (const r of state.rivals) {
      if (Math.abs(peel.progress - r.progress) < 190 && Math.abs(peel.lane - r.lane) < 0.34 && r.spin <= 0) {
        if (r.shield) { r.shield = false; } else { r.spin = 1.3; if (peel.owner === 'you') say(`${r.racer.name} SLIPPED!`, 1.2); }
        return false;
      }
    }
    return peel.progress > pp - 20000;
  });
  state.coconuts = state.coconuts.filter(coco => {
    coco.progress += MAX_SPEED * 1.55 * dt;
    if (coco.target) {
      coco.lane += (coco.target.lane - coco.lane) * Math.min(1, dt * 3.2);
      if (coco.progress >= coco.target.progress - 150) {
        if (coco.target.shield) { coco.target.shield = false; say(`${coco.target.racer.name}'S BUBBLE POPPED!`, 1.2); }
        else { coco.target.spin = 1.5; say(`COCONUT GOT ${coco.target.racer.name}!`, 1.3); }
        sound.bump();
        return false;
      }
    }
    return coco.progress < pp + 30000;
  });
}

function updatePlayer(dt) {
  const speedPct = state.speed / MAX_SPEED;
  const playerSeg = findSegment(track, wrapZ(playerProgress()));
  const steer = (keys.ArrowLeft || keys.KeyA ? -1 : 0) + (keys.ArrowRight || keys.KeyD ? 1 : 0);
  const up = keys.ArrowUp || keys.KeyW;
  const down = keys.ArrowDown || keys.KeyS;
  const driftKey = keys.ShiftLeft || keys.ShiftRight;

  // Drift: hold Shift into a steer to charge, release for a mini-turbo.
  if (driftKey && steer !== 0 && speedPct > 0.42 && state.spin <= 0) {
    if (state.driftDir === 0) state.driftDir = steer;
    state.driftCharge = Math.min(1.6, state.driftCharge + dt);
    if (Math.random() < 0.5) sound.drift();
    spawnSparks(state.driftCharge > 0.75 ? '#38bdf8' : '#ffd23f');
  } else if (state.driftDir !== 0) {
    if (state.driftCharge > 0.75 && state.spin <= 0) {
      state.boost = Math.max(state.boost, 0.95);
      say('MINI-TURBO!', 0.9);
      sound.boost();
    }
    state.driftDir = 0;
    state.driftCharge = 0;
  }

  const steerPower = state.driftDir !== 0 ? 3.1 : 2.25;
  if (state.spin <= 0) state.playerX += steer * steerPower * dt * Math.min(1, speedPct * 1.6);
  state.playerX -= speedPct * playerSeg.curve * 0.31 * dt * (state.driftDir !== 0 ? 0.55 : 1);
  state.playerX = Math.max(-2.4, Math.min(2.4, state.playerX));

  const offRoad = Math.abs(state.playerX) > 1.02;
  let cap = MAX_SPEED * (state.boost > 0 ? 1.42 : 1);
  if (offRoad && state.boost <= 0) cap = MAX_SPEED * 0.34;
  if (state.spin > 0) {
    state.spin -= dt;
    state.spinAngle += dt * 11;
    state.speed = Math.max(MAX_SPEED * 0.12, state.speed - MAX_SPEED * 1.1 * dt);
  } else if (up) {
    state.speed += MAX_SPEED * (state.boost > 0 ? 0.85 : 0.42) * dt;
  } else if (down) {
    state.speed -= MAX_SPEED * 0.9 * dt;
  } else {
    state.speed -= MAX_SPEED * 0.16 * dt;
  }
  if (state.boost > 0) {
    state.boost -= dt;
    state.speed += MAX_SPEED * 0.7 * dt;
    spawnFlames();
  }
  if (offRoad && state.speed > cap) state.speed = Math.max(cap, state.speed - MAX_SPEED * 0.85 * dt);
  state.speed = Math.max(0, Math.min(cap, state.speed));
  state.camAbs += state.speed * dt;
  state.boosting = state.boost > 0;
  state.speedRatio = state.speed / MAX_SPEED;

  // Item crates: drive through a glowing row to collect.
  const seg = findSegment(track, wrapZ(playerProgress()));
  if (seg.itemRow && !state.item && state.phase === 'race') {
    const readyAt = state.crateCooldown.get(seg.index) ?? 0;
    if (state.raceTime >= readyAt && ITEM_LANES.some(lane => Math.abs(lane - state.playerX) < 0.4)) {
      state.crateCooldown.set(seg.index, state.raceTime + 7);
      grantItem();
    }
  }

  // Kart-to-kart contact.
  state.bumpCooldown -= dt;
  for (const r of state.rivals) {
    if (Math.abs(r.progress - playerProgress()) < 330 && Math.abs(r.lane - state.playerX) < 0.34 && state.bumpCooldown <= 0) {
      state.bumpCooldown = 0.7;
      if (state.shield > 0 && state.speed > (r.speed ?? 0)) {
        r.spin = 1.4;
        say(`BUBBLE BUMPED ${r.racer.name}!`, 1.2);
        sound.bump();
      } else {
        state.speed = Math.min(state.speed, (r.speed ?? MAX_SPEED * 0.7) * 0.94);
        state.playerX += state.playerX < r.lane ? -0.22 : 0.22;
        sound.bump();
      }
    }
  }
}

function updateRankAndLap() {
  const pp = playerProgress();
  state.rank = 1 + state.rivals.filter(r => r.progress > pp).length;
  const lap = Math.floor((pp - START_Z) / track.length) + 1;
  if (lap > state.lap && state.phase === 'race') {
    state.lap = lap;
    if (lap === TOTAL_LAPS) say('FINAL LAP!', 1.8);
    else if (lap <= TOTAL_LAPS) say(`LAP ${lap}!`, 1.5);
    sound.tone(660, 0.2, 'triangle', 0.2);
    sound.tone(990, 0.3, 'triangle', 0.2, null, 0.14);
  }
  state.minimapDots = [
    ...state.rivals.map(r => ({ seg: Math.floor(wrapZ(r.progress) / SEG_LEN), color: r.racer.body, you: false })),
    { seg: Math.floor(wrapZ(pp) / SEG_LEN), color: '#ffffff', you: true },
  ];
}

function finishRace() {
  state.phase = 'finish';
  const rows = [
    { name: 'YOU', color: RACERS[0].body, progress: playerProgress(), you: true },
    ...state.rivals.map(r => ({ name: r.racer.name, color: r.racer.body, progress: r.progress, you: false })),
  ].sort((a, b) => b.progress - a.progress);
  state.rank = rows.findIndex(r => r.you) + 1;
  const leader = rows[0].progress;
  state.standings = rows.map(r => ({
    ...r,
    gap: r.progress === leader ? formatGap(state.raceTime) : `+${((leader - r.progress) / MAX_SPEED).toFixed(1)}s`,
  }));
  for (let i = 0; i < 130; i++) spawnConfetti();
  sound.fanfare();
  statusEl.textContent = state.rank === 1 ? 'You win the Sunset Cay Kart Grand Prix!' : `Finished ${state.rank} of 8.`;
}

function formatGap(t) {
  const m = Math.floor(t / 60);
  return `${m}:${(t - m * 60).toFixed(2).padStart(5, '0')}`;
}

function spawnSparks(color) {
  for (let i = 0; i < 3; i++) {
    state.particles.push({
      x: W / 2 + (Math.random() - 0.5) * 260, y: H - 46,
      vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 190,
      life: 0.4, color, size: 3 + Math.random() * 4, grav: 520,
    });
  }
}

function spawnFlames() {
  for (let i = 0; i < 4; i++) {
    state.particles.push({
      x: W / 2 + (Math.random() < 0.5 ? -72 : 72) + (Math.random() - 0.5) * 22,
      y: H - 52, vx: (Math.random() - 0.5) * 90, vy: 260 + Math.random() * 220,
      life: 0.3, color: ['#ff6b5e', '#ffb02e', '#ffe45e'][i % 3], size: 9 + Math.random() * 13, grav: -160,
    });
  }
}

function spawnConfetti() {
  state.particles.push({
    x: Math.random() * W, y: -20 - Math.random() * 260,
    vx: (Math.random() - 0.5) * 90, vy: 130 + Math.random() * 170,
    life: 3.4, color: ['#ff6b5e', '#ffe45e', '#2dd4bf', '#ff7ac3', '#38bdf8'][Math.floor(Math.random() * 5)],
    size: 6 + Math.random() * 7, grav: 24, rect: true, rot: Math.random() * 6,
  });
}

function update(dt) {
  state.time += dt;
  if (state.messageT > 0) state.messageT -= dt;
  state.particles = state.particles.filter(p => {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt;
    if (p.rot !== undefined) p.rot += dt * 5;
    return p.life > 0 && p.y < H + 30;
  });

  if (state.phase === 'title') {
    // Attract mode: cruise the cay behind the title card.
    state.speed = MAX_SPEED * 0.62;
    state.speedRatio = 0.62;
    state.camAbs += state.speed * dt;
    const seg = findSegment(track, wrapZ(playerProgress()));
    state.playerX += (-seg.curve * 0.11 - state.playerX) * dt * 0.8;
    updateRivals(dt * 0.9);
    updateRankAndLap();
    state.lap = 1;
    return;
  }
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown - 0.4);
    if (n !== state.lastBeep && n >= 0 && n <= 3) { state.lastBeep = n; sound.beep(n === 0); }
    if (state.countdown <= 0.4 && state.phase === 'countdown') {
      state.phase = 'race';
      if (keys.ArrowUp || keys.KeyW) { state.boost = 1.25; say('ROCKET START!', 1.2); }
      else say('GO!', 0.9);
    }
    updateRankAndLap();
    return;
  }
  if (state.phase === 'race') {
    state.raceTime += dt;
    if (state.shield > 0) state.shield -= dt;
    updatePlayer(dt);
    updateRivals(dt);
    updateHazards(dt);
    updateRankAndLap();
    if (playerProgress() >= FINISH_PROGRESS) finishRace();
  } else if (state.phase === 'finish') {
    state.speed = Math.max(MAX_SPEED * 0.3, state.speed - MAX_SPEED * 0.2 * dt);
    state.speedRatio = state.speed / MAX_SPEED;
    state.camAbs += state.speed * dt;
    updateRivals(dt * 0.6);
    if (Math.random() < dt * 22) spawnConfetti();
  }
  sound.setEngine(state.speedRatio, state.phase === 'race' || state.phase === 'finish');
}

// ---------- rendering ----------

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAMERA_DEPTH / p.camera.z;
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}

function polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function renderSegment(seg) {
  const p1 = seg.p1.screen, p2 = seg.p2.screen, c = seg.color;
  ctx.fillStyle = c.grass;
  ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  // Sandy shoulder inside the rumble strips.
  polygon(p1.x - p1.w * 1.28, p1.y, p1.x + p1.w * 1.28, p1.y,
          p2.x + p2.w * 1.28, p2.y, p2.x - p2.w * 1.28, p2.y, c.sand);
  const r1 = p1.w / 7, r2 = p2.w / 7;
  polygon(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
  polygon(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
  polygon(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);
  if (seg.index >= 3 && seg.index < 6) {
    // Checkered start/finish line.
    for (let i = 0; i < 8; i++) {
      const a = -1 + i * 0.25, b = a + 0.25;
      polygon(p1.x + p1.w * a, p1.y, p1.x + p1.w * b, p1.y,
              p2.x + p2.w * b, p2.y, p2.x + p2.w * a, p2.y,
              (i + seg.index) % 2 ? '#23202e' : '#fff8ea');
    }
  } else if (c.lane) {
    const l1 = p1.w / 42, l2 = p2.w / 42;
    for (const laneX of [-1 / 3, 1 / 3]) {
      polygon(p1.x + p1.w * laneX - l1, p1.y, p1.x + p1.w * laneX + l1, p1.y,
              p2.x + p2.w * laneX + l2, p2.y, p2.x + p2.w * laneX - l2, p2.y, c.lane);
    }
  }
  if (seg.fog > 0.02) {
    ctx.fillStyle = `rgba(255,150,95,${(seg.fog * 0.5).toFixed(3)})`;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
  }
}

function drawSprite(img, seg, offset, worldW, lift = 0, flip = false) {
  const scale = seg.p1.screen.scale;
  const destW = scale * worldW * W / 2;
  if (destW < 2) return;
  const destH = destW * img.height / img.width;
  const destX = seg.p1.screen.x + scale * offset * ROAD_W * W / 2 - destW / 2;
  const destY = seg.p1.screen.y - destH - lift * scale * W / 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, seg.clip);
  ctx.clip();
  if (flip) {
    ctx.translate(destX + destW, destY);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, destW, destH);
  } else {
    ctx.drawImage(img, destX, destY, destW, destH);
  }
  ctx.restore();
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, '#2b1b5e');
  sky.addColorStop(0.38, '#7b2d8b');
  sky.addColorStop(0.68, '#e8546d');
  sky.addColorStop(1, '#ffb35c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Banded setting sun.
  const sunX = W * 0.72 - (state.skyOffset % 240), sunY = 318;
  const sun = ctx.createLinearGradient(0, sunY - 120, 0, sunY + 120);
  sun.addColorStop(0, '#ffe45e'); sun.addColorStop(1, '#ff6b5e');
  ctx.fillStyle = sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 118, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(123,45,139,0.55)';
  for (let i = 0; i < 4; i++) ctx.fillRect(sunX - 120, sunY + 26 + i * 24, 240, 5 + i * 3);
  // Clouds.
  ctx.fillStyle = 'rgba(255,190,170,0.5)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - state.skyOffset * 0.4) % (W + 320) + W + 320) % (W + 320) - 160;
    const cy = 52 + (i % 3) * 56;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 92, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52, cy + 8, 64, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sea glitter band and island silhouettes with the lighthouse.
  ctx.fillStyle = '#8b3a7d';
  ctx.fillRect(0, 392, W, 46);
  ctx.fillStyle = 'rgba(255,228,94,0.5)';
  for (let i = 0; i < 26; i++) {
    const gx = (i * 173 + Math.floor(state.time * 3) * 7) % W;
    ctx.fillRect(gx, 402 + (i % 4) * 9, 26, 3);
  }
  ctx.fillStyle = '#3d2566';
  const shift = -(state.hillOffset % 900);
  for (const base of [shift - 900, shift, shift + 900, shift + 1800]) {
    ctx.beginPath();
    ctx.moveTo(base, 438);
    ctx.quadraticCurveTo(base + 190, 318, base + 360, 438);
    ctx.quadraticCurveTo(base + 560, 352, base + 900, 438);
    ctx.closePath(); ctx.fill();
  }
  // Lighthouse on its rock, beam sweeping.
  const lx = W * 0.16 - (state.hillOffset % 640);
  ctx.fillStyle = '#2b1b4d';
  ctx.beginPath(); ctx.moveTo(lx - 70, 438); ctx.lineTo(lx + 8, 392); ctx.lineTo(lx + 76, 438); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath(); ctx.moveTo(lx - 13, 398); ctx.lineTo(lx - 8, 322); ctx.lineTo(lx + 10, 322); ctx.lineTo(lx + 15, 398); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e63946';
  ctx.fillRect(lx - 11, 344, 24, 15); ctx.fillRect(lx - 13, 372, 27, 15);
  ctx.fillStyle = '#23202e'; ctx.fillRect(lx - 10, 306, 22, 18);
  const beam = 0.5 + Math.sin(state.time * 0.7) * 0.5;
  ctx.fillStyle = `rgba(255,240,170,${0.16 + beam * 0.2})`;
  ctx.beginPath();
  ctx.moveTo(lx + 1, 314); ctx.lineTo(lx + 330, 268 + beam * 60); ctx.lineTo(lx + 330, 330 + beam * 60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath(); ctx.arc(lx + 1, 314, 7, 0, Math.PI * 2); ctx.fill();
}

function render() {
  drawBackground();
  const camPos = wrapZ(state.camAbs);
  const baseSeg = findSegment(track, camPos);
  const basePct = (camPos % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(track, wrapZ(playerProgress()));
  const playerPct = (wrapZ(playerProgress()) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;

  let maxY = H;
  let x = 0;
  let dx = -(baseSeg.curve * basePct);
  const drawn = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = track.segments[(baseSeg.index + n) % track.segments.length];
    const looped = seg.index < baseSeg.index;
    seg.fog = Math.pow(n / DRAW_DIST, 2.4) * 0.85;
    seg.clip = maxY;
    project(seg.p1, state.playerX * ROAD_W - x, CAMERA_H + playerY, camPos - (looped ? track.length : 0));
    project(seg.p2, state.playerX * ROAD_W - x - dx, CAMERA_H + playerY, camPos - (looped ? track.length : 0));
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAMERA_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    renderSegment(seg);
    drawn.push(seg);
    maxY = seg.p1.screen.y;
  }

  // Sprites, karts and hazards, far to near.
  const pp = playerProgress();
  for (let i = drawn.length - 1; i >= 0; i--) {
    const seg = drawn[i];
    for (const spr of seg.sprites) {
      drawSprite(scenery[spr.kind], seg, spr.offset, SPRITE_WORLD_W[spr.kind], 0, spr.flip);
    }
    if (seg.itemRow) {
      const readyAt = state.crateCooldown.get(seg.index) ?? 0;
      if (state.raceTime >= readyAt || state.phase === 'title') {
        const bob = 300 + Math.sin(state.time * 3.4 + seg.index) * 70;
        for (const lane of ITEM_LANES) drawSprite(crateSprite, seg, lane, 430, bob);
      }
    }
    for (const peel of state.peels) {
      if (Math.floor(wrapZ(peel.progress) / SEG_LEN) === seg.index && Math.abs(peel.progress - pp) < DRAW_DIST * SEG_LEN) {
        drawSprite(peelSprite, seg, peel.lane, 460);
      }
    }
    for (const coco of state.coconuts) {
      if (Math.floor(wrapZ(coco.progress) / SEG_LEN) === seg.index) {
        drawSprite(crateSprite, seg, coco.lane, 300, 700);
      }
    }
    for (const r of state.rivals) {
      const ahead = r.progress - pp;
      if (ahead < -300 || ahead > DRAW_DIST * SEG_LEN) continue;
      if (Math.floor(wrapZ(r.progress) / SEG_LEN) !== seg.index) continue;
      const wobble = r.spin > 0 ? Math.sin(state.time * 26) * 0.12 : 0;
      drawSprite(r.sprite, seg, r.lane + wobble, 640);
      if (r.boost > 0) {
        const scale = seg.p1.screen.scale;
        const fx = seg.p1.screen.x + scale * r.lane * ROAD_W * W / 2;
        const fy = seg.p1.screen.y - scale * 90 * W / 2;
        const fs = scale * 340 * W / 2;
        ctx.fillStyle = 'rgba(255,138,61,0.9)';
        ctx.beginPath();
        ctx.moveTo(fx - fs * 0.32, fy); ctx.lineTo(fx, fy + fs * 0.75); ctx.lineTo(fx + fs * 0.32, fy);
        ctx.closePath(); ctx.fill();
      }
      if (r.shield) {
        const scale = seg.p1.screen.scale;
        const bx = seg.p1.screen.x + scale * r.lane * ROAD_W * W / 2;
        const by = seg.p1.screen.y - scale * 330 * W / 2;
        const br = scale * 390 * W / 2;
        ctx.fillStyle = 'rgba(125,211,252,0.28)';
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(186,230,253,0.85)'; ctx.lineWidth = 3; ctx.stroke();
      }
      // Name tag for nearby rivals.
      if (ahead > 0 && ahead < 5200) {
        const scale = seg.p1.screen.scale;
        const nx = seg.p1.screen.x + scale * r.lane * ROAD_W * W / 2;
        const ny = seg.p1.screen.y - scale * 800 * W / 2;
        ctx.font = 'bold 17px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(20,10,40,0.7)';
        ctx.fillText(r.racer.name, nx + 1, ny + 1);
        ctx.fillStyle = '#fff8ea';
        ctx.fillText(r.racer.name, nx, ny);
      }
    }
  }

  drawPlayerKart();
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2.4));
    ctx.fillStyle = p.color;
    if (p.rect) {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // Speed lines while boosting.
  if (state.boosting && state.phase === 'race') {
    ctx.strokeStyle = 'rgba(255,248,234,0.35)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + state.time * 2;
      const r1 = 330 + (i % 3) * 60, r2 = r1 + 90;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1 * 0.62);
      ctx.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2 * 0.62);
      ctx.stroke();
    }
  }

  if (state.phase === 'title') drawTitle(ctx, state.time);
  else {
    drawHud(ctx, state, outline);
    if (state.phase === 'countdown') drawCountdown(ctx, Math.max(0, Math.ceil(state.countdown - 0.4)));
    if (state.phase === 'finish') drawFinish(ctx, state);
    if (state.paused) {
      ctx.fillStyle = 'rgba(27,16,53,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff8ea';
      ctx.fillText('PAUSED', W / 2, H / 2);
    }
  }
}

function drawPlayerKart() {
  if (state.phase === 'title') return;
  const steer = (keys.ArrowLeft || keys.KeyA ? -1 : 0) + (keys.ArrowRight || keys.KeyD ? 1 : 0);
  const bounce = Math.abs(state.playerX) > 1.02 && state.speed > 0 ? Math.sin(state.time * 42) * 4 : Math.sin(state.time * 9) * 1.6;
  const w = 348, h = w * kartSprites[0].height / kartSprites[0].width;
  const cx = W / 2 + steer * 14 + (state.driftDir !== 0 ? state.driftDir * 22 : 0);
  const cy = H - 18 + bounce;
  ctx.save();
  ctx.translate(cx, cy);
  if (state.spin > 0) ctx.rotate(Math.sin(state.spinAngle) * 0.85);
  else ctx.rotate(steer * 0.045 + (state.driftDir !== 0 ? state.driftDir * 0.16 : 0));
  ctx.drawImage(kartSprites[0], -w / 2, -h, w, h);
  ctx.restore();
  if (state.shield > 0) {
    const pulse = 1 + Math.sin(state.time * 5) * 0.03;
    ctx.fillStyle = 'rgba(125,211,252,0.20)';
    ctx.beginPath(); ctx.arc(cx, cy - h * 0.52, 205 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(186,230,253,0.9)';
    ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(cx - 82, cy - h * 0.52 - 88, 26, 44, -0.6, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------- input ----------

window.addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  sound.ensure();
  if (e.code === 'Enter') {
    if (state.phase === 'title' || state.phase === 'finish') startCountdown();
  }
  if (e.code === 'Space') useItem();
  if (e.code === 'KeyM') say(sound.toggleMute() ? 'SOUND OFF' : 'SOUND ON', 0.9);
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state.phase === 'race') state.paused = !state.paused;
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

let touchSteer = 0;
canvas.addEventListener('pointerdown', e => {
  sound.ensure();
  if (state.phase === 'title' || state.phase === 'finish') { startCountdown(); return; }
  const x = e.clientX / window.innerWidth;
  if (x < 0.38) { keys.ArrowLeft = true; touchSteer = -1; }
  else if (x > 0.62) { keys.ArrowRight = true; touchSteer = 1; }
  else useItem();
  keys.ArrowUp = true;
});
window.addEventListener('pointerup', () => {
  keys.ArrowLeft = keys.ArrowRight = keys.ArrowUp = false;
  touchSteer = 0;
});

// ---------- screenshot scenes (?shot=1..4, deterministic) ----------

function setupShot(n) {
  resetRace();
  state.shot = n;
  state.time = 12.4;
  const place = (segIdx, lap = 1) => {
    state.camAbs = (lap - 1) * track.length + segIdx * SEG_LEN - PLAYER_Z;
  };
  const rivalAt = (i, ahead, lane, extra = {}) => {
    Object.assign(state.rivals[i], { progress: playerProgress() + ahead, lane, speed: MAX_SPEED * 0.9 }, extra);
  };
  if (n === 1) {
    // Cover: chasing the pack into the beach sweep, crates ahead, pepper held.
    place(104, 2);
    state.phase = 'race'; state.lap = 2; state.raceTime = 47.32;
    state.speed = MAX_SPEED * 0.84; state.speedRatio = 0.84;
    state.playerX = -0.18; state.item = 'pepper';
    rivalAt(0, 1150, -0.52); rivalAt(1, 2100, 0.18); rivalAt(2, 3300, 0.58);
    rivalAt(3, -1800, 0.3); rivalAt(4, -3200, -0.4); rivalAt(5, -4700, 0.05); rivalAt(6, -6100, -0.15);
  } else if (n === 2) {
    // The grid under the grandstand, GO about to drop.
    place(0, 1);
    state.camAbs = 60 - PLAYER_Z;
    state.phase = 'countdown'; state.countdown = 0.3; state.raceTime = 0;
    state.playerX = 0;
    state.rivals.forEach((r, i) => {
      r.progress = 520 + i * 330;
      r.lane = [-0.45, 0.4, -0.12, 0.52, -0.52, 0.08, 0.3][i];
    });
  } else if (n === 3) {
    // Final lap: pepper flames, a peel waiting, a bubble shield ahead.
    place(158, 3);
    state.phase = 'race'; state.lap = 3; state.raceTime = 96.08;
    state.speed = MAX_SPEED * 1.3; state.speedRatio = 1.3;
    state.boost = 2; state.boosting = true; state.playerX = 0.12;
    say('EMBER PEPPER!', 2);
    rivalAt(0, 1500, -0.45, { shield: true }); rivalAt(1, 2900, 0.4, { boost: 1.5 });
    rivalAt(2, -1600, -0.2); rivalAt(3, -3000, 0.5); rivalAt(4, -4400, -0.55);
    rivalAt(5, -5800, 0.15); rivalAt(6, -7200, -0.05);
    state.peels.push({ progress: playerProgress() + 2300, lane: 0.42, owner: 'PINA' });
    for (let i = 0; i < 26; i++) spawnFlames();
    state.particles.forEach(p => { p.y -= Math.random() * 130; p.life = 0.5; });
  } else if (n === 4) {
    // Crossing first: checkered line, confetti, podium standings.
    place(1, 3);
    state.camAbs = 2 * track.length + 240 - PLAYER_Z;
    state.phase = 'race'; state.lap = 3; state.raceTime = 118.44;
    state.speed = MAX_SPEED * 0.7; state.speedRatio = 0.7;
    state.playerX = -0.1;
    // Present the finish as the game itself would after crossing.
    state.camAbs = FINISH_PROGRESS - PLAYER_Z + 300;
    rivalAt(0, -1400, 0.45); rivalAt(1, -2600, -0.4); rivalAt(2, -3900, 0.1);
    rivalAt(3, -5300, -0.6); rivalAt(4, -6800, 0.55); rivalAt(5, -8300, -0.15); rivalAt(6, -9900, 0.25);
    finishRace();
    state.particles.forEach(p => { p.y = Math.random() * H * 0.75; });
  }
  updateRankAndLap();
  if (n === 1) state.rank = 4;
  if (n === 2) state.rank = 8;
  if (n === 3) state.rank = 3;
  if (n === 4) state.rank = 1;
  state.lap = n === 1 ? 2 : n === 2 ? 1 : 3;
}

const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) setupShot(Math.max(1, Math.min(4, parseInt(shotParam, 10) || 1)));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused && !state.shot) {
    const seg = findSegment(track, wrapZ(playerProgress()));
    state.skyOffset += seg.curve * state.speedRatio * dt * 26;
    state.hillOffset += seg.curve * state.speedRatio * dt * 60;
    update(dt);
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
