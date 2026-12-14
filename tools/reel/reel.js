// Medorot 2027 — open-call reel. A child's marker drawings on a board, drawn live. Frame-exact: render(t) draws time t.
const W = 1080, H = 1920, FPS = 30, DUR = 26.4;
const C = { cream: '#FEFAEE', yel: '#F7E600', mag: '#E13D96', ink: '#111111', white: '#FFFFFF' };
const PK = '#DE3F95', PKD = '#B02676', BG = C.cream, WF = 1.4;   // one pink whiteboard marker, a heavy line
const cv = document.getElementById('c'), MAIN = cv.getContext('2d'); let X = MAIN;
const DUMMY = (() => { const c = document.createElement('canvas'); c.width = c.height = 4; return c.getContext('2d') })();
const FR = '"Frank Ruhl Libre"';

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function hsh(...v) { let h = 2166136261; for (const x of v) { h ^= (Math.floor(x * 997) | 0); h = Math.imul(h, 16777619) } return h >>> 0 }
let T = 0, LT = 0, PROG = 1;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOutBack = k => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2) };
const easeOut = k => 1 - Math.pow(1 - k, 3);
const easeInOut = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

// ---------- geometry ----------
function subdiv(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]) }
  out.push(pts[pts.length - 1].slice()); return out;
}
function cut(p, f) {
  if (f >= 1) return p; if (f <= 0) return [];
  let L = 0; const seg = []; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); seg.push(d); L += d }
  let want = L * f; const out = [p[0]];
  for (let i = 1; i < p.length; i++) { if (want >= seg[i - 1]) { out.push(p[i]); want -= seg[i - 1] } else { const k = want / seg[i - 1]; out.push([lerp(p[i - 1][0], p[i][0], k), lerp(p[i - 1][1], p[i][1], k)]); break } }
  return out;
}
function trace(p) {
  X.beginPath(); X.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) X.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  X.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
}
function ell(cx, cy, rx, ry, n = 30, rot = 0, a0 = 0, a1 = Math.PI * 2) {
  const p = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; p.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]) }
  return p;
}
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

// ---------- live drawing: every stroke waits its turn inside its group, then draws itself on ----------
let DRY = false, GID = 0, GIDX = 0, GN = {}, GNc = {};
function at(t0, d = .45) {
  t0 *= .6; GID++; GIDX = 0;
  const N = GN[GID] || 1, dur = Math.max(d * .5, Math.min(.8, N * .03));
  PROG = clamp((LT - t0) / dur); return LT >= t0;
}
function slot(o) {
  if (o.prog != null) return o.prog;
  const i = GIDX++; if (DRY) { GNc[GID] = (GNc[GID] || 0) + 1; return 1 }
  const N = GN[GID] || 1; return clamp(PROG * N - i);
}
function pop(t0, d = .35) { const k = clamp((LT - t0) / d); return k <= 0 ? 0 : easeOutBack(k) }
function withT(x, y, s, rot, fn) { X.save(); X.translate(x, y); X.rotate(rot || 0); X.scale(s, s); fn(); X.restore() }

// ---------- the marker ----------
// one even, round-ended line; a slow hand drift that stays put (no boil); a little wet sheen down the middle
function mk(pts, o = {}) {
  const f = slot(o); if (f <= 0 || pts.length < 2) return;
  const a = pts[0], b = pts[pts.length - 1], rs = mulberry(hsh(a[0], a[1], b[0], b[1], pts.length));
  let p = o.raw ? pts : subdiv(pts, 12);
  const A = o.wob ?? 5, a1 = rs() * 6.28, a2 = rs() * 6.28, f1 = .012 + rs() * .015, f2 = .012 + rs() * .015;
  if (A) p = p.map(([x, y]) => [x + A * Math.sin(y * f1 + a1), y + A * Math.sin(x * f2 + a2)]);
  p = cut(p, f); if (p.length < 2) return;
  const w = (o.w || 13) * (o.keep ? 1 : WF), col = o.keep ? (o.col || PK) : PK;
  X.save(); X.lineCap = 'round'; X.lineJoin = 'round';
  const ga = X.globalAlpha * (o.a ?? 1);
  trace(p); X.lineWidth = w; X.strokeStyle = col; X.globalAlpha = ga; X.stroke();
  X.restore();
}
// a closed loop the way a child draws it: it never quite meets itself, the end rides over the start
function kidO(cx, cy, rx, ry, o = {}) {
  const r = mulberry(hsh(cx, cy, rx, ry, 3)), a0 = o.a0 ?? (r() * 6.28), over = .3 + r() * .4, ph = r() * 6, n = 40, p = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI * 2 + over) * i / n, k = (1 - .08 * i / n) * (1 + .08 * Math.sin(a * 2 + ph) + .04 * Math.sin(a * 3 + ph * 2)); p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]) }
  mk(p, o);
}
// a polygon drawn side by side: each side its own stroke, poking out past the corners
function edges(pts, o = {}) {
  const n = pts.length;
  for (let i = 0; i < (o.open ? n - 1 : n); i++) {
    const a = pts[i], b = pts[(i + 1) % n], r = mulberry(hsh(a[0], a[1], b[0], b[1], 5)), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    const e0 = (o.poke ?? 12) * (r() - .2), e1 = (o.poke ?? 12) * (.3 + r());
    mk([[a[0] - ux * e0, a[1] - uy * e0], [b[0] + ux * e1, b[1] + uy * e1]], o);
  }
}
const box = (x, y, w, h, o) => edges(rect(x, y, w, h), o);
// one continuous loop with its end riding past the start
function loop(pts, o = {}) { const p = pts.concat([pts[0], [lerp(pts[0][0], pts[1][0], .35), lerp(pts[0][1], pts[1][1], .35)]]); mk(p, o) }
// a child's colouring-in: one back-and-forth scribble, a little past the line here and there
function scrib(poly, o = {}) {
  if (!o.keep) return;
  const ang = o.ang ?? -.5, gap = o.gap ?? 15, c = Math.cos(-ang), s = Math.sin(-ang);
  const rp = poly.map(([x, y]) => [x * c - y * s, x * s + y * c]); let y0 = 1e9, y1 = -1e9; for (const q of rp) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]) }
  const r = mulberry(hsh(poly[0][0], poly[0][1], poly.length, 7)), path = []; let side = 0;
  for (let y = y0 + gap * .4; y < y1 - gap * .2; y += gap * .5) {
    const xs = []; for (let i = 0; i < rp.length; i++) { const a = rp[i], b = rp[(i + 1) % rp.length]; if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) }
    if (xs.length < 2) continue; const lo = Math.min(...xs), hi = Math.max(...xs), ov = o.ov ?? 6;
    path.push([side ? hi + (r() - .65) * ov * 2 : lo - (r() - .65) * ov * 2, y]); side ^= 1;
  }
  if (path.length < 2) return;
  mk(path.map(([x, y]) => [x * c + y * s, -x * s + y * c]), { w: o.w || 9, col: o.col || C.mag, raw: true, wob: 1.5, prog: o.prog, a: o.a, flat: true });
}
function dot(x, y, rr, col = C.ink, o = {}) { const f = slot(o); if (f <= .5) return; X.save(); X.fillStyle = PK; rr *= 1.25; X.beginPath(); X.ellipse(x, y, rr, rr * .9, .3, 0, 7); X.fill(); X.restore() }
function rake(x, y, ang, len, o = {}) { for (let i = 0; i < 3; i++) { const a = ang + (i - 1) * .55; mk([[x, y], [x + Math.cos(a) * len, y + Math.sin(a) * len]], { w: o.w || 9, col: o.col, wob: 0 }) } }
function ktxt(s, x, y, size, col = C.ink, rot = 0, o = {}) {
  X.save(); X.translate(x, y); X.rotate(rot);
  X.font = `${o.weight || 900} ${size}px ${o.font || FR}`; X.textAlign = 'center'; X.textBaseline = 'middle'; X.direction = 'rtl';
  X.fillStyle = col; X.fillText(s, 0, 0); X.restore();
}

// ---------- a child's handwriting: Hebrew letters built from separate marker strokes ----------
const GL = {
  'א': [.72, [[[.04, 0], [.7, 1]], [[.66, 0], [.58, .44]], [[.08, 1], [.18, .56]]]],
  'ב': [.7, [[[.02, 0], [.58, 0], [.6, .97]], [[0, .97], [.72, .97]]]],
  'ג': [.48, [[[.1, 0], [.38, 0], [.4, 1]], [[.4, .58], [.04, 1]]]],
  'ד': [.66, [[[0, .02], [.66, 0], [.7, .06]], [[.58, 0], [.58, 1]]]],
  'ה': [.68, [[[0, 0], [.64, 0], [.64, 1]], [[.08, .4], [.08, 1]]]],
  'ו': [.28, [[[0, .06], [.2, 0], [.2, 1]]]],
  'י': [.28, [[[0, .04], [.2, 0], [.2, .42]]]],
  'כ': [.64, [[[0, 0], [.46, 0], [.62, .2], [.62, .8], [.46, 1], [0, 1]]]],
  'ל': [.6, [[[.04, -.42], [.04, .22], [.56, .22], [.54, .62], [.28, 1]]]],
  'מ': [.74, [[[0, .03], [.58, 0], [.7, .22], [.7, 1], [.32, 1]], [[.3, .06], [.04, 1]]]],
  'נ': [.46, [[[.06, 0], [.38, 0], [.38, 1], [0, 1]]]],
  'ן': [.28, [[[0, 0], [.2, 0], [.2, 1.42]]]],
  'ס': [.7, 'O'],
  'ר': [.6, [[[0, 0], [.42, 0], [.58, .16], [.58, 1]]]],
  'ת': [.74, [[[0, 0], [.7, 0], [.7, 1]], [[.18, 0], [.18, 1], [0, 1]]]],
  'ק': [.64, [[[0, 0], [.64, 0], [.6, .5]], [[.08, .32], [.08, 1.38]]]],
  '?': [.56, [[[.06, .22], [.2, 0], [.46, 0], [.52, .22], [.28, .46], [.28, .7]], 'D', [.28, .95]]],
  '!': [.24, [[[.12, 0], [.12, .68]], 'D', [.12, .95]]],
  '2': [.58, [[[.04, .2], [.22, 0], [.48, .04], [.5, .34], [.04, 1], [.6, 1]]]],
  '0': [.6, 'O'],
  '7': [.58, [[[0, 0], [.58, 0], [.18, 1]]]],
  ' ': [.4, []],
};
// draws a word, right to left; every stroke takes its turn, so the word gets written as you watch
function kword(str, x, y, size, o = {}) {
  str = str.replace(/[֑-ׇ]/g, '');
  const ltr = /^[0-9 ]+$/.test(str), chars = [...str], sp = size * .16;
  const tot = chars.reduce((a, ch) => a + (GL[ch] ? GL[ch][0] : .5) * size + sp, -sp);
  let cur = ltr ? -tot / 2 : tot / 2;
  const w = o.w || Math.max(5, size * .085), col = o.col || C.mag;
  withT(x, y, 1, o.rot || 0, () => chars.forEach((ch, i) => {
    const g = GL[ch]; if (!g) return; const cw = g[0] * size, xl = ltr ? cur : cur - cw; cur = ltr ? cur + cw + sp : cur - cw - sp;
    const r = mulberry(hsh(i, size, x, y)), dy = (r() - .5) * size * .07, rot = (r() - .5) * .12, sc = .94 + r() * .12;
    withT(xl + cw / 2, dy, sc, rot, () => {
      const P = q => [(q[0] - g[0] / 2) * size, (q[1] - .5) * size];
      if (g[1] === 'O') { kidO(0, 0, cw * .45, size * .5, { w, col, prog: o.prog }); return }
      const ss = g[1]; for (let k = 0; k < ss.length; k++) { if (ss[k] === 'D') { const q = P(ss[k + 1]); dot(q[0], q[1], w * .75, col, { prog: o.prog }); k++; continue } mk(ss[k].map(P), { w, col, prog: o.prog, wob: 1 }) }
    });
  }));
}
// a word with a big loopy arrow pointing at something
function label(txt, x, y, tx, ty, size = 110, col = C.mag) {
  kword(txt, x, y, size, { col });
  const a = Math.atan2(ty - y, tx - x), sx = x + Math.cos(a) * size * .75, sy = y + Math.sin(a) * size * .7, nx = -Math.sin(a), ny = Math.cos(a), bend = Math.min(70, Math.hypot(tx - sx, ty - sy) * .25);
  const p = []; for (let i = 0; i <= 20; i++) { const k = i / 20, b = Math.sin(k * Math.PI) * bend; p.push([lerp(sx, tx, k) + nx * b, lerp(sy, ty, k) + ny * b]) }
  mk(p, { w: 8, col });
  const q = p[p.length - 3], d = Math.atan2(ty - q[1], tx - q[0]);
  mk([[tx - Math.cos(d - .6) * 42, ty - Math.sin(d - .6) * 42], [tx, ty], [tx - Math.cos(d + .6) * 32, ty - Math.sin(d + .6) * 32]], { w: 8, col, wob: 0 });
}

// ---------- audio-driven mouths ----------
const SIS = [[.45, 1.45], [2.0, 4.85], [5.95, 8.7], [10.8, 11.5], [15.25, 15.65], [17.58, 19.05], [19.95, 22.45]];
const BABY = [[9.45, 10.25], [11.95, 12.7], [13.55, 14.95], [15.75, 16.25], [16.62, 16.82], [17.3, 17.56]];
const inR = (rs, t) => rs.some(([a, b]) => t >= a && t <= b);
const env = t => (window.ENV[Math.min(window.ENV.length - 1, Math.max(0, Math.round(t * FPS)))] || 0);
const mouthSis = () => inR(SIS, T) ? clamp(env(T) * 1.1) : 0;
const mouthBaby = () => inR(BABY, T) ? clamp(env(T) * 3.2) : 0;
const blink = ph => ((T + ph) % 3.1) < .12;
function eyes(xs, y, r, col, ph) { for (const x of xs) { if (blink(ph)) mk([[x - r, y], [x + r, y]], { w: r * .9, col, prog: 1, wob: 0 }); else dot(x, y, r, col) } }

// ---------- characters ----------
function baby(x, y, s, o = {}) {
  withT(x, y, s, o.rot || 0, () => {
    { const b = Math.sin(T * 4.2 + x * .01) * .025; X.translate(0, 300); X.scale(1 - b, 1 + b); X.translate(0, -300) }
    if (o.confused) { X.translate(0, 300); X.rotate(Math.sin(T * 2.6) * .09); X.translate(0, -300) }
    const mo = o.mouth ?? mouthBaby(), wv = Math.sin(T * 7) * 16 * (o.wave ? 1 : 0), I = C.ink, M = C.mag;
    kidO(0, -40, 122, 110, { col: I, w: 14 });                                   // big round head
    { const sp = []; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2.3 + 1, rr = 4 + i * 1.4; sp.push([10 + Math.cos(a) * rr, -170 + Math.sin(a) * rr - i * .5]) } mk(sp, { col: I, w: 10 }) }   // the one curl
    mk(ell(-124, -36, 16, 24, 10, 0, Math.PI * .5, Math.PI * 1.5), { col: I, w: 10 }); mk(ell(124, -36, 16, 24, 10, 0, -Math.PI * .5, Math.PI * .5), { col: I, w: 10 });
    eyes([-44, 44], -56, 12, I, 0);
    kidO(-76, 2, 17, 12, { col: M, w: 8 }); kidO(76, 2, 17, 12, { col: M, w: 8 });
    if (o.confused) { mk([[-68, -94], [-22, -104]], { col: I, w: 9, wob: 0 }); mk([[22, -86], [66, -80]], { col: I, w: 9, wob: 0 }) }
    if (mo > .08) kidO(0, 22, 16 + mo * 10, 6 + mo * 26, { w: 9, prog: 1, a0: -1.6 })
    else if (o.confused) mk([[-26, 18], [-13, 9], [0, 18], [13, 9], [26, 18]], { col: I, w: 8, wob: 0 });
    else mk(ell(0, 6, 30, 22, 12, 0, .4, Math.PI - .4), { col: I, w: 9 });
    mk([[0, 70], [0, 82]], { col: I, w: 10 });
    loop(ell(0, 175, 92, 100, 24), { col: I, w: 13 });                          // little round body
    scrib(ell(0, 175, 80, 88, 20), { col: M, w: 11, gap: 17, ang: -.6 });       // scribbled onesie
    mk([[-80, 130], [-150, 80 + wv], [-176, 30 + wv]], { col: I, w: 12 }); rake(-176, 30 + wv, -2.2, 28, { col: I });
    mk([[80, 130], [150, 80 - wv], [176, 30 - wv]], { col: I, w: 12 }); rake(176, 30 - wv, -.9, 28, { col: I });
    mk([[-40, 268], [-46, 332]], { col: I, w: 12 }); mk([[-46, 332], [-84, 336]], { col: I, w: 12 });
    mk([[40, 268], [46, 332]], { col: I, w: 12 }); mk([[46, 332], [84, 336]], { col: I, w: 12 });
    if (o.confused) for (let i = 0; i < 2; i++) { const a = T * 1.8 + i * Math.PI; kword('?', Math.cos(a) * 185, -175 + Math.sin(a) * 60, 64, { col: i ? M : I, rot: Math.sin(a) * .3, prog: 1 }) }
  });
}
function sister(x, y, s, o = {}) {
  withT(x, y, s, o.rot || 0, () => {
    { const b = Math.sin(T * 3.6 + 1) * .018; X.translate(0, 400); X.scale(1 - b, 1 + b); X.translate(0, -400) }
    const mo = o.mouth ?? mouthSis(), M = C.mag, I = C.ink, pa = o.point ?? 1, reach = o.reach ?? 300;
    // hair: a cap over the head and long strands down both sides
    mk([[-128, 150], [-122, 20], ...ell(0, -46, 116, 128, 12, 0, Math.PI, Math.PI * 1.55)], { w: 13 });
    mk([...ell(0, -46, 116, 128, 12, 0, Math.PI * 1.45, Math.PI * 2), [122, 20], [134, 160]], { w: 13 });
    kidO(0, -40, 84, 98, { col: M, w: 14 });                                     // face
    eyes([-32, 32], -58, 11, I, .7);
    if (mo > .08) { const h = 10 + mo * 28; loop([[-30, -8], [30, -8], ...ell(0, -8, 30, h, 10, 0, .3, Math.PI - .3)], { col: I, w: 9, prog: 1, wob: 0 }); dot(0, -8 + h * .6, 8, M, { prog: 1 }) }
    else mk(ell(0, -14, 32, 24, 12, 0, .35, Math.PI - .35), { col: I, w: 9 });
    mk([[0, 58], [0, 82]], { col: M, w: 13 });
    const dress = [[0, 80], [150, 340], [-150, 340]];
    loop(dress, { col: M, w: 14 });                                               // triangle dress
    scrib([[0, 100], [128, 326], [-128, 326]], { col: M, w: 10, gap: 18, ang: .5 });
    mk([[-34, 140], [-34 - reach * .5, 120 - 30 * pa], [-34 - reach, 100 - 70 * pa]], { col: M, w: 13 }); rake(-34 - reach, 100 - 70 * pa, Math.PI + .3 * pa, 30, { col: M });   // a very long pointing arm
    mk([[34, 140], [120, 230], [140, 300]], { col: M, w: 13 }); rake(140, 300, 1.4, 30, { col: M });
    mk([[-50, 340], [-54, 440]], { col: M, w: 13 }); mk([[-54, 440], [-96, 446]], { col: M, w: 13 });
    mk([[50, 340], [54, 440]], { col: M, w: 13 }); mk([[54, 440], [96, 446]], { col: M, w: 13 });
  });
}
function marina(x, y, s) {
  withT(x, y, s, 0, () => {
    const M = C.mag, I = C.ink;
    mk([[-104, 60], [-100, -40], ...ell(0, -70, 96, 110, 12, 0, Math.PI, Math.PI * 1.55)], { w: 12 });   // long hair, one line each side
    mk([...ell(0, -70, 96, 110, 12, 0, Math.PI * 1.45, Math.PI * 2), [100, -40], [108, 70]], { w: 12 });
    kidO(0, -60, 64, 76, { col: I, w: 12 });                                     // face
    mk([[0, -180], [-4, -136]], { w: 8 });                                       // the centre parting
    eyes([-24, 24], -72, 9, I, .3);
    mk(ell(0, -34, 18, 10, 10, 0, .4, Math.PI - .4), { col: I, w: 8 }); mk([[0, -58], [-5, -42], [5, -40]], { col: I, w: 7 });
    for (let i = 0; i < 5; i++) kidO(84 + (i % 2 ? 5 : -3), 50 + i * 28, 13, 15, { col: I, w: 7 });   // a braid like a chain
    loop([[-56, 30], [56, 30], [160, 450], [-160, 450]], { col: M, w: 14 });   // long red dress
    scrib([[-46, 44], [46, 44], [146, 440], [-146, 440]], { col: M, w: 11, gap: 19, ang: -.4 });
    mk([[-50, 60], [-110, 210], [-24, 250]], { col: I, w: 12 }); mk([[50, 60], [110, 210], [24, 250]], { col: I, w: 12 });   // hands folded
    kidO(0, 250, 30, 18, { col: I, w: 9 });
  });
}
function table(x, y, s) { withT(x, y, s, 0, () => { box(-160, 0, 320, 30, { col: C.ink, w: 12 }); mk([[-130, 30], [-136, 210]], { col: C.ink, w: 12 }); mk([[130, 30], [138, 210]], { col: C.ink, w: 12 }) }) }
function chair(x, y, s) { withT(x, y, s, 0, () => { mk([[-70, -160], [-72, 190]], { col: C.ink, w: 12 }); mk([[-72, 40], [62, 36], [64, 190]], { col: C.ink, w: 12 }); mk([[-70, -160], [-20, -150], [-24, 38]], { col: C.ink, w: 9 }) }) }

// ---------- things ----------
function flame(x, y, s) {
  const k = 1 + Math.sin(T * 13 + x) * .08;
  withT(x, y, s, Math.sin(T * 9 + y) * .08, () => {
    const p = [[0, -70 * k], [26, -20], [28, 12], [0, 30], [-28, 12], [-24, -24]];
    scrib(p, { col: C.mag, w: 9, gap: 12, prog: 1 }); loop(p, { col: C.mag, w: 8, prog: 1 });
  });
}
function hanukkiah(x, y, s, lit) {
  withT(x, y, s, 0, () => {
    const I = C.ink;
    box(-70, 200, 140, 26, { col: I, w: 12 }); mk([[0, 200], [0, 40]], { col: I, w: 13 });
    for (let k = 1; k <= 4; k++) mk(ell(0, 40, 58 * k, 40 * k * .9, 14, 0, 0, Math.PI), { col: I, w: 11 });   // arms bending up
    for (let i = 0; i < 9; i++) {
      const xx = (i - 4) * 58, top = i === 4 ? -60 : 0, y0 = i === 4 ? 40 : 40;
      mk([[xx, top + (i === 4 ? 100 : 0)], [xx + 2, top - 62]], { w: 13 });
      if (i < lit || (i === 4 && lit > 0)) flame(xx, top - 92, .6);
    }
  });
}
function calendar(x, y, s) {
  withT(x, y, s, 0, () => {
    const I = C.ink;
    scrib(rect(-244, -254, 488, 122), { col: C.mag, w: 12, gap: 19, ang: -.3 });
    box(-250, -260, 500, 540, { col: I, w: 13 }); mk([[-250, -130], [250, -128]], { col: I, w: 11 });
    kidO(-120, -268, 16, 30, { col: I, w: 10 }); kidO(120, -268, 16, 30, { col: I, w: 10 });
    kword('כסלו', 0, -196, 86, { col: I });
    for (let i = 1; i < 4; i++) mk([[-236, -130 + i * 100], [236, -128 + i * 100]], { col: I, w: 6, flat: true });
    for (let j = 1; j < 5; j++) mk([[-250 + j * 100, -120], [-250 + j * 100, 270]], { col: I, w: 6, flat: true });
    kidO(100, 120, 44, 40, { col: C.mag, w: 10 }); dot(-100, 220, 14, I);
  });
}
function rainDrops(t0) { if (LT < t0) return; for (let i = 0; i < 9; i++) { const r = mulberry(i * 77 + 3); const xx = r() * W, sp = 700 + r() * 300, yy = ((r() * 2000 + (LT - t0) * sp) % 1500) + 180; mk([[xx, yy], [xx - 8, yy + 36]], { col: C.ink, w: 8, prog: 1, wob: 0 }) } }
function cloudPts() { const bumps = [[-150, 20, 70], [-80, -40, 80], [20, -60, 90], [120, -30, 80], [170, 30, 60], [60, 60, 80], [-60, 60, 80]], out = []; for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2; let best = 0; for (const [bx, by, br] of bumps) { const dx = Math.cos(a), dy = Math.sin(a); const b = bx * dx + by * dy, c = bx * bx + by * by - br * br, d = b * b - c; if (d > 0) best = Math.max(best, b + Math.sqrt(d)) } out.push([Math.cos(a) * best, Math.sin(a) * best * .8]) } return out }
function cloud(x, y, s, o = {}) { withT(x, y, s, 0, () => { if (o.clear) { X.save(); X.fillStyle = BG; X.beginPath(); cloudPts().forEach((q, i) => i ? X.lineTo(q[0], q[1]) : X.moveTo(q[0], q[1])); X.fill(); X.restore() } loop(cloudPts(), { col: C.ink, w: o.w || 12 / s }) }) }
function tomb(x, y, s, candles = true) {
  withT(x, y, s, 0, () => {
    const I = C.ink, M = C.mag;
    mk([[-340, 200], [-120, 196], [120, 204], [340, 198]], { col: I, w: 12 });
    scrib(ell(0, -62, 184, 194, 20, 0, Math.PI, Math.PI * 2), { col: M, w: 12, gap: 20, ang: -.7 });
    mk(ell(0, -60, 190, 200, 24, 0, Math.PI, Math.PI * 2), { col: I, w: 13 });    // the dome
    edges([[-190, -60], [190, -60], [190, 200], [-190, 200]], { col: I, w: 13 });
    mk([[0, -262], [0, -318]], { col: I, w: 11 }); kidO(0, -340, 18, 18, { col: I, w: 9 });
    const door = [[-48, 200], [-48, 84], ...ell(0, 84, 48, 54, 10, 0, Math.PI, Math.PI * 2).slice(1), [48, 200]];
    scrib(door, { col: I, w: 10, gap: 14, ang: .4 }); mk(door, { col: I, w: 11 });
    kidO(-120, 40, 30, 38, { col: I, w: 9 }); kidO(120, 40, 30, 38, { col: I, w: 9 });
    if (candles) for (const xx of [-260, -150, 150, 260]) { box(xx - 16, 140, 32, 58, { col: I, w: 8, poke: 6 }); if (PROG > .8) flame(xx, 116, .42) }
  });
}
// a star in one go, the way children learn it
function star(x, y, r, col = C.ink) { const p = []; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI * 4 / 5; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]) } mk(p, { col, w: 9, raw: false, wob: 1 }) }
function heart(x, y, r, col = C.mag) { mk([[x, y + r * .9], [x - r, y - r * .1], [x - r * .7, y - r * .75], [x, y - r * .3], [x + r * .7, y - r * .75], [x + r, y - r * .1], [x + 4, y + r * .9]], { col, w: 10 }) }
function qmark(x, y, size, col = C.mag, eyesOn = false) {
  withT(x, y, size / 100, Math.sin(T * 3) * .05, () => {
    const p = [[-30, -26], [-26, -46], [-6, -56], [18, -52], [30, -32], [22, -10], [2, 4], [0, 22]];
    mk(p, { col, w: 9, prog: 1 }); dot(0, 42, 7, col, { prog: 1 });
    if (eyesOn) for (const dx of [-12, 10]) { X.save(); X.fillStyle = C.white; X.beginPath(); X.arc(dx, -34, 8, 0, 7); X.fill(); X.restore(); kidO(dx, -34, 8, 8, { col: C.ink, w: 3, prog: 1, a0: 1 }); dot(dx + Math.sin(T * 5) * 2.4, -33, 3.4, C.ink, { prog: 1 }) }
  });
}
function scissors(x, y, s, open, rot = 0) {
  withT(x, y, s, rot, () => {
    PROG = 1; const a = .04 + open * .3;
    for (const sg of [1, -1]) withT(0, 0, 1, a * sg, () => {
      loop([[12, -12 * sg], [-205, -2 * sg], [-40, 14 * sg], [12, 12 * sg]], { col: C.ink, w: 9, prog: 1 });
      mk([[10, 4 * sg], [52, 26 * sg]], { col: C.ink, w: 14, prog: 1 });
      kidO(88, 34 * sg, 40, 29, { col: C.mag, w: 12, prog: 1 });
    });
    dot(0, 0, 11, C.ink, { prog: 1 });
  });
}
function sitePage(x, y, s, rot) {
  withT(x, y, s, rot, () => {
    PROG = 1; const I = C.ink, o = { col: I, w: 9, prog: 1 };
    box(-175, -135, 350, 270, o); mk([[-175, -92], [175, -90]], o);
    for (const [i, c] of [[0, C.mag], [1, I], [2, I]]) kidO(-150 + i * 22, -113, 7, 7, { col: c, w: 5, prog: 1 });
    box(-84, -124, 190, 22, { col: I, w: 5, prog: 1, poke: 5 });
    for (let i = 0; i < 5; i++) { const xx = 175 - 12 - (i + 1) * 54; if (i === 0) scrib(rect(xx, -82, 46, 20), { col: I, w: 7, gap: 8, prog: 1 }); box(xx, -82, 46, 20, { col: I, w: 4, prog: 1, poke: 4 }) }
    mk([[-175, -52], [175, -50]], { col: I, w: 5, prog: 1 }); mk([[-20, -52], [-18, 135]], { col: I, w: 5, prog: 1 });
    // the winged sculpture
    scrib(ell(-100, 20, 38, 20, 12), { col: I, w: 7, gap: 9, prog: 1 }); mk([[-70, 10], [-48, -20]], { col: I, w: 8, prog: 1 }); dot(-44, -26, 12, I, { prog: 1 });
    mk([[-120, 38], [-128, 82]], { col: I, w: 6, prog: 1 }); mk([[-84, 38], [-78, 82]], { col: I, w: 6, prog: 1 });
    loop([[-110, 8], [-160, -36], [-92, -6]], { col: I, w: 5, prog: 1 });
    kword('מדורות', 78, -8, 44, { col: I, prog: 1, w: 6 }); kword('2027', 78, 44, 40, { col: I, prog: 1, w: 6 });
    mk([[20, 86], [150, 84]], { col: I, w: 5, prog: 1 });
    scrib(rect(32, 102, 116, 20), { col: C.mag, w: 8, gap: 9, prog: 1 }); box(32, 102, 116, 20, { col: I, w: 4, prog: 1, poke: 4 });
  });
}
function sculpture(x, y, s, rot) { withT(x, y, s, rot, () => { const o = { col: C.ink, w: 11, prog: 1 }; box(-70, 80, 140, 60, o); scrib(ell(0, 30, 56, 46, 16), { col: C.mag, w: 10, gap: 14, prog: 1 }); kidO(0, 30, 60, 50, o); loop([[-40, -10], [40, -10], [0, -120]], o); dot(-14, 26, 8, C.ink, { prog: 1 }); dot(14, 26, 8, C.ink, { prog: 1 }); mk([[0, -120], [30, -160], [50, -150]], o) }) }
function dancer(x, y, s, rot) { const k = Math.sin(T * 8); withT(x, y, s, rot, () => { const o = { col: C.mag, w: 11, prog: 1 }; kidO(0, -110, 32, 34, o); dot(-10, -114, 5, C.ink, { prog: 1 }); dot(10, -114, 5, C.ink, { prog: 1 }); loop([[0, -76], [44, 40], [-44, 40]], o); scrib([[0, -64], [36, 34], [-36, 34]], { col: C.mag, w: 8, gap: 12, prog: 1 }); mk([[0, -60], [-80, -100 - k * 20]], o); mk([[0, -60], [80, -110 + k * 20]], o); mk([[-14, 40], [-40, 120]], o); mk([[14, 40], [60, 100 + k * 10]], o) }) }

// ---------- brand ----------
const IMG = {};
function loadImg(k, src) { return new Promise(res => { const im = new Image(); im.onload = () => { IMG[k] = im; res() }; im.src = src }) }
function rays(x, y, w, a = 1) { const im = IMG.mark; if (!im) return; const h = w * 73.82 / 124.31; X.save(); X.globalAlpha = a; X.translate(x, y); X.drawImage(im, -w / 2, -h / 2, w, h); X.restore() }

// ---------- the board: yellow, with faint ghosts of drawings that were wiped off, and one big line across ----------
let BOARD;
function makeBoard() {
  BOARD = document.createElement('canvas'); BOARD.width = W; BOARD.height = H; const keep = X; X = BOARD.getContext('2d');
  const r = mulberry(11);
  X.globalAlpha = .07; for (let i = 0; i < 9; i++) { const x0 = r() * W, y0 = 200 + r() * 1500, L = 120 + r() * 260, a = (r() - .5) * 1.2; mk([[x0, y0], [x0 + Math.cos(a) * L, y0 + Math.sin(a) * L]], { col: r() < .5 ? '#8a6a4a' : '#777', w: 26 + r() * 30, prog: 1, keep: true, a: .6 }) }
  X.globalAlpha = .13;
  withT(130, 1520, .8, .2, () => { kidO(0, 0, 40, 46, { col: C.mag, w: 10, prog: 1 }); loop([[0, 46], [70, 190], [-70, 190]], { col: C.mag, w: 10, prog: 1 }); mk([[-30, 190], [-34, 260]], { col: C.mag, w: 10, prog: 1 }); mk([[30, 190], [34, 260]], { col: C.mag, w: 10, prog: 1 }) });
  withT(960, 300, .9, -.2, () => heart(0, 0, 50));
  withT(930, 1640, .8, .1, () => star(0, 0, 60, C.mag));
  X.globalAlpha = .35; mk(ell(380, 2250, 1250, 1500, 60, -.15, Math.PI * 1.08, Math.PI * 1.62), { col: '#E98CBE', w: 7, prog: 1, keep: true });
  X = keep;
}
function paper(bg = BG) { X.fillStyle = bg; X.fillRect(0, 0, W, H) }

// ---------- babble letters flying out of the baby's mouth ----------
const BAB = ['ב', 'ג', 'ד', 'או', 'ו', 'ה', 'א', 'מ', 'בו', '!'];
function babble(mx, my, s = 1, dir = -Math.PI / 2, spread = 1.0, r0 = 0, sides = false) {
  for (const [a, b] of BABY) for (let t = a; t < b; t += .14) {
    const age = T - t; if (age < 0 || age > 1.4) continue; if (env(t) * 3.2 < .2) continue;
    const r = mulberry(Math.floor(t * 100)); const ang = (sides ? (r() < .5 ? -.5 : -Math.PI + .5) : dir) + (r() - .5) * spread, sp = 260 + r() * 160;
    const x = mx + Math.cos(ang) * (r0 + sp * age) * s, y = my + Math.sin(ang) * (r0 + sp * age) * s - 60 * age * age;
    X.save(); X.globalAlpha = clamp(1.4 - age); kword(BAB[Math.floor(r() * BAB.length)], x, y, (52 + r() * 28) * s * (.6 + easeOut(clamp(age * 4)) * .4), { col: r() < .55 ? C.mag : C.ink, rot: (r() - .5) * .8, prog: 1 }); X.restore();
  }
}

// ---------- scenes ----------
const SCENES = [
  [0, 1.95, sBaby], [1.95, 3.62, sSister], [3.62, 5.92, sMarina], [5.92, 7.12, sKislev], [7.12, 8.85, sTomb],
  [8.85, 10.75, sMap], [10.75, 11.9, sYesNo], [11.9, 13.35, sBabyTalk], [13.35, 15.2, sMash], [15.2, 17.5, sWhat], [17.5, 19.9, sCut],
  [19.9, 22.95, sFire], [22.95, DUR + 1, sEnd],
];
// the corner sun every child draws
function kidSun(x, y, r) { kidO(x, y, r, r * .95, { w: 11 }); for (let i = 0; i < 12; i++) { const a = Math.PI * 2 * i / 12 + .2, l = i % 2 ? 1.55 : 1.95; mk([[x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25], [x + Math.cos(a) * r * l, y + Math.sin(a) * r * l]], { w: 11, wob: 0 }) } dot(x - r * .32, y - r * .12, 6); dot(x + r * .32, y - r * .1, 6); mk(ell(x, y + r * .12, r * .36, r * .28, 10, 0, .35, Math.PI - .35), { w: 8 }) }
function sBaby() { at(0, .6); baby(560, 800, 1.45, { mouth: 0, wave: true }); at(.5, .5); kidSun(215, 470, 66); }
function sSister() {
  at(0, .5); baby(250, 1010, .78, { mouth: 0 });
  at(.1, .6); sister(780, 790, 1.08, { reach: 330, point: 1.3 });
  if (at(.7, .3)) { withT(460, 470, pop(.7 * .6), 0, () => { cloud(0, 0, 1.0, { clear: true }); qmark(0, 8, 130, C.mag) }) }
}
function sMarina() {
  at(0, .5); chair(270, 900, 1.05); table(560, 990, 1.0);
  at(.1, .7); marina(800, 790, 1.0);
  if (at(.5, .5)) label('מרינה', 800, 440, 800, 590, 88);
}
function sKislev() {
  at(0, .45); calendar(540, 600, .88);
  const lit = Math.floor(clamp((LT - .2) / .9) * 9);
  at(.2, .4); hanukkiah(540, 1070, .82, lit);
}
function sTomb() { at(0, .5); tomb(540, 950, 1.15); at(.6, .4); star(170, 430, 46); star(910, 400, 52); }
const MAPP = { m: [540, 400], c: [245, 940], t: [835, 940] };
function mapIcons(lt0, lines = 1, droopAll = 0) {
  const { m, c, t } = MAPP, pairs = [[m, c], [m, t], [c, t]];
  pairs.forEach(([a, b], i) => {
    const droop = Array.isArray(droopAll) ? droopAll[i] : droopAll;
    if (droop <= 0) { at(lt0 + .3 + i * .15, .35); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, ga = i < 2 ? 150 : 135; mk([[a[0] + ux * ga, a[1] + uy * ga], [b[0] - ux * 135, b[1] - uy * 135]], { w: 9 }) }
    else { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.hypot(mx - a[0], my - a[1]), e = easeOut(clamp(droop));
      for (const [p0, q] of [[a, [mx, my]], [b, [mx, my]]]) { const u0 = Math.atan2(q[1] - p0[1], q[0] - p0[0]), gp = p0 === a && i < 2 ? 150 : 135, p = [p0[0] + Math.cos(u0) * gp, p0[1] + Math.sin(u0) * gp]; const ang0 = Math.atan2(q[1] - p[1], q[0] - p[0]); let d = Math.PI / 2 - ang0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const ang = ang0 + d * e, L2 = (L - gp) * (1 - .25 * e); mk([p, [p[0] + Math.cos(ang) * L2, p[1] + Math.sin(ang) * L2]], { w: 9, prog: 1 }) } }
  });
  const fl = ph => Math.sin(T * 2.4 + ph) * 7;
  at(lt0, .5); withT(m[0], m[1] + fl(0), 1, 0, () => marina(0, 0, .42));
  at(lt0 + .1, .5); withT(0, fl(2.1), 1, 0, () => { calendar(c[0], c[1], .42); hanukkiah(c[0], c[1] + 150, .3, 9) });
  at(lt0 + .2, .5); withT(0, fl(4.2), 1, 0, () => tomb(t[0], t[1] + 20, .4, false));
}
function sMap() {
  mapIcons(0);
  if (LT > .55) qmark(540, 765, 220 * pop(.55), C.mag, true);
  if (T > 9.4) { PROG = 1; baby(540, 1090, .48 * pop(9.4 - 8.85), { confused: true }); babble(600, 1095, .65, -.1, .5) }
}
function sYesNo() {
  const tk = 10.85 - 10.75, tl = 11.15 - 10.75;
  if (LT > tk) withT(770, 850, pop(tk), Math.sin(T * 5) * .06, () => { PROG = 1; mk([[0, 100], [0, 380]], { col: C.ink, w: 14 }); box(-170, -120, 340, 240, { col: C.ink, w: 13 }); kword('כן', 40, 0, 100, { col: C.ink, prog: 1 }); mk([[-140, 0], [-110, 40], [-50, -50]], { col: C.mag, w: 16, prog: 1 }) });
  if (LT > tl) withT(310, 880, pop(tl), Math.sin(T * 5 + 1) * .06, () => { PROG = 1; mk([[0, 100], [0, 360]], { col: C.ink, w: 14 }); scrib(rect(-164, -114, 328, 228), { col: C.mag, w: 12, gap: 22, prog: 1 }); box(-170, -120, 340, 240, { col: C.ink, w: 13 }); kword('לא', 40, 0, 100, { col: C.ink, prog: 1 }); mk([[-135, -40], [-65, 40]], { col: C.ink, w: 16, prog: 1 }); mk([[-65, -40], [-135, 40]], { col: C.ink, w: 16, prog: 1 }) });
  if (LT > .25) kword('או', 540, 640, 90, { col: C.ink, rot: .1, prog: clamp((LT - .25) / .25) });
}
function sBabyTalk() { at(0, .4); baby(540, 870, 1.15, { confused: true }); babble(540, 900, .95, 0, .8, 155, true) }
function sMash() {
  withT(565, 700, pop(0, .3), 0, () => { PROG = 1; cloud(0, 0, 1.9, { w: 7 }) });
  withT(565, 760, .5, 0, () => {
    PROG = 1;
    if (LT > .05) withT(0, 120, pop(.05), 0, () => tomb(0, 0, 1, false));
    if (LT > .3) withT(0, -350, pop(.3), 0, () => marina(0, 0, .5));
    if (LT > .55) withT(0, -491, pop(.55), Math.sin(T * 6) * .08, () => hanukkiah(0, 0, .35, 9));
  });
  for (let i = 0; i < 3; i++) withT(255 + i * 55, 1010 - i * 45, pop(.1 + i * .08), 0, () => kidO(0, 0, 14 + i * 6, 12 + i * 5, { col: C.ink, w: 8, prog: 1 }));
  PROG = 1; baby(185, 1115, .48, { confused: true }); babble(245, 1122, .55, -.4, .6);
}
function sWhat() { qmark(490, 680, 600 * pop(0, .4), C.mag, true); if (LT > .6) { PROG = 1; baby(810, 1085, .55 * pop(.5), { confused: true }); babble(870, 1092, .6, -.6, .6) } }
const CUTS = [17.72, 17.98, 18.24];
function sCut() {
  const { m, c, t } = MAPP, pairs = [[m, c], [m, t], [c, t]];
  const dro = CUTS.map(ct => T > ct ? (T - ct) / .45 : 0);
  mapIcons(-1, 1, dro);
  const qd = dro[2];
  if (qd <= 0) qmark(540, 765, 220, C.mag, true); else if (qd < 2.5) withT(540, 765 + 900 * Math.pow(qd / 2.5, 2), 1, qd, () => qmark(0, 0, 220, C.mag, true));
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
  if (T > 18.5) for (let i = 0; i < 3; i++) if (T > 18.5 + i * .15) dot(480 + i * 60, 1150, 14, C.ink, { prog: 1 });
}
function sFire() {
  const w = [20.32, 20.72, 21.22, 21.84].map(t => t - 19.9);
  if (LT > .05) { const k = pop(.05, .5); rays(540, 430, 480 * k, 1) }
  at(0, .4); withT(540, 1110, 1, 0, () => { loop([[-220, 60], [200, -30], [215, 10], [-205, 100]], { col: C.ink, w: 13 }); loop([[220, 60], [-200, -30], [-215, 10], [205, 100]], { col: C.ink, w: 13 }) });
  const g = pop(0, .5); if (g > 0) withT(540, 1070, g, 0, () => {
    PROG = 1; const k = 1 + Math.sin(T * 11) * .06;
    const outer = [[0, -340 * k], [40, -230], [70, -180], [110, -250 * k], [130, -150], [165, -60], [150, 20], [80, 58], [0, 66], [-80, 58], [-150, 20], [-165, -70], [-130, -190 * k], [-100, -110], [-60, -170], [-40, -260 * k], [-20, -220]];
    scrib(outer, { col: C.mag, w: 14, gap: 22, ang: .2 + Math.sin(T * 5) * .05, prog: 1 }); loop(outer, { col: C.mag, w: 14, prog: 1 });
    mk([[-10, -170 * k], [40, -80], [60, 0], [0, 40], [-60, 0], [-50, -70], [-20, -110], [-10, -170 * k]], { w: 11, prog: 1 });
  });
  for (let i = 0; i < 14; i++) { const r = mulberry(i * 13 + 1); const st = r() * 3; const age = (LT - st) % 1.6; if (LT < st) continue; dot(540 + (r() - .5) * 220 + Math.sin(age * 6 + i) * 16, 820 - age * 200, 7 * (1 - age / 1.6) + 3, r() < .5 ? C.ink : C.mag, { prog: 1 }) }
  if (LT > w[1]) { const k = clamp((LT - w[1]) / .45); sitePage(lerp(-300, 230, easeOut(k)), 700, .8, lerp(-.8, -.06, easeOut(k))) }
  if (LT > w[2]) { const k = clamp((LT - w[2]) / .45); sculpture(lerp(1300, 870, easeOut(k)), 790, .85, lerp(.8, .06, easeOut(k))) }
}
function sEnd() {
  X.save(); const k = clamp((T - 22.45) / .5);
  if (k < 1 && T >= 22.45) { X.beginPath(); X.rect(0, 0, W, H); X.clip(); X.strokeStyle = C.yel; X.lineWidth = 210; X.lineCap = 'round'; X.beginPath(); const rows = 11, n = Math.floor(k * rows * 2); for (let i = 0; i <= n; i++) { const row = Math.floor(i / 2), y = -60 + row * 205, x = (i % 2 === row % 2) ? -80 : W + 80; i ? X.lineTo(x, y) : X.moveTo(x, y) } X.stroke(); X.restore(); return }
  X.restore(); if (T < 22.95) return;
  paper(C.yel);
  const lt = T - 22.95; LT = lt;
  if (IMG.logo) { const lw = 760, lh = lw * 73.82 / 367.33, kk = pop(0, .45); X.save(); X.translate(540, 330); X.scale(kk, kk); X.drawImage(IMG.logo, -lw / 2, -lh / 2, lw, lh); X.restore() }
  withT(540, 700, pop(.15), -.02, () => ktxt('הַקּוֹל הַקּוֹרֵא', 0, 0, 150, C.ink));
  withT(540, 930, pop(.35), .02, () => ktxt('פָּתוּחַ!', 0, 0, 250, C.ink));
  if (lt > .55) mk(ell(530, 940, 380, 150, 40, -.05, -.3, Math.PI * 2 + .2), { col: C.mag, w: 14, prog: clamp((lt - .55) / .6) });
  withT(540, 1180, pop(.9), -.025, () => { X.fillStyle = C.cream; X.fillRect(-300, -70, 600, 140); box(-300, -70, 600, 140, { col: C.ink, w: 9, prog: 1 }); ktxt('פַּנּוּ דֶּרֶךְ...', 0, 4, 92, C.ink) });
  withT(540, 1345, pop(1.2), 0, () => ktxt('הגשות ופרטים בלינק בביו', 0, 0, 60, C.ink, 0, { weight: 700 }));
  withT(540, 1425, pop(1.35), 0, () => ktxt('@medorott', 0, 0, 56, C.ink, 0, { weight: 700 }));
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
  const size = c.baby ? 64 : 72, font = `900 ${size}px ${FR}`, maxW = 860;
  X.save(); X.font = font; X.direction = 'rtl';
  const words = c.w.map(([s, t]) => ({ s, t, w: X.measureText(s).width }));
  const label = null; X.font = `700 ${size * .8}px ${FR}`; const lw = label ? X.measureText(label).width + 22 : 0; X.font = font;
  const sp = size * .28, lines = [[]]; let cur = lw;
  for (const w of words) { if (cur + w.w > maxW && lines[lines.length - 1].length) { lines.push([]); cur = 0 } lines[lines.length - 1].push(w); cur += w.w + sp }
  const lh = size * 1.32, k = pop(c.t0 - (LT = T, 0), .25); LT = T;
  const baseY = 1455 - (lines.length - 1) * lh / 2;
  const kk = easeOutBack(clamp((T - c.t0) / .22));
  X.translate(540, baseY); X.scale(.92 + .08 * kk, .92 + .08 * kk); X.rotate(c.baby ? .015 : -.01);
  lines.forEach((ln_, li) => {
    const tw = ln_.reduce((a, w) => a + w.w, 0) + sp * (ln_.length - 1) + (li === 0 ? lw : 0);
    const y = li * lh, pad = 34;
    { const r = mulberry(hsh(li, c.t0)), pad = 30, x0 = -tw / 2 - pad, x1 = tw / 2 + pad, y0 = y - lh * .52, y1 = y + lh * .44;
      X.save(); X.shadowBlur = 0; X.fillStyle = '#FBEF86'; X.beginPath();
      X.moveTo(x0, y0 + r() * 5); for (let xx = x0; xx <= x1; xx += 40) X.lineTo(xx, y0 + (r() - .5) * 5); X.lineTo(x1 + r() * 6, y0); X.lineTo(x1 - r() * 6, y1);
      for (let xx = x1; xx >= x0; xx -= 40) X.lineTo(xx, y1 + (r() - .5) * 5); X.closePath(); X.fill(); X.restore() }
    let x = tw / 2;
    if (li === 0 && label) { X.font = `700 ${size * .8}px ${FR}`; X.fillStyle = C.mag; X.textAlign = 'right'; X.textBaseline = 'middle'; X.fillText(label, x, y + 2); x -= lw; X.font = font }
    for (const w of ln_) {
      const on = T >= w.t - .04, k2 = clamp((T - w.t + .04) / .12);
      X.fillStyle = c.baby ? PK : C.ink; X.globalAlpha = on ? 1 : .22; X.textAlign = 'right'; X.textBaseline = 'middle';
      X.save(); X.translate(x, y - (on ? (1 - k2) * 10 : 0)); X.fillText(w.s, 0, 0); X.restore();
      X.globalAlpha = 1; x -= w.w + sp;
    }
  });
  X.restore();
}
function topTag() { if (T > 22.5 || !IMG.logo) return; const lw = 330, lh = lw * 73.82 / 367.33; X.save(); X.globalAlpha = .92; X.drawImage(IMG.logo, 540 - lw / 2, 205 - lh / 2, lw, lh); X.restore() }

// ---------- frame ----------
function drawFrame(t) {
  T = t; PROG = 1; GID = 0; GIDX = 0;
  const si = SCENES.findIndex(([a, b]) => t >= a && t < b), [a, , fn] = SCENES[si];
  LT = t - a;
  if (fn !== sEnd) {
    paper();
    const r = mulberry(si * 101 + 7), k = easeOutBack(clamp(LT / .22)), rot = (r() - .5) * .035;
    const push = .05 * LT / (SCENES[si][1] - SCENES[si][0]);
    let punch = 0; for (const c of CAPS) for (const [, wt] of c.w) { const d = T - wt; if (d >= 0 && d < .22) punch = Math.max(punch, .03 * (1 - d / .22)) }
    const sc = (.9 + .1 * k) * (1 + push + punch);
    X.save(); X.translate(540, 900); X.rotate(rot); X.scale(sc, sc); X.translate(-540, -900);
    fn(); X.restore();
    topTag(); captions();
    if (t >= 22.45) sEnd();
  } else fn();
}
function render(t) {
  // a dry pass counts each group's strokes, so the real pass can hand every stroke its turn
  X = DUMMY; DRY = true; GNc = {}; drawFrame(t);
  X = MAIN; DRY = false; GN = GNc; drawFrame(t);
}
window.ready = (async () => {
  await document.fonts.load(`900 80px ${FR}`, 'אבג'); await document.fonts.load(`700 80px ${FR}`, 'אבג');
  await Promise.all([loadImg('mark', 'logo-mark.svg'), loadImg('logo', 'logo.svg')]);
  return true;
})();
window.render = render;
window.renderCover = function () {
  T = 10.3; LT = 5; GID = 0; GN = {}; PROG = 1; X = MAIN; paper();
  mapIcons(-5); PROG = 1; qmark(540, 790, 260, C.mag, true);
  withT(540, 1290, 1, -.02, () => { X.fillStyle = C.cream; X.fillRect(-330, -95, 660, 190); box(-330, -95, 660, 190, { col: C.ink, w: 10, prog: 1 }); ktxt('מה הקשר?', 0, 6, 130, C.ink) });
  withT(540, 1490, 1, .015, () => ktxt('הַקּוֹל הַקּוֹרֵא פָּתוּחַ', 0, 0, 72, C.mag));
  baby(180, 1180, .5, { mouth: 0, wave: true });
  const lw = 330, lh = lw * 73.82 / 367.33; X.drawImage(IMG.logo, 540 - lw / 2, 300 - lh / 2, lw, lh);
};
