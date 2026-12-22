// HUD: lap counter, race position, item slot, speedometer, minimap,
// centre messages, title card and the finish podium banner.

import { drawItemIcon, ITEM_NAMES, RACERS } from './sprites.js';
import { TOTAL_LAPS } from './track.js';

export const W = 1280, H = 720;

function panel(ctx, x, y, w, h, r = 16) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = 'rgba(27,16,53,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,228,94,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#fff8ea', align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20,10,40,0.65)';
  ctx.fillText(str, x + 2, y + 3);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];

export function drawHud(ctx, state, outline) {
  // Lap + race clock, top left.
  panel(ctx, 24, 22, 308, 92);
  const lap = Math.min(state.lap, TOTAL_LAPS);
  text(ctx, `LAP ${lap}/${TOTAL_LAPS}`, 44, 52, 40, lap === TOTAL_LAPS ? '#ffe45e' : '#fff8ea');
  text(ctx, formatTime(state.raceTime), 44, 92, 24, '#bfe9ff', 'left', '600');
  if (lap === TOTAL_LAPS && state.phase === 'race') {
    text(ctx, 'FINAL LAP', 314, 52, 17, '#ff8a5e', 'right');
  }

  // Position, top right.
  panel(ctx, W - 216, 22, 192, 92);
  text(ctx, ORDINAL[state.rank - 1], W - 120, 60, 54, state.rank === 1 ? '#ffe45e' : '#fff8ea', 'center');
  text(ctx, `of ${RACERS.length} karts`, W - 120, 98, 19, '#bfe9ff', 'center', '600');

  // Item slot, bottom left: what you hold and how to fire it.
  panel(ctx, 24, H - 148, 150, 124);
  if (state.item) {
    drawItemIcon(ctx, state.item, 99, H - 100, 84);
    text(ctx, ITEM_NAMES[state.item], 99, H - 44, 16, '#ffe45e', 'center');
  } else {
    ctx.strokeStyle = 'rgba(255,248,234,0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.arc(99, H - 100, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'NO ITEM', 99, H - 44, 16, 'rgba(255,248,234,0.6)', 'center');
  }
  text(ctx, 'SPACE', 99, H - 132, 14, '#bfe9ff', 'center', '600');

  // Speedometer, bottom right.
  const kmh = Math.round(state.speedRatio * 132);
  panel(ctx, W - 236, H - 124, 212, 100);
  text(ctx, String(kmh), W - 150, H - 82, 56, state.boosting ? '#ff8a5e' : '#fff8ea', 'center');
  text(ctx, 'km/h', W - 62, H - 66, 20, '#bfe9ff', 'center', '600');
  ctx.fillStyle = 'rgba(255,248,234,0.22)';
  ctx.fillRect(W - 216, H - 42, 172, 10);
  ctx.fillStyle = state.boosting ? '#ff6b5e' : '#2dd4bf';
  ctx.fillRect(W - 216, H - 42, 172 * Math.min(1, state.speedRatio), 10);

  drawMinimap(ctx, state, outline);

  if (state.message && state.messageT > 0) {
    const a = Math.min(1, state.messageT / 0.4);
    ctx.globalAlpha = a;
    text(ctx, state.message, W / 2, 150, 58, '#ffe45e', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawMinimap(ctx, state, outline) {
  const x = W - 196, y = 150, w = 152, h = 152;
  panel(ctx, x - 12, y - 12, w + 24, h + 24, 14);
  ctx.strokeStyle = 'rgba(255,248,234,0.85)';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  outline.forEach((p, i) => {
    const px = x + p.x * w, py = y + p.y * h;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = '#4a4360';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const dot of state.minimapDots) {
    const p = outline[dot.seg % outline.length];
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(x + p.x * w, y + p.y * h, dot.you ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1035'; ctx.lineWidth = 2; ctx.stroke();
  }
}

export function drawCountdown(ctx, n) {
  ctx.fillStyle = 'rgba(27,16,53,0.25)';
  ctx.fillRect(0, 0, W, H);
  const label = n > 0 ? String(n) : 'GO!';
  text(ctx, label, W / 2, 300, n > 0 ? 190 : 170, n > 0 ? '#fff8ea' : '#7ed321', 'center');
  if (n > 0) text(ctx, 'Hold UP to launch — release on GO for a rocket start', W / 2, 440, 26, '#ffe9b8', 'center', '600');
}

export function drawTitle(ctx, t) {
  ctx.fillStyle = 'rgba(27,16,53,0.38)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'SUNSET CAY', W / 2, 168, 104, '#ffe45e', 'center');
  text(ctx, 'KART GRAND PRIX', W / 2, 252, 62, '#fff8ea', 'center');
  text(ctx, '3 laps · 8 karts · one very smug lighthouse', W / 2, 312, 27, '#bfe9ff', 'center', '600');
  panel(ctx, W / 2 - 330, 368, 660, 168, 20);
  const lines = [
    'Drive   ↑ ↓ ← →   or   W A S D',
    'Drift   hold SHIFT through a turn, release for a mini-turbo',
    'Item    SPACE fires what the glowing crates give you',
    'Peppers boost · bubbles shield · peels slip · coconuts seek',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 402 + i * 36, 23, '#fff8ea', 'center', '600'));
  if (Math.floor(t * 1.6) % 2 === 0) {
    text(ctx, 'Press ENTER or click to race', W / 2, 604, 34, '#7ed321', 'center');
  }
}

export function drawFinish(ctx, state) {
  ctx.fillStyle = 'rgba(27,16,53,0.45)';
  ctx.fillRect(0, 0, W, H);
  const won = state.rank === 1;
  text(ctx, won ? 'YOU WIN!' : `FINISHED ${ORDINAL[state.rank - 1]}`, W / 2, 210, 96, won ? '#ffe45e' : '#fff8ea', 'center');
  text(ctx, won ? 'Sunset Cay champion — the lighthouse approves.' : 'The cay keeps its crown this time.', W / 2, 282, 28, '#bfe9ff', 'center', '600');
  panel(ctx, W / 2 - 300, 330, 600, 252, 20);
  state.standings.forEach((row, i) => {
    const y = 362 + i * 27;
    ctx.fillStyle = row.color;
    ctx.beginPath(); ctx.arc(W / 2 - 238, y, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${i + 1}.  ${row.name}`, W / 2 - 214, y, 23, row.you ? '#ffe45e' : '#fff8ea', 'left');
    text(ctx, row.gap, W / 2 + 238, y, 21, '#bfe9ff', 'right', '600');
  });
  text(ctx, 'Press ENTER to race again', W / 2, 640, 30, '#7ed321', 'center');
}
