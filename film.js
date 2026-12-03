'use strict';
/* ---------------------------------------------------------------
   film.js — 30-second timeline, camera, titles, render loop,
              and recording to a video file
   --------------------------------------------------------------- */

const DURATION = 30;

/* ---------- camera keyframes ----------
   cx/cz: the world point the shot is centred on
   s:     pixels per metre (zoom)
*/
const CAMS = [
  { t: 0,   cx: 0,  cz: -6, s: 5.9 },
  { t: 5,   cx: -4, cz: -10, s: 6.4 },
  { t: 9,   cx: -2, cz: -12, s: 6.9 },
  { t: 13,  cx: 4,  cz: -8,  s: 7.0 },
  { t: 17,  cx: 6,  cz: -6,  s: 6.9 },
  { t: 21,  cx: 6,  cz: 0,   s: 6.6 },
  { t: 25,  cx: 2,  cz: 4,   s: 6.2 },
  { t: 30,  cx: 0,  cz: 2,   s: 5.7 }
];

function cameraAt(t) {
  let i = 0;
  while (i < CAMS.length - 2 && t > CAMS[i + 1].t) i++;
  const a = CAMS[i], b = CAMS[i + 1];
  const f = smooth(prog(t, a.t, b.t));
  CAMX = lerp(a.cx, b.cx, f);
  CAMZ = lerp(a.cz, b.cz, f);
  ZOOM = lerp(a.s, b.s, f) / S;
}

/* ---------- phase captions ---------- */
const PHASES = [
  { t0: 1.4, t1: 6.4, num: '۰۱', title: 'آماده‌سازی و شمع‌کوبی', sub: 'تسطیح، شمع‌کوبی و خاکبرداری کارگاه' },
  { t0: 6.0, t1: 11.2, num: '۰۲', title: 'فونداسیون و بتن‌ریزی', sub: 'قالب‌بندی، آرماتوربندی، پی‌ها و دال' },
  { t0: 10.8, t1: 18.0, num: '۰۳', title: 'نصب سازه‌های فلزی', sub: 'ستون‌گذاری، تیرریزی، خرپا و پوشش سقف' },
  { t0: 17.6, t1: 24.6, num: '۰۴', title: 'نصب تجهیزات', sub: 'الکترولایزرها، برج‌ها، مخازن و لوله‌کشی' },
  { t0: 24.0, t1: 30.5, num: '۰۵', title: 'آماده بهره‌برداری', sub: 'کلر، سود سوزآور و هیدروژن' }
];

/* ---------- one frame ---------- */
function renderFrame(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#0b1620';
  ctx.fillRect(0, 0, W, H);

  cameraAt(t);

  beginScene();
  drawGround();
  drawSiteWorks(t);
  drawFoundations(t);
  drawCellPits(t);
  drawHall(t);
  drawChemFrame(t);
  drawBrineFrame(t);
  drawPipeRack(t);
  drawElectrolysers(t);
  drawChemEquipment(t);
  drawTanks(t);
  drawLifts(t);
  drawSiteDetails(t);
  drawScene();

  drawAtmosphere(t);
  drawOverlay(t);
}

/* ---------- grading ---------- */
function drawAtmosphere(t) {
  /* warm sunlight from the upper left */
  const g = ctx.createLinearGradient(0, 0, W * 0.75, H);
  g.addColorStop(0, 'rgba(255,214,150,0.13)');
  g.addColorStop(0.55, 'rgba(255,196,128,0.02)');
  g.addColorStop(1, 'rgba(20,48,78,0.20)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  /* vignette */
  const vg = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.34, W / 2, H * 0.5, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,10,18,0.52)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  /* fade in and out */
  let black = 0;
  if (t < 0.8) black = 1 - t / 0.8;
  if (t > DURATION - 0.9) black = clamp((t - (DURATION - 0.9)) / 0.9, 0, 1);
  if (black > 0.001) {
    ctx.fillStyle = 'rgba(4,10,16,' + black.toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

/* ---------- titles (Persian, right to left) ---------- */
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawOverlay(t) {
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';

  /* project tag, top right */
  ctx.globalAlpha = clamp(t / 1.0, 0, 1) * 0.94;
  ctx.fillStyle = 'rgba(6,16,26,0.58)';
  roundRect(W - 350, 24, 314, 66, 10);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(W - 350, 24, 6, 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px "Geeza Pro", Tahoma, sans-serif';
  ctx.fillText('پتروشیمی کلر-آلکالی', W - 54, 57);
  ctx.fillStyle = 'rgba(206,222,236,0.8)';
  ctx.font = '400 15px "Geeza Pro", Tahoma, sans-serif';
  ctx.fillText('توالی اجرای ساخت — ۳۰ ثانیه', W - 54, 80);
  ctx.globalAlpha = 1;

  /* phase card, bottom right */
  for (let i = 0; i < PHASES.length; i++) {
    const ph = PHASES[i];
    const inA = clamp((t - ph.t0) / 0.6, 0, 1);
    const outA = 1 - clamp((t - ph.t1) / 0.45, 0, 1);
    const a = Math.min(inA, outA);
    if (a <= 0.01) continue;

    const slide = (1 - inA) * 30;
    const bw = 560, bh = 138, bx = W - 60 - bw + slide, by = H - 66 - bh;

    ctx.globalAlpha = a * 0.80;
    ctx.fillStyle = 'rgba(6,16,26,0.86)';
    roundRect(bx, by, bw, bh, 12);
    ctx.fill();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(242,183,5,0.95)';
    roundRect(bx + bw - 5, by + 18, 5, bh - 36, 2.5);
    ctx.fill();

    ctx.fillStyle = 'rgba(242,183,5,0.18)';
    roundRect(bx + bw - 116, by + 24, 90, 42, 8);
    ctx.fill();
    ctx.fillStyle = '#f2b705';
    ctx.font = '700 27px "Geeza Pro", Tahoma, sans-serif';
    ctx.fillText('فاز ' + ph.num, bx + bw - 36, by + 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 42px "Geeza Pro", Tahoma, sans-serif';
    ctx.fillText(ph.title, bx + bw - 36, by + 102);
    ctx.fillStyle = 'rgba(200,216,230,0.86)';
    ctx.font = '400 20px "Geeza Pro", Tahoma, sans-serif';
    ctx.fillText(ph.sub, bx + bw - 36, by + 128);
    ctx.globalAlpha = 1;
  }

  /* timeline strip, bottom */
  const sx = 44, sw = W - 88, sy = H - 30;
  ctx.globalAlpha = 0.42;
  ctx.fillStyle = 'rgba(226,238,248,0.35)';
  roundRect(sx, sy, sw, 5, 2.5);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(242,183,5,0.95)';
  roundRect(sx, sy, sw * clamp(t / DURATION, 0, 1), 5, 2.5);
  ctx.fill();
  for (let i = 0; i < PHASES.length; i++) {
    const x = sx + sw * clamp(PHASES[i].t0 / DURATION, 0, 1);
    ctx.fillStyle = 'rgba(232,242,250,0.7)';
    ctx.fillRect(x, sy - 4, 2, 13);
  }
}

/* ---------- playback ---------- */
const elPlay = document.getElementById('play');
const elRestart = document.getElementById('restart');
const elSeek = document.getElementById('seek');
const elTime = document.getElementById('time');
const elRec = document.getElementById('rec');
const elMsg = document.getElementById('msg');
const elOut = document.getElementById('out');

let T = 0;
let playing = true;
let lastTs = 0;
let recording = false;
let recorder = null;
let chunks = [];

function fmt(sec) {
  const s = Math.floor(sec), f = Math.floor((sec - s) * 30);
  const p = n => (n < 10 ? '0' + n : '' + n);
  return p(s) + ':' + p(f);
}
function updateUi() {
  elSeek.value = T.toFixed(2);
  elTime.textContent = fmt(T) + ' / ' + fmt(DURATION);
}

function loop(ts) {
  if (!lastTs) lastTs = ts;
  let dt = (ts - lastTs) / 1000;
  lastTs = ts;
  if (dt > 0.25) dt = 0.25;

  if (playing) {
    T += dt;
    if (T >= DURATION) {
      T = DURATION;
      playing = false;
      elPlay.textContent = 'پخش';
      if (recording) finishRecording();
    }
  }

  renderFrame(T);
  updateUi();
  requestAnimationFrame(loop);
}

elPlay.addEventListener('click', () => {
  if (!playing && T >= DURATION - 0.001) T = 0;
  playing = !playing;
  elPlay.textContent = playing ? 'توقف' : 'پخش';
});

elRestart.addEventListener('click', () => {
  T = 0;
  playing = true;
  lastTs = 0;
  elPlay.textContent = 'توقف';
});

elSeek.addEventListener('input', () => {
  T = parseFloat(elSeek.value);
  playing = false;
  elPlay.textContent = 'پخش';
});

/* ---------- record the whole 30 seconds to a file ---------- */
function pickMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  const cands = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];
  for (let i = 0; i < cands.length; i++) {
    if (!MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(cands[i])) return cands[i];
  }
  return null;
}

elRec.addEventListener('click', () => {
  if (recording) { finishRecording(); return; }

  const mime = pickMime();
  if (!mime || !cv.captureStream) {
    elMsg.textContent = 'این مرورگر ضبط ویدیو را پشتیبانی نمی‌کند؛ فیلم را همین‌جا پخش کنید.';
    return;
  }

  let stream;
  try {
    stream = cv.captureStream(30);
    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 });
  } catch (err) {
    elMsg.textContent = 'ضبط آغاز نشد: ' + err.message;
    return;
  }

  chunks = [];
  recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  recorder.onstop = () => {
    const type = recorder.mimeType || mime;
    const blob = new Blob(chunks, { type: type });
    const ext = type.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
    const url = URL.createObjectURL(blob);
    elOut.innerHTML = '';
    const v = document.createElement('video');
    v.src = url;
    v.controls = true;
    v.playsInline = true;
    elOut.appendChild(v);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chlor-alkali-construction.' + ext;
    a.textContent = 'دانلود فیلم — ' + ext.toUpperCase() + ' (' + (blob.size / 1048576).toFixed(1) + ' مگابایت)';
    elOut.appendChild(a);
    elMsg.textContent = 'ضبط تمام شد؛ فیلم بالا آماده است.';
    elRec.textContent = 'ضبط دوباره';
  };

  recording = true;
  T = 0;
  playing = true;
  lastTs = 0;
  elRec.textContent = 'پایان ضبط';
  elMsg.textContent = 'در حال ضبط ۳۰ ثانیه فیلم… این صفحه را نبندید.';
  recorder.start(500);
});

function finishRecording() {
  if (!recording) return;
  recording = false;
  playing = false;
  if (recorder && recorder.state !== 'inactive') recorder.stop();
  elPlay.textContent = 'پخش';
}

requestAnimationFrame(loop);
