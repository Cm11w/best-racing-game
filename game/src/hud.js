// hud.js — race HUD, minimap, banners, the car/circuit menu and results.
// Panels stay at the screen edges so the road owns the middle of the frame.
window.MR = window.MR || {};

MR.panel = function panel(ctx, x, y, w, h, r) {
  ctx.fillStyle = 'rgba(9,15,26,0.92)';
  MR.roundRect(ctx, x, y, w, h, r || 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
};

// Near-opaque panel for the results table: nothing behind it shows through.
MR.panelSolid = function panelSolid(ctx, x, y, w, h, r) {
  ctx.fillStyle = 'rgba(9,15,26,0.97)';
  MR.roundRect(ctx, x, y, w, h, r || 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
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
  if (G.mode === 'timetrial') MR.text(ctx, 'SOLO', 180, 82, 38, '#ffffff');
  else MR.text(ctx, G.position + ' / 8', 180, 82, 50, '#ffffff');
  MR.text(ctx, G.gapText || '', 34, 118, 16, '#ffd23e', 'left', 600);

  // Race clock panel: race time, last + best lap, and the mode line.
  MR.panel(ctx, 452, 14, 376, 106);
  MR.text(ctx, MR.formatTime(G.raceTime), 640, 42, 42, '#ffffff', 'center');
  MR.text(ctx, 'LAST ' + MR.formatTime(G.lastLap) + '   ·   BEST ' + MR.formatTime(G.bestLap), 640, 76, 19, '#9fb3c8', 'center', 600);
  let modeLine = 'QUICK RACE';
  if (G.mode === 'championship') modeLine = 'CHAMPIONSHIP · ROUND ' + (G.champRound + 1) + '/3 · ' + (G.champPoints.YOU || 0) + ' PTS';
  else if (G.mode === 'timetrial') modeLine = G.ghostDelta === null || G.ghostDelta === undefined ? 'TIME TRIAL · SET A LAP' : 'TIME TRIAL · GHOST ' + (G.ghostDelta <= 0 ? '−' : '+') + Math.abs(G.ghostDelta).toFixed(2);
  MR.text(ctx, modeLine, 640, 100, 16, G.mode === 'timetrial' && G.ghostDelta !== null && G.ghostDelta !== undefined ? (G.ghostDelta <= 0 ? '#2ecc71' : '#ff6b6b') : '#ffd23e', 'center', 700);

  // Live standings tower: all 8 drivers with gaps to the leader. Time
  // Trial swaps it for the lap-time sheet. The tower sits clear below
  // the lap panel and narrow enough to leave the gantry readable.
  MR.panel(ctx, 16, 148, 278, 218);
  if (G.mode === 'timetrial') {
    MR.text(ctx, 'LAP TIMES', 34, 170, 16, '#9fb3c8');
    for (let li = 0; li < MR.LAPS_TOTAL; li++) {
      const ly = 198 + li * 30;
      const t = G.lapTimes[li];
      MR.text(ctx, 'LAP ' + (li + 1), 34, ly, 19, '#e8eef5');
      MR.text(ctx, t === undefined ? '—' : MR.formatTime(t) + (t === G.bestLap ? ' ★' : ''), 276, ly, 19, t === G.bestLap && t !== undefined ? '#ffd23e' : '#ffffff', 'right');
    }
    MR.text(ctx, 'BEST', 34, 298, 19, '#9fb3c8');
    MR.text(ctx, MR.formatTime(G.bestLap), 276, 298, 19, '#ffd23e', 'right');
    MR.text(ctx, 'DRIFT PTS', 34, 332, 16, '#9fb3c8');
    MR.text(ctx, '' + Math.floor(G.driftPoints || 0), 276, 332, 20, '#38bdf8', 'right');
  } else {
    MR.text(ctx, 'STANDINGS', 34, 170, 16, '#9fb3c8');
    MR.text(ctx, 'GAP', 276, 170, 14, '#9fb3c8', 'right', 600);
    const order = G.rivals.concat([player]).slice().sort(function (a, b) { return b.totalDist - a.totalDist; });
    const leader = order[0];
    order.forEach(function (r, i) {
      const ry = 196 + i * 21;
      if (r === player) {
        ctx.fillStyle = 'rgba(255,210,62,0.22)';
        MR.roundRect(ctx, 26, ry - 10, 258, 20, 5);
        ctx.fill();
      }
      ctx.fillStyle = r.bodyColor || r.body || '#cccccc';
      ctx.fillRect(34, ry - 6, 14, 12);
      MR.text(ctx, (i + 1) + ' ' + (r === player ? 'YOU' : r.name), 56, ry, 16, r === player ? '#ffd23e' : '#ffffff');
      const gap = r === leader ? '—' : '+' + ((leader.totalDist - r.totalDist) / Math.max(1200, r.speed)).toFixed(2);
      MR.text(ctx, gap, 276, ry, 15, '#9fb3c8', 'right', 600);
    });
  }

  // Corner guidance banner: next corner, direction and braking cue.
  // Only one centre banner at a time: a lap banner replaces this one.
  const segIdx2 = Math.floor((((player.totalDist % G.track.trackLength) + G.track.trackLength) % G.track.trackLength) / MR.SEGMENT_LENGTH);
  const upcoming = MR.nextCorner(G.track, segIdx2);
  if (upcoming.distance < 115 && !(G.banner && G.banner.t > 0)) {
    const aheadInfo = MR.curveAhead(G.track, segIdx2 + 2, Math.min(70, upcoming.distance + 24));
    const sev = Math.abs(aheadInfo.curve);
    const cue = sev >= 4.4 ? 'BRAKE EARLY' : sev >= 2.7 ? 'BRAKE · APEX LATE' : sev >= 1.3 ? 'LIFT · FLOW' : 'FLAT OUT';
    const arrow = aheadInfo.curve >= 0 ? '▶' : '◀';
    const metres = Math.max(0, Math.round(upcoming.distance * 8 / 10) * 10);
    MR.panel(ctx, 365, 130, 550, 46, 12);
    MR.text(ctx, arrow + ' ' + upcoming.corner.name.toUpperCase() + ' · ' + cue + ' · ' + metres + 'm', 640, 154, 21, sev >= 4.4 ? '#ff9f43' : '#ffd23e', 'center');
  }

  // Minimap panel with the next named corner.
  MR.panel(ctx, 994, 14, 270, 206);
  MR.text(ctx, G.track.circuit.name.toUpperCase(), 1129, 36, 18, '#e8eef5', 'center');
  const racers = G.rivals.concat([player]);
  MR.drawMinimap(ctx, G.track, 1024, 52, 210, 118, racers, player);
  const segIndex = Math.floor((((player.totalDist % G.track.trackLength) + G.track.trackLength) % G.track.trackLength) / MR.SEGMENT_LENGTH);
  const next = MR.nextCorner(G.track, segIndex);
  const cornerLabel = next.distance < 46 ? 'NEXT: ' + next.corner.name.toUpperCase() : G.track.circuit.blurb;
  MR.text(ctx, cornerLabel, 1129, 192, cornerLabel.length > 34 ? 13.5 : 15.5, next.distance < 46 ? '#ffd23e' : '#9fb3c8', 'center', 600);

  // Wet-road badge on the night-rain circuit, clear of the centre.
  if (G.track.circuit.weather === 'night-rain') {
    MR.panel(ctx, 994, 228, 270, 38, 10);
    MR.text(ctx, 'RAIN — ROAD SLICK', 1129, 248, 18, '#7dd3fc', 'center');
  }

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
  MR.text(ctx, 'DRIFT PTS', 1012, 622, 15, '#9fb3c8', 'left', 600);
  MR.text(ctx, '' + Math.floor(G.driftPoints || 0), 1246, 622, 19, '#38bdf8', 'right');
  MR.text(ctx, '' + MR.kmh(player.speed), 1178, 656, 58, '#ffffff', 'right');
  MR.text(ctx, 'km/h', 1246, 668, 22, '#9fb3c8', 'right', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  MR.roundRect(ctx, 1012, 686, 234, 8, 4); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  const speedFill = MR.clamp(player.speed / (MR.MAX_SPEED * G.car.topSpeed * 1.3), 0, 1);
  MR.roundRect(ctx, 1012, 686, 234 * speedFill, 8, 4); ctx.fill();

  // Controls reminder: sized to end clear of the player car.
  MR.panel(ctx, 16, 656, 448, 48, 12);
  MR.text(ctx, '↑ drive  ↓ brake  ←→ steer  SPACE drift  P pause  M mute', 32, 681, 16, '#dbe6f2', 'left', 600);

  // Drift chain and slipstream pills ride high above the player car so
  // they never cover a rival's bodywork.
  if (G.slipstream) {
    MR.panel(ctx, 530, 398, 220, 38, 12);
    MR.text(ctx, 'SLIPSTREAM!' + (G.slipstreamTarget ? ' ' + G.slipstreamTarget : ''), 640, 418, 20, '#7dd3fc', 'center');
  }
  if (G.drifting) {
    const pillY = G.slipstream ? 442 : 398;
    MR.panel(ctx, 545, pillY, 190, 38, 12);
    MR.text(ctx, 'DRIFT +' + Math.floor(G.driftChain || 0), 640, pillY + 20, 22, '#38bdf8', 'center');
  }

  // Centre banner (LAP 2, FINAL LAP, DRIFT BOOST!, FINISH!): one small
  // banner in the upper third, never stacked with the corner banner.
  if (G.banner && G.banner.t > 0) {
    const alpha = MR.clamp(G.banner.t / 0.4, 0, 1);
    ctx.globalAlpha = alpha;
    MR.panel(ctx, 505, 186, 270, 42, 12);
    MR.text(ctx, G.banner.text, 640, 208, 25, '#ffd23e', 'center');
    ctx.globalAlpha = 1;
  }

  // Start lights.
  if (G.state === 'countdown') {
    const lit = G.countdown > 2.25 ? 1 : G.countdown > 1.5 ? 2 : G.countdown > 0.75 ? 3 : 3;
    const go = G.countdown <= 0.75;
    MR.panel(ctx, 550, 196, 180, 84, 16);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = go ? '#2ecc71' : i < lit ? '#e33b2e' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(595 + i * 45, 228, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    MR.text(ctx, go ? 'GO!' : 'GET READY', 640, 262, 20, go ? '#2ecc71' : '#e8eef5', 'center');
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
  const modes = [];
  for (let i = 0; i < 3; i++) {
    cars.push({ x: 120 + i * 356, y: 140, w: 324, h: 196 });
    tracks.push({ x: 120 + i * 356, y: 364, w: 324, h: 150 });
    modes.push({ x: 120 + i * 356, y: 540, w: 324, h: 42 });
  }
  return { cars: cars, tracks: tracks, modes: modes, start: { x: 470, y: 594, w: 340, h: 54 } };
};

MR.drawMenu = function drawMenu(ctx, G) {
  const rects = MR.menuRects();
  // The cruising race scene is already rendered behind this overlay.
  ctx.fillStyle = 'rgba(5,9,16,0.52)';
  ctx.fillRect(0, 0, MR.WIDTH, MR.HEIGHT);

  MR.text(ctx, 'MERIDIAN RUSH GP', 640, 54, 56, '#ffd23e', 'center');
  MR.text(ctx, '3 modes · 3 circuits · 3 cars · 7 rivals · night rain on Aurora Ridge', 640, 96, 20, '#e8eef5', 'center', 600);
  MR.text(ctx, 'CHOOSE YOUR CAR', 120, 124, 17, '#9fb3c8');
  MR.text(ctx, 'CHOOSE YOUR CIRCUIT', 120, 350, 17, '#9fb3c8');
  MR.text(ctx, 'GAME MODE  (keys 1 · 2 · 3)', 120, 528, 17, '#9fb3c8');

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
    MR.drawCarShape(ctx, r.x + r.w / 2, r.y + 90, 138, car.style, car.body, car.trim, car.glass, null);
    MR.text(ctx, car.name, r.x + r.w / 2, r.y + 112, 24, selected ? '#ffd23e' : '#ffffff', 'center');
    MR.text(ctx, car.tag, r.x + r.w / 2, r.y + 130, 14, '#9fb3c8', 'center', 600);
    const bars = [['SPD', car.bars.speed], ['BRK', car.bars.brake], ['GRP', car.bars.grip], ['DRF', car.bars.drift]];
    bars.forEach(function (b, j) {
      const by = r.y + 146 + j * 13;
      MR.text(ctx, b[0], r.x + 20, by, 11.5, '#9fb3c8', 'left', 600);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      MR.roundRect(ctx, r.x + 64, by - 4.5, 232, 9, 4); ctx.fill();
      ctx.fillStyle = selected ? '#ffd23e' : '#38bdf8';
      MR.roundRect(ctx, r.x + 64, by - 4.5, 232 * b[1], 9, 4); ctx.fill();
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
    MR.drawMinimap(ctx, preview, r.x + 22, r.y + 14, 118, 84, null, null);
    MR.text(ctx, circuit.name, r.x + 156, r.y + 34, 21, selected ? '#ffd23e' : '#ffffff');
    MR.text(ctx, circuit.blurb, r.x + 156, r.y + 58, 13, '#9fb3c8', 'left', 600);
    const cornerY = circuit.weather === 'night-rain' ? 92 : 82;
    if (circuit.weather === 'night-rain') {
      ctx.fillStyle = 'rgba(125,211,252,0.2)';
      MR.roundRect(ctx, r.x + 156, r.y + 66, 94, 20, 6); ctx.fill();
      MR.text(ctx, 'NIGHT RAIN', r.x + 203, r.y + 77, 12, '#7dd3fc', 'center');
    }
    circuit.corners.forEach(function (c, j) {
      MR.text(ctx, '· ' + c.name, r.x + 156, r.y + cornerY + j * 16, 14, '#dbe6f2', 'left', 600);
    });
    MR.text(ctx, '3 laps · 7 rivals · named corners', r.x + 22, r.y + r.h - 14, 13.5, '#9fb3c8', 'left', 600);
  });

  MR.MODES.forEach(function (mode, i) {
    const r = rects.modes[i];
    const selected = G.mode === mode.id;
    MR.panel(ctx, r.x, r.y, r.w, r.h, 12);
    if (selected) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3.5;
      MR.roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.stroke();
    }
    MR.text(ctx, (i + 1) + ' · ' + mode.name.toUpperCase(), r.x + 16, r.y + r.h / 2 + 1, 17, selected ? '#ffd23e' : '#ffffff');
    MR.text(ctx, mode.blurb, r.x + r.w - 14, r.y + r.h / 2 + 1, 12.5, '#9fb3c8', 'right', 600);
  });

  const s = rects.start;
  const hover = MR.input.mouseX >= s.x && MR.input.mouseX <= s.x + s.w && MR.input.mouseY >= s.y && MR.input.mouseY <= s.y + s.h;
  ctx.fillStyle = hover ? '#ffdf6b' : '#ffd23e';
  MR.roundRect(ctx, s.x, s.y, s.w, s.h, 14);
  ctx.fill();
  const startLabel = G.mode === 'championship' ? 'START CHAMPIONSHIP' : G.mode === 'timetrial' ? 'START TIME TRIAL' : 'START RACE';
  MR.text(ctx, startLabel, s.x + s.w / 2, s.y + s.h / 2 + 1, 26, '#141a26', 'center');
  MR.panel(ctx, 232, 670, 816, 34, 10);
  MR.text(ctx, 'Click a card or use ← → ↑ ↓ · 1/2/3 mode · ENTER to race · ↑ drive ↓ brake SPACE drift · M ' + (MR.audio && MR.audio.muted ? 'unmute' : 'mute'), 640, 688, 16, '#dbe6f2', 'center', 600);
};

MR.resultsRects = function resultsRects() {
  return {
    again: { x: 330, y: 606, w: 300, h: 56 },
    change: { x: 650, y: 606, w: 300, h: 56 },
  };
};

MR.drawResults = function drawResults(ctx, G) {
  ctx.fillStyle = 'rgba(5,9,16,0.8)';
  ctx.fillRect(0, 0, MR.WIDTH, MR.HEIGHT);
  const rows = G.results || [];
  const playerRow = rows.find(function (r) { return r.isPlayer; });
  const pos = playerRow ? playerRow.pos : 8;
  const isChamp = G.mode === 'championship';
  const isTT = G.mode === 'timetrial';
  const finalRound = isChamp && G.champRound >= MR.CIRCUITS.length - 1;

  if (isTT) {
    MR.text(ctx, 'TIME TRIAL COMPLETE', 640, 66, 50, '#ffd23e', 'center');
  } else if (isChamp) {
    MR.text(ctx, (finalRound ? 'CHAMPIONSHIP FINAL' : 'ROUND ' + (G.champRound + 1) + '/3') + ' · P' + pos + ' OF 8', 640, 66, 46, '#ffd23e', 'center');
  } else {
    MR.text(ctx, 'FINISHED P' + pos + ' OF 8', 640, 66, 52, '#ffd23e', 'center');
  }
  const bestNote = G.newBest ? ' · NEW BEST!' : '';
  MR.text(ctx, G.track.circuit.name + ' · ' + G.car.name + ' · Total ' + MR.formatTime(G.raceTime) + ' · Drift ' + Math.floor(G.driftPoints || 0) + ' pts' + bestNote, 640, 104, 20, '#e8eef5', 'center', 600);
  if (finalRound) {
    const champ = rows.slice().sort(function (a, b) { return (b.champTotal || 0) - (a.champTotal || 0); })[0];
    if (champ) MR.text(ctx, 'CHAMPION: ' + (champ.isPlayer ? 'YOU' : champ.name) + ' · ' + (champ.champTotal || 0) + ' PTS', 640, 132, 24, '#2ecc71', 'center');
  }

  MR.panelSolid(ctx, 260, 152, 760, 424, 18);
  if (isTT) {
    MR.text(ctx, 'LAP', 306, 182, 17, '#9fb3c8');
    MR.text(ctx, 'TIME', 560, 182, 17, '#9fb3c8');
    MR.text(ctx, 'VS BEST', 800, 182, 17, '#9fb3c8');
    for (let li = 0; li < MR.LAPS_TOTAL; li++) {
      const y = 224 + li * 52;
      const t = G.lapTimes[li];
      if (t !== undefined && t === G.bestLap) {
        ctx.fillStyle = 'rgba(255,210,62,0.2)';
        MR.roundRect(ctx, 280, y - 22, 720, 44, 8);
        ctx.fill();
      }
      MR.text(ctx, 'LAP ' + (li + 1), 306, y, 25, '#ffffff');
      MR.text(ctx, t === undefined ? '—' : MR.formatTime(t) + (t === G.bestLap ? ' ★' : ''), 560, y, 25, '#ffffff');
      MR.text(ctx, t === undefined || G.bestLap === null ? '—' : '+' + (t - G.bestLap).toFixed(2), 800, y, 25, '#9fb3c8');
    }
    MR.text(ctx, 'Ghost pace is set by your best lap — beat it to move the target.', 640, 420, 18, '#9fb3c8', 'center', 600);
    MR.text(ctx, 'BEST LAP ' + MR.formatTime(G.bestLap), 640, 458, 30, '#ffd23e', 'center');
  } else {
    MR.text(ctx, 'POS', 306, 182, 16, '#9fb3c8');
    MR.text(ctx, 'DRIVER', 376, 182, 16, '#9fb3c8');
    MR.text(ctx, 'TOTAL TIME', isChamp ? 600 : 716, 182, 16, '#9fb3c8');
    MR.text(ctx, 'BEST LAP', isChamp ? 748 : 876, 182, 16, '#9fb3c8');
    if (isChamp) {
      MR.text(ctx, 'PTS', 872, 182, 16, '#9fb3c8');
      MR.text(ctx, 'TOTAL PTS', 922, 182, 16, '#9fb3c8');
    }
    rows.forEach(function (row, i) {
      const y = 218 + i * 44;
      if (row.isPlayer) {
        ctx.fillStyle = 'rgba(255,210,62,0.2)';
        MR.roundRect(ctx, 280, y - 20, 720, 40, 8);
        ctx.fill();
      }
      ctx.fillStyle = row.bodyColor;
      ctx.fillRect(292, y - 11, 26, 22);
      MR.text(ctx, '' + row.pos, 330, y, 24, '#ffffff');
      MR.text(ctx, row.isPlayer ? 'YOU' : row.name, 376, y, 24, row.isPlayer ? '#ffd23e' : '#ffffff');
      MR.text(ctx, MR.formatTime(row.totalTime), isChamp ? 600 : 716, y, 23, '#ffffff');
      MR.text(ctx, MR.formatTime(row.bestLap) + (row.bestLap === G.raceBestLap ? ' ★' : ''), isChamp ? 748 : 876, y, 23, '#ffffff');
      if (isChamp) {
        MR.text(ctx, '+' + (row.racePoints || 0), 872, y, 23, '#38bdf8');
        MR.text(ctx, '' + (row.champTotal || 0), 946, y, 24, '#ffd23e');
      }
    });
  }

  const rects = MR.resultsRects();
  ctx.fillStyle = '#ffd23e';
  MR.roundRect(ctx, rects.again.x, rects.again.y, rects.again.w, rects.again.h, 12);
  ctx.fill();
  const againLabel = isTT ? 'RUN AGAIN (R)' : isChamp ? (finalRound ? 'NEW CHAMPIONSHIP (R)' : 'NEXT: ' + MR.CIRCUITS[G.champRound + 1].name.toUpperCase() + ' (R)') : 'RACE AGAIN (R)';
  MR.text(ctx, againLabel, rects.again.x + rects.again.w / 2, rects.again.y + rects.again.h / 2 + 1, againLabel.length > 22 ? 19 : 23, '#141a26', 'center');
  MR.panelSolid(ctx, rects.change.x, rects.change.y, rects.change.w, rects.change.h, 12);
  MR.text(ctx, 'CHANGE CAR / CIRCUIT', rects.change.x + rects.change.w / 2, rects.change.y + rects.change.h / 2 + 1, 21, '#e8eef5', 'center');
};
