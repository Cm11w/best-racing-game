// hud.js — race HUD, minimap, banners, the car/circuit menu and results.
// Panels stay at the screen edges so the road owns the middle of the frame.
window.MR = window.MR || {};

MR.panel = function panel(ctx, x, y, w, h, r) {
  ctx.fillStyle = 'rgba(9,15,26,0.84)';
  MR.roundRect(ctx, x, y, w, h, r || 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
};

MR.text = function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = (weight || 700) + ' ' + size + 'px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
};

MR.setBanner = function setBanner(G, str, seconds) {
  G.banner = { text: str, t: seconds || 2.2 };
};

MR.drawMinimap = function drawMinimap(ctx, track, x, y, w, h, racers, playerRef) {
  const pts = track.mapPoints;
  function px(p) { return x + p.x * w; }
  function py(p) { return y + p.y * h; }
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(6,10,18,0.9)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(px(p), py(p)); else ctx.lineTo(px(p), py(p)); });
  ctx.closePath();
  ctx.stroke();
  ctx.strokeStyle = '#f2f5f8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(px(p), py(p)); else ctx.lineTo(px(p), py(p)); });
  ctx.closePath();
  ctx.stroke();
  // Start/finish marker.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(px(pts[0]), py(pts[0]), 4.5, 0, Math.PI * 2);
  ctx.fill();
  if (racers) {
    racers.forEach(function (r) {
      const idx = Math.floor((((r.totalDist % track.trackLength) + track.trackLength) % track.trackLength) / MR.SEGMENT_LENGTH) % track.total;
      const p = pts[idx];
      if (r === playerRef) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(px(p), py(p), 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = r.bodyColor || '#e33b2e';
        ctx.beginPath(); ctx.arc(px(p), py(p), 4.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = r.bodyColor || r.body || '#cccccc';
        ctx.beginPath(); ctx.arc(px(p), py(p), 3.6, 0, Math.PI * 2); ctx.fill();
      }
    });
  }
};

MR.drawHud = function drawHud(ctx, G) {
  const player = G.player;
  const lap = Math.min(MR.LAPS_TOTAL, Math.floor(player.totalDist / G.track.trackLength) + 1);

  // Lap / position panel.
  MR.panel(ctx, 16, 14, 290, 118);
  MR.text(ctx, 'LAP', 34, 38, 19, '#9fb3c8');
  MR.text(ctx, 'POS', 180, 38, 19, '#9fb3c8');
  MR.text(ctx, lap + ' / ' + MR.LAPS_TOTAL, 34, 82, 50, '#ffffff');
  MR.text(ctx, G.position + ' / 8', 180, 82, 50, '#ffffff');
  MR.text(ctx, G.gapText || '', 34, 118, 16, '#ffd23e', 'left', 600);

  // Race clock panel.
  MR.panel(ctx, 452, 14, 376, 92);
  MR.text(ctx, MR.formatTime(G.raceTime), 640, 46, 44, '#ffffff', 'center');
  MR.text(ctx, 'BEST LAP ' + MR.formatTime(G.bestLap), 640, 84, 19, '#9fb3c8', 'center', 600);

  // Minimap panel with the next named corner.
  MR.panel(ctx, 994, 14, 270, 206);
  MR.text(ctx, G.track.circuit.name.toUpperCase(), 1129, 36, 18, '#e8eef5', 'center');
  const racers = G.rivals.concat([player]);
  MR.drawMinimap(ctx, G.track, 1024, 52, 210, 118, racers, player);
  const segIndex = Math.floor((((player.totalDist % G.track.trackLength) + G.track.trackLength) % G.track.trackLength) / MR.SEGMENT_LENGTH);
  const next = MR.nextCorner(G.track, segIndex);
  const cornerLabel = next.distance < 46 ? 'NEXT: ' + next.corner.name.toUpperCase() : G.track.circuit.blurb;
  MR.text(ctx, cornerLabel, 1129, 192, cornerLabel.length > 34 ? 13.5 : 15.5, next.distance < 46 ? '#ffd23e' : '#9fb3c8', 'center', 600);

  // Speed + boost panel.
  MR.panel(ctx, 994, 552, 270, 154);
  MR.text(ctx, 'BOOST', 1012, 576, 16, '#9fb3c8');
  const stateLabel = G.boostTime > 0 ? 'BOOST!' : G.drifting ? 'DRIFTING!' : '';
  if (stateLabel) MR.text(ctx, stateLabel, 1246, 576, 17, G.boostTime > 0 ? '#ffb703' : '#38bdf8', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  MR.roundRect(ctx, 1012, 592, 234, 12, 6); ctx.fill();
  ctx.fillStyle = G.boostTime > 0 ? '#ffb703' : '#38bdf8';
  const boostFill = G.boostTime > 0 ? 1 : G.boostCharge;
  if (boostFill > 0) { MR.roundRect(ctx, 1012, 592, 234 * boostFill, 12, 6); ctx.fill(); }
  MR.text(ctx, '' + MR.kmh(player.speed), 1178, 648, 66, '#ffffff', 'right');
  MR.text(ctx, 'km/h', 1246, 662, 22, '#9fb3c8', 'right', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  MR.roundRect(ctx, 1012, 686, 234, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  const speedFill = MR.clamp(player.speed / (MR.MAX_SPEED * G.car.topSpeed * 1.3), 0, 1);
  MR.roundRect(ctx, 1012, 686, 234 * speedFill, 8, 4); ctx.fill();

  // Controls reminder.
  MR.panel(ctx, 16, 650, 452, 54, 12);
  MR.text(ctx, '↑ drive   ↓ brake   ← → steer   SPACE drift   P pause   M mute', 34, 678, 17, '#dbe6f2', 'left', 600);

  // Centre banner (LAP 2, FINAL LAP, DRIFT BOOST!, FINISH!).
  if (G.banner && G.banner.t > 0) {
    const alpha = MR.clamp(G.banner.t / 0.4, 0, 1);
    ctx.globalAlpha = alpha;
    MR.panel(ctx, 430, 228, 420, 64, 16);
    MR.text(ctx, G.banner.text, 640, 261, 38, '#ffd23e', 'center');
    ctx.globalAlpha = 1;
  }

  // Start lights.
  if (G.state === 'countdown') {
    const lit = G.countdown > 2.25 ? 1 : G.countdown > 1.5 ? 2 : G.countdown > 0.75 ? 3 : 3;
    const go = G.countdown <= 0.75;
    MR.panel(ctx, 540, 240, 200, 92, 16);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = go ? '#2ecc71' : i < lit ? '#e33b2e' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(590 + i * 50, 278, 17, 0, Math.PI * 2);
      ctx.fill();
    }
    MR.text(ctx, go ? 'GO!' : 'GET READY', 640, 316, 22, go ? '#2ecc71' : '#e8eef5', 'center');
  }

  if (G.state === 'paused') {
    ctx.fillStyle = 'rgba(5,9,16,0.55)';
    ctx.fillRect(0, 0, MR.WIDTH, MR.HEIGHT);
    MR.panel(ctx, 490, 300, 300, 110, 16);
    MR.text(ctx, 'PAUSED', 640, 340, 36, '#ffffff', 'center');
    MR.text(ctx, 'P to resume · ESC for menu', 640, 380, 17, '#9fb3c8', 'center', 600);
  }
};

MR.menuRects = function menuRects() {
  const cars = [];
  const tracks = [];
  for (let i = 0; i < 3; i++) {
    cars.push({ x: 120 + i * 356, y: 148, w: 324, h: 216 });
    tracks.push({ x: 120 + i * 356, y: 388, w: 324, h: 176 });
  }
  return { cars: cars, tracks: tracks, start: { x: 470, y: 592, w: 340, h: 60 } };
};

MR.drawMenu = function drawMenu(ctx, G) {
  const rects = MR.menuRects();
  // The cruising race scene is already rendered behind this overlay.
  ctx.fillStyle = 'rgba(5,9,16,0.42)';
  ctx.fillRect(0, 0, MR.WIDTH, MR.HEIGHT);

  MR.text(ctx, 'MERIDIAN RUSH GP', 640, 58, 58, '#ffd23e', 'center');
  MR.text(ctx, '3 laps · 8 racers · drift to boost — brake early, apex late', 640, 102, 20, '#e8eef5', 'center', 600);
  MR.text(ctx, 'CHOOSE YOUR CAR', 120, 130, 17, '#9fb3c8');
  MR.text(ctx, 'CHOOSE YOUR CIRCUIT', 120, 378, 17, '#9fb3c8');

  MR.CARS.forEach(function (car, i) {
    const r = rects.cars[i];
    const selected = G.carIndex === i;
    MR.panel(ctx, r.x, r.y, r.w, r.h, 16);
    if (selected) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3.5;
      MR.roundRect(ctx, r.x, r.y, r.w, r.h, 16);
      ctx.stroke();
    }
    MR.drawCarShape(ctx, r.x + r.w / 2, r.y + 116, 176, car.style, car.body, car.trim, car.glass, null);
    MR.text(ctx, car.name, r.x + r.w / 2, r.y + 128, 25, selected ? '#ffd23e' : '#ffffff', 'center');
    MR.text(ctx, car.tag, r.x + r.w / 2, r.y + 150, 14.5, '#9fb3c8', 'center', 600);
    const bars = [['SPEED', car.bars.speed], ['ACCEL', car.bars.accel], ['GRIP', car.bars.grip]];
    bars.forEach(function (b, j) {
      const by = r.y + 168 + j * 15;
      MR.text(ctx, b[0], r.x + 22, by, 12, '#9fb3c8', 'left', 600);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      MR.roundRect(ctx, r.x + 86, by - 5, 200, 9, 4); ctx.fill();
      ctx.fillStyle = selected ? '#ffd23e' : '#38bdf8';
      MR.roundRect(ctx, r.x + 86, by - 5, 200 * b[1], 9, 4); ctx.fill();
    });
  });

  MR.CIRCUITS.forEach(function (circuit, i) {
    const r = rects.tracks[i];
    const selected = G.trackIndex === i;
    MR.panel(ctx, r.x, r.y, r.w, r.h, 16);
    if (selected) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3.5;
      MR.roundRect(ctx, r.x, r.y, r.w, r.h, 16);
      ctx.stroke();
    }
    if (!MR._menuPreviews) MR._menuPreviews = MR.CIRCUITS.map(function (c) { return MR.buildTrack(c, 7); });
    const preview = MR._menuPreviews[i];
    MR.drawMinimap(ctx, preview, r.x + 22, r.y + 16, 118, 92, null, null);
    MR.text(ctx, circuit.name, r.x + 156, r.y + 34, 21, selected ? '#ffd23e' : '#ffffff');
    MR.text(ctx, circuit.blurb, r.x + 156, r.y + 58, 13, '#9fb3c8', 'left', 600);
    circuit.corners.forEach(function (c, j) {
      MR.text(ctx, '· ' + c.name, r.x + 156, r.y + 84 + j * 19, 14.5, '#dbe6f2', 'left', 600);
    });
    MR.text(ctx, '3 laps · 7 rivals · named corners', r.x + 22, r.y + r.h - 20, 13.5, '#9fb3c8', 'left', 600);
  });

  const s = rects.start;
  const hover = MR.input.mouseX >= s.x && MR.input.mouseX <= s.x + s.w && MR.input.mouseY >= s.y && MR.input.mouseY <= s.y + s.h;
  ctx.fillStyle = hover ? '#ffdf6b' : '#ffd23e';
  MR.roundRect(ctx, s.x, s.y, s.w, s.h, 14);
  ctx.fill();
  MR.text(ctx, 'START RACE', s.x + s.w / 2, s.y + s.h / 2 + 1, 28, '#141a26', 'center');
  MR.text(ctx, 'Click a card or use ← → ↑ ↓ · ENTER to race · ↑ drive ↓ brake SPACE drift · M ' + (MR.audio && MR.audio.muted ? 'unmute' : 'mute'), 640, 690, 16.5, '#dbe6f2', 'center', 600);
};

MR.resultsRects = function resultsRects() {
  return {
    again: { x: 330, y: 606, w: 300, h: 56 },
    change: { x: 650, y: 606, w: 300, h: 56 },
  };
};

MR.drawResults = function drawResults(ctx, G) {
  ctx.fillStyle = 'rgba(5,9,16,0.62)';
  ctx.fillRect(0, 0, MR.WIDTH, MR.HEIGHT);
  const rows = G.results || [];
  const playerRow = rows.find(function (r) { return r.isPlayer; });
  const pos = playerRow ? playerRow.pos : 8;
  MR.text(ctx, 'FINISHED P' + pos + ' OF 8', 640, 66, 52, '#ffd23e', 'center');
  const bestNote = G.newBest ? ' · NEW BEST!' : '';
  MR.text(ctx, G.track.circuit.name + ' · ' + G.car.name + ' · Total ' + MR.formatTime(G.raceTime) + bestNote, 640, 104, 20, '#e8eef5', 'center', 600);

  MR.panel(ctx, 260, 128, 760, 448, 18);
  MR.text(ctx, 'POS', 306, 158, 17, '#9fb3c8');
  MR.text(ctx, 'DRIVER', 376, 158, 17, '#9fb3c8');
  MR.text(ctx, 'TOTAL TIME', 716, 158, 17, '#9fb3c8');
  MR.text(ctx, 'BEST LAP', 876, 158, 17, '#9fb3c8');
  rows.forEach(function (row, i) {
    const y = 196 + i * 46;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,62,0.2)';
      MR.roundRect(ctx, 280, y - 20, 720, 40, 8);
      ctx.fill();
    }
    ctx.fillStyle = row.bodyColor;
    ctx.fillRect(292, y - 11, 26, 22);
    MR.text(ctx, '' + row.pos, 330, y, 24, '#ffffff');
    MR.text(ctx, row.isPlayer ? 'YOU' : row.name, 376, y, 24, row.isPlayer ? '#ffd23e' : '#ffffff');
    MR.text(ctx, MR.formatTime(row.totalTime), 716, y, 23, '#ffffff');
    MR.text(ctx, MR.formatTime(row.bestLap) + (row.bestLap === G.raceBestLap ? ' ★' : ''), 876, y, 23, '#ffffff');
  });

  const rects = MR.resultsRects();
  ctx.fillStyle = '#ffd23e';
  MR.roundRect(ctx, rects.again.x, rects.again.y, rects.again.w, rects.again.h, 12);
  ctx.fill();
  MR.text(ctx, 'RACE AGAIN (R)', rects.again.x + rects.again.w / 2, rects.again.y + rects.again.h / 2 + 1, 23, '#141a26', 'center');
  MR.panel(ctx, rects.change.x, rects.change.y, rects.change.w, rects.change.h, 12);
  MR.text(ctx, 'CHANGE CAR / CIRCUIT', rects.change.x + rects.change.w / 2, rects.change.y + rects.change.h / 2 + 1, 21, '#e8eef5', 'center');
};
