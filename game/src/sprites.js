// All art is drawn in code onto offscreen canvases at load: eight distinct
// karts seen from behind, cay scenery, item crates and HUD item icons.

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const RACERS = [
  { name: 'YOU',   body: '#12b5a5', trim: '#ffe45e', helmet: '#ffcf3f' },
  { name: 'PINA',  body: '#ff6b5e', trim: '#fff3e0', helmet: '#fff3e0' },
  { name: 'KOKO',  body: '#ffb02e', trim: '#7a3b12', helmet: '#ff6b5e' },
  { name: 'SABLE', body: '#8b5cf6', trim: '#2dd4bf', helmet: '#2dd4bf' },
  { name: 'MIRA',  body: '#7ed321', trim: '#14532d', helmet: '#14532d' },
  { name: 'TARO',  body: '#ff7ac3', trim: '#5b21b6', helmet: '#5b21b6' },
  { name: 'LULU',  body: '#38bdf8', trim: '#fff3e0', helmet: '#ff7ac3' },
  { name: 'FENN',  body: '#f5c518', trim: '#b91c1c', helmet: '#b91c1c' },
];

// Rear three-quarter kart: fat rear tyres, spoiler, seat, driver, exhausts.
export function makeKartSprite(racer, number) {
  const [c, ctx] = canvas(220, 180);
  ctx.translate(110, 168);
  // ground shadow
  ctx.fillStyle = 'rgba(20,10,40,0.35)';
  ctx.beginPath(); ctx.ellipse(0, -4, 92, 15, 0, 0, Math.PI * 2); ctx.fill();
  // rear tyres
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#1d1a26';
    roundRect(ctx, s * 88 - 24, -72, 48, 70, 14); ctx.fill();
    ctx.fillStyle = '#35304a';
    roundRect(ctx, s * 88 - 17, -66, 12, 58, 6); ctx.fill();
    ctx.fillStyle = '#cfd6e4';
    ctx.beginPath(); ctx.arc(s * 88, -34, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = racer.body;
    ctx.beginPath(); ctx.arc(s * 88, -34, 8, 0, Math.PI * 2); ctx.fill();
  }
  // front tyres peeking out
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#262236';
    roundRect(ctx, s * 62 - 13, -58, 26, 40, 9); ctx.fill();
  }
  // chassis and rear bodywork
  ctx.fillStyle = racer.body;
  roundRect(ctx, -72, -88, 144, 62, 20); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  roundRect(ctx, -72, -88, 144, 16, 8); ctx.fill();
  ctx.fillStyle = racer.trim;
  roundRect(ctx, -72, -46, 144, 12, 6); ctx.fill();
  // number plate
  ctx.fillStyle = '#fff8ea';
  roundRect(ctx, -26, -82, 52, 40, 8); ctx.fill();
  ctx.fillStyle = '#23202e';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(number), 0, -61);
  // exhaust pipes
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#9aa5b8';
    roundRect(ctx, s * 44 - 9, -40, 18, 22, 5); ctx.fill();
    ctx.fillStyle = '#3a4152';
    ctx.beginPath(); ctx.ellipse(s * 44, -20, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // spoiler on struts
  ctx.fillStyle = '#2b2740';
  ctx.fillRect(-52, -122, 9, 38); ctx.fillRect(43, -122, 9, 38);
  ctx.fillStyle = racer.trim;
  roundRect(ctx, -88, -140, 176, 20, 9); ctx.fill();
  ctx.fillStyle = racer.body;
  roundRect(ctx, -88, -140, 176, 8, 4); ctx.fill();
  // seat back and driver torso
  ctx.fillStyle = '#2b2740';
  roundRect(ctx, -34, -128, 68, 52, 14); ctx.fill();
  ctx.fillStyle = racer.body;
  roundRect(ctx, -26, -122, 52, 42, 14); ctx.fill();
  ctx.fillStyle = racer.trim;
  ctx.fillRect(-5, -122, 10, 42);
  // arms reaching to the wheel
  ctx.strokeStyle = racer.body; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-24, -108); ctx.lineTo(-46, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(24, -108); ctx.lineTo(46, -88); ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath(); ctx.arc(-47, -87, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(47, -87, 9, 0, Math.PI * 2); ctx.fill();
  // helmet with stripe and visor shadow
  ctx.fillStyle = racer.helmet;
  ctx.beginPath(); ctx.arc(0, -140, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.trim;
  ctx.beginPath(); ctx.arc(0, -140, 27, Math.PI * 1.18, Math.PI * 1.42); ctx.lineTo(0, -140); ctx.fill();
  ctx.fillRect(-6, -167, 12, 40);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(-10, -152, 8, 12, -0.5, 0, Math.PI * 2); ctx.fill();
  return c;
}

function makePalm() {
  const [c, ctx] = canvas(200, 300);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(100, 298); ctx.quadraticCurveTo(84, 190, 112, 96); ctx.stroke();
  ctx.strokeStyle = '#6f4525'; ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(92 - i * 2, 268 - i * 30); ctx.lineTo(108 - i, 258 - i * 30); ctx.stroke();
  }
  ctx.fillStyle = '#7a4a21';
  for (const [x, y] of [[100, 100], [122, 104], [110, 114]]) {
    ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#1f9d6c'; ctx.lineWidth = 13;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.08 + i * 0.14);
    const ex = 112 + Math.cos(a) * 88, ey = 92 - Math.sin(a) * 58 + 34;
    ctx.beginPath(); ctx.moveTo(112, 94);
    ctx.quadraticCurveTo(112 + Math.cos(a) * 52, 92 - Math.sin(a) * 62, ex, ey); ctx.stroke();
  }
  return c;
}

function makeTorch() {
  const [c, ctx] = canvas(90, 220);
  ctx.fillStyle = '#6f4525'; ctx.fillRect(40, 90, 10, 128);
  ctx.fillStyle = '#4a2f18';
  ctx.beginPath(); ctx.moveTo(24, 96); ctx.lineTo(66, 96); ctx.lineTo(56, 62); ctx.lineTo(34, 62); ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(45, 44, 4, 45, 44, 46);
  glow.addColorStop(0, 'rgba(255,220,120,0.95)');
  glow.addColorStop(0.45, 'rgba(255,140,50,0.75)');
  glow.addColorStop(1, 'rgba(255,90,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(45, 44, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.moveTo(45, 6); ctx.quadraticCurveTo(62, 38, 52, 58);
  ctx.quadraticCurveTo(45, 66, 38, 58); ctx.quadraticCurveTo(28, 38, 45, 6); ctx.fill();
  return c;
}

function makeUmbrella() {
  const [c, ctx] = canvas(220, 190);
  ctx.strokeStyle = '#e8e2d4'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(110, 188); ctx.lineTo(122, 78); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#fff3e0' : '#ff6b5e';
    ctx.beginPath(); ctx.moveTo(122, 30);
    ctx.arc(122, 92, 104, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(122, 26, 8, 0, Math.PI * 2); ctx.fill();
  return c;
}

function makeRock() {
  const [c, ctx] = canvas(180, 110);
  ctx.fillStyle = '#6b6480';
  ctx.beginPath();
  ctx.moveTo(8, 106); ctx.lineTo(34, 44); ctx.lineTo(78, 16); ctx.lineTo(128, 30);
  ctx.lineTo(168, 72); ctx.lineTo(174, 106); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#857d9e';
  ctx.beginPath();
  ctx.moveTo(34, 44); ctx.lineTo(78, 16); ctx.lineTo(104, 52); ctx.lineTo(62, 78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e8b74';
  ctx.beginPath(); ctx.ellipse(82, 20, 34, 10, -0.2, 0, Math.PI * 2); ctx.fill();
  return c;
}

function makeSign() {
  const [c, ctx] = canvas(150, 190);
  ctx.fillStyle = '#6f4525'; ctx.fillRect(68, 92, 12, 96);
  ctx.fillStyle = '#0e7c86';
  roundRect(ctx, 8, 18, 134, 78, 12); ctx.fill();
  ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 6;
  roundRect(ctx, 16, 26, 118, 62, 9); ctx.stroke();
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath();
  ctx.moveTo(38, 40); ctx.lineTo(84, 40); ctx.lineTo(84, 28); ctx.lineTo(116, 57);
  ctx.lineTo(84, 86); ctx.lineTo(84, 74); ctx.lineTo(38, 74); ctx.closePath(); ctx.fill();
  return c;
}

function makeArrow() {
  const [c, ctx] = canvas(190, 130);
  ctx.fillStyle = '#23202e'; ctx.fillRect(86, 74, 16, 54);
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, 6, 10, 178, 68, 12); ctx.fill();
  ctx.fillStyle = '#23202e';
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 48;
    ctx.beginPath();
    ctx.moveTo(x, 24); ctx.lineTo(x + 30, 44); ctx.lineTo(x, 64); ctx.lineTo(x + 12, 44);
    ctx.closePath(); ctx.fill();
  }
  return c;
}

function makeStand() {
  const [c, ctx] = canvas(340, 230);
  ctx.fillStyle = '#3b3358'; ctx.fillRect(10, 196, 320, 32);
  const rows = ['#ff6b5e', '#ffb02e', '#2dd4bf', '#ff7ac3', '#38bdf8'];
  for (let r = 0; r < 5; r++) {
    ctx.fillStyle = '#574d7d';
    ctx.fillRect(16 + r * 4, 168 - r * 26, 308 - r * 8, 24);
    for (let i = 0; i < 22; i++) {
      ctx.fillStyle = rows[(i + r) % rows.length];
      ctx.beginPath(); ctx.arc(34 + i * 13 + r * 3, 176 - r * 26, 5.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(170, 6); ctx.lineTo(340, 44); ctx.lineTo(340, 60); ctx.lineTo(0, 60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3e0';
  ctx.font = 'bold 25px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SUNSET CAY', 170, 52);
  return c;
}

function makeBanner() {
  const [c, ctx] = canvas(150, 260);
  ctx.fillStyle = '#3b3358'; ctx.fillRect(68, 40, 12, 218);
  ctx.fillStyle = '#0e7c86';
  ctx.beginPath(); ctx.moveTo(80, 44); ctx.lineTo(146, 64); ctx.lineTo(80, 150); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe45e';
  ctx.beginPath(); ctx.arc(98, 82, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath(); ctx.moveTo(80, 150); ctx.lineTo(146, 64); ctx.lineTo(132, 150); ctx.closePath(); ctx.fill();
  return c;
}

export function makeScenery() {
  return {
    palm: makePalm(), torch: makeTorch(), umbrella: makeUmbrella(),
    rock: makeRock(), sign: makeSign(), arrow: makeArrow(),
    stand: makeStand(), banner: makeBanner(),
  };
}

// Floating item crate: a glowing cube with a star, bobbing over the road.
export function makeItemCrate() {
  const [c, ctx] = canvas(110, 110);
  const glow = ctx.createRadialGradient(55, 55, 8, 55, 55, 54);
  glow.addColorStop(0, 'rgba(255,228,94,0.85)');
  glow.addColorStop(1, 'rgba(255,228,94,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, 110, 110);
  ctx.fillStyle = '#ff8a3d';
  roundRect(ctx, 22, 22, 66, 66, 12); ctx.fill();
  ctx.fillStyle = '#ffb02e';
  roundRect(ctx, 22, 22, 66, 30, 12); ctx.fill();
  ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 5;
  roundRect(ctx, 22, 22, 66, 66, 12); ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? 11 : 24;
    const x = 55 + Math.cos(a) * r, y = 55 + Math.sin(a) * r;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  return c;
}

export function makePeel() {
  const [c, ctx] = canvas(90, 70);
  ctx.fillStyle = '#ffd23f';
  for (const a of [-0.9, -0.3, 0.35, 0.95]) {
    ctx.save(); ctx.translate(45, 58); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-12, -38, 2, -52);
    ctx.quadraticCurveTo(8, -30, 8, 0); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#b8860b';
  ctx.beginPath(); ctx.ellipse(45, 58, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
  return c;
}

// HUD icons for the four items.
export function drawItemIcon(ctx, item, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 60, s / 60);
  if (item === 'pepper') {
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.moveTo(-6, -16);
    ctx.quadraticCurveTo(26, -6, 14, 20); ctx.quadraticCurveTo(4, 34, -14, 26);
    ctx.quadraticCurveTo(6, 8, -14, -8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1f9d6c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-8, -14); ctx.quadraticCurveTo(-16, -28, -4, -32); ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath(); ctx.moveTo(16, 18); ctx.lineTo(30, 34); ctx.lineTo(8, 32); ctx.closePath(); ctx.fill();
  } else if (item === 'bubble') {
    const g = ctx.createRadialGradient(-10, -12, 4, 0, 0, 30);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.5, 'rgba(125,211,252,0.55)');
    g.addColorStop(1, 'rgba(56,189,248,0.25)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.ellipse(-11, -14, 7, 11, -0.6, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'peel') {
    ctx.fillStyle = '#ffd23f';
    for (const a of [-0.9, -0.3, 0.35, 0.95]) {
      ctx.save(); ctx.translate(0, 24); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(-10, -34, 2, -48);
      ctx.quadraticCurveTo(7, -26, 7, 0); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  } else if (item === 'coconut') {
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath(); ctx.arc(0, 2, 25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5d3717';
    for (const [dx, dy] of [[-8, -8], [8, -8], [0, 2]]) {
      ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#1f9d6c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(14, -34, 26, -30); ctx.stroke();
    ctx.strokeStyle = '#ff6b5e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 2, 31, -0.7, 0.9); ctx.stroke();
  }
  ctx.restore();
}

export const ITEM_NAMES = {
  pepper: 'EMBER PEPPER',
  bubble: 'TIDE BUBBLE',
  peel: 'MANGO PEEL',
  coconut: 'SEEKER COCONUT',
};
