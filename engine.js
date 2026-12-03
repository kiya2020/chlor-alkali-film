'use strict';
/* ---------------------------------------------------------------
   engine.js — orthographic isometric renderer on canvas 2D.
   Every object is queued with one depth and painted whole, so no
   object can ever sort against itself. Box faces are sorted inside
   the box, which is exact for a convex solid.
   --------------------------------------------------------------- */

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const W = cv.width, H = cv.height;

/* ---------- math ---------- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const at = (t, a, b) => smooth((t - a) / (b - a));
const prog = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/* ---------- colour ---------- */
const _cc = {};
function C(hex) {
  let v = _cc[hex];
  if (v) return v;
  let h = hex.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  _cc[hex] = v;
  return v;
}
function sh(c, k) {
  const r = clamp(c[0] * k, 0, 255) | 0;
  const g = clamp(c[1] * k, 0, 255) | 0;
  const b = clamp(c[2] * k, 0, 255) | 0;
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

/* ---------- view ---------- */
let S = 6.5;              /* base pixels per metre */
let CAMX = 4, CAMZ = -4;    /* the world point the view is centred on */
let ZOOM = 1;
const IX = 0.8660254, IY = 0.5;

function PX(x, z) { return W / 2 + ((x - z) - (CAMX - CAMZ)) * IX * S * ZOOM; }
function PY(x, y, z) { return H / 2 + 22 + ((x + z) - (CAMX + CAMZ)) * IY * S * ZOOM - y * S * ZOOM; }
function depth(x, y, z) { return (x + z) + 0.55 * y; }

/* ---------- queue ---------- */
let Q = [];
function beginScene() { Q = []; }
function add(d, fn) { Q.push({ d: d, f: fn }); }
function drawScene() {
  Q.sort((a, b) => a.d - b.d);
  for (let i = 0; i < Q.length; i++) Q[i].f();
  Q = [];
}

/* ---------- painting ---------- */
ctx.lineJoin = 'round';

function face(pts, col, k, alpha) {
  if (alpha !== undefined && alpha <= 0.012) return;
  const fill = sh(col, k);
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.strokeStyle = fill;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const X = PX(p[0], p[2]), Y = PY(p[0], p[1], p[2]);
    if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (alpha !== undefined) ctx.globalAlpha = 1;
}

/* flat ground quad, painted straight into the ground pass */
function flat(x0, z0, x1, z1, y, col, k, alpha) {
  face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], col, k === undefined ? 1 : k, alpha);
}

/* ---------- solids ---------- */
function box(x, y, z, w, h, d, col, alpha) {
  if (w <= 0.003 || h <= 0.003 || d <= 0.003) return;
  const x1 = x + w, y1 = y + h, z1 = z + d;
  add(depth(x + w / 2, y + h / 2, z + d / 2), () => {
    /* back faces are culled by the view: only +z, +x and top show */
    face([[x, y1, z], [x1, y1, z], [x1, y1, z1], [x, y1, z1]], col, 1.00, alpha);
    face([[x1, y, z], [x1, y1, z], [x1, y1, z1], [x1, y, z1]], col, 0.74, alpha);
    face([[x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1]], col, 0.55, alpha);
  });
}
function boxC(cx, y, cz, w, h, d, col, alpha) {
  box(cx - w / 2, y, cz - d / 2, w, h, d, col, alpha);
}

/* box rotated about y */
function boxR(cx, y, cz, w, h, d, yaw, col, alpha) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const hw = w / 2, hd = d / 2;
  const L = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  const base = [], top = [];
  for (let i = 0; i < 4; i++) {
    const wx = cx + L[i][0] * c - L[i][1] * s;
    const wz = cz + L[i][0] * s + L[i][1] * c;
    base.push([wx, y, wz]);
    top.push([wx, y + h, wz]);
  }
  const fs = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    fs.push([base[i], base[j], top[j], top[i]]);
  }
  fs.push([top[0], top[1], top[2], top[3]]);
  const parts = [];
  for (let i = 0; i < fs.length; i++) {
    const f = fs[i];
    let mx = 0, my = 0, mz = 0;
    for (let k = 0; k < 4; k++) { mx += f[k][0]; my += f[k][1]; mz += f[k][2]; }
    mx /= 4; my /= 4; mz /= 4;
    let ex = 0, ey = 0, ez = 0;
    for (let k = 0; k < 4; k++) {
      const a = f[k], b = f[(k + 1) % 4];
      ex += (a[1] - b[1]) * (a[2] + b[2]);
      ey += (a[2] - b[2]) * (a[0] + b[0]);
      ez += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const nl = Math.hypot(ex, ey, ez) || 1;
    const facing = (ex / nl + ey / nl + ez / nl) / 1.732;
    if (facing <= 0.02) continue;
    parts.push({ k: (mx + mz) + 0.55 * my, f: f, l: 0.55 + 0.52 * facing });
  }
  parts.sort((a, b) => a.k - b.k);
  if (!parts.length) parts.push({ f: fs[4], l: 1 });
  add(depth(cx, y + h / 2, cz), () => {
    for (let i = 0; i < parts.length; i++) face(parts[i].f, col, parts[i].l, alpha);
  });
}

/* vertical cylinder / tank shell */
function cylV(cx, y, cz, r, h, col, seg, opt) {
  if (h <= 0.03) return;
  opt = opt || {};
  seg = seg || 14;
  const rT = opt.rTop === undefined ? r : opt.rTop;
  const y1 = y + h;
  const alpha = opt.alpha;
  add(depth(cx, y + h / 2, cz), () => {
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2;
      const m = (t0 + t1) / 2;
      const dot = (Math.cos(m) + Math.sin(m)) / 1.4142;
      if (dot <= -0.02) continue;
      const c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      face([
        [cx + r * c0, y, cz + r * s0],
        [cx + r * c1, y, cz + r * s1],
        [cx + rT * c1, y1, cz + rT * s1],
        [cx + rT * c0, y1, cz + rT * s0]
      ], col, 0.54 + 0.50 * dot, alpha);
    }
    if (!opt.noCap) {
      const pts = [], inner = [];
      for (let i = 0; i < seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        pts.push([cx + rT * Math.cos(a), y1, cz + rT * Math.sin(a)]);
        if (i % 2 === 0) inner.push([cx + rT * 0.66 * Math.cos(a), y1 + 0.02, cz + rT * 0.66 * Math.sin(a)]);
      }
      face(pts, col, 1.08, alpha);
      if (rT > 1.2) face(inner, col, 0.90, alpha);
    }
    if (opt.bands) {
      for (let b = 0; b < 2; b++) {
        const by = y + h * (0.32 + b * 0.40);
        const pts = [];
        for (let i = 0; i <= 12; i++) {
          const a = -Math.PI * 0.20 + (i / 12) * Math.PI * 1.40;
          pts.push([cx + (r + 0.05) * Math.cos(a), by, cz + (r + 0.05) * Math.sin(a)]);
        }
        ctx.globalAlpha = 0.5 * (alpha === undefined ? 1 : alpha);
        ctx.strokeStyle = sh(col, 0.66);
        ctx.lineWidth = Math.max(1.2, S * ZOOM * 0.13);
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const X = PX(pts[i][0], pts[i][2]), Y = PY(pts[i][0], pts[i][1], pts[i][2]);
          if (i === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  });
}

/* horizontal cylinder lying along x */
function cylX(cx, cy, cz, r, len, col, seg) {
  seg = seg || 12;
  const x0 = cx - len / 2, x1 = cx + len / 2;
  add(depth(cx, cy, cz), () => {
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2;
      const m = (t0 + t1) / 2;
      const dot = (Math.cos(m) + Math.sin(m)) / 1.4142;
      if (dot <= -0.02) continue;
      const y0 = cy + r * Math.cos(t0), z0 = cz + r * Math.sin(t0);
      const y2 = cy + r * Math.cos(t1), z2 = cz + r * Math.sin(t1);
      face([[x0, y0, z0], [x1, y0, z0], [x1, y2, z2], [x0, y2, z2]], col, 0.54 + 0.50 * dot);
    }
    const pts = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pts.push([x1, cy + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
    face(pts, col, 1.04);
  });
}

/* raised circle of concrete — tank rings, mats */
function ringFlat(cx, cz, y, r0, r1, col, seg, alpha) {
  seg = seg || 20;
  add(depth(cx, y, cz), () => {
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      face([
        [cx + r0 * Math.cos(a0), y, cz + r0 * Math.sin(a0)],
        [cx + r1 * Math.cos(a0), y, cz + r1 * Math.sin(a0)],
        [cx + r1 * Math.cos(a1), y, cz + r1 * Math.sin(a1)],
        [cx + r0 * Math.cos(a1), y, cz + r0 * Math.sin(a1)]
      ], col, 1.0, alpha);
    }
  });
}

/* spoil heap */
function cone3(cx, cz, r, h, col, seg) {
  seg = seg || 10;
  add(depth(cx, h * 0.15, cz), () => {
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2;
      const m = (t0 + t1) / 2;
      const dot = (Math.cos(m) + Math.sin(m)) / 1.4142;
      if (dot <= -0.02) continue;
      face([
        [cx + r * Math.cos(t0), 0, cz + r * Math.sin(t0)],
        [cx + r * Math.cos(t1), 0, cz + r * Math.sin(t1)],
        [cx, h, cz]
      ], col, 0.56 + 0.46 * dot);
    }
  });
}

/* ---------- bars ---------- */
function line3(ax, ay, az, bx, by, bz, wpx, col, k, alpha) {
  add(depth((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), () => {
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.strokeStyle = sh(col, k === undefined ? 1 : k);
    ctx.lineWidth = Math.max(1, wpx);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(PX(ax, az), PY(ax, ay, az));
    ctx.lineTo(PX(bx, bz), PY(bx, by, bz));
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
}
/* a steel member: dark body with a lit top flange */
function member(ax, ay, az, bx, by, bz, wm, col) {
  line3(ax, ay, az, bx, by, bz, Math.max(1.4, wm * S * ZOOM), col, 0.80);
  line3(ax, ay + wm * 0.45, az, bx, by + wm * 0.45, bz, Math.max(1, wm * 0.42 * S * ZOOM), col, 1.22);
}
/* a pipe: body plus a specular line */
function pipe3(ax, ay, az, bx, by, bz, r, col) {
  line3(ax, ay, az, bx, by, bz, Math.max(1.8, r * 2 * S * ZOOM), col, 0.84);
  line3(ax, ay + r * 0.6, az, bx, by + r * 0.6, bz, Math.max(1, r * 0.75 * S * ZOOM), col, 1.34);
}
