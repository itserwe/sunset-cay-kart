// Sunset Cay circuit: a closed loop of road segments with curves, hills,
// item-box rows, roadside scenery and a start/finish grandstand straight.

export const SEG_LEN = 200;          // world units per segment
export const RUMBLE = 3;             // segments per colour band
export const ROAD_W = 2100;          // half-width of the road
export const LANES = 3;
export const TOTAL_LAPS = 3;

const PALETTE = {
  light: { road: '#4a4360', grass: '#2e8b74', sand: '#e8c98a', rumble: '#ff6b5e', lane: '#ffe9b8' },
  dark:  { road: '#443d59', grass: '#27806a', sand: '#dfc07e', rumble: '#fff3e0', lane: '' },
  start: { road: '#f5f0e6', grass: '#2e8b74', sand: '#e8c98a', rumble: '#23202e', lane: '#23202e' },
};

function lastY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    sprites: [],
    itemRow: false,
    p1: { world: { x: 0, y: lastY(segments), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { x: 0, y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    color: Math.floor(n / RUMBLE) % 2 ? PALETTE.dark : PALETTE.light,
  });
}

const easeIn = (a, b, t) => a + (b - a) * t * t;
const easeInOut = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);

function addRoad(segments, enter, hold, leave, curve, dy) {
  const startY = lastY(segments);
  const endY = startY + dy * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
  for (let n = 0; n < hold; n++) addSegment(segments, curve, easeInOut(startY, endY, (enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
}

// Deterministic scenery scatter so every visit sees the same cay.
function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildTrack() {
  const segments = [];
  // Grandstand straight, then a tour of the cay: beach sweep, volcano climb,
  // lighthouse hairpin, jungle esses, harbour dip and the home straight.
  addRoad(segments, 25, 25, 25, 0, 0);        // start straight
  addRoad(segments, 30, 30, 30, 2, 6);        // beach sweep right, gentle rise
  addRoad(segments, 25, 25, 25, -3, 14);      // volcano climb left
  addRoad(segments, 20, 20, 20, 4, -8);       // crest and drop right
  addRoad(segments, 35, 35, 35, -5, 4);       // lighthouse hairpin
  addRoad(segments, 25, 25, 25, 3, -12);      // jungle esses
  addRoad(segments, 25, 25, 25, -3, -6);
  addRoad(segments, 30, 30, 30, 2, 10);       // harbour rise
  addRoad(segments, 25, 25, 25, 0, -8);       // home straight
  // Close the loop vertically: ease the last stretch back to y=0.
  const dy = -lastY(segments) / SEG_LEN;
  addRoad(segments, 20, 20, 20, -1, dy);

  const rand = mulberry(20261222);
  const kinds = ['palm', 'palm', 'torch', 'umbrella', 'rock', 'sign', 'palm', 'torch'];
  for (let n = 10; n < segments.length; n += 2) {
    const seg = segments[n];
    const side = rand() < 0.5 ? -1 : 1;
    seg.sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)], offset: side * (1.6 + rand() * 2.6) });
    if (rand() < 0.45) seg.sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)], offset: -side * (1.8 + rand() * 3) });
    if (Math.abs(seg.curve) >= 4 && n % 6 === 0) {
      seg.sprites.push({ kind: 'arrow', offset: (seg.curve > 0 ? -1 : 1) * 1.45, flip: seg.curve < 0 });
    }
  }
  // Grandstand + banners flank the start straight; checkered line at segment 3.
  for (let n = 10; n < 38; n += 4) {
    segments[n].sprites.push({ kind: 'stand', offset: -3.6 });
    segments[n].sprites.push({ kind: 'banner', offset: 2.2 });
  }
  for (let n = 0; n < RUMBLE; n++) segments[3 + n].color = PALETTE.start;
  // Item-box rows: three floating crates across the road, respawning.
  for (let n = 60; n < segments.length; n += 55) segments[n].itemRow = true;

  return { segments, length: segments.length * SEG_LEN };
}

export function findSegment(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return track.segments[(idx + n) % n];
}

// Minimap outline: integrate the curve headings into a closed-ish loop.
export function trackOutline(track) {
  const pts = [];
  let x = 0, y = 0, heading = -Math.PI / 2;
  for (const seg of track.segments) {
    heading += seg.curve * 0.0016;
    x += Math.cos(heading); y += Math.sin(heading);
    pts.push({ x, y });
  }
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  return pts.map(p => ({
    x: (p.x - minX) / (maxX - minX || 1),
    y: (p.y - minY) / (maxY - minY || 1),
  }));
}
