// Brick City block, modeled from old photographs. Each builder receives the building record and draws it in feet.
// Photo sources are listed in the Research dialog. Heights inside a front were measured off the photos and corrected for perspective.
window.brickCity = ({T, V, K, fx, fz, hex, add, quad, flat, box, cyl, stack, smokes, cur, sides, ground, xs}) => {
let BM = 'brickB'; const W = [1, 1, 1], PI = Math.PI, ST = hex('#cfc6b4'), CO = hex('#b9b3a6'), WD = hex('#4a3a2e'), GL = '#76828a', TR = hex('#e6dfcd');
const pathOf = (o, P = T.Path) => { // opening outline; r = arch rise
  const p = new P(), a = o.u - o.w / 2, b = o.u + o.w / 2, r = o.r || 0, t = o.y + o.h - r; p.moveTo(a, o.y); p.lineTo(b, o.y); p.lineTo(b, t);
  if (r >= o.w / 2 - .01) p.absarc(o.u, t, o.w / 2, 0, PI, false); else if (r) p.quadraticCurveTo(o.u, t + r * 2, a, t); else p.lineTo(a, t); p.closePath(); return p;
};
const face = (xa, za, xb, zb) => {
  const L = Math.hypot(xb - xa, zb - za), dx = (xb - xa) / L, dz = (zb - za) / L, nx = -dz, nz = dx, B = new T.Matrix4().makeBasis(V(dx, 0, dz), V(0, 1, 0), V(nx, 0, nz)).setPosition(xa, 0, za);
  const f = {L, ry: Math.atan2(-dz, dx), P: (u, y, o = 0) => V(xa + dx * u + nx * o, y, za + dz * u + nz * o)};
  f.put = (g, u, y, o, m, c, us = 1) => add(g, B.clone().multiply(new T.Matrix4().makeTranslation(u, y, o)), m, c, us);
  f.box = (u, y, o, w, h, d, m = 'plain', c = ST, us = 1) => f.put(new T.BoxGeometry(w, h, d), u, y, o, m, c, us);
  f.rect = (u, y, o, w, h, m = 'plain', c = ST) => f.put(new T.PlaneGeometry(w, h), u, y, o, m, c);
  f.strip = (y0, y1, o, m, c = W, a = 0, b = L, s = 12) => { quad(m, f.P(a, y0, o), f.P(b, y0, o), f.P(b, y1, o), f.P(a, y1, o), [[a / s, y0 / s], [b / s, y0 / s], [b / s, y1 / s], [a / s, y1 / s]], c); if (o > .02) { quad('plain', f.P(a, y1, o), f.P(b, y1, o), f.P(b, y1, 0), f.P(a, y1, 0), [[0, 0], [1, 0], [1, 1], [0, 1]], ST); quad(m, f.P(a, y0, 0), f.P(a, y0, o), f.P(a, y1, o), f.P(a, y1, 0), [[0, 0], [o / s, 0], [o / s, (y1 - y0) / s], [0, (y1 - y0) / s]], c); quad(m, f.P(b, y0, o), f.P(b, y0, 0), f.P(b, y1, 0), f.P(b, y1, o), [[0, 0], [o / s, 0], [o / s, (y1 - y0) / s], [0, (y1 - y0) / s]], c); } };
  f.fill = o => { // what sits inside an opening
    const y = o.y, d = -(o.dp || .75), k = o.k || 'sash', [nc, nr] = o.g || (k === 'steel' ? [6, 5] : [1, 2]), bar = (u, yy, w, h, c = o.fc || TR) => f.rect(u, yy, d + .06, w, h, 'plain', c);
    if (k === 'none') return; f.put(new T.ShapeGeometry(pathOf(o, T.Shape), 8), 0, 0, d, k === 'blind' ? BM : k === 'door' ? 'board' : k === 'dark' ? 'plain' : 'glass', k === 'blind' ? (o.c || W) : k === 'door' ? hex(o.dc || '#6f7a66') : k === 'dark' ? [.012, .012, .014] : hex(GL), k === 'blind' || k === 'door' ? 1 / 12 : 1);
    if (k === 'sash' || k === 'steel' || k === 'shop') { const t = k === 'steel' ? .14 : .3, c = k === 'steel' ? hex('#5d6460') : o.fc || TR; bar(o.u - o.w / 2 + .15, y + (o.h - (o.r || 0)) / 2, .34, o.h - (o.r || 0), c); bar(o.u + o.w / 2 - .15, y + (o.h - (o.r || 0)) / 2, .34, o.h - (o.r || 0), c); bar(o.u, y + .16, o.w, .34, c); if (!o.r) bar(o.u, y + o.h - .16, o.w, .34, c); for (let i = 1; i < nc; i++) bar(o.u - o.w / 2 + o.w * i / nc, y + o.h / 2, t * .7, o.h - (o.r || 0) * .6, c); for (let j = 1; j < nr; j++) bar(o.u, y + (o.h - (o.r || 0) * .4) * j / nr, o.w, t, c); }
    if (k === 'door') for (const h of [.34, .67]) f.rect(o.u, y + o.h * h, d + .06, o.w, .35, 'plain', hex('#3b4438'));
  };
  f.wall = (y0, y1, holes = [], m = BM, c = W, a = 0, b = L) => { const s = new T.Shape(); s.moveTo(a, y0); s.lineTo(b, y0); s.lineTo(b, y1); s.lineTo(a, y1); s.closePath(); for (const o of holes) s.holes.push(pathOf({...o, y: Math.max(o.y, y0 + .02), h: o.h - Math.max(0, y0 + .02 - o.y)})); f.put(new T.ExtrudeGeometry(s, {depth: 1.1, bevelEnabled: false, curveSegments: 7}), 0, 0, -1.1, m, c, 1 / 12); for (const o of holes) { f.fill({...o, c: o.c || c}); if (o.sill !== 0) f.box(o.u, o.y - .25, .15, o.w + 1, .5, .7, 'plain', o.sc || ST); if (o.hood) f.hood(o, o.hood, o.hc); } };
  f.hood = (o, t = 1, c = hex('#e4dad7'), pr = .35) => { // projecting arch over an opening
    const s = new T.Shape(), a = o.w / 2 + (o.r >= o.w / 2 ? .1 : .4), r = o.r || .01, y = o.y + o.h - r; if (r >= o.w / 2 - .01) { s.absarc(o.u, y, o.w / 2 + t, 0, PI, false); s.absarc(o.u, y, o.w / 2 + .05, PI, 0, true); } else { s.moveTo(o.u - a, y); s.quadraticCurveTo(o.u, y + r * 2, o.u + a, y); s.lineTo(o.u + a, y + t); s.quadraticCurveTo(o.u, y + t + r * 2, o.u - a, y + t); } s.closePath(); f.put(new T.ExtrudeGeometry(s, {depth: pr, bevelEnabled: false, curveSegments: 9}), 0, 0, 0, 'plain', c);
  };
  f.band = (y, h, o, c = ST, a = 0, b = L) => f.box((a + b) / 2, y, o / 2, b - a + o, h, o + .1, 'plain', c);
  f.dent = (y, h, w, gap, o, c, a = 0, b = L) => { const n = Math.max(1, (b - a) / gap | 0); for (let i = 0; i < n; i++) f.box(a + (i + .5) * (b - a) / n, y, o / 2, w, h, o, 'plain', c); };
  f.pier = (u, w, y0, y1, o, m = BM, c = W, cap = 1) => { f.strip(y0, y1, o, m, c, u - w / 2, u + w / 2); if (cap) f.box(u, y1 + .3, o / 2 - .3, w + .7, .7, o + 1.4, 'plain', CO); };
  f.quoin = (o, c = hex('#f7f5f2')) => { for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const w = i % 2 ? 1 : 1.6, h = (o.h - o.r) / 5; f.box(o.u + s * (o.w / 2 + w / 2), o.y + h * (i + .5), .1, w, h - .12, .6, 'rock', W, .1); } };
  f.base = (y0, y1) => f.strip(y0, y1, .45, 'rock', W);
  f.dock = (a, b, y, d, h = 4) => { f.box((a + b) / 2, y - .5, d / 2, b - a, 1, d, 'plain', CO); for (let u = a + 1; u <= b; u += Math.max(6, (b - a) / 6)) f.box(u, y - h / 2 - .5, d - 1, 1.1, h + 1, 1.1, 'plain', CO); };
  f.awn = (a, b, y, d, drop, m, c) => { const uv = [[0, 0], [(b - a) / 12, 0], [(b - a) / 12, d / 12], [0, d / 12]]; quad(m, f.P(a, y - drop, d), f.P(b, y - drop, d), f.P(b, y, .1), f.P(a, y, .1), uv, c); quad('plain', f.P(b, y - drop - .1, d), f.P(a, y - drop - .1, d), f.P(a, y - .1, .1), f.P(b, y - .1, .1), uv, hex('#6d6558')); };
  // glazed storefront between a and b: bulkhead, show windows, transom row, recessed doors
  f.shop = (y, a, b, h, n, c = WD, tr = 3) => { const w = (b - a) / n; f.box((a + b) / 2, y + h / 2, -3.4, b - a, h + 1.6, .3, 'plain', [.03, .03, .035]); f.box((a + b) / 2, y + h + .45, -1.7, b - a, .9, 3.4, 'plain', c); f.box((a + b) / 2, y - .1, -1.7, b - a, .5, 3.4, 'plain', hex('#6d665b')); for (const e of [a + .15, b - .15]) f.box(e, y + h / 2, -1.7, .3, h, 3.2, 'plain', c); f.rect((a + b) / 2, y + h - tr / 2 - .4, -.45, b - a, tr, 'metal', hex('#46535a')); f.box((a + b) / 2, y + h - tr - .6, -.35, b - a, .5, .5, 'plain', c); for (let i = 1; i < (b - a) / 3; i++) f.rect(a + i * 3, y + h - tr / 2 - .4, -.4, .2, tr, 'plain', c); for (let i = 0; i < n; i++) { const u = a + i * w, dw = 3.6, gw = (w - dw - 1) / 2; for (const s of [u + .5 + gw / 2, u + w - .5 - gw / 2]) { f.box(s, y + 1.1, -.4, gw, 2.2, .7, 'plain', c); f.rect(s, y + 2.2 + (h - tr - 3) / 2, -.45, gw, h - tr - 3, 'glass', hex(GL)); f.box(s, y + 2.3, -.35, gw, .25, .6, 'plain', c); } f.box(u + w / 2, y + 3.6, -3, 3, 7.2, .3, 'plain', hex('#3a4a40')); f.rect(u + w / 2, y + 4.8, -2.8, 2, 3.6, 'glass', hex(GL)); if (i) f.box(u, y + h / 2, -.2, .9, h, .9, 'plain', c); } };
  return f;
};
const roofOf = (q, y, i = 1) => flat('roof', q.x0 + i, q.z0 + i, q.x1 - i, q.z1 - i, y, 16, W);
const F = (q, k) => face(...sides(q.x0, q.z0, q.x1, q.z1)[k]);
const row = (n, L, m, o) => Array.from({length: n}, (_, i) => ({...o, u: m + (L - 2 * m) * (n > 1 ? i / (n - 1) : .5)}));
const below = (q, g0) => { for (const k of 'SENW') F(q, k).strip(g0, q.fl, 0, 'rock'); };
const say = (text, w, h, f, u, y, o, fg, bg, era) => { const p = f.P(u, y, o); xs.push([text, w, h, era || cur().e, fg, bg || '', p.x, p.y, p.z, f.ry]); };
const cooling = (x, y, z, w, h, d) => { // timber cooling tower: slatted box with diagonal bracing
  const c = hex('#ece8e3'); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(x + a * w / 2, y + h / 2, z + b * d / 2, .8, h, .8, 'plain', c); for (let j = 0; j < h / 2.2; j++) { box(x, y + 2 + j * 2.1, z, w, .3, d, 'board', hex('#b9a98f')); }
  for (const [A, L, R] of [[[0, 1], w, 0], [[0, -1], w, 0], [[1, 0], d, PI / 2], [[-1, 0], d, PI / 2]]) for (const s of [-1, 1]) { const g = new T.BoxGeometry(Math.hypot(L, h), .5, .3), a = Math.atan2(h, L) * s; add(g, new T.Matrix4().compose(V(x + A[0] * (w / 2 + .5), y + h / 2, z + A[1] * (d / 2 + .5)), new T.Quaternion().setFromEuler(new T.Euler(0, R, a, 'YXZ')), V(1, 1, 1)), 'plain', hex('#8b7a62')); }
  box(x, y + h, z, w + 1.4, .6, d + 1.4, 'plain', c);
};
return {
  // Central Hotel: canted corner with pediment (1906 photo); arched Mill Street ground floor and mansard west end (1915 photo)
  chotel(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, late = cur().e === 'b', m = late ? 'paint' : BM, c = late ? hex('#f6ead4') : hex('#e6dcd6'), tr = late ? hex('#e9e2d2') : hex('#c9b79c'), cut = 11, {x0, z0, x1, z1} = q, H = 41, hc = late ? hex('#d9cfbb') : hex('#8e5d4b'), mw = 27;
    below({...q, x1: x1 - .5, z1: z1 - .5}, g0); const s = face(x0, z1, x1 - cut, z1), k = face(x1 - cut, z1, x1, z1 - cut), e = face(x1, z1 - cut, x1, z0), n = face(x1, z0, x0, z0), w = face(x0, z0, x0, z1);
    const up = (cnt, L, a, r = 1.9) => [...row(cnt, L, a, {y: y + 17.5, w: 3.1, h: 8.8, r, hood: .8, hc}), ...row(cnt, L, a, {y: y + 30, w: 3.1, h: 8, r: 1.1, hood: .8, hc})];
    // Mill Street front
    const arches = Array.from({length: 8}, (_, i) => ({u: mw + 5 + i * 4.9, y: y + 1, w: 3.7, h: 10.4, r: 1.85, sill: 0, g: [2, 3], hood: .6, hc}));
    s.wall(y, y + 14, [{u: 6.5, y: y + .6, w: 8, h: 10.6, k: 'shop', g: [2, 1], sill: 0}, {u: 13.8, y: y + .3, w: 3.6, h: 9.6, k: 'door', dc: '#7a5a42', sill: 0}, {u: 20.8, y: y + .6, w: 8, h: 10.6, k: 'shop', g: [2, 1], sill: 0}, ...arches], m, c, 0, s.L); s.wall(y + 14, y + H, up(8, s.L, 6.5), m, c);
    s.band(y + 14, .8, .5, tr); s.dent(y + 13.1, .7, .7, 1.6, .5, hc);
    // canted corner and Boonville front
    k.wall(y, y + H, [{u: k.L / 2, y: y + .4, w: 5.4, h: 11, k: 'shop', g: [2, 2], sill: 0}, {u: k.L / 2, y: y + 17.5, w: 4.4, h: 8.8, r: 1.1, g: [2, 2], hood: .8, hc}, {u: k.L / 2, y: y + 30, w: 4.4, h: 8, r: 1.1, g: [2, 2], hood: .8, hc}], m, c);
    e.wall(y + 14, y + H, up(14, e.L, 5), m, c); e.shop(y, 0, e.L, 13.2, 5, late ? hex('#5a5346') : WD); e.band(y + 13.7, .9, .7, tr); for (let i = 0; i <= 5; i++) cyl(...e.P(.5 + (e.L - 1) * i / 5, y, .2).toArray(), .42, .36, 13.2, 'plain', tr, 10);
    n.wall(y, y + H, up(7, n.L, 9, 1.1), m, c); w.wall(y, y + H, up(7, w.L, 9, 1.1), m, c);
    for (const f of [s, k, e, n, w]) { f.band(y + H - .2, 1.1, 1.8, tr); f.band(y + H - 2.8, .5, .5, tr); f.dent(y + H - 1.6, 1.7, .55, 2.6, 1.2, tr); }
    roofOf(q, y + H - 1.4, 1.2);
    { const P = [k.P(0, y + H + .4, 0), k.P(k.L, y + H + .4, 0)], sh = new T.Shape(); sh.moveTo(1, 0); sh.lineTo(k.L - 1, 0); sh.lineTo(k.L - 1, 2.4); sh.lineTo(k.L / 2, 6.4); sh.lineTo(1, 2.4); sh.closePath(); k.put(new T.ExtrudeGeometry(sh, {depth: 1.2, bevelEnabled: false}), 0, y + H, 0, m, c, 1 / 12); for (const u of [.6, k.L - .6]) { k.box(u, y + H + 2.2, .5, 1.5, 4, 1.5, 'plain', tr); k.put(new T.ConeGeometry(.8, 2.6, 8), u, y + H + 5.4, .5, 'plain', tr); } }
    for (const [u, f] of [[.32, s], [.62, s], [.24, e], [.5, e], [.78, e]]) { const p = f.P(f.L * u, y + H + 3, -4); box(p.x, p.y, p.z, 3, 8, 2.4, BM, W, f.ry, .3); box(p.x, p.y + 4.2, p.z, 3.7, .6, 3, 'plain', hc, f.ry); }
    if (late) { // mansard at the west end of the Mill Street front
      const sl = hex('#7d8488'), a = f => s.P(...f), Y = y + H + .6, t = 9; quad('slate', a([0, Y, .4]), a([mw, Y, .4]), a([mw - 2, Y + t, -4]), a([2, Y + t, -4]), [[0, 0], [2.6, 0], [2.4, .9], [.2, .9]], sl); quad('slate', a([mw, Y, .4]), a([mw, Y, -30]), a([mw - 2, Y + t, -28]), a([mw - 2, Y + t, -4]), [[0, 0], [3, 0], [2.8, .9], [.2, .9]], sl); quad('slate', a([0, Y, -30]), a([0, Y, .4]), a([2, Y + t, -4]), a([2, Y + t, -28]), [[0, 0], [3, 0], [2.8, .9], [.2, .9]], sl); quad('slate', a([mw, Y, -30]), a([0, Y, -30]), a([2, Y + t, -28]), a([mw - 2, Y + t, -28]), [[0, 0], [2.6, 0], [2.4, .9], [.2, .9]], sl); quad('roof', a([2, Y + t, -4]), a([mw - 2, Y + t, -4]), a([mw - 2, Y + t, -28]), a([2, Y + t, -28]), [[0, 0], [2, 0], [2, 2], [0, 2]], W);
      s.band(Y + t, .7, .3, tr, 2, mw - 2); for (const u of [8, mw - 8]) { s.box(u, Y + 4, -1.4, 4.6, 6.4, 4, 'plain', tr); s.rect(u, Y + 3.8, .65, 2.8, 4.6, 'glass', hex(GL)); s.rect(u, Y + 3.8, .7, 2.8, .25, 'plain', tr); s.put(new T.CylinderGeometry(3.1, 3.1, 4.4, 3).rotateX(PI / 2), u, Y + 8, -1.4, 'plain', tr); } }
    if (late) { const u = mw + 22, ir = hex('#2c2a29'); for (const h of [16.4, 29]) { s.box(u, y + h, 1.9, 13, .25, 3.6, 'metal', ir); s.box(u, y + h + 3, 3.6, 13, .15, .15, 'metal', ir); for (let i = 0; i <= 9; i++) s.box(u - 6.4 + i * 1.42, y + h + 1.5, 3.6, .1, 3, .1, 'metal', ir); } for (const o of [1.4, 2.6]) { const g = new T.BoxGeometry(16.5, .5, .15).rotateZ(.86); s.put(g, u, y + 22.7, o + .7, 'metal', ir); } for (const o of [-.7, .7]) s.box(u - 5 + o, y + 10.6, 2, .15, 11.5, .15, 'metal', ir); for (let i = 0; i < 11; i++) s.box(u - 5, y + 5.4 + i, 2, 1.4, .1, .1, 'metal', ir); }
    e.box(9, y + 15.6, 2, 17, .3, 4, 'plain', tr); for (let i = 0; i <= 12; i++) e.box(.8 + i * 1.37, y + 17.2, 3.8, .14, 3, .14, 'metal', hex('#2c2a29')); e.box(9, y + 18.8, 3.8, 17, .16, .2, 'metal', hex('#2c2a29')); // balcony over the shops
    if (!late) { e.awn(44, 62, y + 11.6, 6, 2.6, 'plain', hex('#d9cfb4')); say('TOM MOORE CIGAR', 30, 5.4, s, s.L - 17, y + 8, .5, '#f2ead6', '#2b2622'); say('HOTEL ANNEX', 24, 3, s, s.L - 17, y + 12.4, .55, '#f2ead6', '#3b2f28'); }
    say('CENTRAL HOTEL', 44, 3.6, e, e.L * .5, y + 28.2, .5, late ? '#3b342b' : '#efe6d0');
  },
  // Brick 3, cold storage of 1914
  brick3(q, S, g0) {
    BM = 'brickA';
    const y = q.fl, c = hex('#faf5f2'), f = F(q, 'S'), L = f.L, hc = hex('#b3745c'), bc = hex('#ab8877'); below(q, g0); const dr = u => ({u: L * u, y: y + 3.6, w: 5, h: 10.6, r: 2.5, k: 'door', dc: '#66725f', sill: 0, hood: .9, hc}), nw = u => ({u: L * u, y: y + 20.6, w: 2.5, h: 7.2, r: 1.25, hood: 0, k: 'dark'}), at = u => ({u: L * u, y: y + 33, w: 2.8, h: 3.7, r: .5, k: 'blind', c: hex('#e2dad6')}), rw = u => ({u: L * u, y: y + 3.8, w: 4.2, h: 7.2, k: 'steel', g: [6, 2]});
    f.wall(y, y + 43, [dr(.335), dr(.66), rw(.5), rw(.76), nw(.335), nw(.66), ...[.046, .1, .158, .217, .77, .83, .888, .94].map(at)], BM, c); f.base(y, y + 3.6); for (const u of [.335, .66]) { f.quoin(dr(u)); f.hood({u: L * u, y: y + 20.6, w: 4, h: 8, r: 2}, .8, hc, .5); }
    for (const [h, o, t] of [[15.6, .25, .5], [32, .55, .7], [31.2, .3, .6], [37.8, .35, .5], [42.6, .6, .8]]) f.band(y + h, t, o, bc);
    for (const u of [.02, .257, .73, .98]) { f.pier(L * u, 3, y + 32, y + 45.6, 1.2, BM, c); f.box(L * u, y + 31.2, .45, 2.4, 1.4, .9, 'plain', bc); f.box(L * u, y + 30.3, .25, 1.6, .7, .5, 'plain', bc); }
    for (const k of 'ENW') { const g = F(q, k); g.wall(y, y + 41.5, [], BM, c); for (let u = 0; u <= 5; u++) g.pier(Math.min(g.L - 1.2, Math.max(1.2, g.L * u / 5)), 2.2, y, y + 41, .6, BM, c, 0); g.band(y + 41.4, .7, .4, CO); } roofOf(q, y + 38);
    { const X = q.x0 - 7, Z = q.z0 + 40, t = {x0: X - 7, x1: q.x0 + 1, z0: Z - 9, z1: Z + 9, fl: y}; for (const k of 'SWN') { const g = F(t, k); g.wall(g0, y + 47, k === 'N' ? [] : [8, 20, 32].map(h => ({u: g.L / 2, y: y + h, w: 3.6, h: 6, g: [4, 2]})), BM, c); g.band(y + 47, .7, .4, CO); } F(t, 'E').strip(y + 38, y + 47, 0, BM, c); roofOf(t, y + 46.4, .5); }
    const e = F(q, 'E'); e.strip(y + 28, y + 41, .63, 'plain', hex('#2e2a29'), 1, 52); say('SPRINGFIELD', 42, 4.4, e, 26, y + 37.6, .75, '#efe8d6'); say('COLD STORAGE', 47, 6, e, 26, y + 32, .75, '#efe8d6'); say('COLD STORAGE', 26, 3.4, f, L * .495, y + 40.2, .25, '#e4d8c2');
  },
  // Brick 1, cold storage of 1927
  brick1(q, S, g0) {
    BM = 'brickC';
    const y = q.fl, c = hex('#f8f2ef'), H = 48; below(q, g0); for (const k of 'SENW') { const f = F(q, k), n = k === 'S' || k === 'N' ? 5 : 10; f.wall(y, y + H, [], BM, c); f.strip(y, y + 4.6, .3, 'plain', CO); for (let i = 0; i <= n; i++) f.pier(Math.min(f.L - 1, Math.max(1, f.L * i / n)), 2, y + 4.6, y + H - .6, 1.3, BM, hex('#e6d9d2'), 0); f.band(y + 16, .5, .3, hex('#b57a62')); f.band(y + H, .8, .5, CO); } roofOf(q, y + H - 2);
    const tower = (a, b, d, e2, faces, h) => { const t = {x0: a, z0: b, x1: d, z1: e2, fl: y}; for (const k of 'SENW') { const f = F(t, k); f.wall(faces.includes(k) ? y : y + H - 2, y + h, faces[0] === k ? [6, 19, 30, 41].map((v, i) => ({u: f.L / 2 + 1, y: y + v, w: 3.4, h: i ? 6 : 8.5, k: i ? 'steel' : 'door', g: [3, 4]})) : [], BM, c); f.band(y + h, .8, .5, CO); } roofOf(t, y + h - 1, .5); };
    tower(q.x0 - .9, q.z1 - 18, q.x0 + 20, q.z1 + .9, 'SW', 57); tower(q.x1 - 18, q.z0 - .9, q.x1 + .9, q.z0 + 18, 'NE', 57);
    const s = F(q, 'S'), e = F(q, 'E'); for (const [f, a, b] of [[s, 21, s.L], [e, 1, e.L - 20]]) { f.dock(a, b, y + 4.2, 10); f.awn(a, b, y + 17, 11, 3.4, 'iron', W); for (let i = 0; i <= 5; i++) f.box(a + .5 + (b - a - 1) * i / 5, y + 8.8, 10, .5, 9.4, .5, 'metal', hex('#4e4a44')); for (const t of [.25, .5, .75]) { f.rect(a + (b - a) * t, y + 8.8, .85, 6.6, 8.8, 'board', hex('#7f8a78')); f.box(a + (b - a) * t, y + 13.5, .9, 13, .3, .3, 'metal', hex('#2e2c2a')); } }
    say('SPRINGFIELD ICE & REFRIGERATING CO.', 62, 4.4, s, s.L * .6, y + 40, 1.5, '#efe8d6', 'rgba(28,24,22,.7)');
  },
  // Brick 4, cheese warehouse with recessed loading dock
  brick4(q, S, g0) {
    BM = 'brickA';
    const y = q.fl, c = hex('#f7f2ee'), f = F(q, 'S'), L = f.L, H = 33, a = 1.6, b = L * .785; below(q, g0);
    f.wall(y + 14.2, y + H, [.11, .31, .5, .695, .88].map(u => ({u: L * u, y: y + 18, w: 10, h: 9.6, k: 'steel', g: [5, 4]})), BM, c); f.wall(y, y + 14.2, [.848, .934].map(u => ({u: L * u, y: y + 5.4, w: 3.2, h: 7.4, g: [2, 2]})), BM, c, b, L); f.strip(y, y + 14.2, 0, BM, c, 0, a); f.strip(y, y + 2.6, .25, 'plain', CO, b, L); f.band(y + 14.4, .9, .15, CO, 0, b);
    f.rect((a + b) / 2, y + 9, -14, b - a, 10.6, BM, hex('#d8cdc6')); f.box((a + b) / 2, y + 1.6, -7.2, b - a, 3.4, 14, 'plain', CO); quad('plain', f.P(b, y + 14.2, 0), f.P(a, y + 14.2, 0), f.P(a, y + 14.2, -14), f.P(b, y + 14.2, -14), [[0, 0], [1, 0], [1, 1], [0, 1]], hex('#6e675e')); for (const [u, s] of [[a, 1], [b, -1]]) f.box(u, y + 7, -7, .4, 14.2, 14, BM, hex('#e0d6d0')); for (const t of [.18, .42, .66, .88]) f.rect(a + (b - a) * t, y + 7.4, -13.8, 7, 8.2, 'board', hex('#5f6b5a'));
    for (const u of [.05, .25, .455, .644]) { f.box(L * u, y + 7.1, -.9, 1.8, 14.2, 1.8, 'plain', CO); f.box(L * u, y + 2.6, -.9, 2.6, 5.2, 2.6, 'plain', CO); }
    f.strip(y + H, y + 36, 0, BM, c, L * .22, L * .78); f.box(L * .5, y + 36.1, -.4, L * .56 + .6, .5, 1.4, 'plain', CO); for (const u of [.11, .89]) f.box(L * u, y + H + .1, -.4, L * .22, .5, 1.4, 'plain', CO); quad(BM, f.P(L * .78, y + H, -1), f.P(L * .22, y + H, -1), f.P(L * .22, y + 36, -1), f.P(L * .78, y + 36, -1), [[0, 0], [4, 0], [4, .3], [0, .3]], c);
    for (const k of 'ENW') { const g = F(q, k), n = k === 'N' ? 5 : 7; g.wall(y, y + H, [...row(n, g.L, 10, {y: y + 18, w: 7.6, h: 9, k: 'steel', g: [4, 4]}), ...row(n, g.L, 10, {y: y + 5.4, w: 4, h: 7, g: [2, 2]})], BM, c); g.band(y + H, .6, .4, CO); } roofOf(q, y + H - 2.4);
  },
  // Brick 5, Armour boiler house, name in raised letters on the parapet
  brick5(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, c = hex('#faf6f3'), hc = hex('#96604b'), zs = q.z1 - 30; below(q, g0);
    const part = (t, H, k, wd) => { const f = F(t, k); f.wall(y, y + H, wd, BM, c); f.base(y, y + 6); f.band(y + H - 3.2, .4, .35, hc); f.dent(y + H - 2.3, 1.2, .55, 1.15, .6, hc); f.band(y + H - 1.5, .4, .8, hc); f.dent(y + H - .9, .7, .55, 1.15, 1, hc); f.band(y + H - .2, .5, 1, CO); }, A = {...q, z0: zs}, D = {...q, z1: zs}, lo = {y: y + 7, w: 4.2, h: 8.2, r: .9, g: [2, 3], hood: .8, hc}, up = {y: y + 17.2, w: 4.2, h: 7.8, r: .9, g: [2, 4], hood: .8, hc}, n = 6, L = q.x1 - q.x0;
    part(A, 29.6, 'S', [...row(n, L, 6, lo), ...row(n, L, 6, up)]); part(A, 29.6, 'E', [{u: 17, y: y + .5, w: 5.6, h: 14.8, r: 1.1, k: 'door', dc: '#4b4038', sill: 0, hood: .8, hc}, {...up, u: 17}]); part(A, 29.6, 'W', [{...up, u: 15}]);
    F(A, 'N').strip(y + 18, y + 29.6, 0, BM, c); part(D, 21.5, 'E', [{...lo, u: 6.4, w: 3.4}, {...up, u: 6.4, y: y + 16, h: 3, w: 3.4, g: [2, 1]}]); part(D, 21.5, 'N', row(4, L, 8, lo)); part(D, 21.5, 'W', []); roofOf(A, y + 26); roofOf(D, y + 19);
    const f = F(q, 'S'); f.strip(y + 28.6, y + 32.6, .2, BM, c, f.L * .2, f.L * .8); for (const u of [.2, .8]) f.pier(f.L * u, 1.6, y + 28.6, y + 33.6, .6, BM, c); f.box(f.L / 2, y + 32.8, -.2, f.L * .6, .5, 1.4, 'plain', CO); say('BOILER HOUSE', 32, 3, f, f.L / 2, y + 30.7, .35, '#efe9da');
    const X = fx(746), Z = fz(404), gy = ground(X, Z); if (cur().e === 'a') { cyl(X, gy - 1, Z, 2.6, 2.4, 78, 'metal', hex('#4a443f'), 16); smokes.push([X, gy + 77, Z, 3, 'a']); } else { cyl(X, gy - 2, Z, 7, 7, 10, BM, c, 24, 4); cyl(X, gy + 6, Z, 6.2, 3.6, 146, 'tanbrick', W, 28, 8); cyl(X, gy + 149, Z, 4.1, 4.1, 3.4, 'plain', hex('#7a6a5c'), 24); smokes.push([X, gy + 152, Z, 4.4, 'b']); }
  },
  // Armour creamery, three stories; wide steel windows in the 1932 view
  armour(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, late = cur().e === 'b', c = hex('#f9f4f1'), hc = hex('#96604b'), H = 44; below(q, g0); for (const k of 'SENW') { const f = F(q, k), n = Math.round(f.L / 15.5), b = f.L / n, wd = []; for (let i = 0; i < n; i++) for (const [h, t] of [[17, 8.6], [30.6, 8.6]]) if (k !== 'E' || i > 2) late ? wd.push({u: b * (i + .5), y: y + h, w: 11, h: t, k: 'steel', g: [6, 4]}) : wd.push(...[-3, 3].map(o => ({u: b * (i + .5) + o, y: y + h, w: 3.4, h: 8, r: .9, hood: .8, hc}))); if (k === 'N' || k === 'W') for (let i = 0; i < n; i++) wd.push(i % 3 === 1 ? {u: b * (i + .5), y: y + 3.4, w: 8, h: 9, k: 'door', dc: '#5f6b58', sill: 0} : {u: b * (i + .5), y: y + 4.4, w: late ? 9 : 4, h: 8, k: late ? 'steel' : 'sash', g: late ? [5, 4] : [2, 2]}); else for (let i = 3; i < n; i++) wd.push({u: b * (i + .5), y: y + 4.6, w: 4, h: 7.4, g: [2, 2]});
      f.wall(y, y + H, wd, BM, c); f.base(y, y + 3.2); for (let i = 0; i <= n; i++) f.pier(Math.min(f.L - 1, Math.max(1, b * i)), 2.2, y + 3.2, y + H - 2, .5, BM, c, 0); f.band(y + H - 2, .8, .7, hc); f.dent(y + H - 3, 1, .8, 1.8, .55, hc); f.band(y + H, .6, .4, CO); } roofOf(q, y + H - 2.4);
    { const t = {x0: q.cx - 12, x1: q.cx + 12, z0: q.cz + 8, z1: q.cz + 34, fl: y}; for (const k of 'SENW') { const f = F(t, k); f.wall(y + H - 3, y + H + 11, row(2, f.L, 6, {y: y + H + 2, w: 6, h: 6, k: 'steel', g: [4, 3]}), BM, c); f.band(y + H + 11, .6, .4, CO); } roofOf(t, y + H + 10, .4); }
    const n = F(q, 'N'), w = F(q, 'W'); n.dock(6, n.L - 6, y + 3.6, 7, 3); say('ARMOUR CREAMERY', 60, 4.4, n, n.L / 2, y + 27.9, .75, '#f0e8d4', 'rgba(28,24,22,.75)'); say('ARMOUR CREAMERY', 84, 4.4, w, w.L / 2, y + 27.9, .75, '#f0e8d4', 'rgba(28,24,22,.75)');
  },
  // Armour cold storage, 326 Phelps
  armcold(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, c = hex('#f8f3f0'), H = 40, bc = hex('#a2705a'); below(q, g0); const wd = {E: L => [{u: L * .8, y: y + 3.4, w: 4.4, h: 8.6, r: 1.3, k: 'door', dc: '#8d8370', sill: 0, hood: .9, hc: hex('#94563f')}], N: L => [.3, .62].map(u => ({u: L * u, y: y + 4, w: 7, h: 9, k: 'door', dc: '#6b7664', sill: 0}))};
    for (const k of 'SENW') { const f = F(q, k), n = k === 'E' || k === 'W' ? 3 : 4; f.wall(y, y + H, wd[k] ? wd[k](f.L) : [], BM, c); for (let i = 0; i <= n; i++) f.pier(Math.min(f.L - 1.1, Math.max(1.1, f.L * i / n)), 2.2, y, y + H - 1.6, 1.2, BM, hex('#e6d9d2'), 0); f.band(y + 15, .5, .25, bc); f.band(y + H - 1.2, .7, .8, bc); f.band(y + H, .6, .5, CO); } roofOf(q, y + H - 2);
    { const e = F(q, 'E'), t = {x0: q.x1 - 14, x1: q.x1 + 1, z0: q.z1 - 15, z1: q.z1 + .5, fl: y}; for (const k of 'SENW') { const f = F(t, k); f.wall(k === 'E' || k === 'S' ? y : y + H - 2, y + H + 11, [], BM, c); f.band(y + H + 11, .6, .5, CO); } roofOf(t, y + H + 10, .4); for (const o of [-.7, .7]) e.box(19 + o, y + H / 2 + 5, 1.4, .15, H - 8, .15, 'metal', hex('#33302d')); for (let i = 0; i < 16; i++) e.box(19, y + 11 + i * 2, 1.4, 1.4, .1, .1, 'metal', hex('#33302d')); }
    box(q.x1 - 34, y + H + 3, q.z0 + 16, 14, 11, 12, 'board', hex('#c9c0ae'), 0, 1.2); box(q.x1 - 34, y + H + 8.8, q.z0 + 16, 15.4, .5, 13.4, 'plain', hex('#8d8372')); const n = F(q, 'N'); n.dock(1, n.L - 1, y + 4, 8); n.awn(8, n.L - 8, y + 15, 8, 2, 'iron', W);
  },
  // Springfield Ice and Refrigerating plant: long low arched front, vent stacks, slim smokestack
  iceplant(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, c = hex('#f8f3f0'), hc = hex('#96604b'), H = 22; below(q, g0); for (const k of 'SENW') { const f = F(q, k), n = Math.round(f.L / 13.5), b = f.L / n, wd = []; for (let i = 0; i < n; i++) wd.push(k === 'N' && i % 3 === 1 || k === 'S' && i % 3 === 1 ? {u: b * (i + .5), y: y + .4, w: 8.4, h: 12.6, r: 1.6, k: 'door', dc: '#3c4238', sill: 0, hood: 1, hc} : {u: b * (i + .5), y: y + 4, w: 5, h: 9, r: 1.3, g: [2, 3], hood: 1, hc}); f.wall(y, y + H, wd, BM, c); f.base(y, y + 2.6); for (let i = 0; i <= n; i++) f.pier(Math.min(f.L - 1, Math.max(1, b * i)), 2, y + 2.6, y + H - 3.4, .5, BM, c, 0); f.band(y + H - 3.2, .5, .5, hc); f.dent(y + H - 2.4, 1.1, .8, 1.7, .7, hc); f.band(y + H - 1.6, .4, .9, hc); f.band(y + H, .6, .4, CO); } roofOf(q, y + H - 2.4);
    for (const [u, h] of [[.36, 17], [.56, 17]]) { const X = q.x0 + (q.x1 - q.x0) * u, Z = q.z0 + 36; cyl(X, y + H - 3, Z, 2.4, 2.4, h, 'plain', hex('#d8d2c4'), 16); cyl(X, y + H + h - 2.4, Z, .3, .3, 2, 'metal', hex('#5b574f'), 6); add(new T.ConeGeometry(3.6, 1.8, 16), new T.Matrix4().makeTranslation(X, y + H + h, Z), 'plain', hex('#c9c3b4')); }
    cyl(q.x1 - 16, y + H - 3, q.z0 + 62, 1.7, 1.5, 66, 'metal', hex('#38332f'), 14); smokes.push([q.x1 - 16, y + H + 63, q.z0 + 62, 2.4, cur().e]);
    { const t = {x0: q.x0 + 10, x1: q.x1 - 34, z0: q.z0 + 52, z1: q.z0 + 100}; for (const [a, s] of [[0, 1], [1, -1]]) { const X = a ? t.x1 : t.x0, xm = (t.x0 + t.x1) / 2, yb = y + H - 2, yt = y + H + 6; quad('metal', ...(a ? [V(X, yb, t.z1), V(X, yb, t.z0), V(xm, yt, t.z0), V(xm, yt, t.z1)] : [V(X, yb, t.z0), V(X, yb, t.z1), V(xm, yt, t.z1), V(xm, yt, t.z0)]), [[0, 0], [1, 0], [1, 1], [0, 1]], hex('#56636a')); } for (const Z of [t.z0, t.z1]) { const p = [V(t.x0, y + H - 2, Z), V(t.x1, y + H - 2, Z), V((t.x0 + t.x1) / 2, y + H + 6, Z)]; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...p[0].toArray(), ...p[1].toArray(), ...p[2].toArray()], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); add(g, new T.Matrix4(), 'plain', hex('#8a8272')); } } // roof lantern over the ice tank room
    cooling(q.x0 + 26, y + H - 2, q.z1 - 18, 34, 22, 20); const n = F(q, 'N'); say('SPRINGFIELD ICE & REFRIGERATING CO.', 74, 3.2, n, n.L / 2, y + 16.6, .7, '#efe7d4', 'rgba(28,24,22,.7)');
  },
  // Crighton Provision, 212 Phelps
  crighton(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, c = hex('#faf6f3'), hc = hex('#96604b'), cut = 8, H = 27, {x0, z0, x1, z1} = q, U = [.13, .235, .39, .52, .64, .76, .87]; below({...q, z0: z0 + 1}, g0); const n = face(x1 - cut, z0, x0 + cut, z0), a = face(x1, z0 + cut, x1 - cut, z0), b = face(x0 + cut, z0, x0, z0 + cut), L = n.L;
    const lo = U.map((u, i) => i === 4 ? {u: L * u, y: y + 3, w: 5, h: 8.8, r: 1.3, k: 'door', dc: '#66725f', sill: 0} : i === 5 ? {u: L * u, y: y + .4, w: 6.4, h: 11.4, r: 1.3, k: 'door', dc: '#4f5b4b', sill: 0} : {u: L * u, y: y + 3.2, w: i === 2 ? 9 : 4.6, h: 8.6, r: i === 2 ? 1.6 : 1.1, g: [i === 2 ? 3 : 1, 2]}), hi = U.map(u => ({u: L * u, y: y + 15.6, w: 3.4, h: 7, r: .9, g: [2, 2]}));
    n.wall(y, y + 13.6, lo, BM, c); n.wall(y + 13.6, y + H, hi, BM, c); n.base(y, y + 3); for (const o of [...lo, ...hi]) n.hood(o, .9, hc, .35); for (const [h, o] of [[14.4, .3], [21.8, .3]]) for (let i = 0; i <= U.length; i++) { const p = i ? L * U[i - 1] + 3 : 0, r = i < U.length ? L * U[i] - 3 : L; if (r > p) n.band(y + h, .5, o, hc, p, r); }
    for (const f of [a, b]) { f.wall(y + 12.6, y + H, [{u: f.L / 2, y: y + 15.6, w: 3.6, h: 7, r: .9, g: [2, 2], hood: .9, hc}], BM, c); f.shop(y, .6, f.L - .6, 11.6, 1, hex('#6b5a45')); f.box(f.L / 2, y + 12.2, 0, f.L, 1, 1, 'plain', hex('#b9ad97')); } for (const [X, Z] of [[x1 - cut, z0], [x1, z0 + cut], [x0 + cut, z0], [x0, z0 + cut]]) { cyl(X, y - 1, Z, .55, .45, 13.4, 'plain', hex('#b9ad97'), 12); }
    const e = face(x1, z1, x1, z0 + cut), w = face(x0, z0 + cut, x0, z1), s = F(q, 'S'); for (const f of [e, w, s]) { f.wall(y, y + H, [...row(f === s ? 6 : 8, f.L, 8, {y: y + 15.6, w: 3.4, h: 7, r: .9, g: [2, 2], hood: .8, hc}), ...row(f === s ? 6 : 8, f.L, 8, {y: y + 4, w: 3.8, h: 7.6, r: .9, g: [2, 2], hood: .8, hc})].map((o, i) => f === s && i % 3 === 1 && o.y < y + 9 ? {...o, y: y + 2.8, w: 7, h: 9, k: 'door', sill: 0} : o), BM, c); }
    for (const f of [n, a, b, e, w, s]) { f.band(y + H - 3.4, .4, .3, hc); f.dent(y + H - 2.6, 1, .7, 1.6, .5, hc); f.band(y + H - 1.7, .4, .65, hc); f.band(y + H + .1, .5, .4, CO); } n.strip(y + H, y + H + 2.4, .05, BM, c, L * .3, L * .7); n.box(L / 2, y + H + 2.6, -.3, L * .4 + .8, .5, 1.6, 'plain', CO); for (const u of [.3, .7]) n.pier(L * u, 1.6, y + H - 5, y + H + 3, .5, BM, c);
    roofOf(q, y + H - 2.4); s.box(s.L / 2, y + 2.2, 5, s.L, 1, 10, 'plain', CO); s.box(s.L / 2, y + .6, 9.4, s.L, 3, .8, 'plain', CO); say('CRIGHTON PROVISION CO.', 40, 2.4, n, L / 2, y + H + .9, .3, '#efe6d2', 'rgba(28,24,22,.7)');
  },
  // 415-419 Boonville: stamped-metal upper front, three shops
  bv415(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, f = F(q, 'E'), L = f.L, gm = hex('#8c8f86'), tr = hex('#c3bda9'), H = 17; below(q, g0); for (const k of 'SNW') { const g = F(q, k); g.wall(y, y + H - (k === 'W' ? 2 : 0), k === 'W' ? row(5, g.L, 5, {y: y + 3, w: 3, h: 6.6, r: .7}) : [], BM, W); } f.shop(y, 0, L, 11, 3, hex('#5d5140')); f.strip(y + 11, y + H, 0, 'stone', gm, 0, L, 6); f.band(y + 11.2, .7, .4, tr); f.band(y + 14.6, .3, .3, tr); f.dent(y + 15.3, .9, .35, .8, .5, tr); f.band(y + 16.2, .5, .9, tr); f.band(y + 16.9, .6, 1.5, tr);
    for (let i = 0; i <= 3; i++) { const u = Math.min(L - .6, Math.max(.6, L * i / 3)); f.box(u, y + 5.6, .1, .9, 11.2, .9, 'plain', tr); f.box(u, y + 14.4, .5, 1.3, 5.6, 1.1, 'plain', tr); f.box(u, y + 17.8, .7, 1.7, 1.2, 1.9, 'plain', tr); } roofOf(q, y + H - 2.4);
    if (cur().e === 'a') f.awn(2, L / 3 - 1, y + 10.4, 6, 2.8, 'plain', hex('#cbbf9f')); else f.awn(L / 3 + 1, L * 2 / 3 - 1, y + 10.4, 6, 2.8, 'plain', hex('#40584a'));
  },
  // 421-427 Boonville: stepped parapet, concrete panels
  bv421(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, f = F(q, 'E'), L = f.L, c = hex('#f9f5f1'), H = 16.6; below(q, g0); for (const k of 'SNW') { const g = F(q, k); g.wall(y, y + H - 1, k === 'W' ? row(4, g.L, 6, {y: y + 3, w: 3.4, h: 6, g: [3, 3], k: 'steel'}) : [], BM, c); } f.shop(y, 0, L, 11, 3, hex('#574b3b')); f.strip(y + 11, y + H, .02, BM, c); f.band(y + 11.4, 1, .25, hex('#a2705a')); for (const u of [.18, .5, .82]) { f.box(L * u, y + 14, .02, L * .22, 1.9, .2, 'plain', CO); } f.strip(y + H, y + H + 1.6, .02, BM, c, L * .2, L * .8); f.strip(y + H + 1.6, y + H + 3.2, .02, BM, c, L * .36, L * .64);
    for (const [a, b, h] of [[0, .2, 0], [.2, .36, 1.6], [.36, .64, 3.2], [.64, .8, 1.6], [.8, 1, 0]]) { f.box(L * (a + b) / 2, y + H + h + .2, -.3, L * (b - a) + .3, .45, 1.4, 'plain', CO); if (h) f.box(L * (a + b) / 2, y + H + h / 2, -.5, L * (b - a), h, .9, BM, c, 1); } roofOf(q, y + H - 2.4);
  },
  // 429 Boonville at Phelps: corner piers, corbelled brick
  bv429(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, f = F(q, 'E'), n = F(q, 'N'), c = hex('#faf6f4'), hc = hex('#96604b'), H = 17.4; below(q, g0); f.shop(y, 2.4, f.L - 2.4, 11, 2, hex('#4f4639')); f.strip(y, y + 11, 0, BM, c, 0, 2.4); f.strip(y, y + 11, 0, BM, c, f.L - 2.4, f.L); f.box(f.L / 2, y + 11.4, .1, f.L - 3, .9, .8, 'plain', hex('#6f6a60')); f.strip(y + 11, y + H, 0, BM, c);
    n.wall(y, y + H, [{u: 5.5, y: y + 2.4, w: 6, h: 8.6, k: 'shop', g: [1, 1]}, ...[.24, .36, .5, .62, .74, .88].map((u, i) => i === 3 ? {u: n.L * u, y: y + .4, w: 4, h: 8.4, r: .7, k: 'door', sill: 0, dc: '#5c4a3a'} : {u: n.L * u, y: y + 4.6, w: 2.6, h: 5.4, r: .8, hood: .7, hc})], BM, c); for (const k of 'SW') F(q, k).wall(y, y + H - 1.4, [], BM, c);
    for (const g of [f, n]) { g.band(y + 12.4, .4, .3, hc); g.dent(y + 14.4, 1, .6, 1.4, .5, hc); g.band(y + 15.2, .4, .6, hc); g.band(y + 16.2, .4, .4, hc); g.band(y + H, .5, .4, CO); } for (const [X, Z] of [[q.x1 - 1.2, q.z0 + 1.2], [q.x1 - 1.2, q.z1 - 1.2]]) { box(X, y + H, Z, 3, 6, 3, BM, c, 0, .3); box(X, y + H + 3.2, Z, 3.7, .6, 3.7, 'plain', CO); add(new T.ConeGeometry(2.4, 1.2, 4), new T.Matrix4().makeRotationY(PI / 4).setPosition(X, y + H + 4, Z), 'plain', CO); }
    for (const u of [.3, .55, .8]) { const p = n.P(n.L * u, y + H + 1, -.6); box(p.x, p.y, p.z, 2.6, 4.6, 2, BM, c, 0, .3); } roofOf(q, y + H - 2.4);
  },
  // Rebori wholesale fruit, Campbell and Mill
  rebori(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, s = F(q, 'S'), L = s.L, c = hex('#f9f4f1'), hc = hex('#96604b'), H = 17; below(q, g0); const N = (u, h = 6.8) => ({u: L * u, y: y + 4.6, w: 2.6, h, r: .7, hood: .8, hc}), D = (u, w, k = {}) => ({u: L * u, y: y + .4, w, h: 9.6, k: 'door', dc: '#5e6a59', sill: 0, ...k});
    s.wall(y, y + H, [N(.07), D(.18, 5), N(.3), N(.38), D(.47, 4, {dc: '#6d523e'}), N(.56), D(.75, 13, {h: 10.6})], BM, c); s.strip(y, y + 2.8, .4, 'rock', W, 0, L * .13); s.strip(y, y + 2.8, .4, 'rock', W, L * .24, L * .43); s.strip(y, y + 2.8, .4, 'rock', W, L * .52, L * .66); const e = F(q, 'E'), w = F(q, 'W'), n = F(q, 'N'); e.wall(y, y + H, [.1, .24, .78, .9].map(u => ({u: e.L * u, y: y + 4.6, w: 2.8, h: 6.8, r: .7, hood: .8, hc})).concat([.42, .62].map(u => ({u: e.L * u, y: y + 3.4, w: 9, h: 9, k: 'door', dc: '#5e6a59', sill: 0}))), BM, c); e.dock(e.L * .3, e.L * .74, y + 3.4, 6, 3); w.wall(y, y + H, [], BM, c); n.wall(y, y + H, row(5, n.L, 10, {y: y + 4.6, w: 2.8, h: 6.4, r: .7}), BM, c);
    for (const f of [s, e, n]) { f.band(y + 13.2, .4, .3, hc); f.dent(y + 14.6, 1, .7, 1.5, .6, hc); f.band(y + 15.4, .4, .75, hc); f.band(y + H, .7, .6, CO); } roofOf(q, y + H - 2); e.awn(e.L * .3, e.L * .74, y + 14, 7, 2.4, 'iron', W); say('ANDREW REBORI  WHOLESALE FRUIT', 58, 2, s, L * .5, y + 12.1, .3, '#efe6d2', 'rgba(28,24,22,.72)');
  },
  // Hardware warehouse, 411-417 W. Mill
  hardware(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, s = F(q, 'S'), L = s.L, c = hex('#f8f2ef'), hc = hex('#96604b'), H = 28; below(q, g0); const Wn = (u, h) => ({u: L * u, y: y + h, w: 3.4, h: 7.4, g: [2, 2], sc: hex('#7a6a58')}), D = (u, w) => ({u: L * u, y: y + .4, w, h: 11, k: 'door', dc: '#66725f', sill: 0});
    s.wall(y, y + H, [D(.13, 9), Wn(.33, 4), {...D(.5, 4.6), y: y + 3.4, h: 8.4}, Wn(.68, 4), D(.88, 7), ...[.16, .35, .69, .88].map(u => Wn(u, 16.4))], BM, c); s.strip(y, y + 3, .4, 'rock', W, L * .23, L * .79); for (const k of 'ENW') { const f = F(q, k); f.wall(y, y + H, k === 'E' ? [] : row(k === 'N' ? 4 : 7, f.L, 8, {y: y + 16.4, w: 3.4, h: 7.4, g: [2, 2]}).concat(row(k === 'N' ? 4 : 7, f.L, 8, {y: y + 4, w: 3.4, h: 7.4, g: [2, 2]})), BM, c); }
    s.band(y + H - 3.6, .4, .3, hc); s.dent(y + H - 2.5, 1.5, .7, 1.9, .9, hc); s.band(y + H - 1.4, .5, 1.1, hc); s.band(y + H, .7, .8, CO); for (const u of [.6, L - .6]) { s.box(u, y + H - 5, .7, 1.2, 1.4, 1.4, 'metal', hex('#4b4640')); s.box(u, y + H / 2 - 4, .5, .5, H - 9, .5, 'metal', hex('#4b4640')); } roofOf(q, y + H - 2.4); say('WHOLESALE HARDWARE', 46, 2.6, s, L / 2, y + 25.2 - 1.1, .3, '#efe6d2', 'rgba(28,24,22,.6)');
  },
  // Frank B. Smith Laundry (1919 photo)
  laundry(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, w = F(q, 'W'), s = F(q, 'S'), L = w.L, c = hex('#f8f3ef'), hc = hex('#96604b'), tr = hex('#cfc7b2'), H = 28; below(q, g0); w.wall(y + 13.6, y + H, [.12, .23, .34, .66, .77, .88].map(u => ({u: L * u, y: y + 16.4, w: 4.6, h: 7.6, r: .9, hood: 1, hc})), BM, c); w.shop(y, 1, L - 1, 11, 2, hex('#4d5a4d')); for (const u of [.02, .5, .98]) w.pier(Math.min(L - 1, Math.max(1, L * u)), 2, y, y + H - 2, .7, BM, c, 0); w.box(L / 2, y + 12.3, .2, L, 2.8, .7, 'plain', hex('#2f463c')); say('THE FRANK B. SMITH LAUNDRY COMPANY', L * .9, 2.2, w, L / 2, y + 12.3, .65, '#f1e9d4');
    w.band(y + H - 2, .6, .8, tr); w.dent(y + H - 1, 1.6, .7, 2.4, 1.6, tr); w.band(y + H, 1, 2.4, tr); for (const u of [.6, L / 2, L - .6]) { w.box(u, y + H, 1.3, 1.6, 3.6, 2.6, 'plain', tr); w.put(new T.SphereGeometry(.8, 10, 8), u, y + H + 2.6, 1.3, 'plain', tr); } for (const [a, b, k] of [[2, L / 2 - 1.4, 0], [L / 2 + 1.4, L - 2, 1]]) w.awn(a, b, y + 10.6, 5.6, 2.6, 'plain', hex(k ? '#d5ccb2' : '#cfc5a8'));
    const M = 22; for (const f of [s, F(q, 'N')]) f.wall(y, y + H - 4, [...row(M, f.L, 7, {y: y + 15.4, w: 2.8, h: 6.6, r: .7}), ...row(M, f.L, 7, {y: y + 4, w: 2.8, h: 7, r: .7})], BM, c); F(q, 'E').wall(y, y + H - 4, row(4, L, 10, {y: y + 4, w: 5, h: 8, g: [3, 3]}), BM, c);
    for (const [a, b, h] of [[0, .16, H + 1], [.16, .36, H - 1], [.36, .6, H - 2.6]]) for (const [f, r] of [[s, 0], [F(q, 'N'), 1]]) { const A = r ? 1 - b : a, Q = r ? 1 - a : b; f.box(f.L * (A + Q) / 2, y + (H - 4 + h) / 2, -.55, f.L * (Q - A), h - H + 4, 1.1, BM, c, 1); f.box(f.L * (A + Q) / 2, y + h + .2, -.5, f.L * (Q - A) + .3, .5, 1.6, 'plain', CO); }
    roofOf(q, y + H - 5); w.box(L - 1.2, y + 19, 2.6, .5, 15, 3.4, 'plain', hex('#2b3f37')); const p = w.P(L - .85, y + 19, 2.6); xs.push(['LAUNDRY', 14.4, 2.9, cur().e, '#f1e9d4', '', p.x, p.y, p.z + .02, 0, PI / 2]); xs.push(['LAUNDRY', 14.4, 2.9, cur().e, '#f1e9d4', '', p.x, p.y, p.z - .74, PI, PI / 2]);
    if (cur().e === 'b') { const f = w; for (let i = 0; i < 5; i++) f.box(8 + i * (L - 16) / 4, y + H + 4, -12.8, .4, 14, .4, 'metal', hex('#3a3633')); for (const h of [4.4, 10.6]) f.box(L / 2, y + H + h, -12.8, L - 14, .4, .4, 'metal', hex('#3a3633')); say('SMITH LAUNDRY', L - 14, 6.4, f, L / 2, y + H + 7.4, -11.6, '#f6efdc', '#26211e'); }
    stack(q.x1 - 14, q.z0 + 16, y, 92, 4.2);
  },
  // Gottfried Furniture (about 1960 photo): three stories, pediment
  gottfried(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, w = F(q, 'W'), L = w.L, m = 'paint', c = hex('#e4d6bc'), tr = hex('#e2d9c4'), H = 41, hc = hex('#96604b'); below(q, g0); const P = [.018, .307, .707, .982], C = [.16, .5, .845], ho = hex('#e9e1cf'), two = {w: 5.2, g: [2, 2], hood: .9, hc: ho, fc: tr};
    w.shop(y, .9, L - .9, 13.4, 3, hex('#4a4238'), 4.4); w.box(L / 2, y + 14.6, .1, L, 2.4, .7, 'plain', tr); w.band(y + 16.1, .9, 1.3, ho); for (const u of P) { const v = Math.min(L - .8, Math.max(.8, L * u)); w.box(v, y + 15.6, .8, 1.1, 2.6, 1.5, 'plain', tr); w.put(new T.ConeGeometry(.75, 1.1, 4).rotateY(PI / 4), v, y + 17.4, .8, 'plain', tr); w.box(v, y + 6.7, .1, 1.2, 13.4, .8, 'plain', tr); }
    w.wall(y + 14, y + H, [{...two, u: L * C[0], y: y + 17.4, h: 8.4, r: 1.1}, {...two, u: L * C[2], y: y + 17.4, h: 8.4, r: 1.1}, {...two, u: L * C[1], y: y + 17.4, w: 8, h: 8.8, r: 1.7, g: [3, 2]}, {...two, u: L * C[0], y: y + 28.8, h: 7.2, r: .9}, {...two, u: L * C[2], y: y + 28.8, h: 7.2, r: .9}, ...[.427, .58].map(u => ({...two, u: L * u, y: y + 28.8, w: 3.4, h: 7.2, r: .8, g: [1, 2]}))], m, c);
    for (const u of P) w.pier(Math.min(L - .8, Math.max(.8, L * u)), 1.5, y + 17, y + H - 2, .5, m, c, 0); for (const h of [27.9, 16.8]) for (let i = 0; i < 3; i++) w.band(y + h, .5, .35, ho, L * P[i] + .7, L * P[i + 1] - .7); for (let i = 0; i < 3; i++) w.dent(y + H - 3, .8, .45, 1, .4, c, L * P[i] + .8, L * P[i + 1] - .8);
    w.band(y + H - 1.7, .5, .5, ho); w.dent(y + H - .5, 1.6, 1.1, 2.1, .9, ho); w.band(y + H + .7, .6, 1.3, tr); w.band(y + H + 1.6, 1.2, 2, tr); for (const u of [.307, .707]) w.box(L * u, y + H, 1.1, 1.3, 4.4, 2.3, 'plain', ho);
    { const sh = new T.Shape(), a = L * .2 + 1, cx = L * .507; sh.moveTo(-a, -1.6); sh.lineTo(a, -1.6); sh.lineTo(a, 1.8); sh.lineTo(0, 8.6); sh.lineTo(-a, 1.8); sh.closePath(); w.put(new T.ExtrudeGeometry(sh, {depth: 1.5, bevelEnabled: false}), cx, y + H, 0, 'plain', tr); const rk = Math.atan2(6.8, a); for (const s of [-1, 1]) w.put(new T.BoxGeometry(Math.hypot(a, 6.8) + 1, .9, 2.6).rotateZ(-s * rk), cx + s * a / 2, y + H + 5.4, 1.2, 'plain', hex('#b5a88f')); w.put(new T.TorusGeometry(4.3, .35, 6, 20, PI), cx, y + H - 1, 1.6, 'plain', hex('#b5a88f')); for (let i = 0; i < 13; i++) { const t = PI * (i + .5) / 13; w.put(new T.BoxGeometry(2.9, .5, .3).rotateZ(t), cx + Math.cos(t) * 2.4, y + H - 1 + Math.sin(t) * 2.4, 1.6, 'plain', ho); } }
    for (const k of 'SEN') { const f = F(q, k); f.wall(y, y + H - 1, k === 'E' ? row(4, f.L, 7, {y: y + 17, w: 3.4, h: 7}).concat(row(4, f.L, 7, {y: y + 30, w: 3.4, h: 7})) : [], k === 'E' ? BM : m, k === 'E' ? W : c); f.band(y + H - 1, .6, .3, CO); } roofOf(q, y + H - 3); const n = F(q, 'N'); say('GOTTFRIED FURNITURE', 74, 7, n, n.L / 2, y + 33, .4, '#3a332a'); say('GOTTFRIED FURNITURE', L * .86, 1.9, w, L / 2, y + 14.6, 1.7, '#3a332a');
  },
  // Swift creamery north of Phelps; the timber cooling tower is in the 1932 view
  swift(q, S, g0) {
    BM = 'brickB';
    const y = q.fl, late = cur().e === 'b', c = hex('#f7f2ef'), H = 28; below(q, g0); for (const k of 'SENW') { const f = F(q, k), n = Math.round(f.L / 16), b = f.L / n, wd = []; for (let i = 0; i < n; i++) { wd.push(late ? {u: b * (i + .5), y: y + 16, w: 11, h: 8, k: 'steel', g: [6, 4]} : {u: b * (i + .5), y: y + 16, w: 3.8, h: 7.6, r: .8}); wd.push(i % 3 === 1 && k === 'S' ? {u: b * (i + .5), y: y + .4, w: 8, h: 11, k: 'door', sill: 0} : {u: b * (i + .5), y: y + 4, w: late ? 8 : 3.8, h: 7.6, k: late ? 'steel' : 'sash', g: late ? [4, 4] : [1, 2]}); } f.wall(y, y + H, wd, BM, c); f.base(y, y + 2); f.band(y + H, .7, .5, CO); f.band(y + H - 2.4, .4, .4, hex('#8d5d4b')); } roofOf(q, y + H - 2); if (late) cooling(q.cx + 26, y + H - 1.6, q.cz + 14, 42, 30, 24);
  }
};
};
