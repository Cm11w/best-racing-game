// main.js — game state, race flow, lap timing, results and the main loop.
// States: menu (with a cruising backdrop), countdown, race, paused, finished.
window.MR = window.MR || {};

MR.makeRacer = function makeRacer(name, isPlayer, style, body, trim, skill, lane) {
  return {
    name: name,
    isPlayer: isPlayer,
    style: style,
    body: body,
    bodyColor: body,
    trim: trim,
    skill: skill,
    lane: lane,
    totalDist: 0,
    x: 0,
    speed: 0,
    delay: 0,
    prevLapIndex: 0,
    lapStartTime: 0,
    bestLap: null,
    finishTime: null,
  };
};

MR.newGame = function newGame(seed) {
  const G = {
    seed: seed,
    rng: MR.makeRng(seed),
    state: 'menu',
    frozen: false,
    demo: false,
    timeScale: 1,
    frame: 0,
    carIndex: 0,
    trackIndex: 0,
    car: MR.CARS[0],
    track: null,
    player: MR.makeRacer('YOU', true, 'gt', MR.CARS[0].body, MR.CARS[0].trim, 1, 0),
    rivals: [],
    particles: [],
    raceTime: 0,
    lapStart: 0,
    bestLap: null,
    lapTimes: [],
    prevLapIndex: 0,
    position: 8,
    gapText: '',
    banner: null,
    countdown: 0,
    countStage: 0,
    boostCharge: 0,
    boostTime: 0,
    boostJustFired: false,
    drifting: false,
    offroad: false,
    scraping: false,
    shake: 0,
    steerVisual: 0,
    skyOffset: 0,
    results: null,
    raceBestLap: null,
    newBest: false,
    mode: 'quick',
    champRound: 0,
    champPoints: {},
    champAwarded: false,
    lastLap: null,
    driftPoints: 0,
    driftChain: 0,
    slipstream: false,
    slipstreamTarget: null,
    ghostDelta: null,
    circuitBest: {},
    scrapeCooldown: 0,
    ridgeFar: MR.makeRidge(seed + 11, 14),
    ridgeNear: MR.makeRidge(seed + 47, 11),
  };
  MR.setupBackdrop(G);
  return G;
};

// Builds the selected circuit and parks the field on the start grid.
MR.resetRace = function resetRace(G) {
  G.car = MR.CARS[G.carIndex];
  const circuit = MR.CIRCUITS[G.trackIndex];
  G.track = MR.buildTrack(circuit, G.seed);
  G.rng = MR.makeRng(G.seed * 31 + G.trackIndex * 7 + G.carIndex);

  G.player = MR.makeRacer('YOU', true, G.car.style, G.car.body, G.car.trim, 1, 0);
  G.player.x = -0.35;
  // Time Trial runs solo against the ghost of your best lap; the other
  // modes field all seven rivals.
  G.rivals = G.mode === 'timetrial' ? [] : MR.RIVALS.map(function (r, i) {
    const racer = MR.makeRacer(r.name, false, r.style, r.body, r.trim, r.skill, (i % 3 - 1) * 0.4);
    racer.totalDist = 380 + i * 320;
    racer.x = i % 2 === 0 ? 0.35 : -0.35;
    racer.delay = 0.06 + G.rng() * 0.26;
    return racer;
  });

  G.particles = [];
  G.raceTime = 0;
  G.lapStart = 0;
  G.bestLap = null;
  G.lapTimes = [];
  G.prevLapIndex = 0;
  G.position = 8;
  G.gapText = '';
  G.banner = null;
  G.boostCharge = 0;
  G.boostTime = 0;
  G.boostJustFired = false;
  G.drifting = false;
  G.braking = false;
  G.offroad = false;
  G.shake = 0;
  G.steerVisual = 0;
  G.results = null;
  G.raceBestLap = null;
  G.newBest = false;
  G.lastLap = null;
  G.driftPoints = 0;
  G.driftChain = 0;
  G.slipstream = false;
  G.slipstreamTarget = null;
  G.ghostDelta = null;
  G.champAwarded = false;
  G.countdown = 3.0;
  G.countStage = 0;
  G.state = 'countdown';
};

// Menu backdrop: the field cruises the selected circuit behind the cards.
MR.setupBackdrop = function setupBackdrop(G) {
  MR.resetRace(G);
  G.state = 'menu';
  G.player.totalDist = G.track.trackLength * 0.3;
  G.player.speed = MR.MAX_SPEED * 0.55;
  G.rivals.forEach(function (rival, i) {
    rival.totalDist = G.player.totalDist + 600 + i * 700;
    rival.speed = MR.MAX_SPEED * 0.55;
    rival.delay = 0;
  });
};

// Menu start: a championship always opens on circuit 1 with a clean table.
MR.startFromMenu = function startFromMenu(G) {
  if (G.mode === 'championship') {
    G.champRound = 0;
    G.champPoints = {};
    G.trackIndex = 0;
  }
  MR.resetRace(G);
};

MR.finalizeResults = function finalizeResults(G) {
  const finishDist = MR.LAPS_TOTAL * G.track.trackLength;
  const racers = G.rivals.concat([G.player]);
  const rows = racers.map(function (r) {
    let totalTime = r.finishTime;
    if (totalTime === null || totalTime === undefined) {
      const remaining = Math.max(0, finishDist - r.totalDist);
      totalTime = G.raceTime + remaining / Math.max(2600, r.speed);
    }
    const bestLap = r.bestLap !== null && r.bestLap !== undefined ? r.bestLap : totalTime / MR.LAPS_TOTAL;
    return { name: r.name, isPlayer: r.isPlayer, bodyColor: r.bodyColor, totalTime: totalTime, bestLap: bestLap, pos: 0 };
  });
  rows.sort(function (a, b) { return a.totalTime - b.totalTime; });
  rows.forEach(function (row, i) { row.pos = i + 1; });
  // Championship points: 10-8-6-5-4-3-2-1 by finishing position, banked
  // into the cumulative table exactly once per race.
  if (G.mode === 'championship' && !G.champAwarded) {
    G.champAwarded = true;
    rows.forEach(function (row) {
      row.racePoints = MR.CHAMP_POINTS[row.pos - 1] || 0;
      G.champPoints[row.name] = (G.champPoints[row.name] || 0) + row.racePoints;
      row.champTotal = G.champPoints[row.name];
    });
  }
  G.results = rows;
  G.raceBestLap = Math.min.apply(null, rows.map(function (r) { return r.bestLap; }));
  const playerRow = rows.find(function (r) { return r.isPlayer; });
  const circuitId = G.track.circuit.id;
  if (!G.circuitBest[circuitId] || playerRow.totalTime < G.circuitBest[circuitId]) {
    if (G.circuitBest[circuitId]) G.newBest = true;
    G.circuitBest[circuitId] = playerRow.totalTime;
  }
};

MR.finishRace = function finishRace(G) {
  const finalLap = G.raceTime - G.lapStart;
  G.lapTimes.push(finalLap);
  G.lastLap = finalLap;
  G.bestLap = G.bestLap === null ? finalLap : Math.min(G.bestLap, finalLap);
  G.player.bestLap = G.bestLap;
  G.player.finishTime = G.raceTime;
  MR.finalizeResults(G);
  G.state = 'finished';
  MR.setBanner(G, 'FINISH!', 2.4);
  MR.audio.jingle();
};

MR.trackLapCrossings = function trackLapCrossings(G) {
  const TL = G.track.trackLength;
  const playerIndex = Math.floor(G.player.totalDist / TL);
  if (playerIndex > G.prevLapIndex) {
    G.prevLapIndex = playerIndex;
    if (playerIndex >= MR.LAPS_TOTAL) {
      MR.finishRace(G);
      return;
    }
    const lapTime = G.raceTime - G.lapStart;
    G.lapTimes.push(lapTime);
    G.lastLap = lapTime;
    G.bestLap = G.bestLap === null ? lapTime : Math.min(G.bestLap, lapTime);
    G.lapStart = G.raceTime;
    MR.setBanner(G, playerIndex === MR.LAPS_TOTAL - 1 ? 'FINAL LAP' : 'LAP ' + (playerIndex + 1), 2.4);
    MR.audio.beep(660, 0.16, 0.1);
  }
  G.rivals.forEach(function (rival) {
    const idx = Math.floor(rival.totalDist / TL);
    if (idx > rival.prevLapIndex) {
      rival.prevLapIndex = idx;
      const lapTime = G.raceTime - rival.lapStartTime;
      if (idx >= 1 && lapTime > 4) {
        rival.bestLap = rival.bestLap === null ? lapTime : Math.min(rival.bestLap, lapTime);
      }
      rival.lapStartTime = G.raceTime;
      if (idx >= MR.LAPS_TOTAL && rival.finishTime === null) rival.finishTime = G.raceTime;
    }
  });
};

MR.pointInRect = function pointInRect(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
};

MR.stepMenu = function stepMenu(G, dt) {
  // Cruise the backdrop.
  const controls = MR.autopilotControls(G);
  controls.throttle = G.player.speed < MR.MAX_SPEED * 0.62;
  controls.brake = false;
  controls.drift = false;
  MR.stepPlayer(G, dt, controls);
  G.rivals.forEach(function (rival) { MR.stepRival(G, rival, dt); });
  MR.stepParticles(G, dt);
  G.steerVisual = controls.steer;
  const seg = MR.findSegment(G.track, G.player.totalDist + MR.PLAYER_Z);
  G.skyOffset += seg.curve * (G.player.speed / MR.MAX_SPEED) * dt * 26;
  if (G.player.totalDist > G.track.trackLength * 2) {
    G.player.totalDist -= G.track.trackLength;
    G.rivals.forEach(function (rival) { rival.totalDist -= G.track.trackLength; });
  }

  const rects = MR.menuRects();
  MR.drainClicks().forEach(function (click) {
    rects.cars.forEach(function (r, i) { if (MR.pointInRect(click, r)) { G.carIndex = i; MR.setupBackdrop(G); } });
    rects.tracks.forEach(function (r, i) { if (MR.pointInRect(click, r)) { G.trackIndex = i; MR.setupBackdrop(G); } });
    rects.modes.forEach(function (r, i) { if (MR.pointInRect(click, r)) { G.mode = MR.MODES[i].id; MR.setupBackdrop(G); } });
    if (MR.pointInRect(click, rects.start)) MR.startFromMenu(G);
  });
  const pressed = MR.input.pressed;
  if (pressed.left) { G.carIndex = (G.carIndex + 2) % 3; MR.setupBackdrop(G); }
  if (pressed.right) { G.carIndex = (G.carIndex + 1) % 3; MR.setupBackdrop(G); }
  if (pressed.up) { G.trackIndex = (G.trackIndex + 2) % 3; MR.setupBackdrop(G); }
  if (pressed.down) { G.trackIndex = (G.trackIndex + 1) % 3; MR.setupBackdrop(G); }
  if (pressed.m1) { G.mode = 'quick'; MR.setupBackdrop(G); }
  if (pressed.m2) { G.mode = 'championship'; MR.setupBackdrop(G); }
  if (pressed.m3) { G.mode = 'timetrial'; MR.setupBackdrop(G); }
  if (pressed.tab) {
    const idx = MR.MODES.findIndex(function (m) { return m.id === G.mode; });
    G.mode = MR.MODES[(idx + 1) % MR.MODES.length].id;
    MR.setupBackdrop(G);
  }
  if (pressed.enter) MR.startFromMenu(G);
  if (pressed.m) MR.audio.toggleMute();
};

MR.stepCountdown = function stepCountdown(G, dt) {
  G.countdown -= dt;
  const stage = G.countdown > 2.25 ? 0 : G.countdown > 1.5 ? 1 : G.countdown > 0.75 ? 2 : 3;
  if (stage > G.countStage) {
    G.countStage = stage;
    if (stage < 3) MR.audio.beep(440, 0.14, 0.13);
  }
  if (G.countdown <= 0.75) {
    G.state = 'race';
    G.raceTime = 0;
    G.lapStart = 0;
    G.rivals.forEach(function (rival) { rival.lapStartTime = 0; });
    MR.audio.beep(880, 0.3, 0.16);
    MR.setBanner(G, 'GO!', 1.1);
  }
};

MR.stepRace = function stepRace(G, dt) {
  G.raceTime += dt;
  let controls;
  if (G.demo) {
    controls = MR.autopilotControls(G);
  } else {
    controls = {
      throttle: MR.input.up,
      brake: MR.input.down,
      steer: MR.updateSteer(dt, G.car.steer),
      drift: MR.input.drift,
    };
  }
  G.steerVisual = MR.lerp(G.steerVisual, controls.steer, 0.35);
  G.braking = controls.brake && G.player.speed > 200;
  MR.stepPlayer(G, dt, controls);
  G.rivals.forEach(function (rival) { MR.stepRival(G, rival, dt); });
  MR.stepParticles(G, dt);
  // Time Trial ghost: live delta against best-lap pace at this point of
  // the lap (negative = ahead of the ghost).
  if (G.mode === 'timetrial' && G.bestLap !== null) {
    const lapFrac = (G.player.totalDist % G.track.trackLength) / G.track.trackLength;
    G.ghostDelta = (G.raceTime - G.lapStart) - G.bestLap * lapFrac;
  } else {
    G.ghostDelta = null;
  }
  MR.trackLapCrossings(G);
  MR.refreshStandings(G);

  const seg = MR.findSegment(G.track, G.player.totalDist + MR.PLAYER_Z);
  G.skyOffset += seg.curve * (G.player.speed / MR.MAX_SPEED) * dt * 26;

  if (G.boostJustFired) {
    G.boostJustFired = false;
    MR.setBanner(G, 'DRIFT BOOST!', 1.4);
    MR.audio.boostWhoosh();
  }
  G.scrapeCooldown -= dt;
  if (G.scraping && G.scrapeCooldown <= 0) {
    G.scrapeCooldown = 0.22;
    MR.audio.scrape();
  }
  MR.audio.update(G);

  if (!G.demo) {
    if (MR.input.pressed.p) G.state = 'paused';
    if (MR.input.pressed.escape) MR.setupBackdrop(G);
    if (MR.input.pressed.m) MR.audio.toggleMute();
  }
};

MR.stepFinished = function stepFinished(G, dt) {
  // Coast down behind the results table.
  MR.stepPlayer(G, dt, { throttle: false, brake: false, steer: 0, drift: false });
  G.rivals.forEach(function (rival) { MR.stepRival(G, rival, dt); });
  MR.stepParticles(G, dt);
  const rects = MR.resultsRects();
  MR.drainClicks().forEach(function (click) {
    if (MR.pointInRect(click, rects.again)) MR.advanceAfterResults(G);
    if (MR.pointInRect(click, rects.change)) MR.setupBackdrop(G);
  });
  if (MR.input.pressed.r || MR.input.pressed.enter) MR.advanceAfterResults(G);
  if (MR.input.pressed.escape) MR.setupBackdrop(G);
  if (MR.input.pressed.m) MR.audio.toggleMute();
};

// Results "again": next championship circuit, a fresh championship after
// the final round, or a straight rematch in the other modes.
MR.advanceAfterResults = function advanceAfterResults(G) {
  if (G.mode === 'championship') {
    if (G.champRound < MR.CIRCUITS.length - 1) {
      G.champRound++;
      G.trackIndex = G.champRound;
    } else {
      G.champRound = 0;
      G.champPoints = {};
      G.trackIndex = 0;
    }
  }
  MR.resetRace(G);
};

MR.step = function step(G, dt) {
  G.frame++;
  if (G.banner) G.banner.t -= dt;
  if (G.state === 'menu') MR.stepMenu(G, dt);
  else if (G.state === 'countdown') MR.stepCountdown(G, dt);
  else if (G.state === 'race') MR.stepRace(G, dt);
  else if (G.state === 'finished') MR.stepFinished(G, dt);
  else if (G.state === 'paused') {
    if (MR.input.pressed.p) G.state = 'race';
    if (MR.input.pressed.escape) MR.setupBackdrop(G);
    if (MR.input.pressed.m) MR.audio.toggleMute();
  }
  MR.clearPressed();
};

MR.draw = function draw(ctx, G) {
  MR.renderRace(ctx, G);
  if (G.state === 'menu') MR.drawMenu(ctx, G);
  else if (G.state === 'finished') MR.drawResults(ctx, G);
  else MR.drawHud(ctx, G);
};

MR.updateStatus = function updateStatus(G) {
  const el = document.getElementById('status');
  if (!el) return;
  const lap = Math.min(MR.LAPS_TOTAL, Math.floor(G.player.totalDist / G.track.trackLength) + 1);
  let msg = 'state=' + G.state + ' mode=' + G.mode + ' lap=' + lap + ' pos=' + G.position + ' time=' + G.raceTime.toFixed(2) + ' speed=' + MR.kmh(G.player.speed) + ' drift=' + Math.floor(G.driftPoints || 0);
  if (G.state === 'finished' && G.results) {
    const row = G.results.find(function (r) { return r.isPlayer; });
    msg = 'FINISHED mode=' + G.mode + ' pos=' + row.pos + ' total=' + MR.formatTime(row.totalTime) + ' best=' + MR.formatTime(row.bestLap) + ' drift=' + Math.floor(G.driftPoints || 0);
    if (G.mode === 'championship') msg += ' pts=' + (row.racePoints || 0) + ' champ=' + (row.champTotal || 0) + ' round=' + (G.champRound + 1);
  }
  el.textContent = msg;
  window.__MR_STATE = { state: G.state, mode: G.mode, lap: lap, position: G.position, raceTime: G.raceTime, finished: G.state === 'finished', driftPoints: Math.floor(G.driftPoints || 0) };
};

MR.boot = function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  MR.initInput(canvas);
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '7', 10) || 7;
  const G = MR.newGame(seed);
  window.__MR_GAME = G;

  const shot = params.get('shot');
  if (shot) {
    MR.setupShot(G, shot);
  } else if (params.get('demo') === '1') {
    G.demo = true;
    const modeParam = params.get('mode');
    if (modeParam === 'championship' || modeParam === 'timetrial' || modeParam === 'quick') G.mode = modeParam;
    G.timeScale = parseFloat(params.get('fast') || '5') || 5;
    G.carIndex = MR.clamp(parseInt(params.get('car') || '0', 10) || 0, 0, 2);
    G.trackIndex = MR.clamp(parseInt(params.get('track') || '0', 10) || 0, 0, 2);
    MR.resetRace(G);
    if (params.get('sim') === '1') {
      // Headless playtest: run the whole autopilot race synchronously,
      // then draw the results frame once.
      let guard = 0;
      while (G.state !== 'finished' && guard < 60 * 300) {
        MR.step(G, MR.STEP);
        guard++;
      }
      MR.draw(ctx, G);
      MR.updateStatus(G);
      return;
    }
  }

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dtReal = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!G.frozen) {
      accumulator += dtReal * G.timeScale;
      let guard = 0;
      while (accumulator >= MR.STEP && guard < 600) {
        MR.step(G, MR.STEP);
        accumulator -= MR.STEP;
        guard++;
      }
      if (guard >= 600) accumulator = 0;
    }
    MR.draw(ctx, G);
    if (G.frame % 12 === 0 || G.frozen) MR.updateStatus(G);
  }
  requestAnimationFrame(frame);
};

window.addEventListener('error', function (e) {
  const el = document.getElementById('status');
  if (el) el.textContent = 'ERROR ' + e.message;
});

document.addEventListener('DOMContentLoaded', MR.boot);
