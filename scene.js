'use strict';
/* ---------------------------------------------------------------
   scene.js — palette, layout, ground, civil works, foundations
   --------------------------------------------------------------- */

const CO = {
  soil: C('#7d6a4d'), soil2: C('#6f5d43'), soil3: C('#877052'),
  gravel: C('#a09686'), gravel2: C('#918876'), gravel3: C('#968d7c'),
  road: C('#8a8580'), roadEdge: C('#a29c92'), mark: C('#e0dac9'),
  pad: C('#b8b0a2'),
  slab: C('#c6c0b4'), concrete: C('#d2ccbf'), concreteDk: C('#aca69a'),
  form: C('#b08a52'), formDk: C('#95713e'),
  rebar: C('#8d512e'), rebarRust: C('#a35f34'), pile: C('#b9b3a6'),
  steel: C('#a9b3be'), steelDk: C('#7e8894'), steelBlue: C('#5f7488'),
  rope: C('#31383f'),
  roof: C('#8f9ca8'), roofDk: C('#727f8b'),
  walk: C('#9ba4ad'), handrail: C('#d8c22a'),
  tank: C('#e6ebf0'), tankSh: C('#bcc4cc'), gold: C('#d3ad4a'),
  vessel: C('#dde3e9'), vesselDk: C('#b4bdc6'),
  pipe: C('#cfd4da'), pipeY: C('#d9a92b'), pipeG: C('#4e8055'), pipeB: C('#4b7095'),
  yellow: C('#f2b705'), yellowDk: C('#c4910a'), orange: C('#e8811a'),
  glass: C('#8dbdd8'), glassDk: C('#5e87a1'),
  dirt: C('#6b5738'), flame: C('#ffb347'),
  red: C('#b23c2e'), white: C('#e9edf1'), black: C('#33383d'),
  container: C('#3f6b8a'), fence: C('#93a0ab'), sky: C('#0b1620')
};

/* site layout, metres, y up, grade at y = 0 */
const LAY = {
  hall: { x0: -5, x1: 13, z0: -15, z1: 2 },
  brine: { x0: -26, x1: -9, z0: -16, z1: -2 },
  chem: { x0: 16, x1: 30, z0: -14, z1: 0 },
  yard: { x0: -26, x1: -12, z0: 6, z1: 18 }
};

/* ground pass: flat quads, painted at once in call order.
   The outer quad is far bigger than the frame so the view never
   looks off the edge of the ground. */
function drawGround() {
  const GROUND = [
    [-400, -400, 400, 400, CO.soil2],
    [-400, -400, 400, 400, CO.soil],
    [-46, -30, 50, 36, CO.gravel],
    [-46, -30, -38, 36, CO.gravel3],
    [42, -30, 50, 36, CO.gravel3],
    [-46, -30, 50, -24, CO.gravel3],
    [-46, 30, 50, 36, CO.gravel3]
  ];
  for (let i = 0; i < GROUND.length; i++) {
    const g = GROUND[i];
    flat(g[0], g[1], g[2], g[3], 0, g[4], 1);
  }
  /* construction pad */
  flat(-44, -28, 48, 34, 0.02, CO.pad, 1);
  /* perimeter road */
  flat(-40, 25.0, 43, 31.5, 0.03, CO.road, 1);
  flat(-40, 25.0, 43, 25.4, 0.04, CO.roadEdge, 1);
  for (let x = -38; x < 43; x += 4.4) flat(x, 28.1, x + 2.4, 28.5, 0.05, CO.mark, 1);
  /* site lanes */
  flat(-36, 2.6, 40, 4.8, 0.03, CO.road, 1);
  flat(-8.4, -26, -6.0, 25, 0.03, CO.road, 1);
  flat(13.2, -26, 14.2, 25, 0.03, CO.road, 1);
  /* laydown pads */
  flat(-36, -26, -28, 25, 0.02, CO.gravel2, 1);
  flat(31.5, -26, 40, 3, 0.02, CO.gravel2, 1);
  /* service trenches dug across the pad */
  flat(-24, 6.4, -12, 7.4, 0.02, CO.dirt, 1);
  flat(2, -4.4, 12, -3.4, 0.02, CO.dirt, 1);
}

/* ---------------------------------------------------------------
   Civil plant
   --------------------------------------------------------------- */
function excavator(x, z, yaw, phase, sc) {
  sc = sc || 1;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const P = (lx, lz) => [x + (lx * c - lz * s) * sc, z + (lx * s + lz * c) * sc];
  /* tracks */
  const t1 = P(-2.0, -1.3), t2 = P(2.0, -1.3), t3 = P(-2.0, 1.3), t4 = P(2.0, 1.3);
  line3(t1[0], 0.5, t1[1], t2[0], 0.5, t2[1], 0.95 * sc * S * 0.1, CO.black, 1);
  line3(t3[0], 0.5, t3[1], t4[0], 0.5, t4[1], 0.95 * sc * S * 0.1, CO.black, 1);
  /* body */
  boxC(x, 1.2 * sc, z, 3.4 * sc, 1.3 * sc, 2.6 * sc, CO.yellow);
  /* cab */
  const cb = P(-1.1, 0.3);
  boxR(cb[0], 2.5 * sc, cb[1], 1.5 * sc, 1.2 * sc, 1.5 * sc, yaw, CO.yellowDk);
  /* dipper arm swinging */
  const sw = Math.sin(phase) * 0.55;
  const j0 = P(0.5, 0), j1 = P(3.6, 0), j2 = P(5.6, 0);
  member(j0[0], 1.9 * sc, j0[1], j1[0], (3.2 + sw) * sc, j1[1], 0.16, CO.yellow);
  member(j1[0], (3.2 + sw) * sc, j1[1], j2[0], (1.4 + sw * 1.6) * sc, j2[1], 0.14, CO.yellowDk);
  boxC(j2[0], (1.4 + sw * 1.6) * sc - 0.45 * sc, j2[1], 0.9 * sc, 0.9 * sc, 1.2 * sc, CO.black);
}

function pileRig(x, z, t) {
  boxC(x, 0.6, z, 4.6, 1.2, 2.6, CO.black);
  boxC(x, 1.8, z, 4.0, 1.2, 2.2, CO.orange);
  boxC(x - 1.4, 3.2, z, 1.2, 1.2, 1.6, CO.glassDk);
  const mx = x - 0.5;
  const h = 16 + Math.sin(t * 0.5) * 0.6;
  member(mx, 2.4, z - 0.7, mx, h, z - 0.7, 0.2, CO.yellow);
  member(mx, 2.4, z + 0.7, mx, h, z + 0.7, 0.2, CO.yellow);
  for (let y = 4; y < h; y += 2.4) line3(mx, y, z - 0.7, mx, y + 2.4, z + 0.7, 0.9, CO.yellowDk, 0.9);
  /* rotary head and kelly */
  boxC(mx, 5.4 + Math.sin(t * 1.4) * 1.1, z, 1.0, 1.1, 1.1, CO.steelDk);
  boxC(x + 2.6, 0, z, 2.2, 0.9, 2.0, CO.dirt);
}

function roller(x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  boxR(x, 0.85, z, 2.6, 1.0, 1.8, yaw, CO.yellow);
  boxR(x - 1.1 * c, 2.0, z - 1.1 * s, 1.2, 0.9, 1.5, yaw, CO.glassDk);
  cylX(x + 1.5 * c, 0.62, z + 1.5 * s, 0.62, 1.3, CO.steelDk, 8);
  cylX(x - 1.5 * c, 0.5, z - 1.5 * s, 0.5, 1.3, CO.black, 8);
}

function dumpTruck(x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  boxR(x, 0.95, z, 5.4, 0.7, 2.3, yaw, CO.yellowDk);
  boxR(x + 1.9 * c, 1.85, z + 1.9 * s, 1.6, 1.3, 2.2, yaw, CO.yellow);
  boxR(x - 1.0 * c, 1.7, z - 1.0 * s, 3.1, 1.2, 2.2, yaw, CO.dirt);
  boxR(x - 1.0 * c, 2.9, z - 1.0 * s, 3.2, 0.16, 2.3, yaw, CO.steelDk);
}

function siteCabin(x, z, w, d, yaw) {
  boxR(x, 0, z, w, 2.5, d, yaw, CO.white);
  boxR(x, 2.5, z, w + 0.3, 0.2, d + 0.3, yaw, CO.roofDk);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  boxR(x + (w * 0.28) * c, 1.2, z + (w * 0.28) * s, 0.9, 0.8, d + 0.05, yaw, CO.glass);
}

function materialStack(x, z, col, h, yaw) {
  boxR(x, 0, z, 5.6, h, 1.7, yaw, col);
  boxR(x, h, z, 5.7, 0.1, 1.8, yaw, CO.steelDk);
}

/* ---------------------------------------------------------------
   Site works — the civil contractor's opening
   --------------------------------------------------------------- */
function drawSiteWorks(t) {
  const gone = at(t, 8.6, 10.8);
  if (gone < 0.99) {
    const drive = easeOut(gone) * 20;
    excavator(-20 - drive, -9, 0.42, t * 1.7, 1);
    pileRig(-25 - drive, -1, t);
    roller(-14 - drive * 1.2, 8, 0.35);
  }
  dumpTruck(-34 + ((t * 3.4) % 76), 27.0, 0);

  /* spoil heaps */
  cone3(-30, -12, 2.8, 1.8, CO.dirt);
  cone3(-29, 16, 2.2, 1.2, CO.dirt);

  /* the site cabins and stores stay for the whole job */
  siteCabin(-31, 11.5, 5.4, 2.6, 0);
  siteCabin(-31, 15.0, 5.0, 2.4, 0);
  /* rebar bundles and formwork laid out for the pours */
  const mat = at(t, 0.6, 2.0);
  if (mat > 0.4) {
    for (let i = 0; i < 4; i++) {
      boxR(-31 + i * 0.62, 0.16, -2, 1.5, 0.32, 3.4, 0, CO.rebarRust);
      boxR(-31 + i * 0.62, 0.5, -2, 1.5, 0.32, 3.4, 0, CO.rebar);
    }
    for (let i = 0; i < 3; i++) materialStack(23 + i * 1.0, 17.5, CO.form, 0.65, 0);
  }

  /* perimeter fence */
  for (let x = -34; x < 36; x += 3.2) {
    boxC(x, 0, 23.6, 0.14, 2.3, 0.14, CO.fence);
    if (Math.abs(x + 1) < 1.9) continue;
    line3(x, 2.2, 23.6, x + 3.2, 2.2, 23.6, Math.max(1, S * 0.16), CO.fence, 1.1);
    line3(x, 0.4, 23.6, x + 3.2, 0.4, 23.6, Math.max(1, S * 0.14), CO.fence, 1.0);
  }
}

/* ---------------------------------------------------------------
   Foundations: piles, caps, formwork, pours, slab
   --------------------------------------------------------------- */
const HALL_COL = [];
for (const x of [-5, 4, 13]) for (const z of [-15, -6.5, 2]) HALL_COL.push([x, z]);
const CHEM_COL = [];
for (const x of [16, 23, 30]) for (const z of [-14, -7, 0]) CHEM_COL.push([x, z]);
const BRINE_COL = [];
for (const x of [-26, -17.5, -9]) for (const z of [-16, -9, -2]) BRINE_COL.push([x, z]);

function pileCap(t, cx, cz, w, d, top, tIn, tPour) {
  if (t < tIn - 0.2) return;
  const form = at(t, tIn, tIn + 1.4);
  const pour = at(t, tPour, tPour + 2.2);

  if (pour < 0.05) {
    for (const o of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      boxC(cx + o[0] * w * 0.23, 0, cz + o[1] * d * 0.23, 0.55, 0.55, 0.55, CO.pile);
    }
  }
  if (form > 0 && pour < 0.995) {
    const fh = top * (0.32 + 0.68 * form);
    boxC(cx, 0, cz - d / 2, w, fh, 0.15, CO.form, 0.6);
    boxC(cx, 0, cz + d / 2, w, fh, 0.15, CO.form, 0.6);
    boxC(cx - w / 2, 0, cz, 0.15, fh, d, CO.formDk, 0.6);
    boxC(cx + w / 2, 0, cz, 0.15, fh, d, CO.formDk, 0.6);
  }
  if (pour > 0) {
    const h = top * pour;
    boxC(cx, 0, cz, w, h, d, CO.concrete);
    boxC(cx, h, cz, w * 0.94, 0.07, d * 0.94, CO.concreteDk);
    if (pour > 0.9) boxC(cx, top, cz, w * 0.6, 0.16, d * 0.6, CO.steelDk);
  }
}

function slab(t, x0, z0, x1, z1, t0, t1) {
  const NX = 4, NZ = 4;
  for (let i = 0; i < NX; i++) {
    for (let k = 0; k < NZ; k++) {
      const f = k / NZ;
      const a = at(t, t0 + f * (t1 - t0) - 0.3, t0 + f * (t1 - t0) + 0.9);
      if (a <= 0.03) continue;
      const tx0 = lerp(x0, x1, i / NX), tx1 = lerp(x0, x1, (i + 1) / NX);
      const tz0 = lerp(z0, z1, k / NZ), tz1 = lerp(z0, z1, (k + 1) / NZ);
      const dry = at(t, t1 + 0.4, t1 + 5.0);
      const h = 0.5 * a;
      /* the slab is under everything that stands on it: nudge its depth
         back so the pile caps always paint over it */
      add(depth((tx0 + tx1) / 2, 0.01, (tz0 + tz1) / 2) - 0.8, () => {
        face([[tx0, 0, tz0], [tx1, 0, tz0], [tx1, 0, tz1], [tx0, 0, tz1]], CO.concreteDk, 0.96 + 0.1 * dry);
        if (h > 0.02) {
          face([[tx1, 0, tz1], [tx1, h, tz1], [tx0, h, tz1], [tx0, 0, tz1]], CO.concreteDk, 0.84);
          face([[tx0, h, tz0], [tx1, h, tz0], [tx1, h, tz1], [tx0, h, tz1]], CO.slab, 0.90 + 0.22 * dry);
        }
      });
    }
  }
}

function drawFoundations(t) {
  HALL_COL.forEach((p, i) => {
    const dly = (i % 3) * 0.3 + Math.floor(i / 3) * 0.45;
    pileCap(t, p[0], p[1], 2.6, 2.6, 1.5, 2.0 + dly, 4.2 + dly);
  });
  CHEM_COL.forEach((p, i) => {
    const dly = (i % 3) * 0.28 + Math.floor(i / 3) * 0.42;
    pileCap(t, p[0], p[1], 2.4, 2.4, 1.4, 2.8 + dly, 4.9 + dly);
  });
  BRINE_COL.forEach((p, i) => {
    const dly = (i % 3) * 0.26 + Math.floor(i / 3) * 0.40;
    pileCap(t, p[0], p[1], 2.2, 2.2, 1.3, 3.2 + dly, 5.3 + dly);
  });

  /* annular foundations under the tanks and the tall column */
  const rings = [[-21, 10, 4.6], [-12, 10, 3.4], [-18, 16.5, 3.4], [26, 17, 3.0], [-2, 9.5, 3.2]];
  rings.forEach((rg, i) => {
    const a = at(t, 3.4 + i * 0.42, 5.6 + i * 0.42);
    if (a <= 0.03) return;
    ringFlat(rg[0], rg[1], 0.02, rg[2] * 0.9, rg[2] * 1.25, CO.concreteDk, 20);
    ringFlat(rg[0], rg[1], 0.86 * a, rg[2] * 0.9, rg[2] * 1.25, CO.concrete, 20);
    for (let k = 0; k < 4; k++) {
      const ang = (k / 4) * Math.PI * 2 + 0.4;
      boxC(rg[0] + Math.cos(ang) * rg[2] * 0.78, 0, rg[1] + Math.sin(ang) * rg[2] * 0.78,
        0.55, 0.86 * a, 0.55, CO.pile);
    }
  });

  /* the main slabs, poured in a sweep across each building */
  slab(t, LAY.hall.x0 - 1.4, LAY.hall.z0 - 1.4, LAY.hall.x1 + 1.4, LAY.hall.z1 + 1.4, 7.0, 9.4);
  slab(t, LAY.chem.x0 - 1.4, LAY.chem.z0 - 1.4, LAY.chem.x1 + 1.4, LAY.chem.z1 + 1.4, 7.8, 10.2);
  slab(t, LAY.brine.x0 - 1.4, LAY.brine.z0 - 1.4, LAY.brine.x1 + 1.4, LAY.brine.z1 + 1.4, 8.6, 11.0);
  slab(t, LAY.yard.x0 - 2, LAY.yard.z0 - 2, LAY.yard.x1 + 2, LAY.yard.z1 + 2, 9.4, 11.8);
}

/* cell plinths inside the electrolyser hall */
function drawCellPits(t) {
  const a = at(t, 11.6, 14.6);
  if (a <= 0.03) return;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const x = -2.0 + col * 3.4, z = -12.0 + row * 4.2;
      boxC(x, 0, z, 2.8, 0.5 + 0.55 * a, 3.4, CO.concrete);
      boxC(x, 0.5 + 0.55 * a, z, 3.0, 0.08, 3.6, CO.concreteDk);
    }
  }
}
