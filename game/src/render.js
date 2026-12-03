// render.js — pseudo-3D road renderer: sky, projected segments, scenery,
// rival cars, the player car, gantry, finish line, particles and speed lines.
// Everything is drawn with canvas paths; the game ships no image files.
window.MR = window.MR || {};

MR.project = function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = MR.CAMERA_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(MR.WIDTH / 2 + (p.screen.scale * p.camera.x * MR.WIDTH) / 2);
  p.screen.y = Math.round(MR.HEIGHT / 2 - (p.screen.scale * p.camera.y * MR.HEIGHT) / 2);
  p.screen.w = Math.round((p.screen.scale * MR.ROAD_WIDTH * MR.WIDTH) / 2);
};

MR.polygon = function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
};

MR.roundRect = function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
};

// Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour for body shading.
MR.shade = function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = MR.clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = MR.clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = MR.clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
};

MR.makeRidge = function makeRidge(seed, peaks) {
  const rng = MR.makeRng(seed);
  const pts = [];
  for (let i = 0; i <= peaks; i++) pts.push(0.35 + rng() * 0.65);
  return pts;
};

MR.drawSky = function drawSky(ctx, G) {
  const circuit = G.track.circuit;
  const night = circuit.weather === 'night-rain';
  const grad = ctx.createLinearGradient(0, 0, 0, MR.HEIGHT * 0.62);
  grad.addColorStop(0, circuit.sky[0]);
  grad.addColorStop(0.55, circuit.sky[1]);
  grad.addColorStop(1, circuit.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, MR.WIDTH, MR.HEIGHT);

  if (night) {
    // Night rain sky: fixed stars, a pale moon, dim cloud banks.
    const starRng = MR.makeRng(20261203);
    ctx.fillStyle = 'rgba(230,238,250,0.85)';
    for (let i = 0; i < 110; i++) {
      const sx = starRng() * MR.WIDTH;
      const sy = starRng() * MR.HEIGHT * 0.42;
      const sr = 0.7 + starRng() * 1.5;
      ctx.globalAlpha = 0.35 + starRng() * 0.6;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const moonX = MR.WIDTH * 0.71 - (G.skyOffset * 0.3) % (MR.WIDTH * 0.3);
    const moonY = MR.HEIGHT * 0.16;
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 110);
    halo.addColorStop(0, 'rgba(200,218,245,0.4)');
    halo.addColorStop(1, 'rgba(200,218,245,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - 120, moonY - 120, 240, 240);
    ctx.fillStyle = circuit.sun;
    ctx.beginPath(); ctx.arc(moonX, moonY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,175,200,0.5)';
    ctx.beginPath(); ctx.arc(moonX - 9, moonY - 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(moonX + 11, moonY + 9, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(18,28,48,0.55)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 317 + 60 - G.skyOffset * (0.35 + (i % 3) * 0.2)) % (MR.WIDTH + 300) + MR.WIDTH + 300) % (MR.WIDTH + 300) - 150;
      const cy = 40 + (i % 3) * 34;
      const cw = 90 + (i % 3) * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.5, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - cw * 0.28, cy + 5, cw * 0.3, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + cw * 0.3, cy + 5, cw * 0.32, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    MR.drawRidge(ctx, G.ridgeFar, MR.HEIGHT * 0.52, 120, circuit.mountains, G.skyOffset * 0.5);
    MR.drawRidge(ctx, G.ridgeNear, MR.HEIGHT * 0.565, 74, circuit.hills, G.skyOffset * 1.1);
    return;
  }

  // Sun disc with a soft halo, drifting slowly against the curves.
  const sunX = MR.WIDTH * 0.79 - (G.skyOffset * 0.35) % (MR.WIDTH * 0.4);
  const sunY = MR.HEIGHT * 0.2;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 130);
  halo.addColorStop(0, 'rgba(255,244,190,0.55)');
  halo.addColorStop(1, 'rgba(255,244,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = circuit.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();

  // Clouds: soft puffs at two parallax depths.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + 90 - G.skyOffset * (0.4 + (i % 3) * 0.25)) % (MR.WIDTH + 260) + MR.WIDTH + 260) % (MR.WIDTH + 260) - 130;
    const cy = 52 + (i % 4) * 36;
    const cw = 64 + (i % 3) * 30;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw * 0.42, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.3, cy + 6, cw * 0.26, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.32, cy + 6, cw * 0.28, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.05, cy - 8, cw * 0.24, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  MR.drawRidge(ctx, G.ridgeFar, MR.HEIGHT * 0.52, 120, circuit.mountains, G.skyOffset * 0.5);
  MR.drawRidge(ctx, G.ridgeNear, MR.HEIGHT * 0.565, 74, circuit.hills, G.skyOffset * 1.1);
};

MR.drawRidge = function drawRidge(ctx, ridge, baseY, amp, color, offset) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  const n = ridge.length - 1;
  const shift = ((offset % MR.WIDTH) + MR.WIDTH) % MR.WIDTH;
  for (let pass = -1; pass <= 1; pass++) {
    for (let i = 0; i <= n; i++) {
      const x = pass * MR.WIDTH + (i / n) * MR.WIDTH - shift + (MR.WIDTH / n) * 0;
      const y = baseY - ridge[i] * amp;
      if (pass === -1 && i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.lineTo(MR.WIDTH, baseY);
  ctx.lineTo(0, baseY);
  ctx.closePath();
  ctx.fill();
};

MR.renderSegment = function renderSegment(ctx, G, segment) {
  const circuit = G.track.circuit;
  const p1 = segment.p1.screen;
  const p2 = segment.p2.screen;
  const alt = segment.color;

  ctx.fillStyle = circuit.ground[alt];
  ctx.fillRect(0, p2.y, MR.WIDTH, p1.y - p2.y);

  const r1 = p1.w * 0.14;
  const r2 = p2.w * 0.14;
  const rumble = circuit.rumble[alt];
  MR.polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rumble);
  MR.polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rumble);

  const wet = circuit.weather === 'night-rain';
  if (segment.index === 0) {
    MR.drawFinishLine(ctx, p1, p2);
  } else {
    MR.polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, wet ? (alt ? '#22252c' : '#272b33') : (alt ? '#3c4148' : '#43484f'));
    if (wet) {
      // Wet sheen: a pale reflective wash down the middle of the road.
      ctx.globalAlpha = 0.13;
      MR.polygon(ctx, p1.x - p1.w * 0.55, p1.y, p1.x + p1.w * 0.55, p1.y, p2.x + p2.w * 0.55, p2.y, p2.x - p2.w * 0.55, p2.y, '#9fc4e8');
      ctx.globalAlpha = 1;
    }
    // Skid marks: twin dark streaks through the drift corners.
    if (segment.skid) {
      ctx.globalAlpha = 0.34;
      [-0.36, 0.36].forEach(function (f) {
        const sw1 = p1.w * 0.085;
        const sw2 = p2.w * 0.085;
        MR.polygon(ctx, p1.x + f * p1.w - sw1, p1.y, p1.x + f * p1.w + sw1, p1.y, p2.x + f * p2.w + sw2, p2.y, p2.x + f * p2.w - sw2, p2.y, '#101216');
      });
      ctx.globalAlpha = 1;
    }
    if (alt === 0) {
      const l1 = p1.w * 0.02;
      const l2 = p2.w * 0.02;
      MR.polygon(ctx, p1.x - l1, p1.y, p1.x + l1, p1.y, p2.x + l2, p2.y, p2.x - l2, p2.y, '#e8e8e2');
      const e1 = p1.w * 0.985;
      const e2 = p2.w * 0.985;
      MR.polygon(ctx, p1.x - e1 - l1, p1.y, p1.x - e1 + l1, p1.y, p2.x - e2 + l2, p2.y, p2.x - e2 - l2, p2.y, '#dfe3e6');
      MR.polygon(ctx, p1.x + e1 - l1, p1.y, p1.x + e1 + l1, p1.y, p2.x + e2 + l2, p2.y, p2.x + e2 - l2, p2.y, '#dfe3e6');
    }
  }

  if (segment.fog > 0.01) {
    ctx.globalAlpha = segment.fog * 0.88;
    ctx.fillStyle = circuit.fog;
    ctx.fillRect(0, p2.y, MR.WIDTH, p1.y - p2.y);
    ctx.globalAlpha = 1;
  }
};

// Chequered start/finish band across the full road width.
MR.drawFinishLine = function drawFinishLine(ctx, p1, p2) {
  const cols = 10;
  const rows = 2;
  for (let r = 0; r < rows; r++) {
    const tA = r / rows;
    const tB = (r + 1) / rows;
    const yA = MR.lerp(p2.y, p1.y, tA);
    const yB = MR.lerp(p2.y, p1.y, tB);
    const xA = MR.lerp(p2.x, p1.x, tA);
    const xB = MR.lerp(p2.x, p1.x, tB);
    const wA = MR.lerp(p2.w, p1.w, tA);
    const wB = MR.lerp(p2.w, p1.w, tB);
    for (let c = 0; c < cols; c++) {
      const fA = -1 + (c / cols) * 2;
      const fB = -1 + ((c + 1) / cols) * 2;
      MR.polygon(
        ctx,
        xB + fA * wB, yB, xB + fB * wB, yB,
        xA + fB * wA, yA, xA + fA * wA, yA,
        (r + c) % 2 === 0 ? '#f5f5f0' : '#17191d'
      );
    }
  }
};

MR.drawGantry = function drawGantry(ctx, segment, G) {
  let p = segment.p1;
  if (p.camera.z <= MR.CAMERA_DEPTH) p = segment.p2;
  if (p.camera.z <= MR.CAMERA_DEPTH) return;
  const s = p.screen;
  const left = s.x - s.w * 1.08;
  const right = s.x + s.w * 1.08;
  const bannerH = MR.clamp(s.w * 0.42, 14, 118);
  const bannerBottom = s.y - s.w * 0.62;
  const bannerTop = bannerBottom - bannerH;
  const postW = MR.clamp(s.w * 0.055, 3, 26);
  ctx.fillStyle = '#141a26';
  ctx.fillRect(left - postW / 2, bannerTop, postW, s.y - bannerTop);
  ctx.fillRect(right - postW / 2, bannerTop, postW, s.y - bannerTop);
  ctx.fillStyle = '#101623';
  ctx.fillRect(left - postW, bannerTop, right - left + postW * 2, bannerH);
  // Chequered trim along the banner's lower edge.
  const sq = bannerH * 0.18;
  for (let x = left - postW, i = 0; x < right + postW; x += sq, i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f5f5f0' : '#17191d';
    ctx.fillRect(x, bannerBottom - sq, sq, sq);
  }
  ctx.fillStyle = '#ffd23e';
  ctx.font = '700 ' + Math.max(9, bannerH * 0.42) + 'px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MERIDIAN RUSH GP', (left + right) / 2, bannerTop + bannerH * 0.34);
  // Start-light cluster under the banner text: reds build during the
  // countdown, green once racing.
  const lr = Math.max(2.5, bannerH * 0.1);
  const ly = bannerTop + bannerH * 0.66;
  const litCount = G && G.state === 'countdown' ? (G.countdown > 2.25 ? 1 : G.countdown > 1.5 ? 2 : 3) : 0;
  for (let i = 0; i < 3; i++) {
    const lx = (left + right) / 2 + (i - 1) * lr * 3.1;
    ctx.fillStyle = '#0b0f16';
    ctx.beginPath(); ctx.arc(lx, ly, lr * 1.35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = G && G.state === 'countdown' ? (i < litCount ? '#ff2d2d' : 'rgba(255,255,255,0.16)') : '#2ecc71';
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
  }
  // Pennant flags on the posts.
  ctx.fillStyle = '#e33b2e';
  ctx.beginPath();
  ctx.moveTo(left, bannerTop);
  ctx.lineTo(left + postW * 2.4, bannerTop + bannerH * 0.16);
  ctx.lineTo(left, bannerTop + bannerH * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(right, bannerTop);
  ctx.lineTo(right - postW * 2.4, bannerTop + bannerH * 0.16);
  ctx.lineTo(right, bannerTop + bannerH * 0.32);
  ctx.closePath();
  ctx.fill();
};

MR.drawScenery = function drawScenery(ctx, type, x, y, h, text, sprite) {
  if (h < 3) return;
  ctx.save();
  ctx.translate(x, y);
  const u = h / 100; // unit: sprite drawn in a 100-tall box, ground at y=0
  if (type === 'palm') {
    ctx.strokeStyle = '#8a5a3b';
    ctx.lineWidth = 5 * u;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6 * u, -50 * u, 14 * u, -86 * u);
    ctx.stroke();
    ctx.strokeStyle = '#2e8b57';
    ctx.lineWidth = 4 * u;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * (0.08 + i * 0.17);
      ctx.beginPath();
      ctx.moveTo(14 * u, -86 * u);
      ctx.quadraticCurveTo(14 * u + Math.cos(a) * 26 * u, -86 * u + Math.sin(a) * 18 * u - 6 * u, 14 * u + Math.cos(a) * 40 * u, -86 * u + Math.sin(a) * 30 * u + 8 * u);
      ctx.stroke();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath(); ctx.arc(10 * u, -82 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(18 * u, -80 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'lighthouse') {
    ctx.fillStyle = 'rgba(255,240,170,0.16)';
    ctx.beginPath();
    ctx.moveTo(0, -92 * u);
    ctx.lineTo(120 * u, -108 * u);
    ctx.lineTo(120 * u, -70 * u);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f1ea';
    ctx.beginPath();
    ctx.moveTo(-13 * u, 0); ctx.lineTo(-8 * u, -78 * u); ctx.lineTo(8 * u, -78 * u); ctx.lineTo(13 * u, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#d64541';
    ctx.fillRect(-11.5 * u, -30 * u, 23 * u, 11 * u);
    ctx.fillRect(-9.5 * u, -56 * u, 19 * u, 10 * u);
    ctx.fillStyle = '#26303d';
    ctx.fillRect(-9 * u, -88 * u, 18 * u, 10 * u);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-5 * u, -86 * u, 10 * u, 6 * u);
    ctx.fillStyle = '#26303d';
    ctx.beginPath();
    ctx.moveTo(-11 * u, -88 * u); ctx.lineTo(0, -98 * u); ctx.lineTo(11 * u, -88 * u);
    ctx.closePath(); ctx.fill();
  } else if (type === 'harbour') {
    ctx.fillStyle = '#e8e2d4';
    ctx.fillRect(-34 * u, -42 * u, 30 * u, 42 * u);
    ctx.fillStyle = '#c65b4e';
    ctx.beginPath();
    ctx.moveTo(-37 * u, -42 * u); ctx.lineTo(-19 * u, -56 * u); ctx.lineTo(-1 * u, -42 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7fb2dd';
    ctx.fillRect(-29 * u, -34 * u, 8 * u, 9 * u);
    ctx.fillRect(-16 * u, -34 * u, 8 * u, 9 * u);
    ctx.fillStyle = '#5b6b7c';
    ctx.fillRect(4 * u, -64 * u, 5 * u, 64 * u);
    ctx.fillRect(4 * u, -64 * u, 34 * u, 5 * u);
    ctx.strokeStyle = '#5b6b7c';
    ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.moveTo(34 * u, -59 * u); ctx.lineTo(34 * u, -40 * u); ctx.stroke();
    ctx.fillStyle = '#d64541';
    ctx.fillRect(28 * u, -40 * u, 12 * u, 9 * u);
    ctx.fillStyle = '#2f6fb2';
    ctx.fillRect(6 * u, -12 * u, 16 * u, 12 * u);
  } else if (type === 'buoy') {
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(-2 * u, -34 * u, 4 * u, 34 * u);
    ctx.fillStyle = '#d64541';
    ctx.beginPath(); ctx.arc(0, -40 * u, 8 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4f1ea';
    ctx.fillRect(-8 * u, -42 * u, 16 * u, 4 * u);
  } else if (type === 'cactus') {
    ctx.fillStyle = '#2e8b57';
    MR.roundRect(ctx, -6 * u, -78 * u, 12 * u, 78 * u, 6 * u); ctx.fill();
    MR.roundRect(ctx, -24 * u, -58 * u, 9 * u, 30 * u, 4 * u); ctx.fill();
    MR.roundRect(ctx, -24 * u, -36 * u, 20 * u, 8 * u, 4 * u); ctx.fill();
    MR.roundRect(ctx, 15 * u, -66 * u, 9 * u, 34 * u, 4 * u); ctx.fill();
    MR.roundRect(ctx, 4 * u, -40 * u, 20 * u, 8 * u, 4 * u); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(0, -80 * u, 4 * u, 0, Math.PI * 2); ctx.fill();
  } else if (type === 'mesa') {
    ctx.fillStyle = '#a85f3d';
    ctx.beginPath();
    ctx.moveTo(-70 * u, 0); ctx.lineTo(-44 * u, -64 * u); ctx.lineTo(44 * u, -64 * u); ctx.lineTo(70 * u, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c97a4b';
    ctx.fillRect(-44 * u, -64 * u, 88 * u, 9 * u);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(-58 * u, -34 * u, 116 * u, 7 * u);
    ctx.fillRect(-64 * u, -16 * u, 128 * u, 6 * u);
  } else if (type === 'arch') {
    ctx.fillStyle = '#b06a42';
    ctx.fillRect(-38 * u, -52 * u, 15 * u, 52 * u);
    ctx.fillRect(23 * u, -52 * u, 15 * u, 52 * u);
    ctx.beginPath();
    ctx.moveTo(-42 * u, -52 * u); ctx.lineTo(42 * u, -52 * u); ctx.lineTo(36 * u, -72 * u); ctx.lineTo(-36 * u, -72 * u);
    ctx.closePath(); ctx.fill();
  } else if (type === 'pine') {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-3 * u, -16 * u, 6 * u, 16 * u);
    ctx.fillStyle = '#22663f';
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * u;
      const base = (-14 - i * 20) * u;
      ctx.beginPath();
      ctx.moveTo(-w / 2, base); ctx.lineTo(0, base - 30 * u); ctx.lineTo(w / 2, base);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(-6 * u, -86 * u); ctx.lineTo(0, -96 * u); ctx.lineTo(6 * u, -86 * u);
    ctx.closePath(); ctx.fill();
  } else if (type === 'cabin') {
    ctx.fillStyle = '#8a5a3b';
    ctx.fillRect(-30 * u, -34 * u, 60 * u, 34 * u);
    ctx.fillStyle = '#5b3a22';
    ctx.beginPath();
    ctx.moveTo(-36 * u, -34 * u); ctx.lineTo(0, -58 * u); ctx.lineTo(36 * u, -34 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8eef2';
    ctx.beginPath();
    ctx.moveTo(-36 * u, -34 * u); ctx.lineTo(0, -58 * u); ctx.lineTo(36 * u, -34 * u); ctx.lineTo(30 * u, -34 * u); ctx.lineTo(0, -52 * u); ctx.lineTo(-30 * u, -34 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-18 * u, -26 * u, 11 * u, 11 * u);
    ctx.fillRect(8 * u, -26 * u, 11 * u, 11 * u);
    ctx.fillStyle = '#4a2f1c';
    ctx.fillRect(-5 * u, -20 * u, 10 * u, 20 * u);
  } else if (type === 'snowrock' || type === 'rock') {
    ctx.fillStyle = '#7d8590';
    ctx.beginPath();
    ctx.moveTo(-26 * u, 0); ctx.lineTo(-12 * u, -30 * u); ctx.lineTo(8 * u, -38 * u); ctx.lineTo(26 * u, -10 * u); ctx.lineTo(28 * u, 0);
    ctx.closePath(); ctx.fill();
    if (type === 'snowrock') {
      ctx.fillStyle = '#f2f7fa';
      ctx.beginPath();
      ctx.moveTo(-12 * u, -30 * u); ctx.lineTo(8 * u, -38 * u); ctx.lineTo(18 * u, -24 * u); ctx.lineTo(2 * u, -26 * u); ctx.lineTo(-8 * u, -20 * u);
      ctx.closePath(); ctx.fill();
    }
  } else if (type === 'sign') {
    ctx.fillStyle = '#4a4f57';
    ctx.fillRect(-2 * u, -40 * u, 4 * u, 40 * u);
    ctx.fillStyle = '#101623';
    ctx.fillRect(-26 * u, -58 * u, 52 * u, 20 * u);
    ctx.strokeStyle = '#e8e3d8';
    ctx.lineWidth = 1.6 * u;
    ctx.strokeRect(-26 * u, -58 * u, 52 * u, 20 * u);
    if (h > 46) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = '700 ' + 8 * u + 'px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MERIDIAN GP', 0, -44 * u);
    }
  } else if (type === 'grandstand') {
    // Tiered stand: crowd dots in team colours, a roof and pennant flags.
    ctx.fillStyle = '#39424f';
    ctx.fillRect(-62 * u, -46 * u, 124 * u, 46 * u);
    ctx.fillStyle = '#2b333f';
    ctx.fillRect(-62 * u, -46 * u, 124 * u, 6 * u);
    const crowd = ['#e33b2e', '#ffd23e', '#38bdf8', '#f4f6f8', '#2ecc71', '#f97316', '#ec4899', '#8b5cf6'];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 16; col++) {
        ctx.fillStyle = crowd[(row * 7 + col * 13 + ((col * row) % 5)) % crowd.length];
        ctx.beginPath();
        ctx.arc((-54 + col * 7.2) * u, (-38 + row * 8.5) * u, 2.5 * u, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#141a26';
    ctx.beginPath();
    ctx.moveTo(-70 * u, -46 * u); ctx.lineTo(70 * u, -46 * u); ctx.lineTo(58 * u, -60 * u); ctx.lineTo(-58 * u, -60 * u);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-58 * u, -60 * u, 116 * u, 3.5 * u);
    for (let f = 0; f < 5; f++) {
      const fx = (-48 + f * 24) * u;
      ctx.strokeStyle = '#e8eef5';
      ctx.lineWidth = 1.6 * u;
      ctx.beginPath(); ctx.moveTo(fx, -60 * u); ctx.lineTo(fx, -74 * u); ctx.stroke();
      ctx.fillStyle = crowd[f % crowd.length];
      ctx.beginPath();
      ctx.moveTo(fx, -74 * u); ctx.lineTo(fx + 11 * u, -70.5 * u); ctx.lineTo(fx, -67 * u);
      ctx.closePath(); ctx.fill();
    }
    if (h > 60) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 ' + 8 * u + 'px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MERIDIAN GP', 0, -49 * u);
    }
  } else if (type === 'brakeboard') {
    // Braking distance board: 150 / 100 / 50 before a named corner.
    ctx.fillStyle = '#4a4f57';
    ctx.fillRect(-2 * u, -34 * u, 4 * u, 34 * u);
    ctx.fillStyle = '#f5f5f0';
    MR.roundRect(ctx, -17 * u, -62 * u, 34 * u, 30 * u, 3 * u); ctx.fill();
    ctx.strokeStyle = '#d64541';
    ctx.lineWidth = 3 * u;
    MR.roundRect(ctx, -17 * u, -62 * u, 34 * u, 30 * u, 3 * u); ctx.stroke();
    ctx.fillStyle = '#141a26';
    ctx.font = '800 ' + 19 * u + 'px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text || '100', 0, -46 * u);
  } else if (type === 'chevron') {
    // Yellow chevron board pointing through the turn.
    const dir = sprite && sprite.dir ? sprite.dir : 1;
    ctx.fillStyle = '#4a4f57';
    ctx.fillRect(-2 * u, -30 * u, 4 * u, 30 * u);
    ctx.fillStyle = '#f7b500';
    MR.roundRect(ctx, -24 * u, -56 * u, 48 * u, 28 * u, 3 * u); ctx.fill();
    ctx.strokeStyle = '#141a26';
    ctx.lineWidth = 2.2 * u;
    MR.roundRect(ctx, -24 * u, -56 * u, 48 * u, 28 * u, 3 * u); ctx.stroke();
    ctx.strokeStyle = '#141a26';
    ctx.lineWidth = 5.5 * u;
    ctx.lineCap = 'round';
    [-13, 1].forEach(function (cx) {
      ctx.beginPath();
      ctx.moveTo((cx - 6 * dir) * u, -50 * u);
      ctx.lineTo((cx + 6 * dir) * u, -42 * u);
      ctx.lineTo((cx - 6 * dir) * u, -34 * u);
      ctx.stroke();
    });
    ctx.lineCap = 'butt';
  } else if (type === 'tyres') {
    // Tyre stack guarding a corner apex.
    for (let t = 0; t < 3; t++) {
      const ty = (-8 - t * 11) * u;
      ctx.fillStyle = t === 2 ? '#d64541' : '#1c2129';
      ctx.beginPath(); ctx.ellipse(0, ty, 15 * u, 6.5 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#39404a';
      ctx.beginPath(); ctx.ellipse(0, ty - 1.5 * u, 7.5 * u, 3 * u, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (type === 'billboard') {
    ctx.fillStyle = '#4a4f57';
    ctx.fillRect(-30 * u, -34 * u, 5 * u, 34 * u);
    ctx.fillRect(25 * u, -34 * u, 5 * u, 34 * u);
    ctx.fillStyle = '#101623';
    ctx.fillRect(-52 * u, -78 * u, 104 * u, 46 * u);
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2.4 * u;
    ctx.strokeRect(-52 * u, -78 * u, 104 * u, 46 * u);
    ctx.fillStyle = '#ffd23e';
    ctx.textAlign = 'center';
    const label = text || 'MERIDIAN GP';
    ctx.font = '700 ' + (label.length > 14 ? 10.5 : 13) * u + 'px "Segoe UI", Arial, sans-serif';
    ctx.fillText(label, 0, -48 * u);
    ctx.fillStyle = '#e8e3d8';
    ctx.font = '700 ' + 7.5 * u + 'px Arial, sans-serif';
    ctx.fillText('MERIDIAN RUSH GP', 0, -37 * u);
  }
  ctx.restore();
};

// Rear-view car, drawn centred at (x, y) with the tyres resting on y.
// Gradient-shaded bodywork, rimmed wheels under dark arches, flaring brake
// lamps; opts.boosting adds exhaust flames and sparks, opts.drifting throws
// tyre smoke off the rear wheels.
MR.drawCarShape = function drawCarShape(ctx, x, y, w, style, body, trim, glass, name, braking, opts) {
  if (w < 4) return;
  opts = opts || {};
  const aspect = style === 'hatch' ? 0.6 : style === 'v8' ? 0.52 : 0.47;
  const h = w * aspect;
  ctx.save();
  ctx.translate(x, y);

  // Ground shadow: a wide soft ellipse under a darker core, grounding
  // every car on the road.
  ctx.fillStyle = 'rgba(8,11,17,0.26)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.005, w * 0.66, h * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(8,11,17,0.5)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.015, w * 0.54, h * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wet-road reflection: the body colour and tail lamps smear down the
  // slick surface toward the camera.
  if (opts.wet && w > 18) {
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, h * 0.16, w * 0.42, h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#ff4d4d';
    [-0.32, 0.32].forEach(function (f) {
      ctx.beginPath();
      ctx.ellipse(f * w, h * 0.2, w * 0.07, h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  // Headlight pools on the road ahead at night (drawn before the shell
  // so the car sits in its own light).
  if (opts.night && w > 18) {
    [-0.3, 0.3].forEach(function (f) {
      const grad = ctx.createLinearGradient(0, -h * 0.75, 0, -h * 2.1);
      grad.addColorStop(0, 'rgba(255,236,170,0.34)');
      grad.addColorStop(1, 'rgba(255,236,170,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(f * w - w * 0.05, -h * 0.72);
      ctx.lineTo(f * w + w * 0.05, -h * 0.72);
      ctx.lineTo(f * w + w * 0.3, -h * 2.1);
      ctx.lineTo(f * w - w * 0.3, -h * 2.1);
      ctx.closePath();
      ctx.fill();
    });
  }

  // Tyre smoke while drifting: layered puffs spilling off the rear wheels.
  if (opts.drifting && w > 26) {
    const puffs = [[-0.42, 0.02, 0.16, 0.3], [-0.55, 0.1, 0.22, 0.24], [-0.3, 0.14, 0.13, 0.2], [0.42, 0.02, 0.16, 0.3], [0.55, 0.1, 0.22, 0.24], [0.3, 0.16, 0.12, 0.18], [0, 0.05, 0.2, 0.16]];
    puffs.forEach(function (pf) {
      ctx.fillStyle = 'rgba(238,241,245,' + pf[3] + ')';
      ctx.beginPath();
      ctx.arc(pf[0] * w, -pf[1] * h, pf[2] * w * 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Body shell per silhouette, shaded with a vertical gradient.
  const bodyGrad = ctx.createLinearGradient(0, -h * 1.05, 0, 0);
  bodyGrad.addColorStop(0, MR.shade(body, 52));
  bodyGrad.addColorStop(0.45, body);
  bodyGrad.addColorStop(1, MR.shade(body, -56));
  ctx.fillStyle = bodyGrad;
  if (style === 'gt') {
    MR.roundRect(ctx, -w * 0.5, -h * 0.72, w, h * 0.62, w * 0.09); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * 0.72);
    ctx.lineTo(-w * 0.22, -h * 1.0);
    ctx.lineTo(w * 0.22, -h * 1.0);
    ctx.lineTo(w * 0.3, -h * 0.72);
    ctx.closePath(); ctx.fill();
    // Rear wing on struts.
    ctx.fillStyle = '#1c2129';
    ctx.fillRect(-w * 0.2, -h * 1.14, w * 0.045, h * 0.18);
    ctx.fillRect(w * 0.155, -h * 1.14, w * 0.045, h * 0.18);
    ctx.fillStyle = bodyGrad;
    MR.roundRect(ctx, -w * 0.54, -h * 1.24, w * 1.08, h * 0.13, w * 0.03); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-w * 0.54, -h * 1.24, w * 1.08, h * 0.035);
    ctx.fillStyle = '#1c2129';
    ctx.fillRect(-w * 0.54, -h * 1.24, w * 0.035, h * 0.2);
    ctx.fillRect(w * 0.505, -h * 1.24, w * 0.035, h * 0.2);
  } else if (style === 'hatch') {
    MR.roundRect(ctx, -w * 0.47, -h * 0.66, w * 0.94, h * 0.56, w * 0.08); ctx.fill();
    MR.roundRect(ctx, -w * 0.34, -h * 1.02, w * 0.68, h * 0.42, w * 0.07); ctx.fill();
    ctx.fillStyle = '#1c2129';
    MR.roundRect(ctx, -w * 0.4, -h * 1.1, w * 0.8, h * 0.09, w * 0.02); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(-w * 0.4, -h * 1.1, w * 0.8, h * 0.025);
  } else {
    // Bruiser V8: boxy haunches, narrow cabin, lip spoiler.
    MR.roundRect(ctx, -w * 0.52, -h * 0.7, w * 1.04, h * 0.6, w * 0.05); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w * 0.26, -h * 0.7);
    ctx.lineTo(-w * 0.2, -h * 0.98);
    ctx.lineTo(w * 0.2, -h * 0.98);
    ctx.lineTo(w * 0.26, -h * 0.7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c2129';
    ctx.fillRect(-w * 0.52, -h * 0.78, w * 1.04, h * 0.07);
  }

  // Shoulder highlight, side shade and lower-body shade give the shell
  // its volume.
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.fillRect(-w * 0.47, -h * 0.7, w * 0.94, h * 0.05);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(-w * 0.47, -h * 0.66, w * 0.09, h * 0.5);
  ctx.fillRect(w * 0.38, -h * 0.66, w * 0.09, h * 0.5);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-w * 0.47, -h * 0.2, w * 0.94, h * 0.09);

  // Wheels drawn over the shell's lower corners so the rims read: dark
  // arch shading, tyre, bright rim with spokes and hub.
  const ww = w * 0.145;
  const wh = h * 0.4;
  [-1, 1].forEach(function (side) {
    const wx = side < 0 ? -w * 0.5 : w * 0.5 - ww;
    const cx = wx + ww / 2;
    ctx.fillStyle = 'rgba(8,10,14,0.5)';
    ctx.beginPath();
    ctx.ellipse(cx, -wh * 0.52, ww * 0.78, wh * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14171c';
    MR.roundRect(ctx, wx, -wh, ww, wh, ww * 0.22); ctx.fill();
    if (w > 20) {
      ctx.fillStyle = '#d5dde6';
      ctx.beginPath(); ctx.arc(cx, -wh * 0.46, ww * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5b6672';
      ctx.lineWidth = Math.max(1, ww * 0.08);
      for (let sp = 0; sp < 3; sp++) {
        const a = sp * (Math.PI * 2 / 3) + 0.5;
        ctx.beginPath();
        ctx.moveTo(cx, -wh * 0.46);
        ctx.lineTo(cx + Math.cos(a) * ww * 0.3, -wh * 0.46 + Math.sin(a) * ww * 0.3);
        ctx.stroke();
      }
      ctx.fillStyle = '#39404a';
      ctx.beginPath(); ctx.arc(cx, -wh * 0.46, ww * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  });

  // Glass with a sky gradient and a bright roof edge.
  const glassGrad = ctx.createLinearGradient(0, -h, 0, -h * 0.7);
  glassGrad.addColorStop(0, '#eaf7ff');
  glassGrad.addColorStop(1, glass);
  ctx.fillStyle = glassGrad;
  if (style === 'hatch') MR.roundRect(ctx, -w * 0.28, -h * 0.96, w * 0.56, h * 0.26, w * 0.03);
  else MR.roundRect(ctx, -w * 0.2, -h * 0.95, w * 0.4, h * 0.2, w * 0.03);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  if (style === 'hatch') ctx.fillRect(-w * 0.28, -h * 0.96, w * 0.56, h * 0.04);
  else ctx.fillRect(-w * 0.2, -h * 0.95, w * 0.4, h * 0.035);

  // Racing stripe.
  ctx.fillStyle = trim;
  const stripeW = style === 'v8' ? w * 0.2 : w * 0.13;
  ctx.fillRect(-stripeW / 2, -h * 0.72, stripeW, h * 0.6);

  // Taillights and plate. Under braking they flare with a wide red glow;
  // at night they always burn through the rain.
  if (braking || opts.night) {
    [-0.34, 0.34].forEach(function (f) {
      const glow = ctx.createRadialGradient(f * w, -h * 0.43, 2, f * w, -h * 0.43, w * 0.2);
      glow.addColorStop(0, braking ? 'rgba(255,40,40,0.75)' : 'rgba(255,60,60,0.45)');
      glow.addColorStop(1, 'rgba(255,40,40,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(f * w - w * 0.2, -h * 0.43 - w * 0.2, w * 0.4, w * 0.4);
    });
  }
  ctx.fillStyle = braking ? '#ff1f1f' : '#ff4d4d';
  if (style === 'v8') {
    ctx.beginPath(); ctx.arc(-w * 0.36, -h * 0.42, w * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-w * 0.24, -h * 0.42, w * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 0.24, -h * 0.42, w * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 0.36, -h * 0.42, w * 0.045, 0, Math.PI * 2); ctx.fill();
  } else {
    MR.roundRect(ctx, -w * 0.44, -h * 0.48, w * 0.2, h * 0.1, w * 0.02); ctx.fill();
    MR.roundRect(ctx, w * 0.24, -h * 0.48, w * 0.2, h * 0.1, w * 0.02); ctx.fill();
  }
  if (braking) {
    ctx.fillStyle = '#ffe3e3';
    ctx.fillRect(-w * 0.4, -h * 0.455, w * 0.12, h * 0.045);
    ctx.fillRect(w * 0.28, -h * 0.455, w * 0.12, h * 0.045);
  }
  ctx.fillStyle = '#f4f6f8';
  ctx.fillRect(-w * 0.07, -h * 0.3, w * 0.14, h * 0.09);
  // Exhausts: bright rims, dark throats.
  [-0.3, 0.23].forEach(function (f) {
    ctx.fillStyle = '#c8d2dc';
    ctx.fillRect(f * w, -h * 0.145, w * 0.07, h * 0.055);
    ctx.fillStyle = '#2b333f';
    ctx.fillRect(f * w + w * 0.012, -h * 0.132, w * 0.046, h * 0.03);
  });

  // Boost flames with a blue-hot core, plus a spray of sparks.
  if (opts.boosting) {
    [-0.265, 0.265].forEach(function (f) {
      const ex = f * w;
      const ey = -h * 0.12;
      ctx.fillStyle = 'rgba(251,133,0,0.9)';
      ctx.beginPath();
      ctx.moveTo(ex - w * 0.06, ey);
      ctx.quadraticCurveTo(ex - w * 0.045, ey + h * 0.2, ex, ey + h * 0.31);
      ctx.quadraticCurveTo(ex + w * 0.045, ey + h * 0.2, ex + w * 0.06, ey);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23e';
      ctx.beginPath();
      ctx.moveTo(ex - w * 0.037, ey);
      ctx.quadraticCurveTo(ex, ey + h * 0.22, ex + w * 0.037, ey);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.moveTo(ex - w * 0.017, ey);
      ctx.quadraticCurveTo(ex, ey + h * 0.13, ex + w * 0.017, ey);
      ctx.closePath(); ctx.fill();
    });
    ctx.strokeStyle = 'rgba(255,214,64,0.95)';
    ctx.lineWidth = Math.max(1.2, w * 0.008);
    [[-0.3, 0.3], [-0.18, 0.42], [0.22, 0.36], [0.34, 0.26], [0.05, 0.48]].forEach(function (sp) {
      ctx.beginPath();
      ctx.moveTo(sp[0] * w, -h * 0.1);
      ctx.lineTo(sp[0] * w * 1.25, -h * 0.1 + h * sp[1]);
      ctx.stroke();
    });
  }

  ctx.restore();

  // Rival name label.
  if (name && w > 40) {
    const fontSize = MR.clamp(w * 0.17, 10, 24);
    ctx.font = '700 ' + fontSize + 'px "Segoe UI", Arial, sans-serif';
    const tw = ctx.measureText(name).width;
    const lx = x - tw / 2 - 7;
    const ly = y - h * 1.32 - fontSize - 6;
    ctx.fillStyle = 'rgba(10,16,28,0.78)';
    MR.roundRect(ctx, lx, ly, tw + 14, fontSize + 8, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, x, ly + (fontSize + 8) / 2 + 1);
  }
};

MR.renderRace = function renderRace(ctx, G) {
  const track = G.track;
  // Camera position wraps inside the current lap; totalDist runs past it.
  const rawPosition = G.player.totalDist - MR.PLAYER_Z;
  const position = ((rawPosition % track.trackLength) + track.trackLength) % track.trackLength;
  const baseSegment = MR.findSegment(track, position);
  const basePercent = (position % MR.SEGMENT_LENGTH) / MR.SEGMENT_LENGTH;
  const playerSegment = MR.findSegment(track, position + MR.PLAYER_Z);
  const playerPercent = ((position + MR.PLAYER_Z) % MR.SEGMENT_LENGTH) / MR.SEGMENT_LENGTH;
  const playerY = MR.lerp(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
  const shakeY = G.shake > 0 ? (G.rng() - 0.5) * G.shake * 14 : 0;
  const cameraY = playerY + MR.CAMERA_HEIGHT + shakeY;

  MR.drawSky(ctx, G);

  // Assign rivals to segments for this frame.
  track.segments.forEach(function (s) { s.cars.length = 0; });
  G.rivals.forEach(function (rival) {
    MR.findSegment(track, rival.totalDist).cars.push(rival);
  });

  let maxy = MR.HEIGHT;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  for (let n = 0; n < MR.DRAW_DISTANCE; n++) {
    const segment = MR.segmentAt(track, baseSegment.index + n);
    segment.looped = segment.index < baseSegment.index;
    segment.fog = 1 - Math.exp(-MR.FOG_DENSITY * Math.pow(n / MR.DRAW_DISTANCE, 2.2));
    segment.clip = maxy;
    const camZ = position - (segment.looped ? track.trackLength : 0);
    MR.project(segment.p1, G.player.x * MR.ROAD_WIDTH - x, cameraY, camZ);
    MR.project(segment.p2, G.player.x * MR.ROAD_WIDTH - x - dx, cameraY, camZ);
    x += dx;
    dx += segment.curve;
    if (segment.p1.camera.z <= MR.CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxy) continue;
    MR.renderSegment(ctx, G, segment);
    maxy = segment.p1.screen.y;
  }

  // Scenery, gantry and rival cars, far to near.
  for (let n = MR.DRAW_DISTANCE - 1; n > 0; n--) {
    const segment = MR.segmentAt(track, baseSegment.index + n);
    if (segment.p1.camera.z <= MR.CAMERA_DEPTH) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, MR.WIDTH, segment.clip);
    ctx.clip();
    if (segment.gantry) MR.drawGantry(ctx, segment, G);
    segment.sprites.forEach(function (sprite) {
      const scale = segment.p1.screen.scale;
      const destX = segment.p1.screen.x + scale * sprite.offset * MR.ROAD_WIDTH * (MR.WIDTH / 2);
      const destY = segment.p1.screen.y;
      const h = scale * (MR.HEIGHT / 2) * 620 * (sprite.scale || 1);
      MR.drawScenery(ctx, sprite.type, destX, destY, h, sprite.text, sprite);
    });
    const cars = segment.cars.slice().sort(function (a, b) { return b.totalDist - a.totalDist; });
    cars.forEach(function (rival) {
      const percent = (rival.totalDist % MR.SEGMENT_LENGTH) / MR.SEGMENT_LENGTH;
      const scale = MR.lerp(segment.p1.screen.scale, segment.p2.screen.scale, percent);
      const destX = MR.lerp(segment.p1.screen.x, segment.p2.screen.x, percent) + scale * rival.x * MR.ROAD_WIDTH * (MR.WIDTH / 2);
      const destY = MR.lerp(segment.p1.screen.y, segment.p2.screen.y, percent);
      const destW = scale * MR.ROAD_WIDTH * (MR.WIDTH / 2) * 0.3;
      const rivalDrifting = Math.abs(segment.curve) > 3.3 && rival.speed > MR.MAX_SPEED * 0.48;
      const wetNight = G.track.circuit.weather === 'night-rain';
      // Nameplates show only in the race itself: none bleed through the
      // menu cards or the results table.
      const label = (G.state === 'race' || G.state === 'countdown' || G.state === 'paused') ? rival.name : null;
      MR.drawCarShape(ctx, destX, destY, destW, rival.style, rival.body, rival.trim, '#cfe8ff', label, rival.braking, { drifting: rivalDrifting, wet: wetNight, night: wetNight });
    });
    ctx.restore();
  }

  MR.drawPlayerCar(ctx, G);
  MR.drawParticles(ctx, G);
  if (G.track.circuit.weather === 'night-rain') MR.drawRain(ctx, G);
  MR.drawSpeedLines(ctx, G);

  // Soft vignette keeps the eye on the road.
  const vg = ctx.createRadialGradient(MR.WIDTH / 2, MR.HEIGHT / 2, MR.HEIGHT * 0.55, MR.WIDTH / 2, MR.HEIGHT / 2, MR.HEIGHT * 1.05);
  vg.addColorStop(0, 'rgba(8,12,20,0)');
  vg.addColorStop(1, 'rgba(8,12,20,0.22)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, MR.WIDTH, MR.HEIGHT);
};

MR.playerCarGeometry = function playerCarGeometry(G) {
  // A fifth smaller than the old sprite so the whole car — wing, wheels
  // and boost flames — sits inside the frame and clear of the HUD bars.
  const w = MR.WIDTH * 0.212;
  const bounce = Math.sin(G.player.totalDist * 0.012) * (G.player.speed / MR.MAX_SPEED) * 3 + (G.offroad ? Math.sin(G.frame * 1.7) * 2.4 : 0);
  const x = MR.WIDTH / 2 + G.steerVisual * 26;
  const y = MR.HEIGHT - 24 + bounce;
  return { x: x, y: y, w: w };
};

MR.drawPlayerCar = function drawPlayerCar(ctx, G) {
  const geo = MR.playerCarGeometry(G);
  ctx.save();
  ctx.translate(geo.x, geo.y);
  const lean = G.steerVisual * 0.045 + (G.drifting ? G.steerVisual * 0.09 : 0);
  ctx.rotate(lean);
  ctx.translate(-geo.x, -geo.y);
  const wetNight = G.track.circuit.weather === 'night-rain';
  MR.drawCarShape(ctx, geo.x, geo.y, geo.w, G.car.style, G.car.body, G.car.trim, G.car.glass, null, G.braking, { boosting: G.boostTime > 0, drifting: G.drifting, wet: wetNight, night: wetNight });
  ctx.restore();
};

// Particles live in screen space around the player car's rear wheels.
MR.drawParticles = function drawParticles(ctx, G) {
  const geo = MR.playerCarGeometry(G);
  G.particles.forEach(function (p) {
    const t = p.age / p.life;
    const px = geo.x + (p.x - G.player.x) * 140 + (p.vx || 0) * p.age * 150 + (p.x < G.player.x ? -geo.w * 0.3 : geo.w * 0.3);
    const py = geo.y - 6 - p.age * 46;
    const r = (8 + t * 34) * (p.size || 1);
    if (p.kind === 'smoke') {
      ctx.fillStyle = 'rgba(235,238,242,' + (0.42 * (1 - t)) + ')';
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = 'rgba(196,164,110,' + (0.45 * (1 - t)) + ')';
      ctx.beginPath(); ctx.arc(px, py, r * 0.8, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.strokeStyle = 'rgba(255,214,64,' + (1 - t) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (p.vx || 0) * 26, py - 12 - t * 18);
      ctx.stroke();
    } else if (p.kind === 'flame') {
      ctx.fillStyle = 'rgba(251,133,0,' + (0.5 * (1 - t)) + ')';
      ctx.beginPath(); ctx.arc(px, py + 8, r * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  });
};

// Rain streaks slanting through the headlights. Seeded by frame so a
// frozen screenshot reproduces exactly.
MR.drawRain = function drawRain(ctx, G) {
  const rng = MR.makeRng(5000 + G.frame * 31);
  ctx.strokeStyle = 'rgba(185,214,245,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 150; i++) {
    const rx = rng() * (MR.WIDTH + 80) - 40;
    const ry = rng() * MR.HEIGHT;
    const len = 16 + rng() * 22;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - len * 0.22, ry + len);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,238,255,0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 40; i++) {
    const rx = rng() * (MR.WIDTH + 80) - 40;
    const ry = rng() * MR.HEIGHT;
    const len = 26 + rng() * 26;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - len * 0.22, ry + len);
  }
  ctx.stroke();
};

MR.drawSpeedLines = function drawSpeedLines(ctx, G) {
  const speedPercent = G.player.speed / (MR.MAX_SPEED * G.car.topSpeed);
  const intensity = G.boostTime > 0 ? 1 : MR.clamp((speedPercent - 0.7) / 0.3, 0, 1);
  if (intensity <= 0.02) return;
  const rng = MR.makeRng(9000 + G.frame * 17);
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.3 * intensity) + ')';
  ctx.lineWidth = 2.2;
  const cx = MR.WIDTH / 2;
  const cy = MR.HEIGHT * 0.46;
  for (let i = 0; i < 22; i++) {
    const side = rng() < 0.5 ? -1 : 1;
    const y = MR.HEIGHT * 0.42 + rng() * MR.HEIGHT * 0.58;
    const x = side < 0 ? rng() * MR.WIDTH * 0.22 : MR.WIDTH - rng() * MR.WIDTH * 0.22;
    const len = 40 + rng() * 110 * intensity;
    const ang = Math.atan2(y - cy, x - cx);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.35);
    ctx.stroke();
  }
};
