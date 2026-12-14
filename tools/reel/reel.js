// Medorot 2027 — open-call reel. Kid-crayon animation drawn in canvas, frame-exact: render(t) draws time t.
const W = 1080, H = 1920, FPS = 30, DUR = 26.4;
const C = { cream: '#FEFAEE', paper: '#FBF3DF', yel: '#F7E600', mag: '#E13D96', ink: '#111111', blue: '#E13D96', white: '#FFFFFF', hi: '#FEFAEE' };
const cv = document.getElementById('c'), X = cv.getContext('2d');
const FR = '"Frank Ruhl Libre"', KID = '"Amatic SC"';

// ---------- randomness: stable per element, re-rolled 8 times a second (line boil) ----------
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function hsh(...v) { let h = 2166136261; for (const x of v) { h ^= (Math.floor(x * 997) | 0); h = Math.imul(h, 16777619) } return h >>> 0 }
let T = 0, BOIL = 0, IDC = 0, PROG = 1, FILLA = 1;
const R = () => mulberry(hsh(++IDC, BOIL));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOutBack = k => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2) };
const easeOut = k => 1 - Math.pow(1 - k, 3);
const easeInOut = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

// ---------- crayon texture ----------
const PAT = {};
function pat(col) {
  if (PAT[col]) return PAT[col];
  const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d');
  g.fillStyle = col; g.fillRect(0, 0, 160, 160);
  const id = g.getImageData(0, 0, 160, 160), r = mulberry(col.length * 31 + col.charCodeAt(1));
  for (let i = 0; i < id.data.length; i += 4) { const v = r(); if (v < .10) id.data[i + 3] = 0; else if (v < .26) id.data[i + 3] = 150 }
  g.putImageData(id, 0, 0);
  return PAT[col] = X.createPattern(c, 'repeat');
}

// ---------- geometry ----------
function subdiv(pts, closed, step) {
  const out = [], n = pts.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const a = pts[i], b = pts[(i + 1) % n], d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(d / step));
    for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  out.push(closed ? out[0].slice() : pts[n - 1].slice());
  return out;
}
// a fixed, smooth wobble per drawing: nothing comes out symmetric, as if a child drew it
function warp(pts, rs, A) {
  const a1 = rs() * 6.28, a2 = rs() * 6.28, f1 = .008 + rs() * .012, f2 = .008 + rs() * .012, sk = (rs() - .5) * .1;
  return pts.map(([x, y]) => [x + A * Math.sin(y * f1 + a1) + sk * y, y + A * Math.sin(x * f2 + a2)]);
}
const jit = (pts, amp, r) => pts.map(p => [p[0] + (r() - .5) * 2 * amp, p[1] + (r() - .5) * 2 * amp]);
function cut(p, f) {
  if (f >= 1) return p; if (f <= 0) return [];
  let L = 0; const seg = []; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); seg.push(d); L += d }
  let want = L * f, out = [p[0]];
  for (let i = 1; i < p.length; i++) { if (want >= seg[i - 1]) { out.push(p[i]); want -= seg[i - 1] } else { const k = want / seg[i - 1]; out.push([lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)]); break } }
  return out;
}
function trace(p) {
  X.beginPath(); X.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) X.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  X.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
}
function ell(cx, cy, rx, ry, n = 30, rot = 0, a0 = 0, a1 = Math.PI * 2) {
  const p = [], full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const N = full ? n : n + 1;
  for (let i = 0; i < N; i++) { const a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; p.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]) }
  return p;
}
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---------- clean cartoon primitives: smooth bold outline, rounded corners, flat fills inside the line ----------
// round every corner of a polygon or polyline with a fixed radius (cute, soft shapes)
function rounded(pts, closed, rad = 22) {
  if (pts.length > 16 || pts.length < 3) return closed ? pts : pts;
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const v = pts[i];
    if (!closed && (i === 0 || i === n - 1)) { out.push(v); continue }
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const r = Math.min(rad, la * .45, lb * .45);
    const p1 = [v[0] + (a[0] - v[0]) / la * r, v[1] + (a[1] - v[1]) / la * r], p2 = [v[0] + (b[0] - v[0]) / lb * r, v[1] + (b[1] - v[1]) / lb * r];
    for (let k = 0; k <= 6; k++) { const t = k / 6, u = 1 - t; out.push([u * u * p1[0] + 2 * u * t * v[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * v[1] + t * t * p2[1]]) }
  }
  return out;
}
// a careful child's line: soft corners, a gentle hand wobble that stays put, a light boil, a little pressure change
function kidPts(pts, closed, id) {
  const rs = mulberry(hsh(id, 777)), r = mulberry(hsh(id, BOIL));
  let p = rounded(pts, closed, 10);
  if (closed) p = p.concat([p[0]]);
  p = subdiv(p, false, 10);
  p = warp(p, rs, 4.5);
  p = jit(p, 1.1, r);
  if (closed && p.length > 8) { const dx = (rs() - .5) * 2, dy = (rs() - .5) * 2; for (let j = 1; j <= 2; j++) p.push([p[j][0] + dx * j * 3, p[j][1] + dy * j * 3]) }
  return { p, rs };
}
function ln(pts, o = {}) {
  const id = ++IDC, { p: full, rs } = kidPts(pts, o.closed, id); const p = cut(full, o.prog ?? PROG); if (p.length < 2) return;
  const press = .93 + rs() * .14, ph = rs() * 6;
  X.save(); X.lineCap = 'round'; X.lineJoin = 'round'; X.strokeStyle = o.col || C.ink;
  for (let i = 0; i < p.length - 1; i += 3) { const sub = p.slice(i, i + 4); if (sub.length < 2) break; X.lineWidth = (o.w || 8) * 1.15 * press * (.9 + .2 * (.5 + .5 * Math.sin(i * .18 + ph))); X.beginPath(); X.moveTo(sub[0][0], sub[0][1]); for (let k = 1; k < sub.length; k++) X.lineTo(sub[k][0], sub[k][1]); X.stroke() }
  X.restore();
}
// colour that stays (almost) inside the line, the way a careful child colours in
function fillS(pts, col, o = {}) {
  const a = (o.a ?? 1) * (o.instant || FILLA > .02 ? 1 : 0); if (a <= 0) return; const id = ++IDC, rs = mulberry(hsh(id, 555));
  const p = warp(subdiv(rounded(pts, true, 10), true, 12), rs, 4.5), dx = (rs() - .5) * 7, dy = (rs() - .5) * 6;
  X.save(); X.globalAlpha = a; X.beginPath(); p.forEach((q, i) => i ? X.lineTo(q[0] + dx, q[1] + dy) : X.moveTo(q[0] + dx, q[1] + dy)); X.closePath(); X.fillStyle = col; X.fill(); X.restore();
}
const solid = fillS;
function shape(pts, fill, o = {}) { if (fill) fillS(pts, fill, o); if (o.outline !== false) ln(pts, { closed: true, w: o.w || 8, col: o.col || C.ink }) }
function dot(x, y, rr, col = C.ink) { if (FILLA <= 0 && PROG <= 0) return; X.save(); X.globalAlpha = Math.max(FILLA, PROG > .9 ? 1 : 0); X.fillStyle = col; X.beginPath(); X.arc(x, y, rr, 0, 7); X.fill(); X.restore() }
function ktxt(s, x, y, size, col = C.ink, rot = 0, o = {}) {
  const a = o.instant ? 1 : clamp(PROG * 1.4); if (a <= 0) return;
  X.save(); X.globalAlpha = a; X.translate(x, y); X.rotate(rot);
  X.font = `${o.weight || 700} ${size}px ${o.font || KID}`; X.textAlign = 'center'; X.textBaseline = 'middle'; X.direction = 'rtl';
  X.fillStyle = col; X.fillText(s, 0, 0); X.restore();
}
// reveal an element between t0 and t0+d of local scene time
let LT = 0;
function at(t0, d = .45) { t0 *= .6; d *= .55; PROG = clamp((LT - t0) / d); FILLA = clamp((LT - t0 - d * .55) / .3); return LT >= t0 }
function pop(t0, d = .35) { const k = clamp((LT - t0) / d); return k <= 0 ? 0 : easeOutBack(k) }
function withT(x, y, s, rot, fn) { X.save(); X.translate(x, y); X.rotate(rot || 0); X.scale(s, s); fn(); X.restore() }

// ---------- audio-driven mouths ----------
const SIS = [[.45, 1.45], [2.0, 4.85], [5.95, 8.7], [10.8, 11.5], [15.25, 15.65], [17.58, 19.05], [19.95, 22.45]];
const BABY = [[9.45, 10.25], [11.95, 12.7], [13.55, 14.95], [15.75, 16.25], [16.62, 16.82], [17.3, 17.56]];
const inR = (rs, t) => rs.some(([a, b]) => t >= a && t <= b);
const env = t => (window.ENV[Math.min(window.ENV.length - 1, Math.max(0, Math.round(t * FPS)))] || 0);
const mouthSis = () => inR(SIS, T) ? clamp(env(T) * 1.1) : 0;
const mouthBaby = () => inR(BABY, T) ? clamp(env(T) * 3.2) : 0;

// ---------- characters ----------
// a child's hand: a few straight fingers fanned out from the end of the arm
function rake(x, y, ang, len) { const r = mulberry(hsh(x, y)); for (let i = 0; i < 4; i++) { const a = ang + (i - 1.5) * .42 + (r() - .5) * .2, l = len * (.75 + r() * .4); ln([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], { w: 6, warp: 1 }) } }
// a child's label: a word and a wobbly arrow pointing at something
function label(txt, x, y, tx, ty, size = 90, col = C.ink, rot = -.06) {
  ktxt(txt, x, y, size, col, rot);
  const a = Math.atan2(ty - y, tx - x), sx = x + Math.cos(a) * size * .7, sy = y + Math.sin(a) * size * .55, mx = (sx + tx) / 2 + Math.sin(a) * 30, my = (sy + ty) / 2 - Math.cos(a) * 30;
  ln([[sx, sy], [mx, my], [tx, ty]], { w: 6, step: 10 });
  if (PROG >= 1) { const b = Math.atan2(ty - my, tx - mx); ln([[tx - Math.cos(b - .5) * 30, ty - Math.sin(b - .5) * 30], [tx, ty], [tx - Math.cos(b + .5) * 30, ty - Math.sin(b + .5) * 30]], { w: 6, prog: 1 }) }
}
// the corner sun every child draws; its rays are the festival's rays
function kidSun(x, y, r) { shape(ell(x, y, r, r * .95, 22), C.hi, { w: 7 }); for (let i = 0; i < 9; i++) { const a = Math.PI * (.05 + .1 * i) + .1, l = i % 2 ? 1.5 : 2.1; ln([[x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25], [x + Math.cos(a) * r * l, y + Math.sin(a) * r * l]], { w: 9 }) } dot(x - r * .3, y - r * .15, 6); dot(x + r * .3, y - r * .1, 6); ln(ell(x, y + r * .15, r * .35, r * .25, 8, 0, .3, Math.PI - .3), { w: 5 }) }
function eye(x, y, r, t0) { r *= 1.15; const bl = ((T + t0) % 3.1) < .12; if (bl) ln(ell(x, y + 2, r, r * .6, 12, 0, .2, Math.PI - .2), { w: 6, prog: 1 }); else { dot(x, y, r); dot(x - r * .32, y - r * .36, r * .36, C.white); dot(x + r * .3, y + r * .3, r * .14, C.white) } }

function baby(x, y, s, o = {}) {
  withT(x, y, s, o.rot || 0, () => {
    { const b = Math.sin(T * 4.2 + x * .01) * .025; X.translate(0, 300); X.scale(1 - b, 1 + b); X.translate(0, -300) }
    const mo = o.mouth ?? mouthBaby(), wv = Math.sin(T * 7) * 14 * (o.wave ? 1 : 0);
    if (o.confused) { X.translate(0, 300); X.rotate(Math.sin(T * 2.6) * .09); X.translate(0, -300) }
    shape(ell(0, 165, 100, 108), C.hi, { w: 9 });                        // onesie
    ln([[-40, 262], [-52, 318], [-18, 322]], { w: 9 }); ln([[40, 262], [52, 318], [18, 322]], { w: 9 });
    ln([[-88, 120], [-150, 70 + wv], [-168, 44 + wv]], { w: 9 }); ln([[88, 120], [150, 70 - wv], [168, 44 - wv]], { w: 9 });
    rake(-168, 44 + wv, -2.4, 26); rake(168, 44 - wv, -.7, 26);
    ln([[-6, 120], [6, 128], [-4, 138]], { w: 5 });                       // belly button squiggle
    ln(ell(-122, -40, 18, 26, 12), { closed: true, w: 7 }); ln(ell(122, -40, 18, 26, 12), { closed: true, w: 7 });
    shape(ell(0, -40, 122, 112), C.cream, { w: 9, base: 1, a: .9 });       // head
    fillS(ell(-70, 2, 24, 15), C.mag, { a: .55, w: 9, gap: 8 }); fillS(ell(70, 2, 24, 15), C.mag, { a: .55, w: 9, gap: 8 });
    const sp = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2.4, rr = 4 + i * 1.3; sp.push([Math.cos(a) * rr, -150 + Math.sin(a) * rr - i * .6]) }
    ln(sp, { w: 7 });                                                      // the one curl
    eye(-42, -52, 12, 0); eye(42, -52, 12, 0);
    if (o.confused) {
      ln([[-66, -84], [-22, -96]], { w: 7, prog: 1 }); ln([[22, -80], [64, -74]], { w: 7, prog: 1 });
      for (let i = 0; i < 2; i++) { const a = T * 1.8 + i * Math.PI, rx = 175, ry = 60; X.save(); X.globalAlpha = .95; ktxt('?', Math.cos(a) * rx, -170 + Math.sin(a) * ry, 74, i ? C.mag : C.ink, Math.sin(a) * .3, { font: FR, weight: 900, instant: true }); X.restore() }
    }
    if (mo > .08) { solid(ell(0, 22, 20 + mo * 10, 6 + mo * 30, 16), C.ink, { instant: true }); fillS(ell(0, 30 + mo * 14, 12 + mo * 5, 4 + mo * 8, 12), C.mag, { instant: true, w: 6, gap: 5, base: .9 }) }
    else if (o.confused) ln([[-26, 16], [-13, 8], [0, 16], [13, 8], [26, 16]], { w: 6 });
    else ln(ell(0, 8, 28, 20, 12, 0, .4, Math.PI - .4), { w: 7 });
  });
}

function sister(x, y, s, o = {}) {
  withT(x, y, s, o.rot || 0, () => {
    { const b = Math.sin(T * 3.6 + 1) * .018; X.translate(0, 340); X.scale(1 - b, 1 + b); X.translate(0, -340) }
    const mo = o.mouth ?? mouthSis();
    shape([[-88, 92], [88, 92], [138, 340], [-138, 340]], C.mag, { w: 9 });   // shirt
    ln([[-20, 70], [-20, 95]], { w: 8 }); ln([[20, 70], [20, 95]], { w: 8 });
    const pa = o.point ?? 1; // pointing arm toward -x
    ln([[-86, 120], [-170, 90 - 30 * pa], [-250, 60 - 40 * pa]], { w: 9 }); ln([[-250, 60 - 40 * pa], [-282, 52 - 44 * pa]], { w: 7 });
    ln([[86, 120], [140, 220], [150, 290]], { w: 9 }); rake(150, 290, 1.5, 30);
    // hair mass + loops
    fillS(ell(0, -60, 150, 135), C.ink, { a: .9, w: 16, gap: 10, base: .7 });
    shape(ell(0, -28, 92, 108), C.cream, { w: 8, base: 1, a: 1 });           // face
    const loops = []; for (let i = 0; i <= 120; i++) { const u = Math.PI * (.92 + 1.16 * i / 120), k = i / 120 * Math.PI * 2 * 11; loops.push([Math.cos(u) * 138 + Math.cos(k) * 22, -55 + Math.sin(u) * 125 + Math.sin(k) * 22]) }
    ln(loops, { w: 7 });
    // white sunglasses pushed up on the curls (like in the video)
    withT(0, -150, 1, -.08, () => { shape(ell(-48, 0, 44, 22, 18), C.white, { w: 7, solid: true }); shape(ell(48, 0, 44, 22, 18), C.white, { w: 7, solid: true }); ln([[-8, -4], [8, -4]], { w: 7 }) });
    ln(ell(-40, -74, 24, 10, 10, 0, Math.PI + .3, Math.PI * 2 - .3), { w: 7 }); ln(ell(40, -74, 24, 10, 10, 0, Math.PI + .3, Math.PI * 2 - .3), { w: 7 });   // relaxed brows
    eye(-40, -50, 11, .7); eye(40, -50, 11, .7); fillS(ell(-58, -6, 17, 10, 14), C.mag, { a: .45 }); fillS(ell(58, -6, 17, 10, 14), C.mag, { a: .45 });
    ln([[4, -38], [-10, 2], [8, 6]], { w: 6 });
    if (mo > .08) { const h = 8 + mo * 22, mp = [[-26, 26], [26, 26], ...ell(0, 26, 26, h, 14, 0, 0, Math.PI).slice(1, -1)]; shape(mp, C.ink, { w: 6, instant: true }); fillS(ell(0, 26 + h * .7, 13, h * .3 + 2, 10), C.mag, { instant: true }) } else ln(ell(0, 26, 26, 14, 12, 0, .3, Math.PI - .3), { w: 7 });

  });
}

function marina(x, y, s) {
  withT(x, y, s, 0, () => {
    fillS(ell(0, -80, 90, 100, 24), C.ink, {}); fillS([[-90, -80], [90, -80], [94, 34], [-94, 34]], C.ink, {});   // long dark hair
    shape([[-62, 40], [62, 40], [150, 440], [-150, 440]], C.mag, { w: 9 });     // long red dress
    ln([[-58, 62], [-104, 210], [-22, 248]], { w: 9 }); ln([[58, 62], [104, 210], [22, 248]], { w: 9 });   // arms to folded hands
    shape(ell(0, 250, 32, 19, 14), C.cream, { w: 7 });
    shape(ell(0, -66, 64, 76), C.cream, { w: 8 });                              // face
    fillS([[-66, -96], [-8, -146], [0, -120], [8, -146], [66, -96], [62, -120], [0, -168], [-62, -120]], C.ink, {});   // centre parting
    ln([[0, -172], [0, -146]], { w: 5, col: C.cream });
    for (let i = 0; i < 5; i++) shape(ell(78 + (i % 2 ? 4 : -2), 34 + i * 30, 14, 17, 12), C.ink, { w: 5 });   // one braid over the shoulder
    eye(-26, -72, 8, .3); eye(26, -72, 8, .3); fillS(ell(-40, -44, 13, 8, 12), C.mag, { a: .45 }); fillS(ell(40, -44, 13, 8, 12), C.mag, { a: .45 });
    ln(ell(0, -30, 16, 7, 10, 0, .4, Math.PI - .4), { w: 5 }); ln([[0, -56], [-5, -40], [4, -38]], { w: 5 });
  });
}
function table(x, y, s) { withT(x, y, s, 0, () => { shape(rect(-150, 0, 300, 34), C.hi, { w: 8 }); ln([[-120, 34], [-120, 210]], { w: 9 }); ln([[120, 34], [120, 210]], { w: 9 }) }) }
function chair(x, y, s) { withT(x, y, s, 0, () => { ln([[-70, -160], [-70, 190]], { w: 9 }); ln([[-70, 40], [60, 40], [60, 190]], { w: 9 }); ln([[-70, -160], [-30, -150], [-30, 40]], { w: 7 }) }) }

function flame(x, y, s, ph = 0) {
  const r = mulberry(hsh(x, y, BOIL)), k = 1 + (r() - .5) * .25;
  withT(x, y, s, (r() - .5) * .15, () => {
    const outer = [[0, -70 * k], [26, -22], [30, 10], [0, 30], [-30, 10], [-26, -22]];
    shape(outer, C.hi, { w: 6, instant: true }); fillS([[0, -30 * k], [14, 4], [0, 20], [-14, 4]], C.mag, { instant: true, w: 8, gap: 6, base: .8 });
  });
}
function hanukkiah(x, y, s, lit) {   // lit: 0..9 candles lit
  withT(x, y, s, 0, () => {
    shape([[-60, 200], [60, 200], [30, 170], [-30, 170]], C.hi, { w: 8 });
    ln([[0, 170], [0, 40]], { w: 10 });
    for (let i = 0; i < 9; i++) {
      const xx = -240 + i * 60, top = i === 4 ? -40 : 0;
      if (i !== 4) ln([[xx, 40], [0, 40]].map(p => p), { w: 9 });
      shape(rect(xx - 13, top - 70, 26, 70), i % 2 ? C.mag : C.hi, { w: 6 });
      if (i < lit || (i === 4 && lit > 0)) flame(xx, top - 92, .62, i);
    }
    ln([[-240, 40], [240, 40]], { w: 10 });
  });
}
function calendar(x, y, s, lit = 0, rain = true) {
  withT(x, y, s, 0, () => {
    shape(rect(-250, -260, 500, 540), C.white, { w: 9, solid: true });
    fillS(rect(-250, -260, 500, 130), C.mag, { base: .7 });
    ln(rect(-250, -260, 500, 130), { closed: true, w: 8 });
    ln(ell(-120, -270, 18, 30, 12), { closed: true, w: 8 }); ln(ell(120, -270, 18, 30, 12), { closed: true, w: 8 });
    ktxt('כסלו', 0, -194, 130, C.white, -.03, { stroke: 10, strokeCol: C.ink });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) ln(rect(-215 + j * 86, -100 + i * 92, 70, 72), { closed: true, w: 4, amp: 2 });
    if (FILLA > 0) { dot(-215 + 4 * 86 + 35, -100 + 2 * 92 + 36, 20, C.mag); dot(-215 + 86 + 35, -100 + 3 * 92 + 36, 16, C.ink) }
  });
}
function rainDrops(t0) { if (LT < t0) return; for (let i = 0; i < 22; i++) { const r = mulberry(i * 77 + 3); const xx = r() * W, sp = 700 + r() * 300, yy = ((r() * 2000 + (LT - t0) * sp) % 1500) + 180; ln([[xx, yy], [xx - 8, yy + 34]], { col: C.ink, w: 5, prog: 1, amp: 1 }) } }
function cloud(x, y, s, col = C.white) { withT(x, y, s, 0, () => { const pts = []; const bumps = [[-150, 20, 70], [-80, -40, 80], [20, -60, 90], [120, -30, 80], [170, 30, 60], [60, 60, 80], [-60, 60, 80]]; const outline = []; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; let best = 0; for (const [bx, by, br] of bumps) { const dx = Math.cos(a), dy = Math.sin(a); const b = bx * dx + by * dy, c = bx * bx + by * by - br * br, d = b * b - c; if (d > 0) best = Math.max(best, b + Math.sqrt(d)) } outline.push([Math.cos(a) * best, Math.sin(a) * best * .8]) } shape(outline, col, { w: 8, solid: true }) }) }

function tomb(x, y, s, candles = true) {
  withT(x, y, s, 0, () => {
    fillS([[-330, 200], [330, 200], [330, 240], [-330, 240]], C.hi, { a: .8, base: .6 });
    ln([[-340, 200], [340, 200]], { w: 9 });
    shape(rect(-190, -60, 380, 260), C.white, { w: 9, solid: true });
    shape(ell(0, -60, 190, 200, 30, 0, Math.PI, Math.PI * 2), C.blue, { w: 9 });
    ln([[0, -262], [0, -320]], { w: 8 }); dot(0, -330, 14, C.hi); ln(ell(0, -330, 15, 15, 10), { closed: true, w: 5 });
    shape([[-50, 200], [-50, 80], ...ell(0, 80, 50, 55, 10, 0, Math.PI, Math.PI * 2).slice(1), [50, 200]], C.ink, { w: 8, solid: true, a: .85 });
    ln(ell(-120, 40, 30, 38, 12), { closed: true, w: 6 }); ln(ell(120, 40, 30, 38, 12), { closed: true, w: 6 });
    if (candles) for (let i = 0; i < 5; i++) { const xx = -260 + i * 130 + (i > 1 ? 70 : 0) - (i > 2 ? 70 : 0); if (Math.abs(xx) < 70) continue; shape(rect(xx - 18, 140, 36, 56), C.white, { w: 6 }); if (FILLA > .5) flame(xx, 118, .42, i) }
  });
}
function star(x, y, r, col = C.hi) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]) } shape(p, col, { w: 6, solid: true }) }

function qmark(x, y, size, col = C.mag, eyes = false) {
  const r = R(); withT(x, y, 1, (r() - .5) * .06 + Math.sin(T * 3) * .05, () => {
    ktxt('?', 0, 0, size, col, 0, { font: FR, weight: 900, stroke: size * .045, strokeCol: C.ink, instant: true });
    if (eyes) { const ex = -size * .08, ey = -size * .22; for (const dx of [-size * .09, size * .09]) { X.save(); X.fillStyle = C.white; X.beginPath(); X.arc(ex + dx, ey, size * .075, 0, 7); X.fill(); X.lineWidth = 6; X.strokeStyle = C.ink; X.stroke(); X.restore(); dot(ex + dx + Math.sin(T * 5) * size * .025, ey + size * .02, size * .032) } }
  });
}
function scissors(x, y, s, open, rot = 0) {
  withT(x, y, s, rot, () => {
    PROG = 1; FILLA = 1; const a = .04 + open * .3;
    for (const sg of [1, -1]) withT(0, 0, 1, a * sg, () => {
      shape([[12, -12 * sg], [-205, -2 * sg], [-200, 6 * sg], [-40, 14 * sg], [12, 12 * sg]], C.white, { w: 7, instant: true });
      ln([[10, 4 * sg], [52, 26 * sg]], { w: 14 });
      shape(ell(88, 34 * sg, 40, 29, 18), C.mag, { w: 7, instant: true });
      shape(ell(88, 34 * sg, 20, 13, 14), C.yel, { w: 6, instant: true });
    });
    dot(0, 0, 11, C.ink); dot(0, 0, 4, C.white);
  });
}
function sitePage(x, y, s, rot) {
  withT(x, y, s, rot, () => {
    PROG = 1; FILLA = 1;
    shape(rect(-175, -135, 350, 270), C.yel, { w: 9, instant: true });                       // the page
    shape(rect(-175, -135, 350, 42), C.cream, { w: 8, instant: true });                      // browser bar
    dot(-152, -114, 7, C.mag); dot(-132, -114, 7, C.cream); ln(ell(-132, -114, 7, 7, 8), { closed: true, w: 3 }); dot(-112, -114, 7, C.ink);
    shape(rect(-86, -125, 190, 22), C.white, { w: 4, instant: true });
    for (let i = 0; i < 5; i++) shape(rect(175 - 12 - (i + 1) * 54, -84, 48, 22), i === 0 ? C.ink : C.yel, { w: 4, instant: true });   // the tabs, "home" in black
    ln([[-175, -54], [175, -54]], { w: 4 }); ln([[-20, -54], [-20, 135]], { w: 4 });
    // the winged sculpture
    fillS(ell(-100, 20, 40, 22, 14), C.ink, { instant: true }); ln([[-70, 10], [-48, -20]], { w: 9 }); fillS(ell(-44, -26, 16, 11, 10), C.ink, { instant: true });
    ln([[-120, 38], [-128, 82]], { w: 6 }); ln([[-84, 38], [-78, 82]], { w: 6 });
    shape([[-110, 8], [-160, -36], [-92, -6]], C.cream, { w: 5, instant: true });
    // title and lines of text
    ktxt('מדורות', 78, -10, 70, C.ink, 0, { instant: true }); ktxt('2027', 78, 44, 58, C.ink, 0, { instant: true });
    ln([[20, 84], [150, 84]], { w: 5 }); ln([[52, 102], [150, 102]], { w: 5 });
    shape(rect(30, 112, 120, 16), C.mag, { w: 4, instant: true });
  });
}
function painting(x, y, s, rot) { withT(x, y, s, rot, () => { shape(rect(-120, -95, 240, 190), C.hi, { w: 10, instant: true }); shape(rect(-90, -66, 180, 132), C.white, { w: 7, solid: true, instant: true }); ln([[-70, 40], [-30, -30], [10, 20], [40, -40], [70, 30]], { col: C.mag, w: 10, prog: 1 }); dot(50, -40, 14, C.ink) }) }
function sculpture(x, y, s, rot) { withT(x, y, s, rot, () => { shape(rect(-70, 80, 140, 60), C.ink, { w: 7, solid: true, instant: true }); shape(ell(0, 30, 60, 50, 18), C.mag, { w: 8, instant: true }); shape([[-40, -10], [40, -10], [0, -120]], C.hi, { w: 8, instant: true }); dot(-14, 26, 9); dot(14, 26, 9); ln([[0, -120], [30, -160], [50, -150]], { w: 7, prog: 1 }) }) }
function dancer(x, y, s, rot) { const k = Math.sin(T * 8); withT(x, y, s, rot, () => { shape(ell(0, -110, 32, 32, 14), C.cream, { w: 7, instant: true }); shape([[0, -76], [40, 40], [-40, 40]], C.mag, { w: 7, instant: true }); ln([[0, -60], [-80, -100 - k * 20]], { w: 8, prog: 1 }); ln([[0, -60], [80, -110 + k * 20]], { w: 8, prog: 1 }); ln([[-14, 40], [-40, 120]], { w: 8, prog: 1 }); ln([[14, 40], [60, 100 + k * 10]], { w: 8, prog: 1 }) }) }

// ---------- brand ----------
const IMG = {};
function loadImg(k, src) { return new Promise(res => { const im = new Image(); im.onload = () => { IMG[k] = im; res() }; im.src = src }) }
function rays(x, y, w, a = 1) { const im = IMG.mark; if (!im) return; const h = w * 73.82 / 124.31; const r = mulberry(hsh(9, BOIL)); X.save(); X.globalAlpha = a; X.translate(x, y); X.rotate((r() - .5) * .02); X.drawImage(im, -w / 2, -h / 2, w, h); X.restore() }

// ---------- paper ----------
let GRAIN;
function makeGrain() {
  GRAIN = document.createElement('canvas'); GRAIN.width = W + 64; GRAIN.height = H + 64; const g = GRAIN.getContext('2d'); const id = g.createImageData(GRAIN.width, GRAIN.height); const r = mulberry(42);
  for (let i = 0; i < id.data.length; i += 4) { const v = r(); const d = v < .5 ? 0 : 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = d; id.data[i + 3] = r() < .5 ? 10 + r() * 16 : 0 }
  g.putImageData(id, 0, 0);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,90,40,${.03 + r() * .05})`; g.beginPath(); g.ellipse(r() * GRAIN.width, r() * GRAIN.height, 1 + r() * 3, 1 + r() * 2, r() * 3, 0, 7); g.fill() }
}
function paper(bg = C.yel) {
  X.fillStyle = bg; X.fillRect(0, 0, W, H);
  const g = X.createRadialGradient(W / 2, H * .42, H * .1, W / 2, H * .45, H * .75); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = g; X.fillRect(0, 0, W, H);
}

// ---------- babble letters flying out of the baby's mouth ----------
const BAB = ['בָּ', 'גָּ', 'דָּ', 'אוּ', 'וָ', 'הַ', 'אֶ', 'מָ', 'בּוּ', '!'];
function babble(mx, my, s = 1, dir = -Math.PI / 2, spread = 1.0, r0 = 0, sides = false) {
  for (const [a, b] of BABY) for (let t = a; t < b; t += .14) {
    const age = T - t; if (age < 0 || age > 1.4) continue; if (env(t) * 3.2 < .2) continue;
    const r = mulberry(Math.floor(t * 100)); const ang = (sides ? (r() < .5 ? -.5 : -Math.PI + .5) : dir) + (r() - .5) * spread, sp = 260 + r() * 160;
    const x = mx + Math.cos(ang) * (r0 + sp * age) * s, y = my + Math.sin(ang) * (r0 + sp * age) * s - 60 * age * age;
    X.save(); X.globalAlpha = clamp(1.4 - age); ktxt(BAB[Math.floor(r() * BAB.length)], x, y, (70 + r() * 40) * s * (.6 + easeOut(clamp(age * 4)) * .4), r() < .55 ? C.mag : C.ink, (r() - .5) * .8, { font: FR, weight: 900, instant: true }); X.restore();
  }
}

// ---------- scenes ----------
const SCENES = [
  [0, 1.95, sBaby], [1.95, 3.62, sSister], [3.62, 5.92, sMarina], [5.92, 7.12, sKislev], [7.12, 8.85, sTomb],
  [8.85, 10.75, sMap], [10.75, 11.9, sYesNo], [11.9, 13.35, sBabyTalk], [13.35, 15.2, sMash], [15.2, 17.5, sWhat], [17.5, 19.9, sCut],
  [19.9, 22.95, sFire], [22.95, DUR + 1, sEnd],
];
function sBaby() {
  at(0, .6); baby(540, 860, 1.55, { mouth: 0, wave: true });
  at(.2, .5); kidSun(170, 420, 85);
}
function sSister() {
  at(0, .5); sister(760, 900, 1.25, {});
  at(.15, .4); baby(250, 1080, .8, { mouth: 0 });
  if (at(.6, .3)) { withT(560, 510, pop(.6), 0, () => { cloud(0, 0, .9); qmark(0, 10, 200, C.mag) }) }
}
function sMarina() {
  at(0, .5); chair(270, 860, 1.1); table(540, 960, 1.0);
  at(.1, .7); marina(800, 760, 1.05);
  if (at(.45, .5)) label('מרינה', 800, 400, 800, 560, 150, C.mag, -.04);
}
function sKislev() {
  at(0, .45); calendar(540, 720, 1.0);
  const lit = Math.floor(clamp((LT - .2) / .9) * 9);
  at(.1, .4); hanukkiah(540, 1150, .95, lit);
  cloud(190, 330, .45); rainDrops(.15);
}
function sTomb() {
  at(0, .5); tomb(540, 900, 1.15);
  at(.4, .4); star(170, 430, 30); star(910, 400, 34);
}
const MAPP = { m: [540, 470], c: [280, 960], t: [800, 960] };
function mapIcons(lt0, lines = 1, droopAll = 0) {
  const { m, c, t } = MAPP;
  const pairs = [[m, c], [m, t], [c, t]];
  pairs.forEach(([a, b], i) => {
    const droop = Array.isArray(droopAll) ? droopAll[i] : droopAll;
    if (droop <= 0) { at(lt0 + .3 + i * .15, .35); ln([a, b], { col: C.mag, w: 9, step: 20 }) }
    else { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; const L = Math.hypot(mx - a[0], my - a[1]); const e = easeOut(clamp(droop)) * 1;
      for (const [p, q] of [[a, [mx, my]], [b, [mx, my]]]) { const ang0 = Math.atan2(q[1] - p[1], q[0] - p[0]); let d = Math.PI / 2 - ang0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const ang = ang0 + d * e; const L2 = L * (1 - .25 * e); PROG = 1; ln([p, [p[0] + Math.cos(ang) * L2, p[1] + Math.sin(ang) * L2]], { col: C.mag, w: 9, step: 20 }) } }
  });
  // each icon floats on its own rhythm (choreographed offsets, not all moving together)
  const fl = ph => Math.sin(T * 2.4 + ph) * 7;
  at(lt0, .5); withT(m[0], m[1] + fl(0), 1, 0, () => marina(0, 0, .42));
  at(lt0 + .1, .5); withT(0, fl(2.1), 1, 0, () => { calendar(c[0], c[1], .42); hanukkiah(c[0], c[1] + 150, .3, 9) });
  at(lt0 + .2, .5); withT(0, fl(4.2), 1, 0, () => tomb(t[0], t[1] + 20, .4, false));
}
function sMap() {
  mapIcons(0);
  if (LT > .55) qmark(540, 790, 260 * pop(.55), C.mag, true);
  if (T > 9.4) { at(.0, .01); baby(540, 1230, .55 * pop(9.4 - 8.85), { confused: true }); babble(620, 1220, .75, -.7, .9) }
}
function sYesNo() {
  const tk = 10.85 - 10.75, tl = 11.15 - 10.75;
  if (LT > tk) withT(770, 850, pop(tk), Math.sin(T * 5) * .06, () => { PROG = 1; FILLA = 1; ln([[0, 100], [0, 460]], { w: 12 }); shape(rect(-170, -120, 340, 240), C.hi, { w: 10 }); ktxt('כֵּן', 40, 0, 150, C.ink, 0, { font: FR, weight: 900 }); ln([[-140, 0], [-110, 40], [-50, -50]], { w: 14 }) });
  if (LT > tl) withT(310, 880, pop(tl), Math.sin(T * 5 + 1) * .06, () => { PROG = 1; FILLA = 1; ln([[0, 100], [0, 430]], { w: 12 }); shape(rect(-170, -120, 340, 240), C.mag, { w: 10 }); ktxt('לֹא', 40, 0, 150, C.ink, 0, { font: FR, weight: 900 }); ln([[-135, -40], [-65, 40]], { w: 14 }); ln([[-65, -40], [-135, 40]], { w: 14 }) });
  if (LT > .25) { PROG = 1; ktxt('או', 540, 640, 130, C.ink, .1, { instant: true }) }
}
function sBabyTalk() {
  at(0, .4); baby(540, 1000, 1.35, { confused: true });
  babble(540, 1032, 1.05, 0, .8, 175, true);
}
function sMash() {
  // close-up on his thought: Marina sitting on the dome, a hanukkiah for a crown
  withT(565, 700, pop(0, .3), 0, () => { PROG = 1; FILLA = 1; cloud(0, 0, 1.9) });
  withT(565, 760, .5, 0, () => {
    PROG = 1; FILLA = 1;
    if (LT > .05) withT(0, 120, pop(.05), 0, () => tomb(0, 0, 1, false));
    if (LT > .3) withT(0, -350, pop(.3), 0, () => marina(0, 0, .5));
    if (LT > .55) withT(0, -491, pop(.55), Math.sin(T * 6) * .08, () => hanukkiah(0, 0, .35, 9));
  });
  for (let i = 0; i < 3; i++) withT(250 + i * 60, 1110 - i * 60, pop(.1 + i * .08), 0, () => { PROG = 1; FILLA = 1; shape(ell(0, 0, 14 + i * 6, 12 + i * 5, 12), C.white, { w: 6 }) });
  at(-1, .01); baby(170, 1250, .55, { confused: true }); babble(240, 1262, .6, -.7, .8);
}
function sWhat() {
  qmark(540, 760, 720 * pop(0, .4), C.mag, true);
  at(.6, .01); baby(770, 1210, .6 * pop(.5), { confused: true }); babble(690, 1210, .7, -2.4, .9);
}
const CUTS = [17.72, 17.98, 18.24];
function sCut() {
  const { m, c, t } = MAPP, pairs = [[m, c], [m, t], [c, t]];
  const dro = CUTS.map(ct => T > ct ? (T - ct) / .45 : 0);
  mapIcons(-1, 1, dro);
  const qd = dro[2];
  if (qd <= 0) qmark(540, 790, 260, C.mag, true); else if (qd < 2.5) withT(540, 790 + 900 * Math.pow(qd / 2.5, 2), 1, qd, () => qmark(0, 0, 260, C.mag, true));
  // the scissors come in, snip each string across its middle, and leave
  const G = [(m[0] + c[0] + t[0]) / 3, (m[1] + c[1] + t[1]) / 3];
  const P = pairs.map(([a, b]) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; let dx = G[0] - mx, dy = G[1] - my; const L = Math.hypot(dx, dy); dx /= L; dy /= L; return { x: mx - dx * 115, y: my - dy * 115, rot: Math.atan2(dy, dx) + Math.PI } });
  const K = [[17.5, { x: 1300, y: 560, rot: P[0].rot }], [CUTS[0] - .05, P[0]], [CUTS[0] + .05, P[0]], [CUTS[1] - .06, P[1]], [CUTS[1] + .05, P[1]], [CUTS[2] - .06, P[2]], [CUTS[2] + .08, P[2]], [CUTS[2] + .5, { x: -320, y: 1300, rot: P[2].rot }]];
  if (T < K[K.length - 1][0]) {
    let i = 0; while (i < K.length - 2 && T > K[i + 1][0]) i++;
    const [t0, A] = K[i], [t1, B] = K[i + 1], k = easeInOut(clamp((T - t0) / (t1 - t0)));
    let dr = B.rot - A.rot; while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI;
    const open = clamp(Math.min(...CUTS.map(ct => Math.abs(T - ct))) / .1);
    scissors(lerp(A.x, B.x, k), lerp(A.y, B.y, k), .78, open, A.rot + dr * k);
  }
  if (T > 18.5) { PROG = 1; ktxt('...', 540, 1220, 200, C.ink, 0, { font: FR, weight: 900, instant: true }) }
}
function sFire() {
  const w = [20.32, 20.72, 21.22, 21.84].map(t => t - 19.9);
  if (LT > .05) { const k = pop(.05, .5); rays(540, 470, 620 * k, 1) }
  at(0, .4); withT(540, 1110, 1, 0, () => { shape([[-220, 60], [200, -30], [215, 10], [-205, 100]], C.hi, { w: 9 }); shape([[220, 60], [-200, -30], [-215, 10], [205, 100]], C.hi, { w: 9 }) });
  const g = pop(0, .5); if (g > 0) withT(540, 1070, g, 0, () => {
    const r = mulberry(hsh(1, BOIL)); const k = 1 + (r() - .5) * .14;
    PROG = 1; FILLA = 1;
    shape([[0, -330 * k], [70, -200], [150, -120 * k], [160, 20], [0, 60], [-160, 20], [-140, -150 * k], [-80, -110], [-60, -250 * k]], C.mag, { w: 9 });
    shape([[0, -220 * k], [80, -80], [90, 20], [0, 50], [-90, 20], [-60, -110]], C.hi, { w: 8 });
    fillS([[0, -100 * k], [40, 0], [0, 40], [-40, 0]], C.white, { instant: true, base: .9 });
  });
  for (let i = 0; i < 14; i++) { const r = mulberry(i * 13 + 1); const st = r() * 3; const age = (LT - st) % 1.6; if (LT < st) continue; dot(540 + (r() - .5) * 300 + Math.sin(age * 6 + i) * 20, 900 - age * 420, 7 * (1 - age / 1.6) + 2, r() < .5 ? C.hi : C.mag) }
  if (LT > w[1]) { const k = clamp((LT - w[1]) / .45); sitePage(lerp(1300, 225, easeOut(k)), 990, .82, lerp(.8, -.1, easeOut(k))) }
  if (LT > w[2]) { const k = clamp((LT - w[2]) / .45); sculpture(lerp(-200, 860, easeOut(k)), 1000, .95, lerp(-.8, .1, easeOut(k))) }
  if (LT > w[2] + .3) { const k = clamp((LT - w[2] - .3) / .45); dancer(lerp(-200, 190, easeOut(k)), 760, .9, 0) }
}
function sEnd() {
  // a yellow crayon scribble wipes over the page
  X.save(); const k = clamp((T - 22.45) / .5);
  if (k < 1 && T >= 22.45) { X.beginPath(); X.rect(0, 0, W, H); X.clip(); X.strokeStyle = C.cream; X.lineWidth = 210; X.lineCap = 'round'; X.beginPath(); const rows = 11, n = Math.floor(k * rows * 2); for (let i = 0; i <= n; i++) { const row = Math.floor(i / 2), y = -60 + row * 205, x = (i % 2 === row % 2) ? -80 : W + 80; i ? X.lineTo(x, y) : X.moveTo(x, y) } X.stroke(); X.restore(); return }
  X.restore(); if (T < 22.95) return;
  paper(C.cream);
  const lt = T - 22.95;
  if (IMG.logo) { const lw = 760, lh = lw * 73.82 / 367.33, kk = pop(0, .45); X.save(); X.translate(540, 330); X.scale(kk, kk); X.drawImage(IMG.logo, -lw / 2, -lh / 2, lw, lh); X.restore() }
  LT = lt;
  withT(540, 700, pop(.15), -.02, () => ktxt('הַקּוֹל הַקּוֹרֵא', 0, 0, 150, C.ink, 0, { font: FR, weight: 900, instant: true }));
  withT(540, 930, pop(.35), .02, () => ktxt('פָּתוּחַ!', 0, 0, 250, C.ink, 0, { font: FR, weight: 900, instant: true }));
  if (lt > .55) { const p = clamp((lt - .55) / .6); X.save(); PROG = p; ln(ell(530, 940, 380, 150, 40, -.05, -.3, Math.PI * 2 + .2), { col: C.mag, w: 14, amp: 4 }); X.restore() }
  withT(540, 1180, pop(.9), -.025, () => { PROG = 1; FILLA = 1; shape(rect(-300, -70, 600, 140), C.yel, { w: 8, solid: true, instant: true }); ktxt('פַּנּוּ דֶּרֶךְ...', 0, 4, 92, C.ink, 0, { font: FR, weight: 900, instant: true }) });
  withT(540, 1345, pop(1.2), 0, () => ktxt('הגשות ופרטים בלינק בביו', 0, 0, 60, C.ink, 0, { font: FR, weight: 700, instant: true }));
  withT(540, 1425, pop(1.35), 0, () => ktxt('@medorott', 0, 0, 56, C.ink, 0, { font: FR, weight: 700, instant: true }));
}

// ---------- captions (word by word, as she speaks) ----------
const CAPS = [
  { t0: .42, t1: 1.95, w: [['איתנצ׳וק,', .5]] },
  { t0: 1.98, t1: 3.62, w: [['אתה', 2.02], ['יודע', 2.56], ['מה', 2.72], ['הקשר', 2.9], ['בין', 3.34]] },
  { t0: 3.62, t1: 5.9, w: [['מרינה', 3.64], ['אברמוביץ׳,', 4.2]] },
  { t0: 5.92, t1: 7.1, w: [['חודש', 5.96], ['כסלו', 6.5]] },
  { t0: 7.12, t1: 9.35, w: [['וקברי', 7.14], ['צדיקים?', 8.06]] },
  { t0: 9.4, t1: 10.7, baby: true, w: [['בָּה?', 9.5]] },
  { t0: 10.75, t1: 11.9, w: [['כן', 10.85], ['או', 11.0], ['לא?', 11.15]] },
  { t0: 11.92, t1: 13.4, baby: true, w: [['אוּוָּוָה', 12.0]] },
  { t0: 13.5, t1: 15.2, baby: true, w: [['גָּה...', 13.6], ['גּוּ...', 14.0], ['דָּה!', 14.5]] },
  { t0: 15.22, t1: 15.72, w: [['מה?', 15.3]] },
  { t0: 15.72, t1: 17.5, baby: true, w: [['אֶה...', 15.8], ['אָה!', 17.3]] },
  { t0: 17.52, t1: 19.9, w: [['אין', 17.6], ['קשר,', 17.85], ['אבל...', 18.45]] },
  { t0: 19.92, t1: 22.6, w: [['אבל', 19.98], ['לכו', 20.32], ['תגישו', 20.72], ['יצירות', 21.22], ['לפסטיבל.', 21.84]] },
];
function captions() {
  const c = CAPS.find(c => T >= c.t0 && T < c.t1); if (!c) return;
  const size = c.baby ? 66 : 76, font = `900 ${size}px ${FR}`, maxW = 860;
  X.save(); X.font = font; X.direction = 'rtl';
  const words = c.w.map(([s, t]) => ({ s, t, w: X.measureText(s).width }));
  const label = null; X.font = `700 ${size * .8}px ${FR}`; const lw = label ? X.measureText(label).width + 22 : 0; X.font = font;
  const sp = size * .28, lines = [[]]; let cur = lw;
  for (const w of words) { if (cur + w.w > maxW && lines[lines.length - 1].length) { lines.push([]); cur = 0 } lines[lines.length - 1].push(w); cur += w.w + sp }
  const lh = size * 1.32, k = pop(c.t0 - (LT = T, 0), .25); LT = T;
  const baseY = 1455 - (lines.length - 1) * lh / 2;
  const kk = easeOutBack(clamp((T - c.t0) / .22));
  X.translate(540, baseY); X.scale(.85 + .15 * kk, .85 + .15 * kk); X.rotate(c.baby ? .02 : -.012);
  lines.forEach((ln_, li) => {
    const tw = ln_.reduce((a, w) => a + w.w, 0) + sp * (ln_.length - 1) + (li === 0 ? lw : 0);
    const y = li * lh, pad = 34;
    // tape behind the line
    const r = mulberry(hsh(li, c.t0));
    X.save(); X.fillStyle = c.baby ? C.white : C.cream; X.globalAlpha = .96; X.beginPath();
    const x0 = -tw / 2 - pad, x1 = tw / 2 + pad, y0 = y - lh * .55, y1 = y + lh * .45;
    X.moveTo(x0, y0 + r() * 6); for (let x = x0; x <= x1; x += 40) X.lineTo(x, y0 + (r() - .5) * 6); X.lineTo(x1 + r() * 8, y0); X.lineTo(x1 - r() * 8, y1);
    for (let x = x1; x >= x0; x -= 40) X.lineTo(x, y1 + (r() - .5) * 6); X.closePath(); X.fill();
    X.lineWidth = 4; X.strokeStyle = C.ink; X.globalAlpha = .9; X.stroke(); X.restore();
    let x = tw / 2;
    if (li === 0 && label) { X.font = `700 ${size * .8}px ${FR}`; X.fillStyle = C.mag; X.textAlign = 'right'; X.textBaseline = 'middle'; X.fillText(label, x, y + 2); x -= lw; X.font = font }
    for (const w of ln_) {
      const on = T >= w.t - .04, k2 = clamp((T - w.t + .04) / .12);
      X.fillStyle = c.baby ? C.mag : C.ink; X.globalAlpha = on ? 1 : .26; X.textAlign = 'right'; X.textBaseline = 'middle';
      X.save(); X.translate(x, y - (on ? (1 - k2) * 10 : 0)); X.fillText(w.s, 0, 0); X.restore();
      X.globalAlpha = 1; x -= w.w + sp;
    }
  });
  X.restore();
}
function hook() {
  if (T > 17.6) return; const k = easeOutBack(clamp(T / .25)), out = clamp((T - 17.45) / .15);
  X.save(); X.translate(540, 318); X.rotate(-.025 + Math.sin(T * 2.2) * .01); X.scale(k * (1 - out), k * (1 - out));
  X.font = `900 70px ${FR}`; X.direction = 'rtl'; const w = X.measureText('מה הקשר?').width + 70;
  X.fillStyle = C.ink; X.beginPath(); X.roundRect(-w / 2, -50, w, 100, 22); X.fill();
  X.fillStyle = C.yel; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText('מה הקשר?', 0, 4); X.restore();
}
function topTag() { if (T > 22.5 || !IMG.logo) return; const lw = 330, lh = lw * 73.82 / 367.33; X.save(); X.globalAlpha = .92; X.drawImage(IMG.logo, 540 - lw / 2, 205 - lh / 2, lw, lh); X.restore() }

// ---------- frame ----------
function render(t) {
  T = t; BOIL = Math.floor(t * 8) % 4; IDC = 0; PROG = 1; FILLA = 1;
  const si = SCENES.findIndex(([a, b]) => t >= a && t < b), [a, , fn] = SCENES[si];
  LT = t - a;
  if (fn !== sEnd) {
    paper();
    // each scene is a fresh sketchbook page: a slightly different angle, popping in
    const r = mulberry(si * 101 + 7), k = easeOutBack(clamp(LT / .22)), rot = (r() - .5) * .035;
    const push = .05 * LT / (SCENES[si][1] - SCENES[si][0]);
    let punch = 0; for (const c of CAPS) for (const [, wt] of c.w) { const d = T - wt; if (d >= 0 && d < .22) punch = Math.max(punch, .03 * (1 - d / .22)) }
    const sc = (.9 + .1 * k) * (1 + push + punch);
    X.save(); X.translate(540, 900); X.rotate(rot); X.scale(sc, sc); X.translate(-540, -900);
    if (fn !== sEnd) fn();
    X.restore();
    topTag(); captions();
    if (t >= 22.45) sEnd();
  } else { fn(); }
}

window.ready = (async () => {
  await document.fonts.load(`900 80px ${FR}`, 'אבג'); await document.fonts.load(`700 80px ${FR}`, 'אבג'); await document.fonts.load(`700 80px ${KID}`, 'אבג');
  await Promise.all([loadImg('mark', 'logo-mark.svg'), loadImg('logo', 'logo.svg')]);
  return true;
})();
window.render = render;

// grid cover (3:4 safe: everything important sits between y=240 and y=1680)
window.renderCover = function () {
  T = 10.3; BOIL = 1; IDC = 0; PROG = 1; FILLA = 1; LT = 5; paper();
  mapIcons(-5); qmark(540, 790, 260, C.mag, true);
  withT(540, 1290, 1, -.02, () => { PROG = 1; FILLA = 1; shape(rect(-330, -95, 660, 190), C.hi, { w: 9, solid: true, instant: true }); ktxt('מה הקשר?', 0, 6, 130, C.ink, 0, { font: FR, weight: 900, instant: true }) });
  withT(540, 1490, 1, .015, () => ktxt('הַקּוֹל הַקּוֹרֵא פָּתוּחַ', 0, 0, 72, C.mag, 0, { font: FR, weight: 900, instant: true, stroke: 0 }));
  baby(180, 1180, .5, { mouth: 0, wave: true });
  const lw = 330, lh = lw * 73.82 / 367.33; X.drawImage(IMG.logo, 540 - lw / 2, 300 - lh / 2, lw, lh);
};
