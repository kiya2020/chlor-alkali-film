'use strict';
/* ---------------------------------------------------------------
   structure.js — steel erection, buildings, equipment, lifts
   --------------------------------------------------------------- */

const CRANE_TIP_Y = 25.5;

/* ---------------------------------------------------------------
   Crawler crane. Given the point it must hold the hook over, it
   solves its own boom length and angle, so the rope always lands
   on the load.
   --------------------------------------------------------------- */
function crawlerCrane(cx, cz, yaw, hookX, hookZ, loadTopY) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const house = (lx, lz) => [cx + lx * c - lz * s, cz + lx * s + lz * c];

  /* crawler tracks */
  const t1 = house(0, -1.75), t2 = house(0, 1.75);
  line3(t1[0] - 3.3 * c, 0.55, t1[1] - 3.3 * s, t1[0] + 3.3 * c, 0.55, t1[1] + 3.3 * s, 1.05 * S * 0.1, CO.black, 1);
  line3(t2[0] - 3.3 * c, 0.55, t2[1] - 3.3 * s, t2[0] + 3.3 * c, 0.55, t2[1] + 3.3 * s, 1.05 * S * 0.1, CO.black, 1);
  /* car body, house, cab, counterweight */
  boxR(cx, 1.1, cz, 6.2, 1.1, 3.1, yaw, CO.steelDk);
  const hp = house(-1.5, 0.2);
  boxR(hp[0], 2.2, hp[1], 3.7, 1.6, 3.0, yaw, CO.yellow);
  const cp = house(1.2, 1.3);
  boxR(cp[0], 2.2, cp[1], 1.5, 1.6, 1.4, yaw, CO.glassDk);
  const wp = house(-2.9, 0);
  boxR(wp[0], 1.4, wp[1], 0.9, 2.0, 3.0, yaw, CO.steelDk);

  /* boom foot, then the boom aimed at the load */
  const fp = house(0.8, 0.1);
  const pivX = fp[0], pivY = 3.7, pivZ = fp[1];
  const dx = hookX - pivX, dz = hookZ - pivZ;
  const Hd = Math.hypot(dx, dz) || 1;
  const Vd = CRANE_TIP_Y - pivY;
  const bx = dx / Hd, bz = dz / Hd;
  const ox = -bz * 0.42, oz = bx * 0.42;

  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const f0 = i / segs, f1 = (i + 1) / segs;
    const x0 = pivX + dx * f0, y0 = pivY + Vd * f0, z0 = pivZ + dz * f0;
    const x1 = pivX + dx * f1, y1 = pivY + Vd * f1, z1 = pivZ + dz * f1;
    member(x0 + ox, y0, z0 + oz, x1 + ox, y1, z1 + oz, 0.16, CO.yellow);
    member(x0 - ox, y0, z0 - oz, x1 - ox, y1, z1 - oz, 0.16, CO.yellow);
    if (i % 2 === 0) line3(x0 + ox, y0, z0 + oz, x1 - ox, y1, z1 - oz, Math.max(1, S * 0.055), CO.yellowDk, 0.82);
    else line3(x0 - ox, y0, z0 - oz, x1 + ox, y1, z1 + oz, Math.max(1, S * 0.055), CO.yellowDk, 0.82);
  }
  /* boom foot gantry and back stay to the counterweight */
  member(pivX, pivY, pivZ, pivX + bx * 2.0, pivY + 1.1, pivZ + bz * 2.0, 0.2, CO.yellowDk);
  line3(pivX, pivY + 0.2, pivZ, wp[0], 3.4, wp[1], Math.max(1, S * 0.06), CO.rope, 0.9);

  /* hoist rope down to the hook block */
  const tipY = pivY + Vd;
  const hookY = loadTopY + 0.9;
  line3(hookX, tipY, hookZ, hookX, hookY + 0.9, hookZ, Math.max(1, S * 0.05), CO.steelDk, 1);
  boxC(hookX, hookY, hookZ, 0.8, 0.9, 0.8, CO.steelDk);
}

/* ---------------------------------------------------------------
   Buildings
   --------------------------------------------------------------- */
function column(cx, cz, base, h, col, a, w) {
  if (a <= 0.02) return;
  w = w || 0.5;
  const hh = h * a;
  boxC(cx, base, cz, w, hh, w, col);
  boxC(cx, base + hh, cz, w * 1.6, 0.18, w * 1.6, CO.steelDk);
}
function beam(x0, z0, x1, z1, y, col, a, t) {
  if (a <= 0.02) return;
  t = t || 0.32;
  const ax = lerp(x0, x1, a), az = lerp(z0, z1, a);
  const w = Math.abs(x1 - x0), d = Math.abs(z1 - z0);
  if (w >= d) boxC((x0 + ax) / 2, y, z0, w * a, t * 1.7, t, col);
  else boxC(x0, y, (z0 + az) / 2, t, t * 1.7, d * a, col);
}
function truss(x0, x1, yBase, yRidge, z, col, a) {
  if (a <= 0.02) return;
  const mid = (x0 + x1) / 2;
  const yb = yBase, yt = lerp(yBase, yRidge, a);
  member(x0, yb, z, mid, yt, z, 0.18, col);
  member(mid, yt, z, x1, yb, z, 0.18, col);
  member(x0, yb, z, x1, yb, z, 0.14, CO.steelDk);
  member(mid, yb, z, mid, yt, z, 0.12, CO.steelDk);
  member(lerp(x0, mid, 0.5), yb, z, lerp(x0, mid, 0.5), lerp(yb, yt, 0.5), z, 0.1, CO.steelDk);
  member(lerp(x1, mid, 0.5), yb, z, lerp(x1, mid, 0.5), lerp(yb, yt, 0.5), z, 0.1, CO.steelDk);
}

/* the electrolysis hall */
function drawHall(t) {
  const x0 = LAY.hall.x0, x1 = LAY.hall.x1, z0 = LAY.hall.z0, z1 = LAY.hall.z1;
  const base = 1.5, H = 15.5, ridge = 18.4;
  const colsX = [-5, 4, 13], colsZ = [-15, -6.5, 2];

  colsX.forEach((cx, ix) => {
    colsZ.forEach((cz, iz) => {
      const a = at(t, 11.4 + ix * 0.45 + iz * 0.32, 13.4 + ix * 0.45 + iz * 0.32);
      column(cx, cz, base, H - base, CO.steel, a);
    });
  });
  colsZ.forEach((cz, iz) => {
    const a = at(t, 13.6 + iz * 0.3, 14.9 + iz * 0.3);
    beam(x0, cz, x1, cz, H, CO.steel, a, 0.4);
  });
  colsX.forEach((cx, ix) => {
    const a = at(t, 14.2 + ix * 0.28, 15.4 + ix * 0.28);
    beam(cx, z0, cx, z1, H, CO.steelDk, a, 0.3);
    const g = at(t, 15.4 + ix * 0.2, 16.4 + ix * 0.2);
    if (g > 0.5) {
      for (let y = 5.4; y < H - 2; y += 3.6) beam(cx, z0, cx, z1, base + y, CO.steelDk, 1, 0.2);
    }
  });
  /* roof trusses and purlins */
  colsZ.forEach((cz, iz) => {
    truss(x0, x1, H, ridge, cz, CO.steel, at(t, 15.0 + iz * 0.35, 16.6 + iz * 0.35));
  });
  const pr = at(t, 16.2, 17.8);
  if (pr > 0.5) {
    beam((x0 + x1) / 2, z0, (x0 + x1) / 2, z1, ridge, CO.steel, 1, 0.28);
    for (let i = 0; i <= 5; i++) {
      const f = i / 5;
      const lx = lerp(x0, (x0 + x1) / 2, f), rx = lerp(x1, (x0 + x1) / 2, f);
      const ly = lerp(H, ridge, f);
      beam(lx, z0, lx, z1, ly, CO.steelDk, 1, 0.13);
      beam(rx, z0, rx, z1, ly, CO.steelDk, 1, 0.13);
    }
  }

  /* roof sheeting swept on from the ridge outward. Only the back half
     of the hall is covered — the rest is still open, so the cell room
     and the equipment inside stay in view through the film. */
  const rs = at(t, 17.0, 19.2);
  if (rs > 0.03) {
    const rz0 = z0, rz1 = lerp(z0, z1, 0.52);
    for (let i = 0; i < 5; i++) {
      const f0 = i / 5, f1 = (i + 1) / 5;
      const al = clamp((rs - f0 * 0.55) * 2.6, 0, 1);
      if (al <= 0.02) continue;
      const lx0 = lerp(x0, (x0 + x1) / 2, f0), lx1 = lerp(x0, (x0 + x1) / 2, f1);
      const ly0 = lerp(H, ridge, f0), ly1 = lerp(H, ridge, f1);
      const rx0 = lerp(x1, (x0 + x1) / 2, f0), rx1 = lerp(x1, (x0 + x1) / 2, f1);
      add(depth((x0 + x1) / 2, ridge, (z0 + z1) / 2), () => {
        face([[lx0, ly0 + 0.1, rz0], [lx0, ly0 + 0.1, rz1], [lx1, ly1 + 0.1, rz1], [lx1, ly1 + 0.1, rz0]], CO.roof, 1, al);
        face([[rx0, ly0 + 0.1, rz0], [rx0, ly0 + 0.1, rz1], [rx1, ly1 + 0.1, rz1], [rx1, ly1 + 0.1, rz0]], CO.roofDk, 1, al);
      });
    }
  }

  /* wall cladding: back and left closed, front open so the cells read */
  const wc = at(t, 18.2, 20.4);
  if (wc > 0.05) {
    add(depth((x0 + x1) / 2, H / 2, (z0 + z1) / 2), () => {
      face([[x0, 0.4, z0], [x1, 0.4, z0], [x1, H, z0], [x0, H, z0]], CO.roofDk, 0.9, wc);
      face([[x0, 0.4, z0], [x0, H, z0], [x0, H, z1], [x0, 0.4, z1]], CO.roof, 0.86, wc);
      face([[x0, 0.4, z1], [x0, 1.3, z1], [x1, 1.3, z1], [x1, 0.4, z1]], CO.roof, 1.02, wc);
      face([[x0, 9.0, z1], [x1, 9.0, z1], [x1, H, z1], [x0, H, z1]], CO.glass, 1, wc * 0.55);
      face([[x0 + 6.8, 1.3, z1 + 0.05], [x0 + 6.8, 8.2, z1 + 0.05], [x0 + 10.4, 8.2, z1 + 0.05], [x0 + 10.4, 1.3, z1 + 0.05]], CO.steelDk, 0.8, wc);
    });
    for (let i = 1; i < 3; i++) {
      const px = lerp(x0, x1, i / 3);
      boxC(px, 1.3, z1, 0.55, H - 1.3, 0.55, CO.steel);
    }
  }
}

/* the chemical / chlorine area frame */
function drawChemFrame(t) {
  const x0 = LAY.chem.x0, x1 = LAY.chem.x1, z0 = LAY.chem.z0, z1 = LAY.chem.z1;
  const base = 1.4, H = 18.0;
  const colsX = [16, 23, 30], colsZ = [-14, -7, 0];
  colsX.forEach((cx, ix) => {
    colsZ.forEach((cz, iz) => {
      const a = at(t, 12.4 + ix * 0.4 + iz * 0.28, 14.4 + ix * 0.4 + iz * 0.28);
      column(cx, cz, base, H - base, CO.steel, a, 0.48);
    });
  });
  colsZ.forEach((cz, iz) => {
    const a = at(t, 14.4 + iz * 0.32, 15.6 + iz * 0.32);
    beam(x0, cz, x1, cz, H, CO.steel, a, 0.36);
  });
  colsX.forEach((cx, ix) => {
    const a = at(t, 14.8 + ix * 0.26, 16.0 + ix * 0.26);
    beam(cx, z0, cx, z1, H, CO.steelDk, a, 0.28);
  });
  const rb = at(t, 15.8, 17.2);
  if (rb > 0.4) {
    for (let i = 1; i < 3; i++) beam(x0, lerp(z0, z1, i / 3), x1, lerp(z0, z1, i / 3), H + 0.8, CO.steelDk, 1, 0.2);
    for (let i = 0; i <= 3; i++) {
      const xx = lerp(x0, x1, i / 3);
      beam(xx, z0, xx, z1, H + 1.3, CO.roof, 1, 0.12);
    }
  }
}

/* brine / salt dissolving area — an open frame over the dissolvers */
function drawBrineFrame(t) {
  const base = 1.3, H = 11.0;
  BRINE_COL.forEach((p, i) => {
    const a = at(t, 13.2 + i * 0.15, 15.0 + i * 0.15);
    column(p[0], p[1], base, H - base, CO.steel, a, 0.44);
  });
  const a1 = at(t, 15.0, 16.4);
  const xs = [-26, -17.5, -9], zs = [-16, -9, -2];
  xs.forEach(x => beam(x, zs[0], x, zs[2], H, CO.steel, a1, 0.3));
  zs.forEach(z => beam(xs[0], z, xs[2], z, H, CO.steelDk, a1, 0.3));
  const a2 = at(t, 16.0, 17.4);
  if (a2 > 0.4) {
    for (let i = 1; i < 3; i++) beam(xs[0], lerp(-16, -2, i / 3), xs[2], lerp(-16, -2, i / 3), H + 0.6, CO.steelDk, 1, 0.18);
    /* the salt silo standing in the frame */
    const sx = -19.5, sz = -11.5;
    cylV(sx, 0, sz, 2.3, 11.4, CO.vessel, 12, { noCap: true });
    cylV(sx, 11.4, sz, 2.3, 1.5, CO.vesselDk, 12, { rTop: 0.9 });
    cylV(sx, 7.4, sz, 0.8, 4.0, CO.vesselDk, 10, { rTop: 2.25, noCap: true });
  }
}

/* pipe rack feeding both process areas — it runs in the lane
   between the hall and the chemical block */
function drawPipeRack(t) {
  const rx = 14.5, z0 = -20, z1 = 8, h = 7.0;
  for (let z = z0; z <= z1; z += 7) {
    const a = at(t, 16.4 + (z - z0) * 0.03, 18.0 + (z - z0) * 0.03);
    column(rx - 1.0, z, 0.4, h - 0.4, CO.steelDk, a, 0.26);
    column(rx + 1.0, z, 0.4, h - 0.4, CO.steelDk, a, 0.26);
    if (a > 0.85) {
      beam(rx - 1.0, z, rx + 1.0, z, h, CO.steel, 1, 0.22);
      beam(rx - 1.0, z, rx + 1.0, z, h - 2.6, CO.steelDk, 1, 0.16);
    }
  }
  /* the pipes themselves, laid in a sweep */
  const pa = at(t, 21.2, 23.6);
  if (pa > 0.02) {
    const pipes = [
      [-0.72, 0.22, CO.pipe], [-0.32, 0.16, CO.pipeY], [0.08, 0.2, CO.pipeG],
      [0.46, 0.14, CO.pipeB], [0.74, 0.1, CO.pipe]
    ];
    const zEnd = lerp(z0, z1, pa);
    pipes.forEach((pp, i) => {
      const y = h + 0.45 + (i % 2) * 0.55;
      pipe3(rx + pp[0], y, z0, rx + pp[0], y, zEnd, pp[1], pp[2]);
    });
    if (pa > 0.9) {
      pipe3(rx - 0.72, h + 0.45, z1, 7.5, h + 0.45, z1, 0.22, CO.pipe);
      pipe3(rx + 0.08, h + 0.45, z1, 8.5, h + 0.45, z1, 0.2, CO.pipeG);
    }
  }
}

/* ---------------------------------------------------------------
   Process equipment inside the buildings
   --------------------------------------------------------------- */
function drawElectrolysers(t) {
  const a = at(t, 20.2, 22.6);
  if (a <= 0.03) return;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const x = -2.0 + col * 3.4, z = -12.0 + row * 4.2;
      const dly = (row * 4 + col) * 0.045;
      const g = clamp((a - dly) * 1.7, 0, 1);
      if (g <= 0.02) continue;
      const y = 1.05;
      boxC(x, y, z, 2.2, 2.2 * g, 2.6, CO.vessel);
      boxC(x, y + 2.2 * g, z, 2.35, 0.12, 2.75, CO.vesselDk);
      boxC(x, y + 1.35, z + 1.15, 0.4, 0.4, 0.28, CO.gold);
      boxC(x, y + 2.3 * g, z, 0.2, 0.5, 0.2, CO.pipeB);
    }
  }
  /* rectifier transformers along the front, outside the hall */
  const tr = at(t, 21.6, 23.6);
  if (tr > 0.3) {
    for (let i = 0; i < 4; i++) {
      boxC(-1 + i * 4.2, 0.5, 4.6, 2.3, 1.9, 1.8, CO.steelDk);
      boxC(-1 + i * 4.2, 2.4, 4.6, 1.5, 0.7, 1.2, CO.steel);
      boxC(-1 + i * 4.2, 3.1, 4.6, 0.14, 2.0, 0.14, CO.steelDk);
    }
  }
}

function drawChemEquipment(t) {
  /* two tall chlorine drying towers */
  const d0 = at(t, 19.6, 21.8);
  if (d0 > 0.03) {
    for (let i = 0; i < 2; i++) {
      const g = clamp((d0 - i * 0.1) * 1.4, 0, 1);
      if (g <= 0.02) continue;
      const x = 21 + i * 4.4, z = -9, h = 15.5 * g;
      cylV(x, 1.4, z, 1.8, h, CO.vessel, 12, { rTop: 1.7, bands: true });
      if (g > 0.97) {
        cylV(x, 1.4 + h, z, 1.6, 0.9, CO.vesselDk, 12, { rTop: 1.3 });
        pipe3(x, 1.4 + h + 0.9, z, x, 1.4 + h + 3.0, z, 0.28, CO.pipeB);
      }
    }
  }
  /* caustic evaporator vessel */
  const d1 = at(t, 20.4, 22.6);
  if (d1 > 0.03) {
    const x = 28.5, z = -3.5;
    cylV(x, 1.4, z, 2.4, 10.0 * d1, CO.vessel, 12, { rTop: 2.1, bands: true });
    if (d1 > 0.96) cylV(x, 1.4 + 10.0 * d1, z, 2.1, 0.8, CO.vesselDk, 12, { rTop: 1.7 });
  }
  /* horizontal heat exchangers */
  const d2 = at(t, 21.4, 23.4);
  if (d2 > 0.3) {
    for (let i = 0; i < 2; i++) {
      const x = 20 + i * 3.4;
      boxC(x, 0.5, 2.0, 3.0, 0.5, 1.6, CO.concreteDk);
      cylX(x, 2.4, 2.0, 1.0, 5.4, CO.vessel, 10);
      pipe3(x + 3.4, 2.4, 2.0, x + 3.4, 1.0, 2.0, 0.35, CO.pipeY);
    }
  }
  /* pump skids */
  const d3 = at(t, 22.2, 24.2);
  if (d3 > 0.4) {
    for (let i = 0; i < 5; i++) {
      boxC(17 + i * 2.5, 0.5, 3.4, 1.7, 0.22, 1.3, CO.steelDk);
      boxC(17 + i * 2.5, 0.7, 3.4, 0.9, 0.8, 0.9, CO.steel);
      cylV(17 + i * 2.5, 0.7, 3.4, 0.5, 0.55, CO.pipeG, 8);
    }
  }
}

/* storage tanks and the flare */
function drawTanks(t) {
  const tanks = [
    { x: -21, z: 10, r: 4.6, h: 12.4, t0: 20.8 },
    { x: -12, z: 10, r: 3.4, h: 9.6, t0: 21.4 },
    { x: -18, z: 16.5, r: 3.4, h: 8.6, t0: 22.0 },
    { x: 26, z: 17, r: 3.0, h: 12.0, t0: 22.4 }
  ];
  tanks.forEach(tk => {
    const a = at(t, tk.t0, tk.t0 + 2.6);
    if (a <= 0.02) return;
    const h = tk.h * a, y0 = 0.9;
    cylV(tk.x, y0, tk.z, tk.r, h, CO.tank, 16, { noCap: true, bands: true });
    if (a > 0.97) {
      cylV(tk.x, y0 + h, tk.z, tk.r, tk.r * 0.32, CO.tankSh, 16, { rTop: tk.r * 0.4 });
      ringFlat(tk.x, tk.z, y0 + h + 0.42, tk.r * 0.92, tk.r * 1.02, CO.walk, 16);
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        boxC(tk.x + Math.cos(ang) * tk.r * 0.97, y0 + h + 0.02, tk.z + Math.sin(ang) * tk.r * 0.97, 0.09, 0.42, 0.09, CO.walk);
      }
      /* spiral stair up the shell */
      const st = 12;
      for (let i = 0; i < st; i++) {
        const f0 = i / st, f1 = (i + 1) / st;
        const a0 = 1.2 + f0 * Math.PI * 3.2, a1 = 1.2 + f1 * Math.PI * 3.2;
        line3(tk.x + Math.cos(a0) * (tk.r + 0.5), y0 + h * f0, tk.z + Math.sin(a0) * (tk.r + 0.5),
          tk.x + Math.cos(a1) * (tk.r + 0.5), y0 + h * f1, tk.z + Math.sin(a1) * (tk.r + 0.5),
          Math.max(1, S * 0.12), CO.walk, 0.9);
      }
    }
  });

  /* the tall distillation column, welded up course by course */
  const cv = at(t, 22.6, 25.8);
  if (cv > 0.02) {
    const x = -2, z = 9.5, h = 16.5;
    const hh = h * cv;
    cylV(x, 0.9, z, 1.8, hh, CO.vessel, 14, { noCap: true, bands: true });
    if (cv > 0.97) {
      cylV(x, 0.9 + hh, z, 1.8, 1.1, CO.vesselDk, 14, { rTop: 1.4 });
      ringFlat(x, z, 0.9 + hh * 0.34, 1.8, 2.3, CO.steelDk, 14);
      ringFlat(x, z, 0.9 + hh * 0.68, 1.8, 2.3, CO.steelDk, 14);
      pipe3(x, 0.9 + hh + 1.1, z, x, 0.9 + hh + 4.0, z, 0.28, CO.pipeB);
    }
  }

  /* flare stack – it lights off at the end of the film */
  const fl = at(t, 23.8, 26.2);
  if (fl > 0.02) {
    const fx = 32, fz = 12, fh = 24 * fl;
    boxC(fx, 0, fz, 3.0, 0.6, 3.0, CO.concreteDk);
    cylV(fx, 0.5, fz, 0.55, fh, CO.steelDk, 10, { noCap: true });
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      line3(fx + Math.cos(ang) * 1.4, 0.5, fz + Math.sin(ang) * 1.4, fx + Math.cos(ang) * 0.5, 0.5 + fh, fz + Math.sin(ang) * 0.5,
        Math.max(1, S * 0.1), CO.steel, 0.9);
    }
    if (fl > 0.9) {
      const fy = 0.5 + fh + 1.6 + Math.sin(t * 9) * 0.4;
      line3(fx, 0.5 + fh, fz, fx, fy, fz, Math.max(2, S * 0.4), CO.flame, 1.2);
      line3(fx, 0.5 + fh, fz, fx + 0.4, fy + 0.4, fz, Math.max(1.6, S * 0.26), CO.orange, 1.2);
    }
  }
}

/* ---------------------------------------------------------------
   The lifts: steel beam into the hall, horizontal drum onto saddles
   --------------------------------------------------------------- */
function beamLiftY(t) {
  if (t < 12.8) return 2.6;
  return lerp(2.6, 14.6, easeOut(prog(t, 12.8, 15.2)));
}
function drumLiftY(t) {
  if (t < 22.0) return 11.2;
  return lerp(11.2, 2.2, easeOut(prog(t, 22.0, 24.8)));
}

function drawLifts(t) {
  /* --- crane A: a steel beam into the front bay of the hall --- */
  const ax = 20.0, az = 8.5, hx = 4.0, hz = 2.4;
  const beamY = beamLiftY(t), beamH = 1.0;
  if (t < 15.8) {
    const yawA = Math.atan2(hz - az, hx - ax);
    /* the hook block sits 1.9 m above the beam, where the slings go */
    crawlerCrane(ax, az, yawA, hx, hz, beamY + beamH + 1.0);
  }
  if (t > 12.4 && t < 15.8) {
    const g = at(t, 12.4, 13.3);
    const fade = 1 - at(t, 15.2, 15.8);
    const top = beamY + beamH;
    boxC(hx, beamY, hz, 7.2 * g, beamH, 0.55, CO.steel, fade);
    boxC(hx, top - 0.16, hz, 7.2 * g, 0.16, 0.75, CO.steelDk, fade);
    /* two two-part slings up to the hook block */
    pipe3(hx - 2.9, top, hz, hx - 0.5, top + 1.1, hz, 0.06, CO.rope);
    pipe3(hx - 0.5, top + 1.1, hz, hx, top + 1.9, hz, 0.06, CO.rope);
    pipe3(hx + 2.9, top, hz, hx + 0.5, top + 1.1, hz, 0.06, CO.rope);
    pipe3(hx + 0.5, top + 1.1, hz, hx, top + 1.9, hz, 0.06, CO.rope);
  }

  /* --- crane B: a horizontal drum onto its saddles --- */
  if (t > 21.4) {
    const bx = 8.0, bz = 20.0, dx = 18.0, dz = 12.0;
    const drumY = drumLiftY(t), r = 1.5;
    const yawB = Math.atan2(dz - bz, dx - bx);
    const blockY = drumY + 2 * r + 1.5;
    if (t < 26.4) crawlerCrane(bx, bz, yawB, dx, dz, blockY - 0.9);

    /* concrete saddles */
    for (const ox of [-2.5, 2.5]) {
      boxC(dx + ox, 0, dz, 1.1, 1.3, 3.0, CO.concreteDk);
      boxC(dx + ox, 1.3, dz, 1.3, 0.24, 3.2, CO.concrete);
    }
    const g = at(t, 21.9, 22.9);
    if (g > 0.02 && t < 26.4) {
      const rr = r * g;
      cylX(dx, drumY + rr, dz, rr, 8.0, CO.vessel, 14);
      cylX(dx + 4.4, drumY + rr, dz, rr * 0.5, 1.2, CO.pipeY, 10);
      for (const ox of [-2.4, 2.4]) {
        pipe3(dx + ox, drumY + 2 * rr, dz, dx + ox, blockY, dz, 0.06, CO.rope);
      }
      boxC(dx - 2.4, blockY, dz, 4.9, 0.1, 0.1, CO.steelDk);
    }
  }
}

/* ---------------------------------------------------------------
   Site lighting and finishing details
   --------------------------------------------------------------- */
function drawSiteDetails(t) {
  /* floodlight masts, clear of the cranes */
  for (const lx of [-34, -24, 30]) {
    const z = 21.5;
    boxC(lx, 0, z, 0.18, 9, 0.18, CO.walk);
    boxC(lx, 9, z, 1.3, 0.15, 0.3, CO.walk);
    boxC(lx + 0.5, 8.8, z, 0.5, 0.22, 0.42, CO.white);
  }
  /* pipe spools on the laydown */
  for (let i = 0; i < 4; i++) {
    cylX(-31.5, 0.55, 19.5 + i * 1.0, 0.45, 7.0, CO.pipe, 8);
  }
  /* steel stacks */
  for (let i = 0; i < 3; i++) materialStack(-31, -5 + i * 0.5, CO.steelDk, 0.42, Math.PI / 2);
  /* traffic cones on the perimeter road */
  for (let i = 0; i < 6; i++) {
    const x = -26 + i * 9.5;
    line3(x, 0.3, 24.4, x, 1.2, 24.4, Math.max(1.6, S * 0.24), CO.orange, 1.1);
  }
}
