// Builds the 3D world from data.js: terrain, creek, streets, rails, buildings, trees and period details.
window.buildWorld = async (T, step, small) => {
const J = JV, {fx, fz, K, B} = J, V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
const scene = new T.Scene(), era = {both: new T.Group(), a: new T.Group(), b: new T.Group()};
scene.add(era.both, era.a, era.b);

// ---------- terrain height ----------
const W0 = J.X0, W1 = J.X0 + 10 * J.DX, N0 = J.Z0, N1 = J.Z0 + 7 * J.DZ, BASE = 1265;
const loadDem = async (url, w, h) => { const im = new Image(); im.src = url; await im.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', {willReadFrequently: true, colorSpace: 'srgb'}); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, w, h).data, o = new Float32Array(w * h); for (let k = 0; k < o.length; k++) o[k] = (d[k * 4] * 256 + d[k * 4 + 1]) / 10 + 1180 - BASE; return {o, w, h}; };
await step('Loading the lidar ground survey');
const DC = {...await loadDem('data/dem-city.png', 1160, 1290), x0: -8800, z0: -13150, dx: 19000 / 1159, dz: 21150 / 1289}, DV = {...await loadDem('data/dem-core.png', 452, 277), x0: -1830, z0: -1060, dx: 2960 / 451, dz: 1815 / 276};
const bil = (D, x, z) => { const u = clamp((x - D.x0) / D.dx, 0, D.w - 1.001), v = clamp((z - D.z0) / D.dz, 0, D.h - 1.001), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * D.w + i, o = D.o; return (o[k] * (1 - p) + o[k + 1] * p) * (1 - q) + (o[k + D.w] * (1 - p) + o[k + D.w + 1] * p) * q; };
const rawH = (x, z) => { // 2 m lidar in the valley, 5 m lidar across the city
  const e = Math.min(x - DV.x0, DV.x0 + 2960 - x, z - DV.z0, DV.z0 + 1815 - z);
  return e <= 0 ? bil(DC, x, z) : e >= 90 ? bil(DV, x, z) : lerp(bil(DC, x, z), bil(DV, x, z), sm(e / 90));
};
const poly = (pts, st) => { // smooth polyline in feet
  const c = new T.CatmullRomCurve3(pts.map(p => V(fx(p[0]), 0, fz(p[1]))), false, 'centripetal'), L = c.getLength();
  return c.getSpacedPoints(Math.max(2, Math.round(L / st)));
};
const creek = poly(J.creek, 14), CW = 11;
let lv = 1e9; const water = creek.map(p => lv = Math.min(lv, rawH(p.x, p.z) - 6.6));
for (let k = 0; k < 6; k++) for (let i = 1; i < water.length - 1; i++) water[i] = (water[i - 1] + water[i] * 2 + water[i + 1]) / 4;
const cross = J.crossings.map(([x, y, l, n]) => { // arc range on the creek that stays filled as a bridge
  let bi = 0, bd = 1e9; creek.forEach((p, i) => { const d = Math.hypot(p.x - fx(x), p.z - fz(y)); if (d < bd) bd = d, bi = i; });
  const k = Math.max(1, Math.round(l * K / 14)); return {n, a: Math.max(0, bi - k), b: Math.min(creek.length - 1, bi + k), i: bi};
});
const inCross = i => cross.some(c => i >= c.a && i < c.b);
const nearCreek = (x, z) => {
  if (x < -2150 || x > 1150 || z > 420 || z < -420) return [1e9, 0, 0];
  let best = 1e9, bi = 0, bt = 0;
  for (let i = 0; i < creek.length - 1; i++) {
    const a = creek[i], b = creek[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (d < best) best = d, bi = i, bt = t;
  }
  return [best, bi, bt];
};
const walled = x => x > fx(-60) && x < fx(1050);
const surf = (x, z) => {
  let h = rawH(x, z); const [d, i, t] = nearCreek(x, z);
  if (d < 46 && !inCross(i)) {
    const w = lerp(water[i], water[i + 1], t), bank = walled(x) ? 5 : 26;
    h = lerp(w - 1.5 - (1 - clamp(d / CW, 0, 1)) * .8, h - (walled(x) ? .3 : 0), sm((d - (walled(x) ? CW + 5.5 : CW - 1)) / bank));
  }
  return h;
};
await step('Shaping the ground');
const CELL = small ? 9 : 6, nx = Math.round((W1 - W0) / CELL), nz = Math.round((N1 - N0) / CELL), G = new Float32Array((nx + 1) * (nz + 1));
for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) G[j * (nx + 1) + i] = surf(W0 + (W1 - W0) * i / nx, N0 + (N1 - N0) * j / nz);
const ground = (x, z) => {
  if (x <= W0 || x >= W1 || z <= N0 || z >= N1) return surf(x, z);
  const u = (x - W0) / (W1 - W0) * nx, v = (z - N0) / (N1 - N0) * nz, i = Math.min(u | 0, nx - 1), j = Math.min(v | 0, nz - 1), p = u - i, q = v - j, o = j * (nx + 1) + i;
  return lerp(lerp(G[o], G[o + 1], p), lerp(G[o + nx + 1], G[o + nx + 2], p), q);
};

// ---------- painted textures ----------
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', {willReadFrequently: true})]; };
const tex = (c, srgb = true, rep = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
const normalFrom = (c, k = 2) => {
  const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, [o, g] = cv(w, h), im = g.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = (yy, xx) => s[(((yy + h) % h) * w + (xx + w) % w) * 4], dx = (a(y, x - 1) - a(y, x + 1)) * k / 255, dy = (a(y + 1, x) - a(y - 1, x)) * k / 255, l = 1 / Math.hypot(dx, dy, 1), o4 = (y * w + x) * 4;
    d[o4] = (dx * l * .5 + .5) * 255; d[o4 + 1] = (-dy * l * .5 + .5) * 255 ; d[o4 + 2] = (l * .5 + .5) * 255; d[o4 + 3] = 255;
  }
  g.putImageData(im, 0, 0); return tex(o, false);
};
const TS = small ? 256 : 512;
const pair = fn => { const [a, g] = cv(TS), [b, n] = cv(TS); g.scale(TS / 512, TS / 512); n.scale(TS / 512, TS / 512); fn(g, n); return [a, b]; };
const both = (g, n, c, v, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); n.fillStyle = `rgb(${v},${v},${v})`; n.fillRect(x, y, w, h); };
const bricks = (g, n, H = [9, 19], S = [20, 31], K2 = .535) => {
  both(g, n, '#9b8e80', 90, 0, 0, 512, 512);
  for (let r = 0; r < 48; r++) for (let q = -1; q < 18; q++) {
    const y = r * 512 / 48, x = q * 512 / 18 + (r % 2) * 14.2, l = 74 + R() * 13, s = rr(...S);
    both(g, n, `hsl(${rr(...H)},${s}%,${l * K2}%)`, 190 + R() * 40 | 0, x + .8, y + .8, 26.8, 9);
  }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${R() > .5 ? '30,22,18' : '200,180,160'},.05)`; g.fillRect(rr(0, 512), 0, rr(4, 50), 512); }
};
const pairH = fn => { const s = small ? 512 : 1024, [a, g] = cv(s), [b, n] = cv(s); g.scale(s / 512, s / 512); n.scale(s / 512, s / 512); fn(g, n); return [a, b]; };
const bond = (g, n, pal, mortar, burnt = 0) => { // bricks colored from current photos of Brick City, a header course every sixth row
  both(g, n, mortar, 80, 0, 0, 512, 512); const H = 512 / 48; for (let r = 0; r < 48; r++) { const hd = r % 6 === 5, N = hd ? 36 : 18, w = 512 / N; for (let q = -1; q <= N; q++) {
    const x = q * w + (r % 2 ? w / 2 : 0), y = r * H, c = new T.Color(R() < burnt ? '#55403f' : pal[R() * pal.length | 0]), k = rr(.9, 1.1), t = c.getHSL({}, T.SRGBColorSpace); both(g, n, `hsl(${t.h * 360 + rr(-3, 3)},${t.s * 100}%,${Math.min(90, t.l * 100 * k)}%)`, 185 + R() * 45 | 0, x + .6, y + .6, w - 1.3, H - 1.4); g.fillStyle = `rgba(40,22,16,${R() * .16})`; g.fillRect(x + .6 + R() * w * .6, y + .6, w * .3, H - 1.4); } }
};
const glass = (g, n, x, y, w, h, cols, rows, frame = '#d9d3c4') => {
  both(g, n, frame, 120, x, y, w, h);
  const cw = (w - 8) / cols, rh = (h - 8) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const gx = x + 4 + i * cw + 2, gy = y + 4 + j * rh + 2, gr = g.createLinearGradient(gx, gy, gx + cw * .6, gy + rh), t = R() * 22;
    gr.addColorStop(0, `rgb(${74 + t},${88 + t},${98 + t})`); gr.addColorStop(.55, `rgb(${30 + t},${36 + t},${42 + t})`); gr.addColorStop(1, 'rgb(20,22,26)');
    g.fillStyle = gr; g.fillRect(gx, gy, cw - 4, rh - 4); n.fillStyle = 'rgb(70,70,70)'; n.fillRect(gx, gy, cw - 4, rh - 4);
  }
};
const arch = (g, n, x, y, w, h, rise) => { // brick arch over a window
  for (const [c, f] of [[g, '#6b4436'], [n, 'rgb(250,250,250)']]) { c.fillStyle = f; c.beginPath(); c.moveTo(x - 12, y + rise); c.quadraticCurveTo(x + w / 2, y - rise * 1.5, x + w + 12, y + rise); c.lineTo(x + w + 12, y + rise + 14); c.quadraticCurveTo(x + w / 2, y - rise * .4, x - 12, y + rise + 14); c.fill(); }
};
const sill = (g, n, x, y, w) => { both(g, n, '#b9b0a0', 245, x - 10, y, w + 20, 14); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 10, y + 14, w + 20, 5); };
await step('Laying brick and clapboard');
const P = {
  brickwin: pairH((g, n) => { bond(g, n, ['#84503d', '#784636', '#8f5a46', '#6e4033', '#96634f', '#7d4b3b'], '#94877a', .05); for (const x of [70, 312]) { glass(g, n, x, 130, 130, 250, 2, 4); arch(g, n, x, 118, 130, 0, 22); sill(g, n, x, 380, 130); } }),
  brick: pairH((g, n) => bond(g, n, ['#84503d', '#784636', '#8f5a46', '#6e4033', '#96634f', '#7d4b3b'], '#94877a', .05)),
  buff: pair((g, n) => { bricks(g, n, [33, 41], [34, 48], .74); for (const x of [70, 312]) { glass(g, n, x, 130, 130, 250, 1, 2); both(g, n, '#ddd2ba', 248, x - 12, 104, 154, 26); sill(g, n, x, 380, 130); } }),
  tanbrick: pair((g, n) => bricks(g, n, [30, 38], [26, 36], .72)),
  brickA: pairH((g, n) => bond(g, n, ['#b8694e', '#b06047', '#a85942', '#c0765a', '#a45a45', '#b56c55'], '#b9a795', .015)),
  brickB: pairH((g, n) => bond(g, n, ['#925b47', '#875241', '#9b6651', '#7b4a3d', '#a36f59', '#8b5748'], '#aa9a88', .06)),
  brickC: pairH((g, n) => bond(g, n, ['#b96d50', '#b36649', '#bf7558', '#ae6249'], '#b0917a', .004)),
  rock: pairH((g, n) => { both(g, n, '#6f6656', 30, 0, 0, 512, 512); for (let r = 0, y = 0; y < 511; r++) { const h = 42.67; for (let x = -rr(0, 60); x < 512;) { const w = rr(48, 112), l = rr(56, 70), hu = rr(36, 45), s = rr(13, 26); g.fillStyle = `hsl(${hu},${s}%,${l}%)`; g.beginPath(); g.roundRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2, 5); g.fill(); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, 'rgba(255,248,226,.34)'); q.addColorStop(.45, 'rgba(255,248,226,0)'); q.addColorStop(1, 'rgba(50,38,22,.42)'); g.fillStyle = q; g.fill(); const m = n.createRadialGradient(x + w * rr(.35, .65), y + h * .45, 2, x + w / 2, y + h / 2, w * .62); m.addColorStop(0, '#fff'); m.addColorStop(1, '#565656'); n.fillStyle = m; n.fillRect(x + 1.6, y + 1.6, w - 3.2, h - 3.2); for (let i = 0; i < 16; i++) { const a = x + rr(3, w - 8), b = y + rr(3, h - 8), e = rr(3, 13), f = rr(2, 7); g.fillStyle = R() > .5 ? 'rgba(255,250,232,.2)' : 'rgba(70,54,34,.2)'; g.fillRect(a, b, Math.min(e, x + w - 3 - a), f); const v = R() * 255 | 0; n.fillStyle = `rgba(${v},${v},${v},.35)`; n.fillRect(a, b, Math.min(e, x + w - 3 - a), f); } x += w; } y += h; } }),
  paint: pair((g, n) => { bricks(g, n, [34, 44], [8, 14], 1.02); g.fillStyle = 'rgba(246,238,220,.6)'; g.fillRect(0, 0, 512, 512); }),
  dock: pairH((g, n) => { bond(g, n, ['#84503d', '#784636', '#8f5a46', '#6e4033', '#96634f', '#7d4b3b'], '#94877a', .05); both(g, n, '#a49a8a', 210, 0, 462, 512, 50); both(g, n, '#3f4a3c', 80, 130, 150, 250, 312); for (let i = 0; i < 9; i++) both(g, n, i % 2 ? '#46523f' : '#3a4537', i % 2 ? 110 : 95, 132 + i * 27.6, 154, 25, 306); both(g, n, '#2c332b', 150, 132, 220, 246, 12); both(g, n, '#2c332b', 150, 132, 380, 246, 12); arch(g, n, 130, 136, 250, 0, 24); }),
  shop: pair((g, n) => { both(g, n, '#4a4238', 150, 0, 0, 512, 512); both(g, n, '#cbbfa6', 220, 0, 0, 512, 62); both(g, n, '#8c7a5e', 250, 0, 58, 512, 14); glass(g, n, 22, 96, 468, 78, 6, 1, '#574b3b'); glass(g, n, 22, 190, 168, 232, 1, 1, '#574b3b'); glass(g, n, 322, 190, 168, 232, 1, 1, '#574b3b'); both(g, n, '#2f3a34', 90, 206, 190, 100, 312); glass(g, n, 222, 204, 68, 190, 1, 2, '#3b4740'); both(g, n, '#5b4f40', 200, 22, 430, 168, 72); both(g, n, '#5b4f40', 200, 322, 430, 168, 72); both(g, n, '#302a24', 255, 0, 72, 14, 440); both(g, n, '#302a24', 255, 498, 72, 14, 440); }),
  arched: pairH((g, n) => { bond(g, n, ['#84503d', '#784636', '#8f5a46', '#6e4033', '#96634f', '#7d4b3b'], '#94877a', .05); for (const x of [58, 300]) { glass(g, n, x + 18, 112, 118, 290, 1, 2, '#e4dcca'); arch(g, n, x + 12, 96, 130, 0, 40); both(g, n, '#c7bba4', 252, x + 62, 66, 30, 34); sill(g, n, x + 18, 402, 118); } both(g, n, '#7d5545', 240, 0, 0, 512, 18); }),
  frame: pair((g, n) => { both(g, n, '#8d8b84', 60, 0, 0, 512, 512); for (let y = 0; y < 48; y++) { const l = rr(82, 90); g.fillStyle = `hsl(${rr(38, 52)},10%,${l}%)`; g.fillRect(0, y * 10.67, 512, 9.6); const q = n.createLinearGradient(0, y * 10.67, 0, y * 10.67 + 10); q.addColorStop(0, '#666'); q.addColorStop(1, '#eee'); n.fillStyle = q; n.fillRect(0, y * 10.67, 512, 9.8); } both(g, n, '#c9c4b6', 255, 178, 120, 156, 262); glass(g, n, 196, 138, 120, 226, 1, 2, '#efeadd'); }),
  board: pair((g, n) => { for (let i = 0; i < 32; i++) { const l = rr(38, 54); both(g, n, `hsl(${rr(24, 38)},${rr(9, 18)}%,${l + 12}%)`, 170 + R() * 50 | 0, i * 16, 0, 14.6, 512); for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(25,20,15,${R() * .22})`; g.fillRect(i * 16 + rr(1, 12), rr(0, 400), 1.4, rr(40, 200)); } g.fillStyle = '#231d18'; g.fillRect(i * 16 + 14.6, 0, 1.4, 512); } }),
  loft: pairH((g, n) => { bond(g, n, ['#84503d', '#784636', '#8f5a46', '#6e4033', '#96634f', '#7d4b3b'], '#94877a', .05); both(g, n, '#a59d90', 235, 0, 0, 512, 44); both(g, n, '#a59d90', 235, 0, 0, 30, 512); both(g, n, '#a59d90', 235, 482, 0, 30, 512); glass(g, n, 62, 96, 388, 270, 6, 5, '#59605c'); sill(g, n, 62, 366, 388); }),
  tall: pair((g, n) => { both(g, n, '#cfc7b6', 200, 0, 0, 512, 512); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(90,80,65,${R() * .06})`; g.fillRect(rr(0, 512), rr(0, 512), rr(20, 90), rr(4, 20)); } both(g, n, '#b8ae9b', 250, 0, 0, 512, 26); for (const x of [48, 288]) { glass(g, n, x, 110, 176, 270, 2, 2, '#6a665c'); sill(g, n, x, 380, 176); } }),
  stucco: pair((g, n) => { both(g, n, '#f1ede2', 180, 0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const v = R() * 70 + 150 | 0; both(g, n, `rgba(${R() > .5 ? '255,255,255' : '150,140,120'},.07)`, v, rr(0, 512), rr(0, 512), rr(2, 12), rr(2, 7)); } }),
  iron: pair((g, n) => { for (let i = 0; i < 32; i++) { const q = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0), m = n.createLinearGradient(i * 16, 0, i * 16 + 16, 0); q.addColorStop(0, '#7b7d7a'); q.addColorStop(.5, '#aaaca8'); q.addColorStop(1, '#73756f'); m.addColorStop(0, '#333'); m.addColorStop(.5, '#fff'); m.addColorStop(1, '#333'); g.fillStyle = q; g.fillRect(i * 16, 0, 16, 512); n.fillStyle = m; n.fillRect(i * 16, 0, 16, 512); } for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(120,62,30,${R() * .28})`; g.fillRect(rr(0, 512), rr(0, 300), rr(3, 22), rr(30, 210)); } }),
  stone: pair((g, n) => { both(g, n, '#5f584d', 40, 0, 0, 512, 512); for (let y = 0, r = 0; y < 512; r++) { const h = 32; for (let x = -rr(0, 50); x < 512;) { const w = rr(38, 92), l = rr(54, 72); both(g, n, `hsl(${rr(34, 46)},${rr(8, 16)}%,${l}%)`, 170 + R() * 80 | 0, x + 2, y + 2, w - 4, h - 4); x += w; } y += h; } }),
  lime: pair((g, n) => { both(g, n, '#a39c8c', 60, 0, 0, 512, 512); for (let r = 0; r < 12; r++) for (let q = -1; q < 5; q++) { const l = rr(76, 84); both(g, n, `hsl(${rr(38, 48)},${rr(9, 15)}%,${l}%)`, 205 + R() * 30 | 0, q * 128 + (r % 2) * 64 + 1, r * 42.7 + 1, 126, 40.7); } both(g, n, '#e4ddcd', 250, 0, 0, 512, 20); both(g, n, '#cfc8b7', 245, 104, 92, 304, 330); glass(g, n, 126, 116, 122, 290, 1, 2, '#5b6a5c'); glass(g, n, 264, 116, 122, 290, 1, 2, '#5b6a5c'); sill(g, n, 104, 412, 304); }),
  limewall: pair((g, n) => { both(g, n, '#a39c8c', 60, 0, 0, 512, 512); for (let r = 0; r < 12; r++) for (let q = -1; q < 5; q++) { const l = rr(76, 84); both(g, n, `hsl(${rr(38, 48)},${rr(9, 15)}%,${l}%)`, 205 + R() * 30 | 0, q * 128 + (r % 2) * 64 + 1, r * 42.7 + 1, 126, 40.7); } }),
  roof: pair((g, n) => { both(g, n, '#6d6a64', 128, 0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const l = rr(28, 62); both(g, n, `hsla(35,6%,${l}%,.5)`, R() * 255 | 0, R() * 512, R() * 512, 2.4, 2.4); } for (let i = 1; i < 4; i++) { g.fillStyle = 'rgba(30,28,26,.3)'; g.fillRect(0, i * 128, 512, 4); } }),
  shingle: pair((g, n) => { both(g, n, '#3d3732', 20, 0, 0, 512, 512); for (let r = 0; r < 24; r++) for (let q = -1; q < 26; q++) { const l = rr(26, 44); both(g, n, `hsl(${rr(20, 36)},${rr(6, 14)}%,${l}%)`, 120 + R() * 120 | 0, q * 20.5 + (r % 2) * 10 + R() * 3, r * 21.33, 18.6, 19.6); } }),
  slate: pair((g, n) => { both(g, n, '#4c5557', 20, 0, 0, 512, 512); for (let r = 0; r < 24; r++) for (let q = -1; q < 26; q++) { const l = rr(42, 56); both(g, n, `hsl(${rr(178, 205)},${rr(6, 13)}%,${l}%)`, 130 + R() * 90 | 0, q * 20.5 + (r % 2) * 10, r * 21.33, 19.2, 20.2); } }),
  tile: pair((g, n) => { for (let r = 0; r < 20; r++) for (let q = 0; q < 26; q++) { const x = q * 19.7, y = r * 25.6, l = rr(36, 54), c = g.createLinearGradient(x, 0, x + 19.7, 0), h = rr(9, 24); c.addColorStop(0, `hsl(${h},45%,${l * .5}%)`); c.addColorStop(.5, `hsl(${h},52%,${l}%)`); c.addColorStop(1, `hsl(${h},45%,${l * .5}%)`); g.fillStyle = c; g.fillRect(x, y, 19.7, 25); const m = n.createLinearGradient(x, 0, x + 19.7, 0); m.addColorStop(0, '#111'); m.addColorStop(.5, '#fff'); m.addColorStop(1, '#111'); n.fillStyle = m; n.fillRect(x, y, 19.7, 24); } })
};
const M = {}, bump = {brickwin: 2.4, brick: 1.6, dock: 2.4, shop: 2.4, arched: 2.4, frame: 1.2, board: 1.5, loft: 2.2, tall: 2, stucco: .7, iron: 1.4, stone: 2.6, lime: 1.5, limewall: 1.2, roof: .8, shingle: 1.4, tile: 2, slate: .9, buff: 2.4, tanbrick: 1.6, paint: 1.3, brickA: 1.5, brickB: 1.6, brickC: 1.3, rock: 3.2};
for (const k in P) { M[k] = new T.MeshStandardMaterial({map: tex(P[k][0]), normalMap: normalFrom(P[k][1], bump[k]), roughness: .92, metalness: 0, vertexColors: true, side: k === 'stucco' || k === 'board' ? T.DoubleSide : T.FrontSide}); await 0; }
M.plain ||= new T.MeshStandardMaterial({vertexColors: true, roughness: .88, side: T.DoubleSide});
{ // weathering: broad stains and pale residue on the brick, from world position so it never repeats wall to wall
  const [c, g] = cv(256); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); g.imageSmoothingQuality = 'high'; for (const [n, a] of [[5, 1], [14, .5], [40, .36], [110, .28]]) { const [d, h] = cv(n), im = h.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = R() * 255; im.data.set([v, v, v, 255], i * 4); } h.putImageData(im, 0, 0); g.globalAlpha = a; g.drawImage(d, 0, 0, 256, 256); } const cl = tex(c, false); cl.wrapS = cl.wrapT = T.MirroredRepeatWrapping;
  // kind: 1 brick, 2 wood, 3 metal, 4 stone and plaster, 5 roof, 6 flat trim. win: window rectangles in one texture tile [x0, y0, x1, y1] for shades
  const AGE = {brickA: [1, .34, .42], brickB: [1, .2, .5], brickC: [1, .1, .36], brick: [1, .2, .55], brickwin: [1, .16, .5, [[.137, .254, .39, .742], [.609, .254, .863, .742]]], arched: [1, .16, .5, [[.148, .219, .379, .785], [.621, .219, .852, .785]]], dock: [1, .16, .5], loft: [1, .14, .5], shop: [6, 0, .3], buff: [4, .1, .4, [[.137, .254, .39, .742], [.609, .254, .863, .742]]], tanbrick: [4, .12, .42], tall: [4, .1, .4], paint: [4, .16, .36], rock: [4, 0, .42], stone: [4, 0, .45], lime: [4, 0, .3], limewall: [4, 0, .32], stucco: [4, 0, .26], frame: [2, .34, .34, [[.383, .27, .617, .711]]], board: [2, .55, .42], iron: [3, .5, .4], roof: [5, .25, .4], shingle: [5, .4, .4], slate: [5, .16, .36], tile: [5, .1, .4], plain: [6, .04, .17]};
  for (const k in AGE) { const [kind, res, soot, win] = AGE[k], m = M[k] ||= new T.MeshStandardMaterial({vertexColors: true, roughness: .88, side: T.DoubleSide}), W2 = (win || []).map(r => r.map(v => v.toFixed(3))); m.onBeforeCompile = s => { s.uniforms.wx = {value: cl};
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <begin_vertex>', `#include <begin_vertex>
 vec4 ap=vec4(position,1.); vec3 an=normal;
#ifdef USE_INSTANCING
 ap=instanceMatrix*ap; an=mat3(instanceMatrix)*an;
#endif
 vWp=(modelMatrix*ap).xyz; vWn=an;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWp; varying vec3 vWn; uniform sampler2D wx; float ah(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}`).replace('#include <color_fragment>', `#include <color_fragment>
 vec3 wn=abs(normalize(vWn)); vec2 wu=wn.y>.6?vWp.xz:vec2(vWp.x+vWp.z*.93,vWp.y); float wa=texture2D(wx,wu/vec2(96.,58.)).r, wb=texture2D(wx,wu/vec2(17.,9.)+.31).r, wc=texture2D(wx,wu/vec2(41.,120.)+.6).r;
 float run=texture2D(wx,vec2(wu.x/7.,wu.y/90.)+.17).r, fin=texture2D(wx,wu/vec2(3.1,2.3)).r, lum=dot(diffuseColor.rgb,vec3(.3,.55,.15)); float pr=smoothstep(.5,.68,wa*.62+wb*.38)*${res.toFixed(2)};
 ${kind === 2 ? 'vec3 rs=mix(diffuseColor.rgb*.62,vec3(.19,.175,.155)*(.7+.6*fin),.72); float fl=texture2D(wx,wu/vec2(.9,4.6)).r; pr=max(pr*.55,smoothstep(.55,.66,fl*.5+run*.34+wa*.16)*' + res.toFixed(2) + ');' : kind === 3 ? 'vec3 rs=vec3(.27,.12,.055)*(.7+.6*fin); pr=max(pr,smoothstep(.54,.66,run*.7+wb*.3)*' + (res * 1.3).toFixed(2) + ');' : kind === 5 ? 'vec3 rs=mix(vec3(.115,.13,.075),vec3(.24,.225,.2),wb);' : kind === 1 ? 'vec3 rs=vec3(.44,.36,.29)*(.72+.8*lum);' : 'vec3 rs=vec3(.22,.2,.17);'}
 diffuseColor.rgb=mix(diffuseColor.rgb,rs,clamp(pr,0.,.85)); float sootA=(wc-.5)*1.5+(run-.5)*.8*(1.-wn.y); diffuseColor.rgb*=1.+${soot.toFixed(2)}*clamp(sootA,-1.,.45);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15)))*vec3(1.05,.99,.9),${kind === 1 ? '.1' : '.05'}+.12*wc); diffuseColor.rgb*=.94+.12*fin;
 ${W2.length ? `{ vec2 fc=floor(vMapUv), f=fract(vMapUv); f.y=1.-f.y; ${W2.map((r, i) => `if(f.x>${r[0]}&&f.x<${r[2]}&&f.y>${r[1]}&&f.y<${r[3]}){ float hh=ah(fc+vec2(${i}.37,${i * 5}.1)+floor(vWp.xz/40.)*.013), y=(f.y-${r[1]})/(${r[3]}-${r[1]}), dn=hh<.3?0.:hh<.88?(hh-.3)*1.25:.98; if(y<dn&&min(f.x-${r[0]},${r[2]}-f.x)>.012&&abs(y-.5)>.012) diffuseColor.rgb=mix(vec3(.50,.45,.34),vec3(.30,.335,.27),step(.62,ah(fc+${i}.9)))*(.62+.3*fin)*(1.-.35*smoothstep(dn-.05,dn,y)); }`).join(' ')} }` : ''}`); }; m.customProgramCacheKey = () => 'age' + k; }
  const [e, q] = cv(512, 256), sky = q.createLinearGradient(0, 0, 0, 256); for (const [o, col] of [[0, '#5d86b4'], [.3, '#8fb0cf'], [.47, '#d8dde0'], [.5, '#8a7f70'], [.56, '#4a4238'], [1, '#2c2823']]) sky.addColorStop(o, col); q.fillStyle = sky; q.fillRect(0, 0, 512, 256); for (let i = 0; i < 40; i++) { q.fillStyle = ['#5a3c31', '#6b4a3b', '#4d463c', '#5f6038'][i % 4]; const h = rr(5, 20); q.fillRect(R() * 512, 128 - h, rr(12, 44), h + 4); } const env = tex(e, true, false); env.mapping = T.EquirectangularReflectionMapping;
  M.glass = new T.MeshStandardMaterial({vertexColors: true, roughness: .07, metalness: .85, envMap: env, envMapIntensity: 1}); }
M.metal = new T.MeshStandardMaterial({vertexColors: true, roughness: .45, metalness: .65});

// ---------- batches: one mesh per era and material ----------
const CONF = {D: [.09, .3, .62], I: [.93, .7, .16], G: [.82, .22, .13], x: [.62, .6, .56]}, CHG = {add: [.93, .45, .1], gone: [.42, .25, .62], same: [.7, .68, .64]};
const lin = c => c.map(v => Math.pow(v, 2.2)), hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
const bags = {}, quads = [];
let cur = {e: 'both', id: -1, conf: lin(CONF.x), chg: lin(CHG.same)};
const bag = m => bags[cur.e + '|' + m] ||= {p: [], n: [], u: [], c: [], f: [], g: [], i: []};
const push = (b, x, y, z, nx, ny, nz, u, v, c) => { b.p.push(x, y, z); b.n.push(nx, ny, nz); b.u.push(u, v); b.c.push(...c); b.f.push(...cur.conf); b.g.push(...cur.chg); b.i.push(cur.id); };
const quad = (m, a, b, c, d, uv, col = [1, 1, 1]) => { // counterclockwise seen from outside
  const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), g = bag(m), P4 = [a, b, c, d];
  for (const i of [0, 1, 2, 0, 2, 3]) push(g, P4[i].x, P4[i].y, P4[i].z, n.x, n.y, n.z, uv[i][0], uv[i][1], col);
};
const tri = (m, a, b, c, uv, col = [1, 1, 1]) => { const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(), g = bag(m); [a, b, c].forEach((p, i) => push(g, p.x, p.y, p.z, n.x, n.y, n.z, uv[i][0], uv[i][1], col)); };
const add = (geo, mat4, m, col = [1, 1, 1], us = 1) => {
  const o = geo.index ? geo.toNonIndexed() : geo.clone(); o.applyMatrix4(mat4); const p = o.attributes.position, n = o.attributes.normal, u = o.attributes.uv, g = bag(m);
  for (let i = 0; i < p.count; i++) push(g, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), u ? u.getX(i) * us : 0, u ? u.getY(i) * us : 0, col);
};
const at = (x, y, z, ry = 0, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1));
const box = (x, y, z, w, h, d, m, col, ry = 0, us = 1) => add(new T.BoxGeometry(w, h, d), at(x, y, z, ry), m, col, us);
const cyl = (x, y, z, r0, r1, h, m, col, seg = 12, us = 1) => add(new T.CylinderGeometry(r1, r0, h, seg), at(x, y + h / 2, z), m, col, us);
const wall = (m, xa, za, xb, zb, y0, y1, bay, story, col, base = 0) => {
  const L = Math.hypot(xb - xa, zb - za), u = bay ? Math.max(1, Math.round(L / bay)) : L / 12, v = story ? Math.max(1, Math.round((y1 - y0) / story)) : (y1 - y0) / 12;
  quad(m, V(xa, y0, za), V(xb, y0, zb), V(xb, y1, zb), V(xa, y1, za), [[0, base], [u, base], [u, v + base], [0, v + base]], col);
};
const sides = (x0, z0, x1, z1) => ({S: [x0, z1, x1, z1], E: [x1, z1, x1, z0], N: [x1, z0, x0, z0], W: [x0, z0, x0, z1]});
const flat = (m, x0, z0, x1, z1, y, s, col) => quad(m, V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), [[x0 / s, -z1 / s], [x1 / s, -z1 / s], [x1 / s, -z0 / s], [x0 / s, -z0 / s]], col);
const gable = (m, x0, z0, x1, z1, y, rise, over, end, col, ecol, axis) => {
  const ew = axis ? axis === 'x' : x1 - x0 > z1 - z0, q = (a, b, c, d, L, S) => quad(m, a, b, c, d, [[0, 0], [L / 10, 0], [L / 10, S / 10], [0, S / 10]], col);
  if (ew) {
    const zm = (z0 + z1) / 2, S = Math.hypot(rise, (z1 - z0) / 2 + over), f = -over * rise / ((z1 - z0) / 2);
    q(V(x0 - over, y + f, z1 + over), V(x1 + over, y + f, z1 + over), V(x1 + over, y + rise, zm), V(x0 - over, y + rise, zm), x1 - x0, S);
    q(V(x1 + over, y + f, z0 - over), V(x0 - over, y + f, z0 - over), V(x0 - over, y + rise, zm), V(x1 + over, y + rise, zm), x1 - x0, S);
    const w = (z1 - z0) / 12; tri(end, V(x1, y, z1), V(x1, y, z0), V(x1, y + rise, zm), [[0, .8], [w, .8], [w / 2, .8 + rise / 12]], ecol); tri(end, V(x0, y, z0), V(x0, y, z1), V(x0, y + rise, zm), [[0, .8], [w, .8], [w / 2, .8 + rise / 12]], ecol);
  } else {
    const xm = (x0 + x1) / 2, S = Math.hypot(rise, (x1 - x0) / 2 + over), f = -over * rise / ((x1 - x0) / 2);
    q(V(x1 + over, y + f, z1 + over), V(x1 + over, y + f, z0 - over), V(xm, y + rise, z0 - over), V(xm, y + rise, z1 + over), z1 - z0, S);
    q(V(x0 - over, y + f, z0 - over), V(x0 - over, y + f, z1 + over), V(xm, y + rise, z1 + over), V(xm, y + rise, z0 - over), z1 - z0, S);
    const w = (x1 - x0) / 12; tri(end, V(x0, y, z1), V(x1, y, z1), V(xm, y + rise, z1), [[0, .8], [w, .8], [w / 2, .8 + rise / 12]], ecol); tri(end, V(x1, y, z0), V(x0, y, z0), V(xm, y + rise, z0), [[0, .8], [w, .8], [w / 2, .8 + rise / 12]], ecol);
  }
};
const hip = (m, x0, z0, x1, z1, y, rise, over, col) => {
  x0 -= over; x1 += over; z0 -= over; z1 += over; const w = x1 - x0, d = z1 - z0, k = Math.min(w, d) / 2, a = w > d ? V(x0 + k, y + rise, (z0 + z1) / 2) : V((x0 + x1) / 2, y + rise, z0 + k), b = w > d ? V(x1 - k, y + rise, (z0 + z1) / 2) : V((x0 + x1) / 2, y + rise, z1 - k), S = Math.hypot(k, rise) / 10;
  const A = V(x0, y, z1), C = V(x1, y, z1), D = V(x1, y, z0), E = V(x0, y, z0), Q = (p, q, r, s, L) => quad(m, p, q, r, s, [[0, 0], [L / 10, 0], [(L - k) / 10, S], [k / 10, S]], col), H = (p, q, r, L) => tri(m, p, q, r, [[0, 0], [L / 10, 0], [L / 20, S]], col);
  if (w > d) { Q(A, C, b, a, w); Q(D, E, a, b, w); H(C, D, b, d); H(E, A, a, d); } else { Q(C, D, a, b, d); Q(E, A, b, a, d); H(A, C, b, w); H(D, E, a, w); }
};

// ---------- one-off structures ----------
const mission = (cx, y, z, w, h, ry) => { // curved mission parapet
  const s = new T.Shape(), a = w / 2; s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, h * .3); s.quadraticCurveTo(a * .74, h * .3, a * .7, h * .5); s.quadraticCurveTo(a * .66, h * .74, a * .36, h * .76); s.quadraticCurveTo(a * .3, h, 0, h); s.quadraticCurveTo(-a * .3, h, -a * .36, h * .76); s.quadraticCurveTo(-a * .66, h * .74, -a * .7, h * .5); s.quadraticCurveTo(-a * .74, h * .3, -a, h * .3); s.closePath();
  add(new T.ExtrudeGeometry(s, {depth: 1.4, bevelEnabled: false, curveSegments: 10}), at(cx, y, z, ry), 'stucco', [1, 1, 1], .08);
};
const arcade = (x0, x1, z, y, h, n, d, dir) => { // row of arches with a flat roof behind
  const s = new T.Shape(), L = x1 - x0, b = L / n; s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, h); s.lineTo(0, h); s.closePath();
  for (let i = 0; i < n; i++) { const p = new T.Path(), c = (i + .5) * b, r = b * .36; p.moveTo(c - r, .02); p.lineTo(c - r, h * .45); p.absarc(c, h * .45, r, Math.PI, 0, true); p.lineTo(c + r, .02); p.closePath(); s.holes.push(p); }
  add(new T.ExtrudeGeometry(s, {depth: 1.6, bevelEnabled: false, curveSegments: 8}), at(x0, y, z - .8), 'stucco', [1, 1, 1], .08);
  box((x0 + x1) / 2, y + h - .5, z - dir * d / 2, L, 1, d, 'roof', [1, 1, 1], 0, 3); box((x0 + x1) / 2, y + .25, z - dir * d / 2, L, .5, d, 'plain', hex('#a39a89'));
};
const win = (x, y, z, w, h, ry, c = '#26302f') => { box(x, y, z, w + .8, h + .8, .35, 'plain', hex('#e9e3d3'), ry); box(x, y, z, w, h, .5, 'glass', hex('#7d8a92'), ry); };
const stack = (x, z, y, h, r, m = 'brick', c = [1, 1, 1]) => { cyl(x, y, z, r, r * .62, h, m, c, 20, 5); cyl(x, y + h - 3, z, r * .74, r * .74, 3, 'plain', hex('#3c322b'), 20); smokes.push([x, y + h, z, r, cur.e]); };
const smokes = [];
const P2 = Math.PI / 2;
const school = (q, g0, pav, porch, dormers) => { // red brick on limestone, gabled front pavilions, slate roof
  const y = q.fl, {x0, z0, x1, z1} = q, t = hex('#f6e2d8'), sl = hex('#ffffff'), st = hex('#d6cdb9'), zb = z1 - 6, blk = (a, b, c, d, up) => { const s = sides(a, b, c, d); for (const k in s) { wall('stone', ...s[k], g0, y + 8, 0, 0, [1, 1, 1]); wall('brickwin', ...s[k], y + 8, y + 36, 14, 14, t); wall(k === 'S' ? up : 'brickwin', ...s[k], y + 36, y + 50, 14, 14, t); } for (const h of [8, 36]) box((a + c) / 2, y + h, (b + d) / 2, c - a + .9, .9, d - b + .9, 'plain', st); box((a + c) / 2, y + 49.4, (b + d) / 2, c - a + 2, 1.4, d - b + 2, 'plain', hex('#7d5344')); };
  blk(x0, z0, x1, zb, 'arched'); hip('slate', x0, z0, x1, zb, y + 50, 21, 1.5, sl);
  for (const [a, b, o] of pav) { const zf = zb + o + 1; blk(a, zb - 16, b, zf, 'brickwin'); gable('slate', a, zb - 38, b, zf, y + 50, (b - a) * .56, 1, 'brick', sl, t, 'z'); for (const i of [-1, 1]) win((a + b) / 2 + i * 3, y + 55, zf + .15, 3, 6.4, 0); }
  if (porch) { const [a, b, o] = pav[1], c = (a + b) / 2, zf = zb + o + 1; box(c, y + 3.4, zf + 6, 18, 9, 12, 'stone', [1, 1, 1], 0, 1.2); for (const i of [-1, 1]) for (const j of [2, 11]) box(c + i * 7.6, y + 13, zf + j, 1.6, 11, 1.6, 'plain', st); hip('slate', c - 9, zf, c + 9, zf + 12.6, y + 18.4, 6, 1, sl); for (let i = 0; i < 9; i++) box(c, y + 7 - i * .95, zf + 12.6 + i * 1.3, 11, 1.2, 1.5, 'plain', hex('#bdb5a4')); box(c, y + 12.4, zf + .1, 7, 9, .5, 'plain', hex('#4b3626')); }
  if (dormers) for (const i of [-8, 8]) { const c = (x0 + x1) / 2 + i; box(c, y + 57, zb - 9, 6, 9, 9, 'brick', t, 0, .5); win(c, y + 57, zb - 4.4, 2.6, 5.4, 0); gable('slate', c - 3, zb - 20, c + 3, zb - 4.4, y + 61, 6, .8, 'brick', sl, t, 'z'); }
  for (const f of [.16, .84]) box(lerp(x0, x1, f), y + 66, z0 + 22, 4, 22, 5, 'brick', t, 0, .5);
};
const SPECIAL = {
  newdepot(q, S, g0) {
    const y = q.fl, W = hex('#ffffff'), dk = hex('#4a3a34'), blk = (a, b, c, d, h, m = 'stucco') => { const [x0, z0, x1, z1] = [fx(a), fz(b), fx(c), fz(d)], s = sides(x0, z0, x1, z1); for (const k in s) { wall('stone', ...s[k], g0, y, 0, 0, W); wall(m, ...s[k], y, y + h, 0, 0, W); wall('plain', ...s[k].map((v, i) => v), y, y + 3, 0, 0, dk); } flat('roof', x0 + .7, z0 + .7, x1 - .7, z1 - .7, y + h - 2, 16, W); for (const k in s) { const [a1, b1, c1, d1] = s[k], L = Math.hypot(c1 - a1, d1 - b1), n = L / 11 | 0, ry = Math.atan2(-(d1 - b1), c1 - a1), nxx = -(d1 - b1) / L, nzz = (c1 - a1) / L; for (let i = 0; i < n; i++) { const t = (i + .5) / n, X = a1 + (c1 - a1) * t, Z = b1 + (d1 - b1) * t; win(X + nxx * .1, y + 7.5, Z + nzz * .1, 3.4, 6, ry); box(X + nxx * .6, y + h - 3.4, Z + nzz * .6, .7, .7, 2, 'plain', hex('#6a4a34'), ry); } } return [x0, z0, x1, z1]; };
    blk(49, 543, 74, 590, 15); blk(156, 541, 199, 592, 16); const c = blk(74, 543, 156, 579, 17);
    const [x0, z0, x1, z1] = [fx(84), fz(547), fx(146), fz(573)], y2 = y + 31, s = sides(x0, z0, x1, z1);
    for (const k in s) { wall('stucco', ...s[k], y + 15, y2, 0, 0, W); const [a, b, cc, d] = s[k], L = Math.hypot(cc - a, d - b), n = L / 7.5 | 0, ry = Math.atan2(-(d - b), cc - a); for (let i = 0; i < n; i++) { const t = (i + .5) / n; win(a + (cc - a) * t, y + 23.5, b + (d - b) * t, 3, 7, ry); } }
    gable('tile', x0 + 1, z0 - 2, x1 - 1, z1 + 2, y2, 13, .4, 'stucco', W, W, 'x');
    mission(x0 - .2, y2 - 1, (z0 + z1) / 2, z1 - z0 + 4, 20, -Math.PI / 2); mission(x1 + 1.4, y2 - 1, (z0 + z1) / 2, z1 - z0 + 4, 20, -Math.PI / 2);
    for (const o of [-28, 28]) { mission(q.cx - 10 + o, y2 - 1, z0 - 3, 20, 14, 0); mission(q.cx - 10 + o, y2 - 1, z1 + 2, 20, 14, 0); }
    arcade(fx(90), fx(141), fz(543) - 18, y, 15, 7, 18, -1); arcade(fx(90), fx(141), fz(579) + 18, y, 15, 7, 18, 1);
    const Y = y + .3, gx = fx(212), gz = fz(566); cyl(gx, Y - 3, gz, 9, 9, 4.6, 'stone', W, 24, 3); cyl(gx, Y + 1.2, gz, 8, 8, .5, 'metal', hex('#4b6a72'), 24); cyl(gx, Y + 1, gz, 1, .7, 5, 'stone', W, 10); cyl(gx, Y + 5.6, gz, 1.2, 3.4, 1, 'stone', W, 16);
  },
  olddepot(q, S, g0) {
    const y = q.fl, {x0, z0, x1, z1, cx, cz} = q, c = hex('#d9cba6'), dk = hex('#6d4a35');
    for (const k in S) { wall('stone', ...S[k], g0, y, 0, 0, [1, 1, 1]); wall('frame', ...S[k], y, y + 14, 11, 14, c); wall('frame', ...S[k], y + 14, y + 29, 8.6, 15, c); }
    gable('shingle', x0, z0, x1, z1, y + 29, 17, 4, 'frame', [.9, .85, .82], c, 'x'); gable('shingle', cx + 12, z0 - 4, cx + 36, z1 + 4, y + 27, 15, 2, 'frame', [.9, .85, .82], c, 'z');
    for (const X of [x0 - 4, x1 + 4]) { for (const s of [-1, 1]) add(new T.BoxGeometry(.5, 2.4, 26), at(X, y + 36.4, cz + s * 10, 0, s * .82), 'plain', dk); cyl(X, y + 44, cz, .35, .08, 7, 'plain', dk, 6); }
    for (let i = 0; i < 26; i++) for (const Z of [z0 - .9, z1 + .9]) box(x0 + 2 + i * 4, y + 27.4, Z, .7, 2.4, 1.8, 'plain', dk);
    for (const [a, b, h] of [[x0 - 74, x0, 13], [x1, x1 + 46, 13]]) { const s = sides(a, z0 + 3, b, z1 - 3); for (const k in s) wall('board', ...s[k], g0, y + h, 0, 0, hex('#cdb79c')); gable('shingle', a, z0 + 3, b, z1 - 3, y + h, 5, 1.5, 'board', [1, 1, 1], hex('#cdb79c'), 'x'); }
    const a = x0 - 74, b = x1 + 46; for (const [Z, s] of [[z0, -1], [z1, 1]]) { quad('shingle', ...(s < 0 ? [V(b, y + 11, Z - 13), V(a, y + 11, Z - 13), V(a, y + 13.6, Z), V(b, y + 13.6, Z)] : [V(a, y + 11, Z + 13), V(b, y + 11, Z + 13), V(b, y + 13.6, Z), V(a, y + 13.6, Z)]), [[0, 0], [22, 0], [22, 1.3], [0, 1.3]]); quad('plain', ...(s < 0 ? [V(a, y + 10.8, Z - 13), V(b, y + 10.8, Z - 13), V(b, y + 13.3, Z), V(a, y + 13.3, Z)] : [V(b, y + 10.8, Z + 13), V(a, y + 10.8, Z + 13), V(a, y + 13.3, Z), V(b, y + 13.3, Z)]), [[0, 0], [1, 0], [1, 1], [0, 1]], hex('#8a7a63'));
      for (let i = 0; i <= 18; i++) { const X = lerp(a + 1, b - 1, i / 18); box(X, y + 5.4, Z + s * 12, .6, 11, .6, 'plain', dk); box(X, y + 9.6, Z + s * 10.4, .4, .4, 4, 'plain', dk); } box((a + b) / 2, y - .2, Z + s * 8, b - a, .9, 16, 'board', hex('#cfc3ae'), 0, 8); }
    for (const X of [cx - 20, cx + 44]) box(X, y + 48, cz, 3, 12, 3, 'brick', [1, 1, 1], 0, .4);
  },
  freight(q, S, g0, t) {
    const y = q.fl, xo = fx(125); let s = sides(q.x0, q.z0, xo, q.z1);
    for (const k in s) { wall('stone', ...s[k], y - 3, y + 3, 0, 0, [1, 1, 1]); wall(k === 'N' || k === 'S' ? 'dock' : 'brick', ...s[k], y + 3, y + 17, 26, 14, t); } gable('shingle', q.x0, q.z0, xo, q.z1, y + 17, 6, 3, 'brick', [1, 1, 1], t, 'x');
    s = sides(xo, q.z0, q.x1, q.z1); for (const k in s) { wall('stone', ...s[k], y - 3, y + 2, 0, 0, [1, 1, 1]); wall('brickwin', ...s[k], y + 2, y + 28, 13, 13, t); } gable('shingle', xo, q.z0, q.x1, q.z1, y + 28, 14, 3, 'brick', [1, 1, 1], t, 'x');
    box((q.x0 + xo) / 2, y + 1.6, q.z1 + 5, xo - q.x0, 1, 10, 'board', hex('#cbb99e'), 0, 8); box((q.x0 + xo) / 2, y + 14.5, q.z1 + 7, xo - q.x0, .5, 14, 'shingle', [1, 1, 1], 0, 8); for (const X of [q.x1 - 2, xo + 8]) box(X, y + 38, q.cz, 2.6, 12, 2.6, 'brick', [1, 1, 1], 0, .3);
  },
  power(q, S, g0, t) {
    const y = q.fl; for (const k in S) { wall('stone', ...S[k], g0, y + 3, 0, 0, [1, 1, 1]); wall('arched', ...S[k], y + 3, q.top, 17, 19, t); }
    const X = fx(343), Z = fz(340); if (cur.e === 'a') { for (const d of [-8, 8]) { cyl(X + d, q.top - 4, Z, 2.4, 2.2, 46, 'metal', hex('#4a443f'), 14); smokes.push([X + d, q.top + 42, Z, 3, 'a']); } } else { stack(X, Z, y, 185, 11); for (const d of [-26, -44]) cyl(X + d, q.top - 4, Z, 2.6, 2.4, 52, 'metal', hex('#4a443f'), 14); }
  },
  cool(q, S, g0) { const y = q.fl; for (const k in S) wall('stone', ...S[k], g0, y + 2, 0, 0, [1, 1, 1]); for (let i = 0; i <= 13; i++) for (const Z of [q.z0 + 3, q.cz, q.z1 - 3]) box(lerp(q.x0 + 3, q.x1 - 3, i / 13), y + 12, Z, .9, 24, .9, 'plain', hex('#7a6850')); for (let j = 0; j < 9; j++) for (const [Z, r] of [[q.z0 + 2, .5], [q.z1 - 2, -.5]]) add(new T.BoxGeometry(q.x1 - q.x0 - 4, .35, 2.6), at(q.cx, y + 3.4 + j * 2.5, Z, 0, r), 'board', hex('#cdbfa8'), 8); flat('board', q.x0 + 2, q.z0 + 2, q.x1 - 2, q.z1 - 2, y + 24, 12, hex('#b8a98f')); },
  gas(q) { const r = (q.x1 - q.x0) / 2, y = q.fl, red = hex('#6e3a31'); cyl(q.cx, y - 6, q.cz, r, r, 10, 'brick', [1, 1, 1], 36, 10); cyl(q.cx, y + 4, q.cz, r - 2, r - 2, q.h - 8, 'metal', red, 36); add(new T.SphereGeometry(r * 1.9, 36, 6, 0, 7, 0, .5), at(q.cx, y + q.h - 4 - r * 1.9 * Math.cos(.5), q.cz), 'metal', red); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; box(q.cx + Math.cos(a) * r, y + q.h / 2 + 3, q.cz + Math.sin(a) * r, .9, q.h + 6, .9, 'metal', hex('#3b3431'), -a); } add(new T.TorusGeometry(r, .5, 6, 40), at(q.cx, y + q.h + 6, q.cz, 0, Math.PI / 2), 'metal', hex('#3b3431')); },
  hsW(q, S, g0) { school(q, g0, [[929, 958, 5], [982, 1002, 14], [1028, 1056, 5]], 1, 0); },
  hsC(q, S, g0) { school(q, g0, [[1064, 1094, 5], [1133, 1163, 5]], 0, 1); },
  hsE(q, S, g0) { school(q, g0, [[1171, 1200, 5], [1227, 1247, 14], [1273, 1303, 5]], 1, 0); },
  hsT(q, S, g0) {
    const y = q.fl, {x0, z0, x1, z1, cx, cz} = q, t = hex('#f6e2d8'), sl = hex('#ffffff'), st = hex('#d6cdb9');
    for (const k in S) { wall('stone', ...S[k], g0, y + 8, 0, 0, [1, 1, 1]); wall('brick', ...S[k], y + 8, y + 58, 0, 0, t); wall('brickwin', ...S[k], y + 58, y + 72, 24, 14, t); wall('arched', ...S[k], y + 72, y + 92, 12, 20, t); }
    for (const h of [58, 72, 91]) box(cx, y + h, cz, x1 - x0 + 1.8, 1.4, z1 - z0 + 1.8, 'plain', st); add(new T.ConeGeometry(18.4, 31, 4), at(cx, y + 107.5, cz, Math.PI / 4), 'slate', sl, 4); cyl(cx, y + 122, cz, .3, .2, 6, 'metal', hex('#5d5a52'), 6);
    for (const a of [x0 + 1.4, x1 - 1.4]) for (const b of [z0 + 1.4, z1 - 1.4]) { box(a, y + 94, b, 3.6, 6, 3.6, 'plain', hex('#8a5b4a')); add(new T.ConeGeometry(2.9, 7, 4), at(a, y + 100.4, b, Math.PI / 4), 'slate', sl, 1); }
  },
  hsB(q, S, g0, t) { for (const k in S) wall('brick', ...S[k], g0, q.top, 0, 0, t); flat('roof', q.x0, q.z0, q.x1, q.z1, q.top, 16, [1, 1, 1]); stack(q.cx + 8, q.z0 + 10, q.fl, 132, 7); },
  aud(q, S, g0) { for (const k in S) { wall('limewall', ...S[k], g0, q.fl + 13, 0, 0); wall('lime', ...S[k], q.fl + 13, q.top, 14, 26); } hip('tile', q.x0, q.z0, q.x1, q.z1, q.top, 9, 1.5, hex('#d9a18a')); },
  acad(q, S, g0) { // faces west: long three-story bar, end pavilions, central block with portico
    const y = q.fl, W = [1, 1, 1], st = hex('#e6dfcf'), blk = (x0, z0, x1, z1, h, skip = '') => { const s = sides(x0, z0, x1, z1); for (const k in s) { wall('limewall', ...s[k], g0, y, 0, 0); if (!skip.includes(k)) wall('lime', ...s[k], y, y + 40, 12, 13.33); else wall('limewall', ...s[k], y, y + 40, 0, 0); if (h > 40) wall('limewall', ...s[k], y + 40, y + h, 0, 0); } for (const e of [13.4, h - 2.4]) box((x0 + x1) / 2, y + e, (z0 + z1) / 2, x1 - x0 + (e > 20 ? 4 : 1), e > 20 ? 1.6 : 1, z1 - z0 + (e > 20 ? 4 : 1), 'plain', st); return s; };
    blk(3942, 4596, 4000, 4756, 41); hip('tile', 3942, 4590, 4000, 4762, y + 40, 11, 1.4, hex('#d9a18a'));
    for (const [a, b] of [[4560, 4601], [4751, 4792]]) { blk(3934, a, 4055, b, 45); flat('roof', 3935, a + 1, 4054, b - 1, y + 43.6, 16, W); }
    blk(3916, 4635, 3990, 4713, 53, 'W'); flat('roof', 3917, 4636, 3989, 4712, y + 51.6, 16, W);
    for (let i = 0; i < 5; i++) { const z = 4648.5 + i * 12.75; win(3915.8, y + 31, z, 5, 9, -P2, '#2d3a36'); win(3915.8, y + 19.5, z, 5, 8, -P2, '#2d3a36'); if (i > 0 && i < 4) { box(3915.6, y + 6.4, z, .8, 11, 6.4, 'plain', hex('#4b3626')); box(3915.4, y + 12.6, z, 1.2, 1.6, 8.4, 'plain', st); } } for (const z of [4639.5, 4708.5]) for (const h of [7, 20, 31.5]) win(3915.8, y + h, z, 4, 7.6, -P2, '#2d3a36');
    box(3908, y + .6, 4674, 18, 2.4, 60, 'limewall', W, 0, 3); for (let i = 0; i < 6; i++) box(3897.5 - i * 1.6, y - .2 - i * .62, 4674, 1.8, 2.6, 56, 'plain', hex('#cfc8b8'));
    for (let i = 0; i < 4; i++) { const z = 4651.5 + i * 15; box(3902.6, y + 2.6, z, 5.4, 1.6, 5.4, 'plain', st); cyl(3902.6, y + 3.4, z, 2.05, 1.7, 32, 'plain', hex('#e9e3d5'), 20); box(3902.6, y + 36, z, 5.2, 1.5, 5.2, 'plain', st); }
    box(3908, y + 38.4, 4674, 17, 3.6, 56, 'limewall', W, 0, 3); box(3907.4, y + 40.6, 4674, 19, 1.1, 58.6, 'plain', st); { const f = 3899, A = V(f, y + 41, 4645.4), C = V(f, y + 41, 4702.6), T2 = V(f, y + 51, 4674), g = 3916.4, A2 = V(g, y + 41, 4645.4), C2 = V(g, y + 41, 4702.6), T3 = V(g, y + 51, 4674); tri('limewall', A, C, T2, [[0, 0], [4.6, 0], [2.3, .8]]); quad('plain', C, C2, T3, T2, [[0, 0], [1, 0], [1, 1], [0, 1]], st); quad('plain', A2, A, T2, T3, [[0, 0], [1, 0], [1, 1], [0, 1]], st); }
  },
  colonial(q, S, g0) { // six-story buff brick hotel, two wings and a columned porch facing St. Louis Street
    const y = q.fl, st = hex('#e3dac6'), W = [1, 1, 1], bl = (x0, z0, x1, z1) => { const s = sides(x0, z0, x1, z1); for (const k in s) { wall('stone', ...s[k], g0, y, 0, 0, W); wall(k === 'N' || k === 'E' ? 'shop' : 'tanbrick', ...s[k], y, y + 14, k === 'N' || k === 'E' ? 20 : 0, 14, W); wall('buff', ...s[k], y + 14, y + 74, 14, 12, W); } flat('roof', x0, z0, x1, z1, y + 73, 16, W); box((x0 + x1) / 2, y + 14.4, (z0 + z1) / 2, x1 - x0 + 1.4, 1.3, z1 - z0 + 1.4, 'plain', st); box((x0 + x1) / 2, y + 62, (z0 + z1) / 2, x1 - x0 + 1, .9, z1 - z0 + 1, 'plain', st); box((x0 + x1) / 2, y + 74.4, (z0 + z1) / 2, x1 - x0 + 7, 1.8, z1 - z0 + 7, 'plain', hex('#5c5a4a')); box((x0 + x1) / 2, y + 76.4, (z0 + z1) / 2, x1 - x0 + 1, 3, z1 - z0 + 1, 'tanbrick', W, 0, 3); };
    bl(q.x0, q.z0, q.x0 + 31, q.z1); bl(q.x1 - 31, q.z0, q.x1, q.z1); bl(q.x0 + 28, q.z0 + 30, q.x1 - 28, q.z1); const c = q.cx; box(c, y + 13.4, q.z0 + 13, 27, 2.4, 30, 'plain', st); box(c, y - .4, q.z0 + 13, 27, 1.6, 30, 'plain', hex('#b7ae9c')); for (const x of [-11, -4, 4, 11]) { cyl(c + x, y + .4, q.z0 + .6, 1, .85, 12, 'plain', hex('#f0eadb'), 14); }
  },
  theater(q, S, g0, t) { const y = q.fl, W = [1, 1, 1]; for (const k in S) { wall('stone', ...S[k], g0, y, 0, 0, W); wall(k === 'S' ? 'shop' : 'brick', ...S[k], y, y + 14, k === 'S' ? 26 : 0, 14, k === 'S' ? W : t); wall(k === 'S' ? 'stucco' : 'brick', ...S[k], y + 14, q.top, 0, 0, k === 'S' ? W : t); } flat('roof', q.x0, q.z0, q.x1, q.z1, q.top - 1, 16, W); for (const i of [-1, 0, 1]) { win(q.cx + i * 20, y + 26, q.z1 + .1, 8, 13, 0, '#2d2a33'); mission(q.cx + i * 24, q.top - .5, q.z1 - 1.2, 22, 9, 0); } box(q.cx, y + 15.2, q.z1 + 6, 34, 3, 12, 'plain', hex('#7c2b22')); for (let i = 0; i < 17; i++) box(q.cx - 16 + i * 2, y + 14, q.z1 + 12, .5, .5, .5, 'plain', hex('#ffe9a8')); },
  shrine(q, S, g0) { const y = q.fl, W = [1, 1, 1], tn = hex('#f1e2c8'), gr = hex('#5f7f74'); for (const k in S) { wall('stone', ...S[k], g0, y + 4, 0, 0, W); wall('buff', ...S[k], y + 4, y + 30, 17, 13, tn); wall('tanbrick', ...S[k], y + 30, q.top, 0, 0, tn); } flat('roof', q.x0, q.z0, q.x1, q.z1, q.top - 1, 16, W); for (const X of [q.x0 + 12, q.x1 - 12]) { box(X, y + 28, q.z1 + 2, 22, 72, 16, 'tanbrick', tn, 0, 5); cyl(X, y + 64, q.z1 + 2, 8, 8, 8, 'plain', hex('#e9e0cc'), 16); add(new T.SphereGeometry(8.6, 18, 12, 0, 7, 0, 1.8), at(X, y + 74, q.z1 + 2), 'plain', gr); cyl(X, y + 82, q.z1 + 2, .5, .1, 8, 'metal', hex('#c9b26a'), 6); }
    for (let i = -1; i <= 1; i++) { box(q.cx + i * 20, y + 9, q.z1 + .4, 10, 15, 1, 'plain', hex('#3b2a20')); add(new T.CylinderGeometry(5, 5, 1, 20, 1, false, 0, Math.PI), at(q.cx + i * 20, y + 16.5, q.z1 + .4, 0, P2, 0), 'plain', gr); } box(q.cx, y + 47, q.z1 + 1, 70, 3, 2, 'plain', hex('#e9e0cc')); for (let i = 0; i < 9; i++) add(new T.ConeGeometry(2.4, 6, 4), at(q.cx - 32 + i * 8, y + 54, q.z1, Math.PI / 4), 'plain', hex('#e9e0cc')); },
  kentwood(q, S, g0) { const y = q.fl, W = [1, 1, 1], o = hex('#ffe0c6'), st = hex('#e6dcc8'), bl = (x0, z0, x1, z1, h2) => { const s = sides(x0, z0, x1, z1); for (const k in s) { wall('stone', ...s[k], g0, y, 0, 0, W); wall('brickwin', ...s[k], y, y + h2 - 5, 15, 12.2, o); wall('brick', ...s[k], y + h2 - 5, y + h2, 0, 0, o); } flat('roof', x0, z0, x1, z1, y + h2 - 1.5, 16, W); for (const e of [12.4, h2 - 5]) box((x0 + x1) / 2, y + e, (z0 + z1) / 2, x1 - x0 + 1, 1, z1 - z0 + 1, 'plain', st); }; bl(q.x0, q.z0 + 6, q.x0 + 40, q.z1, 56); bl(q.x1 - 40, q.z0 + 6, q.x1, q.z1, 56); bl(q.x0 + 38, q.z0 + 16, q.x1 - 38, q.z1, 61); bl(q.cx - 26, q.z0 + 8, q.cx + 26, q.z1, 68); for (const i of [-1, 1]) { box(q.cx + i * 40, y + 10, q.z0 + 11, 24, .5, 9, 'plain', hex('#b8452c'), 0); } box(q.cx, y + 7, q.z0 + 3, 12, 14, 10, 'plain', st); box(q.cx, y + 5, q.z0 - 2.2, 7, 10, .6, 'plain', hex('#3b2a20')); },
  fill(q, S, g0) { const y = q.fl, W = [1, 1, 1]; for (const k in S) { wall('stone', ...S[k], g0, y, 0, 0, W); wall('stucco', ...S[k], y, q.top, 0, 0, W); } hip('tile', q.x0, q.z0, q.x1, q.z1, q.top, 7, 2, W); box(q.cx, y + 12.6, q.z1 + 13, 34, 1, 26, 'tile', W, 0, 3); for (const i of [-15, 15]) box(q.cx + i, y + 6, q.z1 + 24, 1.6, 13, 1.6, 'plain', hex('#eee7d6')); win(q.cx - 11, y + 6, q.z1 + .1, 9, 6, 0); win(q.cx + 11, y + 6, q.z1 + .1, 9, 6, 0); box(q.cx, y + 4, q.z1 + .1, 4, 8, .5, 'plain', hex('#4b3626')); for (const i of [-5, 5]) { box(q.cx + i, y + 3.4, q.z1 + 18, 1.8, 6.6, 1.6, 'plain', hex('#b32a20')); cyl(q.cx + i, y + 6.6, q.z1 + 18, .8, .8, 2.6, 'metal', hex('#c9b26a'), 10); add(new T.SphereGeometry(1, 10, 8), at(q.cx + i, y + 10, q.z1 + 18), 'plain', hex('#f6f1e2')); } },
  oldct(q, S, g0, t) { const y = q.fl, W = [1, 1, 1], st = hex('#ece5d4'); for (const k in S) { wall('stone', ...S[k], g0, y, 0, 0, W); wall('arched', ...S[k], y, q.top - 4, 13, 21, t); wall('brick', ...S[k], q.top - 4, q.top, 0, 0, t); } hip('shingle', q.x0, q.z0, q.x1, q.z1, q.top, 11, 2.4, W); box(q.cx, y - .4, q.z1 + 7, 62, 2, 14, 'plain', hex('#bdb5a4')); for (let i = 0; i < 6; i++) cyl(q.cx - 27 + i * 10.8, y + .6, q.z1 + 11.6, 1.9, 1.6, 34, 'plain', st, 16); box(q.cx, y + 36, q.z1 + 7, 64, 3, 15, 'plain', st); { const A = V(q.cx - 33, y + 37.4, q.z1 + 14.6), B2 = V(q.cx + 33, y + 37.4, q.z1 + 14.6), D = V(q.cx, y + 48, q.z1 + 14.6), o = V(0, 0, -26); tri('plain', A, B2, D, [[0, 0], [1, 0], [.5, 1]], st); quad('shingle', B2, B2.clone().add(o), D.clone().add(o), D, [[0, 0], [2, 0], [2, 3], [0, 3]]); quad('shingle', A.clone().add(o), A, D, D.clone().add(o), [[0, 0], [2, 0], [2, 3], [0, 3]]); } box(q.cx, q.top + 12, q.cz, 16, 14, 16, 'plain', st); cyl(q.cx, q.top + 19, q.cz, 6, 6, 9, 'plain', st, 12); add(new T.SphereGeometry(6.6, 16, 8, 0, 7, 0, 1.57), at(q.cx, q.top + 28, q.cz), 'metal', hex('#77858a')); },
  court(q, S, g0) { const y = q.fl, W = [1, 1, 1], st = hex('#e6dfcf'); for (const k in S) { wall('limewall', ...S[k], g0, y + 4, 0, 0, W); wall('lime', ...S[k], y + 4, y + 58, 14, 13.5, W); wall('limewall', ...S[k], y + 58, q.top + 4, 0, 0, W); } flat('roof', q.x0, q.z0, q.x1, q.z1, q.top + 2, 16, W); for (const e of [17.5, 57, 66]) box(q.cx, y + e, q.cz, q.x1 - q.x0 + (e > 50 ? 5 : 1.6), 1.6, q.z1 - q.z0 + (e > 50 ? 5 : 1.6), 'plain', st); const zf = q.z1 + 8; box(q.cx, y + 9, q.z1 + 5, 80, 18, 14, 'limewall', W, 0, 5); for (let i = 0; i < 6; i++) cyl(q.cx - 32 + i * 12.8, y + 18, zf + 1, 2.2, 1.8, 36, 'plain', st, 18); box(q.cx, y + 56, q.z1 + 5, 82, 5, 15, 'plain', st); box(q.cx, y + 63, q.z1 + 4, 76, 9, 12, 'limewall', W, 0, 5); for (let i = 0; i < 8; i++) box(q.cx, y + 7 - i, zf + 5 + i * 1.7, 34, 1.4, 1.9, 'plain', hex('#cfc8b8')); cyl(q.cx, q.top + 3, q.cz, 26, 26, 8, 'limewall', W, 32, 6); add(new T.SphereGeometry(27, 32, 10, 0, 7, 0, 1.1), at(q.cx, q.top - 1, q.cz), 'metal', hex('#8d9a97')); },
  chapel(q, S, g0) { const W = [1, 1, 1], y = q.fl, sl = hex('#e6ecec'); for (const k in S) { wall('stone', ...S[k], g0, q.top, 0, 0, W); } gable('slate', q.x0, q.z0, q.x1, q.z1, q.top, 40, 2.4, 'stone', sl, W, 'x'); for (const [z, f] of [[q.z1, 1], [q.z0, -1]]) for (let i = 0; i < 5; i++) { const x = lerp(q.x0 + 14, q.x1 - 12, i / 4); win(x, y + 17, z + .1 * f, 5, 15, 0, '#3a3f55'); box(x + 9, y + 12, z + 1.6 * f, 3, 26, 4, 'stone', W, 0, .4); } add(new T.CylinderGeometry(9, 9, .8, 24).rotateX(P2), at(q.x0 - .2, y + 42, q.cz, P2), 'plain', hex('#39425a')); box(q.x0 - .3, y + 9, q.cz, .8, 15, 9, 'plain', hex('#4b3020')); const X = q.x0 + 8, Z = q.z1 + 5; box(X, y + 24, Z, 19, 72, 19, 'stone', W, 0, 2.6); for (const k of [0, 1, 2, 3]) win(X + [9.6, 0, -9.6, 0][k], y + 50, Z + [0, 9.6, 0, -9.6][k], 6, 12, k % 2 ? 0 : P2, '#1d1d22'); add(new T.ConeGeometry(14.5, 52, 4), at(X, y + 86, Z, Math.PI / 4), 'slate', sl, 5); cyl(X, y + 111, Z, .3, .3, 7, 'metal', hex('#c9b26a'), 6); },
  college(q, S, g0, t) { const y = q.fl, W = [1, 1, 1], st = hex('#ded5c2'); for (const k in S) { wall('stone', ...S[k], g0, y + 7, 0, 0, W); wall('brickwin', ...S[k], y + 7, q.top, 14, 12.4, t); } for (const e of [7, 19.6, q.h - .6]) box(q.cx, y + e, q.cz, q.x1 - q.x0 + (e > 30 ? 3.4 : .9), 1.1, q.z1 - q.z0 + (e > 30 ? 3.4 : .9), 'plain', st); hip('slate', q.x0, q.z0, q.x1, q.z1, q.top, 17, 2, hex('#e6ecec')); const s = sides(q.x0 - 7, q.cz - 19, q.x0 + 6, q.cz + 19); for (const k in s) { wall('stone', ...s[k], g0, y + 7, 0, 0, W); wall('brickwin', ...s[k], y + 7, q.top + 2, 13, 12.4, t); } gable('slate', q.x0 - 7, q.cz - 19, q.x0 + 26, q.cz + 19, q.top + 2, 13, 1.6, 'brick', hex('#e6ecec'), t, 'x'); for (const i of [-6, 6]) cyl(q.x0 - 12, y + 5, q.cz + i, 1.3, 1.1, 13, 'plain', st, 12); box(q.x0 - 10.6, y + 19, q.cz, 9, 2, 18, 'plain', st); box(q.x0 - 10.6, y + 2, q.cz, 9, 7, 18, 'stone', W, 0, 1); for (let i = 0; i < 8; i++) box(q.x0 - 15.6 - i * 1.4, y + 4.8 - i * .9, q.cz, 1.7, 1.3, 10, 'plain', hex('#c4bcab')); box(q.x0 - 7.2, y + 11, q.cz, .6, 10, 6, 'plain', hex('#4b3626')); },
  quad(q, S, g0) { const y = q.fl, W = [1, 1, 1], st = hex('#e6dfcf'), f = q.f === 'N' ? -1 : 1, zf = f > 0 ? q.z1 : q.z0; for (const k in S) { wall('limewall', ...S[k], g0, y, 0, 0, W); wall('lime', ...S[k], y, y + 40, 12.4, 13.33, W); } box(q.cx, y + 13.4, q.cz, q.x1 - q.x0 + 1, 1, q.z1 - q.z0 + 1, 'plain', st); box(q.cx, y + 40.4, q.cz, q.x1 - q.x0 + 4, 1.8, q.z1 - q.z0 + 4, 'plain', st); hip('tile', q.x0, q.z0, q.x1, q.z1, y + 41, 15, .6, hex('#f0c4b2')); box(q.cx, y + 21, zf + 1.5 * f, 46, 44, 7, 'limewall', W, 0, 4); for (let i = 0; i < 5; i++) { const x = q.cx - 17 + i * 8.5; win(x, y + 31.5, zf + 5.1 * f, 5, 9, 0, '#2d3a36'); win(x, y + 19.5, zf + 5.1 * f, 5, 8, 0, '#2d3a36'); } for (const i of [-8.5, 0, 8.5]) { box(q.cx + i, y + 6, zf + 5.1 * f, 6, 11, .7, 'plain', hex('#4b3626')); add(new T.CylinderGeometry(3.4, 3.4, .8, 16).rotateX(P2), at(q.cx + i, y + 11.6, zf + 5.1 * f), 'plain', st); } box(q.cx, y + 43.6, zf + 1.5 * f, 48, 2, 9, 'plain', st); for (let i = 0; i < 5; i++) box(q.cx, y - .4 - i * .7, zf + (6 + i * 1.6) * f, 34 + i * 2, 1.4, 1.8, 'plain', hex('#cfc8b8')); },
  church(q, S, g0, t) { for (const k in S) { wall('stone', ...S[k], g0, q.fl + 3, 0, 0, [1, 1, 1]); wall('arched', ...S[k], q.fl + 3, q.top, 14, 34, t); } gable('shingle', q.x0, q.z0, q.x1, q.z1, q.top, 24, 2, 'brick', [1, 1, 1], t, 'z'); const X = q.x1 - 8, Z = q.z1 + 4, y = q.fl; for (const k of [0, 1]) { const s = sides(X - 9, Z - 9, X + 9, Z + 9); for (const j in s) k ? wall('arched', ...s[j], y + 48, y + 74, 16, 26, t) : wall('brick', ...s[j], g0, y + 48, 0, 0, t); } add(new T.ConeGeometry(13, 46, 4), at(X, y + 97, Z, Math.PI / 4), 'shingle', hex('#8b9a94'), 4); cyl(X, y + 119, Z, .3, .3, 7, 'metal', hex('#c9b26a'), 6); }
};
const custom = {cool: 1};
const xs = []; Object.assign(SPECIAL, window.brickCity({T, V, K, fx, fz, hex, add, quad, flat, box, cyl, stack, smokes, cur: () => cur, sides, ground, xs}));
// ---------- buildings ----------
await step('Raising the buildings');
const solids = [], sites = {}, tints = ['#ffffff', '#e9d6c6', '#c7aea0', '#fbeedd', '#b79a8c', '#e3dccf', '#d5c2a8'], houseC = ['#ffffff', '#e8e2c8', '#d5dcd6', '#e7d3b4', '#cfc8ba', '#dce0e2', '#c9b79a'];
for (const q of B) {
  if (q.skip) continue;
  const [px0, py0, px1, py1] = q.r, x0 = fx(px0), z0 = fz(py0), x1 = fx(px1), z1 = fz(py1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const hs = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(p => rawH(...p)), lo = Math.min(...hs), hi = Math.max(...hs), g0 = lo - 10, fl = lerp(lo, hi, .6), top = fl + q.h;
  const [c1, c2] = q.c; Object.assign(q, {x0, z0, x1, z1, cx, cz, fl, top});
  const chg = c1 && c2 ? 'same' : c1 ? 'gone' : 'add';
  const eras = c1 && c2 ? (c1 === c2 && !q.two ? ['both'] : ['a', 'b']) : c1 ? ['a'] : ['b'];
  solids.push(q); const s0 = sd;
  for (const e of eras) {
    sd = s0; cur = {e, id: q.id, conf: lin(CONF[e === 'b' ? c2 : c1 || c2]), chg: lin(CHG[chg])};
    const S = sides(x0, z0, x1, z1), t = hex(tints[q.id * 5 % 7]), gm = hex('#ffffff');
    if (q.s === 'wh' || q.s === 'fp' || q.s === 'st' || q.s === 'tall') {
      const up = q.s === 'wh' ? 'brickwin' : q.s === 'fp' ? 'loft' : q.s === 'st' ? 'stone' : 'tall', bay = q.s === 'wh' ? 15 : q.s === 'fp' ? 18 : 15, y1 = fl + Math.min(14, q.h);
      for (const k in S) {
        const party = q.s !== 'tall' && k !== q.f && B.some(o => o !== q && !o.skip && o.c[0] === q.c[0] && ((k === 'S' && Math.abs(o.r[1] - py1) < 2 && o.r[0] < px1 - 3 && o.r[2] > px0 + 3) || (k === 'N' && Math.abs(o.r[3] - py0) < 2 && o.r[0] < px1 - 3 && o.r[2] > px0 + 3)));
        const mU = party && q.s !== 'st' ? 'brick' : up;
        wall('stone', ...S[k], g0, fl, 0, 0, gm); wall(q.s === 'tall' ? 'tall' : party ? 'brick' : q.s === 'st' ? 'stone' : k === q.f || k === 'N' ? 'dock' : mU, ...S[k], fl, y1, mU === 'brick' ? 0 : bay, 14, t);
        if (top - y1 > 5) wall(mU, ...S[k], y1, top, mU === 'brick' ? 0 : bay, 13, t); else if (top > y1) wall('brick', ...S[k], y1, top, 0, 0, t);
      }
    } else if (q.s === 'sf' || q.s === 'hotel') {
      const y1 = fl + Math.min(13.5, q.h - 2);
      for (const k in S) {
        const front = k === q.f || (q.s === 'hotel' && k === 'S') || (q.n.startsWith('Corner') && 'NSEW'.includes(k) && Math.abs({N: cz < 0 ? 9 : z0 - fz(549), S: 9, E: 9, W: 9}[k]) < 1);
        wall('stone', ...S[k], g0, fl, 0, 0, gm);
        wall(front ? 'shop' : 'brick', ...S[k], fl, y1, front ? 20 : 0, 14, front ? [1, 1, 1] : t);
        if (top - y1 > 6) wall(front || k === 'W' || k === 'E' ? 'arched' : 'brick', ...S[k], y1, top, front || k === 'W' || k === 'E' ? 13 : 0, 13, t); else wall('brick', ...S[k], y1, top, 0, 0, t);
        if (front) { const [a, c, d, f] = S[k], L = Math.hypot(d - a, f - c), ry = Math.atan2(-(f - c), d - a), nxx = -(f - c) / L, nzz = (d - a) / L; box((a + d) / 2 + nxx * .9, top - 1.2, (c + f) / 2 + nzz * .9, L + 1.6, 2.2, 2.2, 'plain', hex('#a88f74'), ry); for (let i = 0; i < L / 3; i++) { const w = (i + .5) / (L / 3 | 0 || 1); if (w < 1) box(a + (d - a) * w + nxx * .7, top - 3, c + (f - c) * w + nzz * .7, .7, 1.6, 1.4, 'plain', hex('#8b745d'), ry); }
          if (q.id % 2) { const col = hex(['#8d3a2c', '#dcd3bd', '#365248'][q.id % 3]), aw = Math.min(L - 3, 30); const A = V((a + d) / 2 - (d - a) / L * aw / 2, 0, (c + f) / 2 - (f - c) / L * aw / 2), C = V((a + d) / 2 + (d - a) / L * aw / 2, 0, (c + f) / 2 + (f - c) / L * aw / 2), o = V(nxx * 6, 0, nzz * 6), yA = V(0, fl + 11.2, 0), yB = V(0, fl + 8, 0); quad('plain', A.clone().add(o).add(yB), C.clone().add(o).add(yB), C.clone().add(yA), A.clone().add(yA), [[0, 0], [1, 0], [1, 1], [0, 1]], col); } }
      }
    } else if (q.s === 'sh' || q.s === 'ir') { const m = q.s === 'ir' ? 'iron' : 'board'; for (const k in S) wall(m, ...S[k], g0, top, 0, 0, m === 'board' ? hex(['#ffffff', '#d8c9b4', '#b9b4aa', '#c98f78'][q.id % 4]) : gm); box(cx, fl + 5, k0(q)[1], 9, 10, .5, 'plain', hex('#2b2622'), k0(q)[2]); if (q.s === 'ir') { cyl(cx, top + 4, cz, 2.6, 2.2, 20, 'iron', gm); } }
    else if (q.s === 'fr') house(q, S, g0, hex(houseC[q.id * 5 % 7]));
    // roofs
    const rc = hex(['#ffffff', '#dcd6cc', '#c9c4be'][q.id % 3]);
    if (q.roof === 'flat' && !custom[q.s]) {
      flat('roof', x0 + .8, z0 + .8, x1 - .8, z1 - .8, top - 2.4, 16, rc); const pm = q.s === 'tall' ? 'tall' : 'brick';
      box(cx, top - 1, z0 + .5, x1 - x0, 3, 1, 'plain', hex(q.s === 'tall' ? '#b9ae98' : '#7b5243')); box(cx, top - 1, z1 - .5, x1 - x0, 3, 1, 'plain', hex(q.s === 'tall' ? '#b9ae98' : '#7b5243')); box(x0 + .5, top - 1, cz, 1, 3, z1 - z0, 'plain', hex(q.s === 'tall' ? '#b9ae98' : '#7b5243')); box(x1 - .5, top - 1, cz, 1, 3, z1 - z0, 'plain', hex(q.s === 'tall' ? '#b9ae98' : '#7b5243'));
      const n = Math.min(4, (x1 - x0) * (z1 - z0) / 2600 | 0); for (let i = 0; i < n; i++) { const X = rr(x0 + 6, x1 - 6), Z = rr(z0 + 6, z1 - 6); R() > .5 ? box(X, top + 1, Z, 2.6, 7, 2.6, 'brick', t, 0, .3) : box(X, top - .6, Z, 7, 3.6, 5, 'plain', hex('#6b6a62')); }
    } else if (q.roof === 'low') gable(q.s === 'wh' ? 'roof' : 'shingle', x0, z0, x1, z1, top, Math.min(x1 - x0, z1 - z0) * .13, 1.6, q.s === 'wh' ? 'brick' : 'board', rc, t);
    else if (q.roof === 'gable' && q.s !== 'church') gable(q.s === 'ir' ? 'iron' : 'shingle', x0, z0, x1, z1, top, Math.min(x1 - x0, z1 - z0) * (q.s === 'fr' ? .42 : .27), 1.5, q.s === 'fr' ? 'frame' : q.s === 'ir' ? 'iron' : 'board', q.s === 'ir' ? gm : rc, q.s === 'fr' ? hex(houseC[q.id * 5 % 7]) : hex('#d8c9b4'));
    else if (q.roof === 'hip' && q.s === 'fr') hip('shingle', x0, z0, x1, z1, top, Math.min(x1 - x0, z1 - z0) * .36, 1.6, rc);
    if (SPECIAL[q.s]) SPECIAL[q.s](q, S, g0, t);
  }
  if (q.id % 12 === 0) await step('Raising the buildings', q.id / B.length);
}
function k0(q) { return q.f === 'S' ? [q.cx, q.z1 + .1, 0] : q.f === 'N' ? [q.cx, q.z0 - .1, 0] : [q.cx, q.z1 + .1, 0]; }
function house(q, S, g0, c) {
  const {x0, z0, x1, z1, cx, cz, fl, top} = q; for (const k in S) { wall('brick', ...S[k], g0, fl + .6, 0, 0); wall('frame', ...S[k], fl + .6, top, 12, 10, c); }
  const s = q.f === 'N' ? -1 : 1, ew = q.f === 'E', w = Math.min(22, ew ? z1 - z0 : x1 - x0) - 2;
  const px = ew ? x1 + 3.4 : cx, pz = ew ? cz : (s > 0 ? z1 : z0) + 3.4 * s;
  box(px, fl + .2, pz, ew ? 6.8 : w, 1.2, ew ? w : 6.8, 'plain', hex('#8c8576')); box(px, fl + 9, pz, ew ? 8 : w + 1.4, .5, ew ? w + 1.4 : 8, 'shingle', hex('#cfcac0'));
  for (const i of [-1, -.33, .33, 1]) box(ew ? x1 + 6.4 : cx + i * (w / 2 - .5), fl + 4.8, ew ? cz + i * (w / 2 - .5) : (s > 0 ? z1 : z0) + 6.4 * s, .5, 8.4, .5, 'plain', hex('#efeadc'));
  box(ew ? x1 + .1 : cx + 3, fl + 4.2, ew ? cz + 3 : (s > 0 ? z1 : z0) + .1 * s, ew ? .4 : 3.2, 7, ew ? 3.2 : .4, 'plain', hex('#4a3426')); box(cx + 3, top + 6, cz, 2.2, 14, 2.2, 'brick', [1, 1, 1], 0, .3);
}

// ---------- creek: water, banks, walls, bridges ----------
await step('Filling the creek');
cur = {e: 'both', id: -1, conf: lin(CONF.I), chg: lin(CHG.same)};
const nrm = i => { const a = creek[Math.max(0, i - 1)], b = creek[Math.min(creek.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
{
  const p = [], u = [], ix = []; let L = 0;
  creek.forEach((c, i) => { const [a, b] = nrm(i), w = CW + 3.5; if (i) L += c.distanceTo(creek[i - 1]); p.push(c.x + a * w, water[i], c.z + b * w, c.x - a * w, water[i], c.z - b * w); u.push(0, L / 24, 1.2, L / 24); if (i && !inCross(i - 1)) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals();
  const [a, q] = cv(256); q.fillStyle = '#808080'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { q.strokeStyle = `rgba(${R() > .5 ? '255,255,255' : '0,0,0'},.12)`; q.lineWidth = rr(1, 4); q.beginPath(); const x = R() * 256, y = R() * 256; q.moveTo(x, y); q.quadraticCurveTo(x + 9, y + 12, x + rr(-6, 14), y + 30); q.stroke(); }
  scene.userData.water = new T.Mesh(g, new T.MeshStandardMaterial({color: '#57584a', roughness: .16, metalness: .25, normalMap: normalFrom(a, 2.4), side: T.DoubleSide})); scene.userData.water.receiveShadow = true; scene.add(scene.userData.water);
}
const banks = [];
for (let i = 0; i < creek.length - 1; i++) { // rubble retaining walls through town
  if (inCross(i) || !walled(creek[i].x)) continue; const [a, b] = nrm(i), [c, d] = nrm(i + 1), p = creek[i], q = creek[i + 1], w = CW + 1.2;
  for (const s of [1, -1]) { const A = V(p.x + a * w * s, 0, p.z + b * w * s), C = V(q.x + c * w * s, 0, q.z + d * w * s), ya = rawH(A.x, A.z) + .8, yc = rawH(C.x, C.z) + .8, A2 = V(p.x + a * (w + 2.2) * s, ya, p.z + b * (w + 2.2) * s), C2 = V(q.x + c * (w + 2.2) * s, yc, q.z + d * (w + 2.2) * s); const uu = i * 14 / 12, f = [V(A.x, water[i] - 3, A.z), V(C.x, water[i + 1] - 3, C.z), V(C.x, yc, C.z), V(A.x, ya, A.z)], uv = [[uu, 0], [uu + 1.17, 0], [uu + 1.17, .85], [uu, .85]];
    s > 0 ? quad('stone', f[1], f[0], f[3], f[2], [uv[1], uv[0], uv[3], uv[2]]) : quad('stone', ...f, uv); const A3 = V(p.x + a * (w + 13) * s, rawH(p.x + a * (w + 13) * s, p.z + b * (w + 13) * s) - .15, p.z + b * (w + 13) * s), C3 = V(q.x + c * (w + 13) * s, rawH(q.x + c * (w + 13) * s, q.z + d * (w + 13) * s) - .15, q.z + d * (w + 13) * s), A4 = A2.clone(), C4 = C2.clone(); A4.y -= .7; C4.y -= .7; banks.push(...(s > 0 ? [A4, A3, C3, A4, C3, C4] : [C4, C3, A3, C4, A3, A4]));
    s > 0 ? quad('stone', f[3], A2, C2, f[2], [[0, 0], [0, .2], [1, .2], [1, 0]]) : quad('stone', f[2], C2, A2, f[3], [[0, 0], [0, .2], [1, .2], [1, 0]]); }
}
for (const c of cross) for (const [i, s] of [[c.a, 1], [c.b, -1]]) { // arched headwall and parapet at each bridge face
  const p = creek[i], [a, b] = nrm(i), ry = Math.atan2(-b, a), y = Math.max(rawH(p.x, p.z), rawH(p.x + a * 16, p.z + b * 16)), w = 17, wy = water[i] - 3, sh = new T.Shape(), hh = y + 3.4 - wy, r = CW - .6, top = Math.min(hh - 5, 9.5);
  sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(w, hh); sh.lineTo(-w, hh); sh.closePath(); const h = new T.Path(); h.moveTo(-r, .05); h.lineTo(-r, top * .35); h.quadraticCurveTo(-r, top, 0, top); h.quadraticCurveTo(r, top, r, top * .35); h.lineTo(r, .05); h.closePath(); sh.holes.push(h);
  const d = creek[Math.min(creek.length - 1, i + 1)].clone().sub(creek[Math.max(0, i - 1)]).normalize();
  add(new T.ExtrudeGeometry(sh, {depth: 1.8, bevelEnabled: false}), at(p.x - d.x * s * 2 , wy, p.z - d.z * s * 2, ry), 'stone', [1, 1, 1], .09); box(p.x + d.x * s * 3.6, wy + 4, p.z + d.z * s * 3.6, 24, 12, .4, 'plain', [.012, .012, .014], ry);
}

// ---------- rails ----------
await step('Laying track');
const ties = [], steel = hex('#8b8580');
for (const r of J.rails) {
  const pts = poly(r.p, 8), street = r.w.startsWith('Phelps') || (p => p.x > fx(275) && p.z < fz(532) && p.z > fz(500)); let acc = 0;
  for (const s of [-2.35, 2.35]) for (let i = 0; i < pts.length - 1; i++) {
    const n = k => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z); return [-(b.z - a.z) / l, (b.x - a.x) / l]; }, [a, b] = n(i), [c, d] = n(i + 1), p = pts[i], q = pts[i + 1], yp = Math.max(ground(p.x, p.z), rawH(p.x, p.z) - .3) + .62, yq = Math.max(ground(q.x, q.z), rawH(q.x, q.z) - .3) + .62, at2 = (P, m, o, y) => V(P.x + m[0] * (s + o), y, P.z + m[1] * (s + o)), A = [a, b], C = [c, d];
    quad('metal', at2(p, A, .13, yp), at2(q, C, .13, yq), at2(q, C, -.13, yq), at2(p, A, -.13, yp), [[0, 0], [1, 0], [1, 1], [0, 1]], steel); for (const o of [.13, -.13]) quad('plain', at2(p, A, o, yp - .5), at2(q, C, o, yq - .5), at2(q, C, o, yq), at2(p, A, o, yp), [[0, 0], [1, 0], [1, 1], [0, 1]], hex('#4d3d33'));
    if (s > 0) { const L = p.distanceTo(q); for (; acc < L; acc += 2.1) { const t = acc / L, X = lerp(p.x, q.x, t), Z = lerp(p.z, q.z, t), y = lerp(yp, yq, t) - .62; ties.push([X, y + (typeof street === 'function' && !street({x: X, z: Z}) ? .12 : -.14), Z, Math.atan2(-(q.z - p.z), q.x - p.x)]); } acc -= L; }
  }
}
const tie = new T.InstancedMesh(new T.BoxGeometry(.75, .5, 8.4), new T.MeshStandardMaterial({color: '#54453a', roughness: 1}), ties.length); ties.forEach((t, i) => tie.setMatrixAt(i, at(t[0], t[1], t[2], t[3]))); tie.receiveShadow = true; scene.add(tie);
cur = {e: 'both', id: -1, conf: lin(CONF.I), chg: lin(CHG.same)};
{ const bl = poly(J.streets[8][2], 10); for (const o of [-8, -3.3, 3.3, 8]) for (let i = 0; i < bl.length - 1; i++) { const p = bl[i], q = bl[i + 1]; quad('metal', V(p.x + o - .15, ground(p.x + o, p.z) + .12, p.z), V(q.x + o - .15, ground(q.x + o, q.z) + .12, q.z), V(q.x + o + .15, ground(q.x + o, q.z) + .12, q.z), V(p.x + o + .15, ground(p.x + o, p.z) + .12, p.z), [[0, 0], [1, 0], [1, 1], [0, 1]], steel); } }

// ---------- poles and wires ----------
const wires = [], pole = (x, z, arms, ry) => { const y = ground(x, z), h = 34; cyl(x, y - 2, z, .55, .38, h + 2, 'plain', hex('#5e4c3d'), 7); for (let a = 0; a < arms; a++) { box(x, y + h - 1.6 - a * 2.6, z, 8, .4, .4, 'plain', hex('#6a5746'), ry); } return [x, y + h - 1.2, z, ry, arms]; };
const line = ps => { for (let i = 0; i < ps.length - 1; i++) for (let a = 0; a < ps[i][4]; a++) for (const o of [-3.6, -2.2, 2.2, 3.6]) { const p = ps[i], q = ps[i + 1], c = Math.cos(p[3]), s = -Math.sin(p[3]); let L; for (let k = 0; k <= 6; k++) { const t = k / 6, w = [lerp(p[0], q[0], t) + c * o, lerp(p[1], q[1], t) - a * 2.6 - 2.6 * 4 * t * (1 - t), lerp(p[2], q[2], t) + s * o]; if (L) wires.push(...L, ...w); L = w; } } };
const bx = z => { const p = J.streets[8][2]; let i = 0; while (i < p.length - 2 && fz(p[i + 1][1]) < z) i++; return lerp(fx(p[i][0]), fx(p[i + 1][0]), clamp((z - fz(p[i][1])) / (fz(p[i + 1][1]) - fz(p[i][1])), 0, 1)); };
for (const s of [-1, 1]) { const ps = []; for (let z = fz(60); z < fz(900); z += 105) { if (Math.abs(z - fz(522)) < 40 || Math.abs(z - fz(627)) < 24 || Math.abs(z - fz(306)) < 34) continue; ps.push(pole(bx(z) + s * 27, z, 3, 0)); } line(ps); ps.forEach(p => { if (s < 0) wires.push(p[0], p[1] - 14, p[2], p[0] + 54, p[1] - 14, p[2]); }); for (const o of [-5.6, 5.6]) for (let i = 0; i < ps.length - 1; i++) wires.push(bx(ps[i][2]) + o, ps[i][1] - 15, ps[i][2], bx(ps[i + 1][2]) + o, ps[i + 1][1] - 15, ps[i + 1][2]); }
for (const [z, a, b] of [[533, 285, 940], [300, 280, 930], [531, 1010, 1400]]) { const ps = []; for (let x = fx(a); x < fx(b); x += 120) { if (Math.abs(x - fx(641)) < 34 || Math.abs(x - fx(1137)) < 40) continue; ps.push(pole(x, fz(z), 2, Math.PI / 2)); } line(ps); }
{ const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(wires, 3)); scene.add(new T.LineSegments(g, new T.LineBasicMaterial({color: '#1d1a18', transparent: true, opacity: .55}))); }

// ---------- trains, wagons, cars ----------
const X4 = (x, z, ry, y) => new T.Matrix4().compose(V(x, y ?? ground(x, z), z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1));
const part = (m4, geo, x, y, z, m, col, ry = 0, rx = 0, us = 1) => add(geo, m4.clone().multiply(at(x, y, z, ry, rx)), m, hex(col), us), bg = (a, b, c) => new T.BoxGeometry(a, b, c), wg = (r, w, n = 14) => new T.CylinderGeometry(r, r, w, n);
const onRail = (k, s) => { const p = J.rails[k].p, c = poly(p, 8), x = fx(s); let i = 0; while (i < c.length - 2 && c[i + 1].x < x) i++; const a = c[i], b = c[i + 1], t = clamp((x - a.x) / (b.x - a.x), 0, 1), z = lerp(a.z, b.z, t); return X4(x, z, Math.atan2(-(b.z - a.z), b.x - a.x), Math.max(ground(x, z), rawH(x, z) - .3) + .62); };
const boxcar = (k, s, col) => { const m = onRail(k, s); part(m, bg(36, 9, 9), 0, 8.2, 0, 'board', col, 0, 0, 3); part(m, bg(37, .6, 9.8), 0, 12.9, 0, 'plain', '#4b4039'); part(m, bg(6, 8, 9.3), 0, 8, 0, 'board', col, 0, 0, 1); part(m, bg(35, .8, 1.2), 0, 3.2, 0, 'plain', '#2b2623'); for (const X of [-12.5, 12.5]) for (const d of [-2.7, 2.7]) for (const s2 of [-2.35, 2.35]) part(m, wg(1.4, .5), X + d, 1.4, s2, 'metal', '#3d3733', 0, Math.PI / 2); };
const coach = (k, s, col) => { const m = onRail(k, s); part(m, bg(62, 8, 9.6), 0, 8.4, 0, 'plain', col); part(m, bg(62.6, .9, 10), 0, 12.8, 0, 'plain', '#2e2b29'); part(m, bg(60, 1.6, 5), 0, 14, 0, 'plain', '#2e2b29'); for (let i = 0; i < 15; i++) for (const z of [-4.85, 4.85]) part(m, bg(2.4, 3, .15), -28 + i * 4, 9.4, z, 'metal', '#38454a'); for (const X of [-24, 24]) for (const d of [-4, 0, 4]) for (const z of [-2.35, 2.35]) part(m, wg(1.45, .5), X + d, 1.45, z, 'metal', '#3d3733', 0, Math.PI / 2); };
const loco = (k, s, dir, e) => {
  const m = onRail(k, s).multiply(new T.Matrix4().makeRotationY(dir < 0 ? Math.PI : 0)), bk = '#2c2b2d'; const c = (r, w, x, y, z = 0) => part(m, wg(r, w, 20).rotateZ(Math.PI / 2), x, y, z, 'metal', bk);
  c(3.1, 26, 4, 8.6); c(3.3, 5, 17.5, 8.6); part(m, wg(1.1, 5), 17.6, 13.8, 0, 'metal', bk); part(m, wg(1.5, 1), 17.6, 16.4, 0, 'metal', bk); part(m, wg(1.5, 2.6), 9, 12.4, 0, 'metal', '#2a2828'); part(m, wg(1.3, 2.2), 1, 12.3, 0, 'metal', '#9a7b3d'); part(m, bg(10, 9.6, 9.4), -13, 9.4, 0, 'plain', bk); part(m, bg(12, .7, 10.4), -13.6, 14.5, 0, 'plain', bk); part(m, bg(5, 3.4, .2), -13, 11, 4.72, 'metal', '#495559'); part(m, bg(5, 3.4, .2), -13, 11, -4.72, 'metal', '#495559'); part(m, bg(40, 1, 8.6), 1, 5.2, 0, 'plain', '#262322'); part(m, bg(1.4, 2.6, 8), 21.6, 2.4, 0, 'plain', '#5d2c22'); c(1.1, 1.4, 20.6, 12.4);
  for (const z of [-2.5, 2.5]) { for (const X of [-6.4, 0, 6.4]) part(m, wg(2.85, .6, 22), X, 2.85, z, 'metal', '#34302e', 0, Math.PI / 2); for (const X of [12, 16]) part(m, wg(1.3, .5), X, 1.3, z, 'metal', '#34302e', 0, Math.PI / 2); part(m, bg(15, .5, .35), 0, 2.5, z * 1.22, 'metal', '#a8a29a'); part(m, bg(6, 2.6, 2.4), 13.6, 3.6, z * 1.5, 'metal', bk); }
  part(m, bg(21, 7, 9), -31, 7.6, 0, 'plain', bk); part(m, bg(12, 2, 7), -28, 11.6, 0, 'plain', '#1c1b1b'); for (const X of [-37, -33, -28, -24]) for (const z of [-2.35, 2.35]) part(m, wg(1.4, .5), X, 1.4, z, 'metal', '#34302e', 0, Math.PI / 2);
  const p = V(17.6, 17, 0).applyMatrix4(m); smokes.push([p.x, p.y, p.z, 2.2, e]);
};
await step('Setting out trains, wagons and cars');
const era1 = e => cur = {e, id: -1, conf: lin(CONF.G), chg: lin(e === 'both' ? CHG.same : e === 'a' ? CHG.gone : CHG.add)};
era1('both'); [[7, -40, '#8a4433'], [7, -16, '#7a5a40'], [7, 32, '#8a4433'], [7, 56, '#6b4a3a'], [8, 100, '#8a4433'], [8, 124, '#7a3b30'], [9, 10, '#7a5a40'], [9, 34, '#8a4433'], [2, 660, '#8a4433'], [2, 800, '#7a5a40'], [3, 380, '#6b4a3a'], [11, 90, '#5c5148'], [11, 114, '#8a4433'], [13, 690, '#7a5a40'], [13, 780, '#8a4433'], [0, 700, '#8a4433'], [0, 724, '#7a5a40']].forEach(a => boxcar(...a));
era1('a'); loco(0, 178, 1, 'a'); [128, 90, 52, 14].forEach(s => coach(0, s, '#3b2a22')); loco(12, 830, -1, 'a');
era1('b'); loco(0, 186, 1, 'b'); [136, 98, 60, 22].forEach(s => coach(0, s, '#26332c')); loco(6, 420, -1, 'b');
era1('both'); for (let i = 0; i < 26; i++) { const x = fx(rr(440, 610)), z = fz(rr(566, 598)); if (B.some(q => x > q.x0 - 6 && x < q.x1 + 6 && z > q.z0 - 6 && z < q.z1 + 6)) continue; add(new T.ConeGeometry(rr(6, 12), rr(4, 9), 9), at(x, ground(x, z) + 2, z, R() * 6), 'plain', hex('#191817')); }
for (let i = 0; i < 22; i++) { const x = fx(330 + i % 8 * 9), z = fz(669 - (i / 8 | 0) * 6), h = rr(3, 8); box(x, ground(x, z) + h / 2, z, 13, h, 7, 'board', hex('#e8cf9f'), 0, 1.2); }

{ // people, flagpoles, lamps and planting
  era1('both'); const flag = (x, z, h) => { const y = ground(x, z); cyl(x, y - 1, z, .32, .16, h + 1, 'metal', hex('#d8d4c8'), 8); add(new T.SphereGeometry(.45, 8, 6), at(x, y + h, z), 'metal', hex('#d1b45a')); for (let i = 0; i < 13; i++) for (let k = 0; k < 6; k++) { const w = v => Math.sin(v * 1.2) * .7, X = v => x + .3 + v * 1.7, yy = y + h - 1 - i * .5; if (k < 2 && i < 7) continue; quad('plain', V(X(k), yy - .5, z + w(k)), V(X(k + 1), yy - .5, z + w(k + 1)), V(X(k + 1), yy, z + w(k + 1)), V(X(k), yy, z + w(k)), [[0, 0], [1, 0], [1, 1], [0, 1]], hex(i % 2 ? '#efe9dc' : '#a32a2c')); } quad('plain', V(x + .3, y + h - 4.5, z), V(x + 3.7, y + h - 4.5, z + Math.sin(2.4) * .7), V(x + 3.7, y + h - 1, z + Math.sin(2.4) * .7), V(x + .3, y + h - 1, z), [[0, 0], [1, 0], [1, 1], [0, 1]], hex('#2b3559')); };
  flag(1118, -2326, 52); flag(3840, 4674, 56);
  const lamp = (x, z) => { const y = ground(x, z); cyl(x, y - 1, z, .42, .22, 12, 'metal', hex('#2f3a36'), 8); cyl(x, y, z, .8, .5, 1.6, 'metal', hex('#2f3a36'), 8); add(new T.SphereGeometry(.95, 12, 10), at(x, y + 12, z), 'plain', hex('#f3edda')); }; for (const [x, z] of [[950, -2290], [1040, -2314], [1160, -2270], [1262, -2272], [1300, -2330]]) lamp(x, z); for (let x = 3000; x < 3880; x += 110) for (const s of [-13, 13]) lamp(x, 4674 + s); for (let z = 640; z < 780; z += 60) for (const s of [-26, 46]) lamp(s, z); for (const [x, z] of [[-105, 795], [105, 795], [-105, 1005], [105, 1005], [0, 795], [0, 1005]]) lamp(x, z);
  const bush = (x, z, s) => { const g = new T.IcosahedronGeometry(s, 1); add(g, at(x, ground(x, z) + s * .55, z, R() * 6), 'plain', hex(['#4d5b34', '#5b6638', '#46543a', '#6d6a3a'][R() * 4 | 0])); }; for (let x = 932; x < 1300; x += 7) if (!(x > 978 && x < 1008) && !(x > 1224 && x < 1250) && !(x > 1056 && x < 1064) && !(x > 1163 && x < 1171)) bush(x, -2360 + rr(-.6, 1.6) + (x > 1171 ? 5 : 0), rr(1.6, 2.8)); for (let z = 4604; z < 4750; z += 6.5) if (z < 4630 || z > 4718) bush(3936, z, rr(1.6, 2.7)); for (const [a, b] of [[4562, 4600], [4752, 4790]]) for (let z = a; z < b; z += 7) bush(3928, z, rr(1.6, 2.6));
  const bench = (x, z, ry) => { const m = new T.Matrix4().compose(V(x, ground(x, z), z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(1, 1, 1)); part(m, bg(6, .3, 1.5), 0, 1.5, 0, 'plain', '#6b4f36'); part(m, bg(6, 1.4, .2), 0, 2.6, -.8, 'plain', '#6b4f36'); for (const s of [-2.4, 2.4]) part(m, bg(.3, 1.5, 1.4), s, .75, 0, 'plain', '#2f2f2f'); }; for (const [x, z, r2] of [[1000, -2296, 0], [1080, -2296, 0], [1145, -2252, 1], [3500, 4692, 3.14], [3620, 4656, 0], [3740, 4692, 3.14], [-60, 840, 0], [60, 840, 0], [-60, 960, 3.14], [60, 960, 3.14]]) bench(x, z, r2);
}
// ---------- batch meshes ----------
await step('Assembling the scene');
const meshes = [], G1 = ['position', 'normal', 'uv', 'color', 'cf', 'cg', 'bid'];
for (const key in bags) {
  const [e, m] = key.split('|'), b = bags[key], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2));
  const u8 = a => new T.BufferAttribute(new Uint8Array(a.map(v => clamp(Math.round(v * 255), 0, 255))), 3, true); g.userData = {nat: u8(b.c), conf: u8(b.f), chg: u8(b.g), ids: new Int16Array(b.i)}; g.setAttribute('color', g.userData.nat);
  const me = new T.Mesh(g, M[m]); me.userData.mat = M[m]; me.castShadow = me.receiveShadow = true; me.frustumCulled = false; era[e].add(me); meshes.push(me); bags[key] = 0;
}
const sign = (text, w, h, era2, fg, bgc) => { const [c, g] = cv(1024, Math.max(48, Math.round(1024 * h / w))); if (bgc) { g.fillStyle = bgc; g.fillRect(0, 0, c.width, c.height); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = c.height * .74; g.font = `700 ${s}px "Besley", Georgia, serif`; const mw = g.measureText(text).width; if (mw > 960) { s *= 960 / mw; g.font = `700 ${s}px "Besley", Georgia, serif`; } g.fillText(text, 512, c.height * .53); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(0,0,0,${R() * .5})`; R() > .35 ? g.fillRect(R() * 1024, R() * c.height, rr(1, 9), rr(1, 4)) : g.fillRect(R() * 1024, 0, rr(1, 3), c.height * R()); } g.globalCompositeOperation = 'source-over'; const t = tex(c, true, false), me = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({map: t, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, opacity: .92})); me.receiveShadow = true; era[era2].add(me); return me; };
for (const [n, k, text, yf, w, e] of J.signs) { const q = B.find(b => b.n === n), [c1, c2] = q.c, L = k === 'N' || k === 'S' ? q.x1 - q.x0 : q.z1 - q.z0, W = Math.min(w, L * .94), er = e === 10 ? 'a' : e === 27 ? 'b' : c1 && c2 ? 'both' : c1 ? 'a' : 'b', wh = q.s === 'wh' || q.s === 'fp', s = sign(text, W, Math.min(5, W / 9), er, wh ? '#eee6d2' : '#f0e8d4', wh ? 'rgba(28,24,22,.72)' : 'rgba(35,50,48,.92)'), o = .9; s.position.set(k === 'E' ? q.x1 + o : k === 'W' ? q.x0 - o : q.cx, q.fl + q.h * yf, k === 'S' ? q.z1 + o : k === 'N' ? q.z0 - o : q.cz); s.rotation.y = {S: 0, E: P2, N: Math.PI, W: -P2}[k]; }
{ const q = B.find(b => b.s === 'acad'), s = sign('ACADEMIC HALL', 34, 2.9, 'both', '#4a463c', ''); s.position.set(3899.4, q.fl + 38.6, 4674); s.rotation.y = -P2; for (const [n, tx, w, y, fg, bk] of [['Gillioz Theatre', 'GILLIOZ', 30, 15.2, '#ffe9a8', ''], ['Shrine Mosque', 'SHRINE MOSQUE', 44, 41, '#5b4326', ''], ['Kentwood Arms Hotel', 'KENTWOOD ARMS', 40, 64, '#f4ead2', ''], ['Colonial Hotel', 'COLONIAL HOTEL', 24, 13.4, '#3c352a', '']]) { const b2 = B.find(b => b.n === n), g2 = sign(tx, w, Math.min(4, w / 8), b2.c[0] ? 'both' : 'b', fg, bk), N = b2.f === 'N'; g2.position.set(b2.cx, b2.fl + y, n[0] === 'G' ? b2.z1 + 12.1 : N ? (n[0] === 'K' ? b2.z0 + 7.8 : b2.z0 - 2.2) : b2.z1 + .2); g2.rotation.y = N ? Math.PI : 0; } }
for (const [tx, sw, sh, er, fg, bk, X, Y, Z, ry, rz] of xs) { const s = sign(tx, sw, sh, er, fg, bk); s.position.set(X, Y, Z); s.rotation.set(0, ry, rz || 0, 'YXZ'); }
{ const q = B.find(b => b.n === 'Frisco freight house'), s = sign('FREIGHT', 24, 4.4, 'both', '#f2ead8', '#3c2621'); s.position.set(q.x1 + .3, q.fl + 25.6, q.cz); s.rotation.y = P2; }

// ---------- ground: painted map, detail grain ----------
await step('Painting streets and yards');
const PS = small ? .7 : 1.4, GW = Math.round((W1 - W0) * PS), GH = Math.round((N1 - N0) * PS), noise = (() => { const [c, g] = cv(256); for (const [n, a] of [[8, .5], [32, .35], [110, .3]]) { const [d, h] = cv(n); const im = h.createImageData(n, n); for (let i = 0; i < n * n; i++) { const v = R() * 255; im.data.set([v, v, v, 255], i * 4); } h.putImageData(im, 0, 0); g.globalAlpha = a; g.drawImage(d, 0, 0, 256, 256); } return c; })();
const paint = yr => {
  const [c, g] = cv(GW, GH), X = x => (x - W0) * PS, Z = z => (z - N0) * PS, path = (pts, w, col, a = 1) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w * PS; g.lineJoin = 'round'; g.lineCap = 'butt'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z))); g.stroke(); g.globalAlpha = 1; }, px = pts => pts.map(p => ({x: fx(p[0]), z: fz(p[1])}));
  const blob = (col, n, r0, r1, a, box4) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.globalAlpha = a * R(); g.beginPath(); g.ellipse(X(fx(rr(box4[0], box4[2]))), Z(fz(rr(box4[1], box4[3]))), rr(r0, r1) * PS, rr(r0, r1) * PS, R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  g.fillStyle = '#6f6d42'; g.fillRect(0, 0, GW, GH); const all = [-90, -90, 1610, 950]; blob('#8d8350', 900, 10, 60, .4, all); blob('#55602f', 900, 8, 50, .42, all); blob('#9a7a48', 260, 6, 30, .3, all);
  blob('#7f705a', 500, 14, 46, .8, [280, 322, 1130, 505]); blob('#7f705a', 460, 14, 46, .75, [280, 540, 1410, 720]); blob('#887a66', 420, 14, 46, .8, [640, 690, 1390, 870]); // worked yards
  blob('#4f4943', 560, 14, 44, .85, [-90, 470, 240, 540]); blob('#4f4943', 620, 14, 44, .85, [-90, 670, 236, 830]); blob('#393532', 200, 10, 30, .8, [440, 556, 620, 606]); // cinders and coal
  for (let k = 0; k < 3; k++) path(px([[36, 607 + k * 9], [236, 607 + k * 9]]), 20, yr ? '#8b847c' : '#8d7d66', .95); path(px([[40, 535], [206, 535]]), 24, yr ? '#a19a8e' : '#8a7a63', .9); if (!yr) path(px([[40, 580], [236, 588]]), 70, '#8a7a62', .8); // station yard
  for (const r of J.rails) path(px(r.p), 15, '#574f48', .85);
  const pav = {Boonville: yr ? '#87807a' : '#8d7d66', Olive: yr ? '#87807a' : '#8d7d66', Campbell: yr ? '#8b8175' : '#8d7d66'};
  for (const [n, w, p] of J.streets) { path(px(p), w + 9, '#8f8468', .7); path(px(p), w, pav[n] || (yr ? '#8a7c69' : '#8b7a60')); }
  for (const n of ['Boonville', 'Campbell', 'Olive']) { const s = J.streets.find(a => a[0] === n), q = px(s[2]), v = n === 'Olive', w = s[1] / 2 - 4; for (const o of [-w, w]) path(q.map(p => v ? {x: p.x, z: p.z + o} : {x: p.x + o, z: p.z}), 8, yr ? '#aaa397' : '#9c917e'); }
  if (yr) { const x0 = X(fx(952)), x1 = X(fx(985)), z0 = Z(fz(440)), z1 = Z(fz(612)), a = X(fx(884)), b = X(fx(1040)), c0 = Z(fz(508)), c1 = Z(fz(541)); for (const [l, t2, rr2, bb] of [[x0, z0, x1, z1], [a, c0, b, c1]]) { g.fillStyle = '#7a6354'; g.fillRect(l, t2, rr2 - l, bb - t2); for (let q = t2; q < bb; q += 2) for (let u = l; u < rr2; u += 4) { g.fillStyle = R() > .5 ? 'rgba(60,36,30,.22)' : 'rgba(190,150,130,.18)'; g.fillRect(u + (q % 4), q, 3, 1.2); } } }
  for (const [n, w, p] of J.streets) for (let k = 0; k < 5; k++) { const o = rr(-w * .32, w * .32), v = Math.abs(p[0][0] - p[p.length - 1][0]) < 100; path(px(p).map(q => v ? {x: q.x + o, z: q.z} : {x: q.x, z: q.z + o}), rr(.7, 1.6), k % 2 ? '#5f5342' : '#a5967c', .3); }
  for (const r of J.rails) path(px(r.p), 9, '#5a524a', .55);
  path(creek.map(p => ({x: p.x, z: p.z})), 60, '#6b6240', .3); for (let i = 0; i < creek.length - 1; i++) if (!inCross(i)) path([creek[i], creek[i + 1]], 34, '#5a4c38', .95);
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = .42; for (let x = 0; x < GW; x += 700) for (let y = 0; y < GH; y += 700) g.drawImage(noise, x, y, 700, 700); g.globalAlpha = .3; for (let x = 0; x < GW; x += 190) for (let y = 0; y < GH; y += 190) g.drawImage(noise, x, y, 190, 190); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const t = tex(c, true, false); t.flipY = false; return t;
};
const [gd, gq] = cv(512); gq.fillStyle = '#808080'; gq.fillRect(0, 0, 512, 512); for (let i = 0; i < 15000; i++) { const v = R() * 255 | 0; gq.fillStyle = `rgba(${v},${v},${v},.32)`; gq.fillRect(R() * 512, R() * 512, rr(1, 5), rr(1, 5)); }
const detail = tex(gd, false), gnorm = normalFrom(gd, 1.3);
const gmat = (map, gw = W1 - W0, gh = N1 - N0) => { const m = new T.MeshStandardMaterial({map, roughness: 1}); m.onBeforeCompile = s => { s.uniforms.dt = {value: detail}; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D dt;').replace('#include <map_fragment>', `#include <map_fragment>\n vec2 w=vMapUv*vec2(${gw.toFixed(1)},${gh.toFixed(1)}); float n1=texture2D(dt,w/7.).r, n2=texture2D(dt,w/43.).r; diffuseColor.rgb*=.42+n1*.62+n2*.54;`); }; return m; };
const gg = new T.BufferGeometry(); { const p = new Float32Array((nx + 1) * (nz + 1) * 3), u = new Float32Array((nx + 1) * (nz + 1) * 2), ix = new Uint32Array(nx * nz * 6); let k = 0; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const o = j * (nx + 1) + i; p[o * 3] = lerp(W0, W1, i / nx); p[o * 3 + 1] = G[o]; p[o * 3 + 2] = lerp(N0, N1, j / nz); u[o * 2] = i / nx; u[o * 2 + 1] = j / nz; if (i < nx && j < nz) { ix.set([o, o + nx + 1, o + 1, o + 1, o + nx + 1, o + nx + 2], k); k += 6; } } gg.setAttribute('position', new T.BufferAttribute(p, 3)); gg.setAttribute('uv', new T.BufferAttribute(u, 2)); gg.setIndex(new T.BufferAttribute(ix, 1)); gg.computeVertexNormals(); }
const maps = [paint(0)]; await step('Painting streets and yards', .5); maps.push(paint(1)); const gms = maps.map(m => gmat(m)), land = new T.Mesh(gg, gms[0]); land.receiveShadow = true; land.frustumCulled = false; scene.add(land);
const bk2 = new T.BufferGeometry(); bk2.setAttribute('position', new T.Float32BufferAttribute(banks.flatMap(p => [p.x, p.y, p.z]), 3)); bk2.setAttribute('uv', new T.Float32BufferAttribute(banks.flatMap(p => [(p.x - W0) / (W1 - W0), (p.z - N0) / (N1 - N0)]), 2)); bk2.computeVertexNormals(); { const n = bk2.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); } gms.forEach(m => m.side = T.DoubleSide); const bank = new T.Mesh(bk2, gms[0]); bank.receiveShadow = true; bank.frustumCulled = false; land.add(bank); land.userData.bank = bank;
{ // horizon beyond the survey
  const n = 90, S = 21000, g = new T.PlaneGeometry(S * 2, S * 2, n, n).rotateX(-P2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 700, z = p.getZ(i) - 2500, inn = x > -8400 && x < 9800 && z > -12750 && z < 7600; p.setXYZ(i, x, rawH(clamp(x, -8790, 10190), clamp(z, -13140, 7990)) - (inn ? 160 : 5), z); } g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({color: '#6f6c45', roughness: 1})); scene.add(m);
}
const extra = [];
// ---------- trees ----------
await step('Planting trees');
const [lc, lg] = cv(256); lg.fillStyle = '#000'; lg.fillRect(0, 0, 256, 256); for (let i = 0; i < 330; i++) { const a = R() * 7, r = Math.sqrt(R()) * 112, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = rr(48, 100); lg.save(); lg.translate(x, y); lg.rotate(R() * 7); lg.fillStyle = '#fff'; lg.beginPath(); lg.ellipse(0, 0, rr(6, 12), rr(3, 6), 0, 0, 7); lg.fill(); lg.restore(); }
const oneSide = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection = [^;]+;/, 'float faceDirection = 1.0;')); }; return m; };
const leafT = tex(lc, false, false), treeGeo = (cards, hgt, wid, base) => { const p = [], n = [], u = [], c = []; for (let i = 0; i < cards; i++) { let a = R() * 6.283, b = Math.acos(rr(-.75, 1)), r = Math.cbrt(rr(.25, 1)), d = V(Math.sin(b) * Math.cos(a) * wid, Math.cos(b) * hgt, Math.sin(b) * Math.sin(a) * wid).multiplyScalar(r), s = rr(.3, .46) * wid, m = new T.Matrix4().makeRotationFromEuler(new T.Euler(R() * 6, R() * 6, R() * 6)), nn = d.clone().normalize().add(V(0, .35, 0)).normalize(), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(o => V(o[0] * s, o[1] * s, 0).applyMatrix4(m).add(d).add(V(0, base, 0))), sh = (.66 + .34 * r) * rr(.82, 1.12); for (const k of [0, 1, 2, 0, 2, 3]) { p.push(q[k].x, q[k].y, q[k].z); n.push(nn.x, nn.y, nn.z); u.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][k]); c.push(sh, sh, sh); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; };
const near = [], farT = [], hit = (x, z, m) => B.some(q => !q.skip && x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m) || J.streets.some(s => s[2].some((p, i) => { if (!i) return 0; const a = s[2][i - 1], ax = fx(a[0]), az = fz(a[1]), dx = fx(p[0]) - ax, dz = fz(p[1]) - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t) < s[1] / 2 + 4; })) || J.rails.some(r => r.p.some((p, i) => { if (!i) return 0; const a = r.p[i - 1], ax = fx(a[0]), az = fz(a[1]), dx = fx(p[0]) - ax, dz = fz(p[1]) - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t) < 14; }));
const scatter = (n, x0, y0, x1, y1) => { for (let i = 0; i < n; i++) { const x = fx(rr(x0, x1)), z = fz(rr(y0, y1)); if (!hit(x, z, 9) && nearCreek(x, z)[0] > 17) near.push([x, z]); } };
scatter(170, 280, 60, 940, 300); scatter(90, 980, 60, 1410, 280); scatter(46, 1160, 310, 1400, 480); scatter(90, 1425, 300, 1600, 630); scatter(40, -80, 330, 240, 450); scatter(80, -90, 860, 240, 950); scatter(26, 690, 580, 890, 612); scatter(50, 280, 870, 640, 950); scatter(110, -90, -90, 250, 290); scatter(40, 1430, 650, 1600, 940);
for (const [n, a, b, c, d] of [[13, 890, -2290, 1330, -2195], [26, 885, -2850, 1330, -2540], [46, 2950, 4060, 3860, 4640], [46, 2950, 4710, 3860, 5290], [22, 4100, 4060, 4400, 5290], [10, 3880, 4440, 4080, 4540], [10, 3880, 4810, 4080, 4960]]) for (let i = 0; i < n; i++) { const x = rr(a, c), z = rr(b, d); if (!hit(x, z, 14)) near.push([x, z]); } // school grounds
for (let i = 30; i < creek.length; i++) { const p = creek[i], [a, b] = nrm(i); if (walled(p.x) || R() < .5) continue; const s = R() > .5 ? 1 : -1, d = rr(20, 34), x = p.x + a * d * s, z = p.z + b * d * s; if (!hit(x, z, 6)) near.push([x, z]); }
const leafM = oneSide(new T.MeshStandardMaterial({alphaMap: leafT, alphaTest: .36, side: T.DoubleSide, vertexColors: true, roughness: .9, emissive: '#2a2410', emissiveIntensity: .35})), autumn = ['#8c8f48', '#a9954a', '#b99244', '#a96f42', '#79854a', '#94583c', '#c2a552', '#6f7d48'].map(c => new T.Color(c));
const plant = (list, geo, tr, shadow) => { const a = new T.InstancedMesh(geo, leafM, list.length), b = new T.InstancedMesh(new T.CylinderGeometry(.55, 1.15, 16, 6).translate(0, 7, 0), new T.MeshStandardMaterial({color: '#4d4036', roughness: 1}), list.length); list.forEach(([x, z], i) => { const s = rr(.62, 1.25), m = new T.Matrix4().compose(V(x, surf(x, z), z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), R() * 7), V(s, s * rr(.85, 1.25), s)); a.setMatrixAt(i, m); b.setMatrixAt(i, m); a.setColorAt(i, autumn[R() * 8 | 0].clone().multiplyScalar(rr(.8, 1.25))); }); a.castShadow = b.castShadow = shadow; a.receiveShadow = shadow; a.frustumCulled = b.frustumCulled = false; scene.add(a); if (tr) scene.add(b); };
const shapes = [treeGeo(110, 13, 11, 25), treeGeo(96, 17, 9, 27), treeGeo(120, 11, 13.5, 23)]; shapes.forEach((g, k) => plant(near.filter((_, i) => i % 3 === k), g, true, true)); 
// ---------- the whole city: lidar terrain tiles, streets, rails, creeks, homes, trees ----------
await step('Laying out the city');
const C = J.city, cityX0 = DC.x0, cityZ0 = DC.z0, CX = 19000, CZ = 21150, yard = (x, z) => (x > 880 && x < 1335 && z < -2185 && z > -2860) || (x > 2935 && x < 4480 && z > 4035 && z < 5310) || (x > 1410 && x < 2050 && z > -2920 && z < -2190) || (x > 40 && x < 330 && z > -2480 && z < -2188);
const inCore = (x, z, m = 0) => x > W0 - m && x < W1 + m && z > N0 - m && z < N1 + m;
const OC = 14, ow = Math.ceil(CX / OC), oh = Math.ceil(CZ / OC), occ = new Uint8Array(ow * oh), oi = (x, z) => { const i = (x - cityX0) / OC | 0, j = (z - cityZ0) / OC | 0; return i < 0 || j < 0 || i >= ow || j >= oh ? -1 : j * ow + i; };
const mark = (x, z, r, v) => { for (let a = -r; a <= r; a += OC) for (let b = -r; b <= r; b += OC) { const k = oi(x + a, z + b); if (k >= 0 && occ[k] < v) occ[k] = v; } };
const along = (p, st, f) => { let s = 0; for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az); for (; s < L; s += st) f(lerp(ax, bx, s / L), lerp(az, bz, s / L), (bx - ax) / L, (bz - az) / L); s -= L; } };
const major = new Set(['SAINT LOUIS', 'COLLEGE', 'BOONVILLE', 'SOUTH', 'COMMERCIAL', 'NATIONAL', 'WALNUT', 'JEFFERSON', 'CAMPBELL', 'BENTON', 'GRAND', 'DIVISION']), roads = [...C.old.map(r => ({...r, w: major.has(r.n) ? 44 : 32, k: major.has(r.n) ? 'maj' : 'st'})), ...C.late.map(r => ({...r, w: 30, k: 'st'}))];
roads.forEach(r => along(r.p, 12, (x, z) => mark(x, z, r.w / 2 + 3, 4))); C.rail.forEach(p => along(p, 12, (x, z) => mark(x, z, 16, 5))); C.creek.forEach(p => along(p, 12, (x, z) => mark(x, z, 34, 5)));
for (const q of B) if (!q.skip) for (let x = q.x0 - 14; x <= q.x1 + 14; x += OC) for (let z = q.z0 - 14; z <= q.z1 + 14; z += OC) mark(x, z, 0, 6);
const blocked = (x, z) => inCore(x, z, 10) || yard(x, z) || (x > -950 && x < 900 && z > 595 && z < 1260);

// painted ground for the distance
const PM = small ? 2048 : 4096, [pc, pg] = cv(PM); { const g = pg, sx = PM / CX, sz = PM / CZ; g.fillStyle = '#6f6d42'; g.fillRect(0, 0, PM, PM); g.setTransform(sx, 0, 0, sz, -cityX0 * sx, -cityZ0 * sz);
  const blob = (c, n, a, r) => { g.fillStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = a * R(); g.beginPath(); g.ellipse(rr(cityX0, cityX0 + CX), rr(cityZ0, cityZ0 + CZ), rr(r / 4, r), rr(r / 4, r), R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }; blob('#8f8450', 1500, .45, 330); blob('#56612f', 1500, .45, 300); blob('#9a8a52', 500, .4, 520);
  const ln = (p, w, c, a = 1) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); g.globalAlpha = 1; };
  roads.forEach(r => ln(r.p, 190, '#7d7850', .3)); C.creek.forEach(p => { ln(p, 120, '#4f5a2f', .55); ln(p, 18, '#4c4a3c'); }); C.rail.forEach(p => ln(p, 44, '#5a5148', .9)); roads.filter(r => !r.late).forEach(r => { ln(r.p, r.w + 12, '#8c8464', .8); ln(r.p, r.w, '#8f8269'); });
  for (const q of B) if (/context|Downtown/.test(q.n)) { g.fillStyle = '#857b6b'; g.fillRect(q.x0 - 26, q.z0 - 20, q.x1 - q.x0 + 52, q.z1 - q.z0 + 40); } g.fillStyle = '#8f877b'; g.fillRect(-120, 775, 240, 250); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .35; for (let x = 0; x < PM; x += 256) for (let y = 0; y < PM; y += 256) g.drawImage(noise, x, y); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
const pt = tex(pc, true, false); pt.flipY = false;
const nd = new Uint8Array(DC.w * DC.h * 4); for (let j = 0; j < DC.h; j++) for (let i = 0; i < DC.w; i++) { const o = DC.o, k = j * DC.w + i, a = (o[k - (i > 0)] - o[k + (i < DC.w - 1)]) / DC.dx / 2, b = (o[k - (j > 0 ? DC.w : 0)] - o[k + (j < DC.h - 1 ? DC.w : 0)]) / DC.dz / 2, l = 1 / Math.hypot(a * 1.5, b * 1.5, 1); nd[k * 4] = (a * 1.5 * l * .5 + .5) * 255; nd[k * 4 + 1] = (b * 1.5 * l * .5 + .5) * 255; nd[k * 4 + 2] = (l * .5 + .5) * 255; nd[k * 4 + 3] = 255; }
const nt = new T.DataTexture(nd, DC.w, DC.h); nt.magFilter = T.LinearFilter; nt.minFilter = T.LinearMipmapLinearFilter; nt.generateMipmaps = true; nt.anisotropy = 4; nt.needsUpdate = true;
const cityM = gmat(pt, CX, CZ); cityM.normalMap = nt; const cityGray = new T.MeshStandardMaterial({color: '#b9b6ae', roughness: 1, normalMap: nt});

// tiles
const TN = 116, tx = Math.ceil((DC.w - 1) / TN), tz = Math.ceil((DC.h - 1) / TN), cells = [], cellAt = (x, z) => cells[clamp((z - cityZ0) / DC.dz / TN | 0, 0, tz - 1) * tx + clamp((x - cityX0) / DC.dx / TN | 0, 0, tx - 1)];
const tile = (ci, cj, st) => { // one lidar tile; st = sample step
  const i0 = ci * TN, i1 = Math.min(DC.w - 1, i0 + TN), j0 = cj * TN, j1 = Math.min(DC.h - 1, j0 + TN), I = [], K2 = []; for (let i = i0; i < i1; i += st) I.push(i); I.push(i1); for (let j = j0; j < j1; j += st) K2.push(j); K2.push(j1);
  const a = I.length, b = K2.length, p = [], u = [], ix = [], put = (i, j, dy) => { const x = cityX0 + i * DC.dx, z = cityZ0 + j * DC.dz, m = st * 17; let y = surf(x, z) + dy; if (inCore(x, z, -m)) y -= 60; else if (inCore(x, z, 2)) y -= .8; p.push(x, y, z); u.push(i / (DC.w - 1), j / (DC.h - 1)); };
  for (const j of K2) for (const i of I) put(i, j, 0); for (let j = 0; j < b - 1; j++) for (let i = 0; i < a - 1; i++) { const o = j * a + i; ix.push(o, o + a, o + 1, o + 1, o + a, o + a + 1); }
  const sk = (i, j, o) => { put(i, j, -14); return [o, p.length / 3 - 1]; }, edge = L => { for (let k = 0; k < L.length - 1; k++) { const [q, r] = L[k], [s, t] = L[k + 1]; ix.push(q, r, s, s, r, t, q, s, r, s, t, r); } }; edge(I.map((i, k) => sk(i, K2[0], k))); edge(I.map((i, k) => sk(i, K2[b - 1], (b - 1) * a + k))); edge(K2.map((j, k) => sk(I[0], j, k * a))); edge(K2.map((j, k) => sk(I[a - 1], j, k * a + a - 1)));
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); const n = new Float32Array(p.length); for (let k = 1; k < n.length; k += 3) n[k] = 1; g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setIndex(ix); const me = new T.Mesh(g, cityM); me.receiveShadow = true; me.userData.mat = cityM; me.userData.gray = cityGray; me.name = 'city'; return me; };
for (let j = 0; j < tz; j++) for (let i = 0; i < tx; i++) { const x0 = cityX0 + i * TN * DC.dx, z0 = cityZ0 + j * TN * DC.dz, c = {i, j, x0, z0, x1: x0 + TN * DC.dx, z1: z0 + TN * DC.dz, h: [[], []], t: [], pc: []}; c.core = c.x1 > W0 - 20 && c.x0 < W1 + 20 && c.z1 > N0 - 20 && c.z0 < N1 + 20; c.far = tile(i, j, c.core ? 1 : 4); scene.add(c.far); extra.push(c.far); cells.push(c); if (i === 0) await step('Laying out the city', j / tz * .5); }

// street, rail and creek pieces per tile
const piece = (p, w, k, late) => { for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 60)); for (let s = 0; s < n; s++) { const a = s / n, b = (s + 1) / n, q = [lerp(ax, bx, a), lerp(az, bz, a), lerp(ax, bx, b), lerp(az, bz, b)], mx = (q[0] + q[2]) / 2, mz = (q[1] + q[3]) / 2; if (inCore(mx, mz, -24) || (k !== 'r66' && yard(mx, mz) && k === 'st')) continue; const e = 1.5 / L; cellAt(mx, mz)?.pc.push({q: [q[0] - (bx - ax) * e, q[1] - (bz - az) * e, q[2] + (bx - ax) * e, q[3] + (bz - az) * e], w, k, late}); } } };
roads.forEach(r => piece(r.p, r.w, r.k, r.late)); C.rail.forEach(p => piece(p, 11, 'rail')); C.creek.forEach(p => piece(p, 15, 'creek')); C.route66 && piece(C.route66, 36, 'r66', 1);
const [rc, rg] = cv(256); rg.fillStyle = '#6a6058'; rg.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = rr(60, 130) | 0; rg.fillStyle = `rgba(${v},${v - 8},${v - 16},.6)`; rg.fillRect(R() * 256, R() * 256, 4, 4); } for (let i = 0; i < 6; i++) { rg.fillStyle = '#4a3c31'; rg.fillRect(26, i * 42.7 + 8, 204, 17); } for (const x of [68, 178]) { rg.fillStyle = '#2f2723'; rg.fillRect(x - 3, 0, 14, 256); rg.fillStyle = '#a8a19a'; rg.fillRect(x, 0, 7, 256); }
const [rn, rq] = cv(256); rq.fillStyle = '#dcdcdc'; rq.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = rr(165, 255) | 0; rq.fillStyle = `rgba(${v},${v},${v},.45)`; rq.fillRect(R() * 256, R() * 256, rr(1, 5), rr(1, 4)); }
const roadM = new T.MeshStandardMaterial({map: tex(rn), vertexColors: true, roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), railM = new T.MeshStandardMaterial({map: tex(rc), roughness: .9, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3});
const RC = {st: ['#b5a282', '#b5a282'], maj: ['#b8a686', '#aaa59c'], r66: [0, '#c4beb2'], edge: ['#8d8a5c', '#8d8a5c'], walk: ['#c4baa4', '#c9c3b6']};
const ribbons = c => { for (const yr of [0, 1]) { const o = {road: [[], [], []], rail: [[], []], creek: [[], []]}, lay = (q, w, off, dy, k, col) => { const L = Math.hypot(q[2] - q[0], q[3] - q[1]), n = Math.max(1, Math.round(L / 13)), nx = -(q[3] - q[1]) / L, nz = (q[2] - q[0]) / L, cr = w > 26 ? 4 : 1, pt2 = (s, v) => { const x = lerp(q[0], q[2], s) + nx * v, z = lerp(q[1], q[3], s) + nz * v; return [x, surf(x, z) + dy, z]; }; for (let i = 0; i < n; i++) for (let j = 0; j < cr; j++) { const v0 = off - w / 2 + w * j / cr, v1 = off - w / 2 + w * (j + 1) / cr, P = [pt2(i / n, v0), pt2(i / n, v1), pt2((i + 1) / n, v1), pt2((i + 1) / n, v0)], U = k === 'rail' ? [[0, i * .99], [1, i * .99], [1, i * .99 + .99], [0, i * .99 + .99]] : k === 'creek' ? [[0, i * .5], [1.2, i * .5], [1.2, i * .5 + .5], [0, i * .5 + .5]] : P.map(a => [a[0] / 22, a[2] / 22]); for (const m of [0, 1, 2, 0, 2, 3]) { o[k][0].push(...P[m]); o[k][1].push(...U[m]); if (col) o[k][2].push(...col); } } };
    for (const s of c.pc) { if (s.late && !yr) continue; if (s.k === 'rail') lay(s.q, s.w, 0, .5, 'rail'); else if (s.k === 'creek') { lay(s.q, s.w, 0, .55, 'creek'); } else { const dy = s.k === 'r66' ? .5 : s.k === 'maj' ? .4 : .32; lay(s.q, s.w, 0, dy, 'road', hex(RC[s.k][yr])); if (s.k !== 'st') for (const e of [-1, 1]) lay(s.q, 6, e * (s.w / 2 + 6), dy + .1, 'road', hex(RC.walk[yr])); } }
    const add2 = (k, m) => { if (!o[k][0].length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o[k][0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute(o[k][1], 2)); if (k === 'road') g.setAttribute('color', new T.Float32BufferAttribute(o[k][2], 3)); const n = new Float32Array(o[k][0].length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new T.BufferAttribute(n, 3)); const me = new T.Mesh(g, m); me.receiveShadow = true; me.userData.yr = yr; (c.rib ||= []).push(me); scene.add(me); }; add2('road', roadM); add2('rail', railM); add2('creek', scene.userData.water.material); } };

// ---------- typical homes ----------
await step('Building neighborhoods');
const take = () => { const o = {}; for (const k in bags) if (k.startsWith('tmp|') && bags[k]) { const b = bags[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); o[k.slice(4)] = g; bags[k] = 0; } return o; };
const model = f => { cur = {e: 'tmp', id: -1, conf: [0, 0, 0], chg: [0, 0, 0]}; f(); return take(); }, one = [1, 1, 1];
const home = (w, d, h, roof, ell) => model(() => { const q = {x0: -w / 2, z0: -d / 2, x1: w / 2, z1: d / 2, cx: 0, cz: 0, fl: 1.6, top: 1.6 + h, f: 'S'}; house(q, sides(q.x0, q.z0, q.x1, q.z1), -8, one); roof === 'hip' ? hip('shingle', q.x0, q.z0, q.x1, q.z1, q.top, Math.min(w, d) * .34, 1.7, one) : gable('shingle', q.x0, q.z0, q.x1, q.z1, q.top, Math.min(w, d) * .42, 1.6, 'frame', one, one, roof);
  if (ell) { const s = sides(w / 2 - 12, d / 2 - 2, w / 2, d / 2 + 7); for (const k in s) wall('frame', ...s[k], -6, q.top, 12, 11, one); gable('shingle', w / 2 - 12, 0, w / 2, d / 2 + 7, q.top, 6.6, 1.3, 'frame', one, one, 'z'); } });
const homes = [home(27, 34, 11, 'hip'), home(24, 32, 20, 'z'), home(32, 26, 11.5, 'x', 1), home(29, 33, 20, 'hip')];
const farHome = model(() => { const s = sides(-14, -16, 14, 16); for (const k in s) quad('plain', V(s[k][0], -8, s[k][1]), V(s[k][2], -8, s[k][3]), V(s[k][2], 14, s[k][3]), V(s[k][0], 14, s[k][1]), [[0, 0], [1, 0], [1, 1], [0, 1]], one); hip('plain', -14, -16, 14, 16, 14, 10, 1.6, hex('#6d625a')); box(3, 25, 0, 2.4, 8, 2.4, 'plain', hex('#8a5a48')); }).plain;
const spine = [[0, 1500, 0, -7200], [0, 1000, 3400, 4600], [-2500, 600, 0, 600]], reach = (x, z) => Math.min(...spine.map(([a, b, c, d]) => { const dx = c - a, dz = d - b, t = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a - dx * t, z - b - dz * t); })); let nA = 0, nB = 0;
for (const r of roads) for (const sd2 of [-1, 1]) along(r.p, 57, (x, z, dx, dz) => { const nxx = -dz * sd2, nzz = dx * sd2, o = r.w / 2 + 34 + R() * 9, hx = x + nxx * o + dx * rr(-6, 6), hz = z + nzz * o + dz * rr(-6, 6), m = reach(hx, hz), pA = r.late ? 0 : clamp(.86 - m / 6400, .03, .64), pB = clamp(.93 - m / 7600, .05, .74), u = R(); if (u > pB || blocked(hx, hz) || hx < cityX0 + 60 || hx > cityX0 + CX - 60 || hz < cityZ0 + 60 || hz > cityZ0 + CZ - 60) return;
  for (const a of [-17, 0, 17]) for (const b of [-19, 0, 20]) { const k = oi(hx + dx * a + nxx * b, hz + dz * a + nzz * b); if (k < 0 || occ[k] >= 4) return; } for (const a of [-14, 0, 14]) for (const b of [-16, 0, 16]) mark(hx + dx * a + nxx * b, hz + dz * a + nzz * b, 0, 4.5);
  const c = cellAt(hx, hz), old = u < pA; old ? nA++ : nB++; c.h[old ? 0 : 1].push([hx, surf(hx, hz), hz, Math.atan2(-nxx, -nzz), R() * 4 | 0, rr(.86, 1.14), R() * 7 | 0]); if (R() < .55) c.t.push([hx - nxx * -30 + rr(-8, 8), hz - nzz * -30 + rr(-8, 8)]); });
for (const r of roads) if (r.k !== 'x') for (const s of [-1, 1]) along(r.p, 74, (x, z, dx, dz) => { const o = r.w / 2 + 11, hx = x - dz * s * o + rr(-3, 3), hz = z + dx * s * o + rr(-3, 3); if (R() > clamp(.72 - reach(hx, hz) / 11000, .12, .7) || blocked(hx, hz) || (r.k === 'maj' && Math.abs(hx) < 1500 && hz > 500 && hz < 2300)) return; const k = oi(hx, hz); if (k >= 0 && occ[k] < 6 && occ[k] !== 5) cellAt(hx, hz).t.push([hx, hz]); });
for (let i = 0; i < (small ? 2500 : 5200); i++) { const x = rr(cityX0 + 50, cityX0 + CX - 50), z = rr(cityZ0 + 50, cityZ0 + CZ - 50); if (R() > clamp(reach(x, z) / 5200, .12, 1) || blocked(x, z)) continue; const k = oi(x, z); if (k >= 0 && occ[k] < 4) cellAt(x, z).t.push([x, z]); }
C.creek.forEach(p => along(p, 34, (x, z, dx, dz) => { for (const s of [-1, 1]) if (R() < .62) { const o = rr(17, 46), a = x - dz * s * o, b = z + dx * s * o; if (!blocked(a, b)) cellAt(a, b)?.t.push([a, b]); } }));
const inst = (geo, mat, L, f, shadow, col) => { const me = new T.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => { me.setMatrixAt(i, f(q)); if (col) me.setColorAt(i, col(q)); }); me.computeBoundingSphere(); me.castShadow = !!shadow; me.receiveShadow = !!shadow; me.userData.mat = mat; scene.add(me); return me; }, hm = q => new T.Matrix4().compose(V(q[0], q[1], q[2]), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), q[3]), V(q[5], q[5], q[5])), hc = houseC.map(c => new T.Color(c)), rfc = ['#ffffff', '#cfc4bb', '#a99f96', '#d9c9b8'].map(c => new T.Color(c));
for (const c of cells) { c.farH = c.h.map((L, y) => { if (!L.length) return; const m = inst(farHome, M.plain, L, hm, false, q => hc[q[6]]); m.userData.yr = y; extra.push(m); return m; }); }
const tgFar = treeGeo(small ? 9 : 13, 14, 15, 21), trunkG = new T.CylinderGeometry(.55, 1.15, 16, 5).translate(0, 7, 0), trunkM = new T.MeshStandardMaterial({color: '#4d4036', roughness: 1});

// ---------- detail near the viewer ----------
const nearHomes = c => { c.nearH = []; [0, 1].forEach(y => homes.forEach((g, k) => { const L = c.h[y].filter(q => q[4] === k); if (L.length) for (const m in g) { const me = inst(g[m], M[m], L, hm, true, m === 'frame' ? q => hc[q[6]] : m === 'shingle' ? q => rfc[q[6] % 4] : null); me.userData.yr = y; c.nearH.push(me); } })); };
const tm = q => { q[2] ??= rr(.6, 1.2); q[3] ??= R() * 6.28; q[4] ??= surf(q[0], q[1]); return new T.Matrix4().compose(V(q[0], q[4], q[1]), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), q[3]), V(q[2], q[2] * 1.05, q[2])); }, tcol = q => autumn[(q[0] * 7 + q[1] * 13 & 1023) % 8].clone().multiplyScalar(.85 + (q[0] & 7) * .05);
let look = 'nat'; const paintMesh = m => { m.material = look === 'nat' ? m.userData.mat : m.userData.gray || grayX; }, grayX = new T.MeshStandardMaterial({color: '#c4c1b8', roughness: 1, side: T.DoubleSide});
const lod = (x, z, yr, lk, force) => { let made = false; if (lk !== look) { look = lk; for (const c of cells) for (const m of [c.far, c.near, ...c.farH, ...(c.nearH || [])]) m && paintMesh(m); }
  for (const c of cells) { const d = Math.hypot(Math.max(c.x0 - x, x - c.x1, 0), Math.max(c.z0 - z, z - c.z1, 0)), R1 = small ? 700 : 1150, want = d < R1 || (c.on && d < R1 + 250);
    if (want && !c.rib) { if (made && !force) { continue; } made = true; if (!c.core) { c.near = tile(c.i, c.j, 1); paintMesh(c.near); scene.add(c.near); } ribbons(c); c.rib ||= []; nearHomes(c); c.nearH.forEach(paintMesh); c.nearT = c.t.length ? [inst(shapes[(c.i + c.j) % 3], leafM, c.t, tm, true, tcol), inst(trunkG, trunkM, c.t, tm, true)] : []; }
    c.on = want && !!c.rib; if (c.near) { c.near.visible = c.on; c.far.visible = !c.on; } c.rib?.forEach(m => m.visible = c.on && m.userData.yr === yr); c.nearH?.forEach(m => m.visible = c.on && m.userData.yr <= yr); c.nearT?.forEach(m => m.visible = c.on); c.farH.forEach(m => m && (m.visible = !c.on && m.userData.yr <= yr)); if (c.farT) c.farT.visible = !c.on; }
  return made; };

// ---------- square, walks, Route 66 ----------
{ const p = []; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) { const q = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([a, b]) => { const x = -112 + (i + a) * 11.2, z = 786 + (j + b) * 11.2; return [x, surf(x, z) + .45, z]; }); for (const k of [0, 1, 2, 0, 2, 3]) p.push(...q[k]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const u = []; for (let i = 0; i < p.length; i += 3) u.push(p[i] / 22, p[i + 2] / 22); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(p.length).fill(.62), 3)); g.computeVertexNormals(); const m = new T.Mesh(g, roadM); m.receiveShadow = true; scene.add(m); }
{
  const wk = [], walk = (pts, w) => { const c = new T.CatmullRomCurve3(pts.map(k => V(k[0], 0, k[1]))), n = Math.round(c.getLength() / 9), P = c.getSpacedPoints(n); for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), ox = -(b.z - a.z) / l * w / 2, oz = (b.x - a.x) / l * w / 2, y = k => surf(k.x, k.z) + .5, q = [[a.x - ox, y(a), a.z - oz], [a.x + ox, y(a), a.z + oz], [b.x + ox, y(b), b.z + oz], [b.x - ox, y(b), b.z - oz]]; for (const k of [0, 1, 2, 0, 2, 3]) wk.push(...q[k]); } };
  walk([[888, -2190], [930, -2262], [992, -2306], [1070, -2306], [1140, -2262], [1172, -2186]], 9); walk([[992, -2306], [992, -2336]], 9); walk([[1237, -2330], [1262, -2280], [1300, -2190]], 9); walk([[925, -2322], [1310, -2322]], 7); // walks seen in the 1933 aerial
  walk([[2925, 4674], [3300, 4674], [3600, 4674], [3890, 4674]], 14); walk([[2925, 4400], [3300, 4430], [3700, 4520], [3880, 4640]], 12); walk([[2925, 4948], [3300, 4918], [3700, 4828], [3880, 4708]], 12);
  const wg2 = new T.BufferGeometry(); wg2.setAttribute('position', new T.Float32BufferAttribute(wk, 3)); wg2.computeVertexNormals(); const wm = new T.Mesh(wg2, new T.MeshStandardMaterial({color: '#b5aa95', roughness: 1, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2})); wm.receiveShadow = true; scene.add(wm);
}
const route = (() => { const x = [], z = [], y = []; const P = []; along(C.route66, 12, (a, b) => P.push([a, b])); const n = P.length; for (let i = 0; i < n; i++) { let a = 0, b = 0, c = 0; for (let k = -4; k <= 4; k++) { const q = P[clamp(i + k, 0, n - 1)]; a += q[0]; b += q[1]; c++; } x.push(a / c); z.push(b / c); } const h = x.map((v, i) => surf(v, z[i])); for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let k = -3; k <= 3; k++) { a += h[clamp(i + k, 0, n - 1)]; c++; } y.push(a / c + .55); } return {x, y, z, n, at: s => { const i = clamp(s, 0, n - 1.001), k = i | 0, t = i - k; return [lerp(x[k], x[k + 1], t), lerp(y[k], y[k + 1], t), lerp(z[k], z[k + 1], t)]; }}; })();
{ // highway shields along the route
  const [c, g] = cv(256); g.fillStyle = '#f4f1e6'; g.strokeStyle = '#17181a'; g.lineWidth = 9; g.beginPath(); g.moveTo(40, 34); g.quadraticCurveTo(84, 54, 128, 24); g.quadraticCurveTo(172, 54, 216, 34); g.quadraticCurveTo(246, 78, 226, 122); g.quadraticCurveTo(222, 196, 128, 236); g.quadraticCurveTo(34, 196, 30, 122); g.quadraticCurveTo(10, 78, 40, 34); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(28, 92); g.lineTo(228, 92); g.stroke(); g.fillStyle = '#17181a'; g.textAlign = 'center'; g.font = '700 27px "Public Sans",sans-serif'; g.fillText('MISSOURI', 128, 80); g.font = '700 26px "Public Sans",sans-serif'; g.fillText('U    S', 128, 122); g.font = '700 84px "Public Sans",sans-serif'; g.fillText('66', 128, 194);
  const L = []; for (let i = 20; i < route.n - 10; i += 64) L.push(i); const f = (dy, rot) => i => { const a = route.at(i), b = route.at(i + 2), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz), s = i / 64 % 2 | 0 ? 1 : -1, x = a[0] - dz / l * 26 * s, z = a[2] + dx / l * 26 * s; return new T.Matrix4().compose(V(x, surf(x, z) + dy, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), rot ? Math.atan2(-dx * s, -dz * s) : 0), V(1, 1, 1)); };
  const a = inst(new T.PlaneGeometry(3.2, 3.2), new T.MeshStandardMaterial({map: tex(c, true, false), alphaTest: .5, side: T.DoubleSide, roughness: .7}), L, f(7.6, 1), false), b = inst(new T.CylinderGeometry(.14, .14, 9, 6), trunkM, L, f(4, 0), true); era.b.add(a, b); }

for (const c of cells) if (c.t.length) { c.farT = inst(tgFar, leafM, c.t, tm, false, tcol); }
scene.userData.counts = [nA, nB, cells.reduce((a, c) => a + c.t.length, 0)];
{ // dry grass tufts on open ground
  const [c, g] = cv(128); for (let i = 0; i < 60; i++) { g.strokeStyle = `hsl(${rr(44, 66)},${rr(18, 30)}%,${rr(38, 54)}%)`; g.lineWidth = rr(1.2, 3); g.beginPath(); const x = rr(24, 104); g.moveTo(x, 128); g.quadraticCurveTo(x + rr(-8, 8), 70, x + rr(-26, 26), rr(8, 60)); g.stroke(); }
  const q = new T.PlaneGeometry(3, 1.5).translate(0, .66, 0), f = q.clone().rotateY(P2), geo = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = q.toNonIndexed().attributes[k], b = f.toNonIndexed().attributes[k]; geo.setAttribute(k, new T.BufferAttribute(new Float32Array([...a.array, ...b.array]), a.itemSize)); } const nn = geo.attributes.normal; for (let i = 0; i < nn.count; i++) nn.setXYZ(i, 0, 1, 0);
  const pts = []; for (let i = 0; i < (small ? 5000 : 15000); i++) { const z1 = R(), x = fx(rr(-80, 1580)), z = fz(z1 < .55 ? rr(-60, 300) : z1 < .8 ? rr(540, 690) : rr(330, 480)); if (z1 >= .55 && x > fx(240) && x < fx(1150) && R() < .72) continue; const d = nearCreek(x, z)[0]; if (d < 14 || (x > fx(36) && x < fx(236) && z > fz(525) && z < fz(640))) continue; if (!hit(x, z, 2)) pts.push([x, z]); }
  for (let i = 0; i < creek.length - 1; i++) if (!inCross(i)) for (let k = 0; k < 12; k++) { const p = creek[i], [a, b] = nrm(i), s = k % 2 ? 1 : -1, d = rr(walled(p.x) ? 19 : 16, 38), x = p.x + a * d * s + rr(-7, 7), z = p.z + b * d * s; if (!hit(x, z, 1)) pts.push([x, z]); }
  const me = new T.InstancedMesh(geo, oneSide(new T.MeshStandardMaterial({map: tex(c, true, false), alphaTest: .3, side: T.DoubleSide, roughness: 1})), pts.length); pts.forEach(([x, z], i) => { const s = rr(.5, 1.35); me.setMatrixAt(i, new T.Matrix4().compose(V(x, ground(x, z) - .1, z), new T.Quaternion().setFromAxisAngle(V(0, 1, 0), R() * 7), V(s, s, s))); }); me.receiveShadow = true; me.frustumCulled = false; scene.add(me);
}

// ---------- sky, light, smoke ----------
const sun = V(-.62, .5, .6).normalize(), sky = new T.Mesh(new T.SphereGeometry(15000, 32, 18), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {s: {value: sun}}, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 s;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float b(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*n(p);p=p*2.03+7.;w*=.5;}return a;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.),m=max(dot(v,s),0.);vec3 c=mix(vec3(.80,.77,.68),vec3(.22,.42,.68),pow(smoothstep(0.,.62,y),.62));c+=vec3(1.,.68,.34)*(pow(m,6.)*.22+pow(m,90.)*.5)+vec3(1.,.9,.7)*smoothstep(.9994,.9998,m)*3.;vec2 q=v.xz/(y+.16)*1.25;float k=smoothstep(.5,.86,b(q*vec2(.8,1.7)));c=mix(c,vec3(1.,.95,.87)*(.86+.3*pow(m,3.)),k*.62*smoothstep(.02,.2,y));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`})); sky.frustumCulled = false; scene.add(sky);
scene.fog = new T.Fog('#cdc8ba', 700, 7600);
const hemi = new T.HemisphereLight('#c9d8ea', '#8f7f62', 2.5), dl = new T.DirectionalLight('#ffe2b8', 3.3); dl.castShadow = true; dl.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096); dl.shadow.bias = -.0004; dl.shadow.normalBias = .7; scene.add(hemi, dl, dl.target);
const [sc, sg] = cv(128), sgr = sg.createRadialGradient(64, 64, 4, 64, 64, 62); sgr.addColorStop(0, 'rgba(255,255,255,.5)'); sgr.addColorStop(.5, 'rgba(255,255,255,.2)'); sgr.addColorStop(1, 'rgba(255,255,255,0)'); sg.fillStyle = sgr; sg.fillRect(0, 0, 128, 128); const smT = tex(sc, true, false), puffs = [];
for (const [x, y, z, r, e] of smokes) for (let i = 0; i < 14; i++) { const s = new T.Sprite(new T.SpriteMaterial({map: smT, color: '#8a8580', transparent: true, depthWrite: false})); era[e].add(s); puffs.push({s, x, y, z, r, o: i / 14 + R() * .05, w: R() * 6}); }
const tick = (t, yr = 2, cx = 0, cz = 0, yaw = 0) => { for (const p of puffs) { const k = (t * .035 + p.o) % 1; p.s.position.set(p.x + k * 120 + Math.sin(k * 5 + p.w) * 5, p.y + 6 + 74 * Math.pow(k, .65), p.z - k * 46); p.s.scale.setScalar(p.r * (2 + k * 17)); p.s.material.opacity = .5 * Math.pow(1 - k, 1.6) * Math.min(1, k * 16); } const w = scene.userData.water.material.normalMap; w.offset.y = -t * .035; life.tick(t, yr, cx, cz, yaw); };
await step('Waking up the streets');
const life = window.oldLife({T, V, J, fx, fz, ground, B, era, small, sun, route, R, rr});
tick(0);
return {life, scene, era, meshes, extra, sky, lod, route,  cells, surf, ground, land, gms, sun, dl, hemi, solids, tick, flatM: new T.MeshStandardMaterial({vertexColors: true, roughness: 1, side: T.DoubleSide}), W0, W1, N0, N1, creek, dem: rawH, water, puffs};
};
