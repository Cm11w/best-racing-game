// shots.js — deterministic screenshot scenes (?shot=menu|pack|nightrain|finish).
// Each scene freezes a seeded race moment so the submitted screenshots are
// real renders of the game's own code, reproducible byte for byte.
window.MR = window.MR || {};

MR.placeRival = function placeRival(G, name, ahead, x, speedFrac) {
  for (let i = 0; i < G.rivals.length; i++) {
    if (G.rivals[i].name === name) {
      G.rivals[i].totalDist = G.player.totalDist + ahead;
      G.rivals[i].x = x;
      G.rivals[i].speed = MR.MAX_SPEED * (speedFrac || 0.8);
      G.rivals[i].delay = 0;
      return G.rivals[i];
    }
  }
  return null;
};

MR.refreshStandings = function refreshStandings(G) {
  const racers = G.rivals.concat([G.player]).slice().sort(function (a, b) { return b.totalDist - a.totalDist; });
  G.position = racers.indexOf(G.player) + 1;
  const ahead = racers[G.position - 2];
  const behind = racers[G.position];
  if (ahead) {
    const gap = (ahead.totalDist - G.player.totalDist) / Math.max(1200, G.player.speed);
    G.gapText = '▲ ' + ahead.name + ' +' + gap.toFixed(2) + 's';
  } else if (behind) {
    const gap = (G.player.totalDist - behind.totalDist) / Math.max(1200, behind.speed);
    G.gapText = 'LEADER · ' + behind.name + ' +' + gap.toFixed(2) + 's';
  } else if (G.mode === 'timetrial') {
    G.gapText = 'SOLO · GHOST CHASE';
  } else {
    G.gapText = 'LEADER';
  }
};

MR.setupShot = function setupShot(G, shotName) {
  G.frozen = true;
  G.frame = 240;
  G.state = 'race';
  G.particles = [];

  if (shotName === 'menu') {
    // The garage: three car cards with stat bars, three circuit outlines
    // and the three game modes, Championship selected, over a cruising
    // Meridian Coast backdrop. Frozen so the frame reproduces exactly.
    G.carIndex = 0;
    G.trackIndex = 0;
    G.mode = 'championship';
    MR.setupBackdrop(G);
    G.state = 'menu';
    G.frozen = true;
    G.frame = 240;
    return;
  } else if (shotName === 'pack') {
    // Lap 2 on Meridian Coast, mid-bend just past Lighthouse Bend: five
    // rivals form a pack through the curve, dense harbour scenery on
    // both verges, clean HUD with no centre banner.
    G.carIndex = 0;
    G.trackIndex = 0;
    G.mode = 'quick';
    MR.resetRace(G);
    const TL = G.track.trackLength;
    const cornerSeg = G.track.corners[0].segment;
    G.player.totalDist = TL + (cornerSeg + 14) * MR.SEGMENT_LENGTH;
    G.player.x = -0.25;
    G.player.speed = MR.MAX_SPEED * 0.78;
    G.raceTime = 31.204;
    G.bestLap = 23.6;
    G.lastLap = 23.6;
    G.lapTimes = [23.6];
    G.lapStart = 23.6;
    G.driftPoints = 640;
    G.boostCharge = 0.42;
    G.steerVisual = 0.3;
    MR.placeRival(G, 'TOMA', 950, 0.4, 0.8);
    MR.placeRival(G, 'SABLE', 1650, -0.45, 0.81);
    MR.placeRival(G, 'JUNO', 2450, 0.25, 0.82);
    MR.placeRival(G, 'VERA', 3400, -0.2, 0.83);
    MR.placeRival(G, 'PIKE', 5300, 0.15, 0.84);
    MR.placeRival(G, 'MIRA', -1100, 0.25, 0.76);
    MR.placeRival(G, 'OTTO', -2300, -0.2, 0.74);
    G.banner = null;
    G.state = 'race';
  } else if (shotName === 'nightrain') {
    // Aurora Ridge at night in the rain: wet road, headlight pools,
    // tail-lamp reflections and the RAIN badge, chasing three rivals
    // through the Aurora Sweeper.
    G.carIndex = 0;
    G.trackIndex = 2;
    G.mode = 'quick';
    MR.resetRace(G);
    const TL = G.track.trackLength;
    const cornerSeg = G.track.corners[0].segment;
    G.player.totalDist = TL + (cornerSeg + 12) * MR.SEGMENT_LENGTH;
    G.player.x = -0.2;
    G.player.speed = MR.MAX_SPEED * 0.72;
    G.raceTime = 29.418;
    G.bestLap = 24.1;
    G.lastLap = 24.1;
    G.lapTimes = [24.1];
    G.lapStart = 24.1;
    G.driftPoints = 480;
    G.boostCharge = 0.35;
    G.steerVisual = -0.25;
    MR.placeRival(G, 'VERA', 800, 0.3, 0.74).braking = true;
    MR.placeRival(G, 'MIRA', 1750, -0.35, 0.76);
    MR.placeRival(G, 'TOMA', 2850, 0.15, 0.78);
    MR.placeRival(G, 'JUNO', -1000, -0.3, 0.7);
    MR.placeRival(G, 'PIKE', -2000, 0.2, 0.69);
    MR.placeRival(G, 'SABLE', -3100, -0.15, 0.68);
    MR.placeRival(G, 'OTTO', -4300, 0.3, 0.66);
    G.banner = null;
    G.state = 'race';
  } else if (shotName === 'finish') {
    // The results table after a close three-lap fight on Meridian Coast.
    G.carIndex = 0;
    G.trackIndex = 0;
    G.mode = 'championship';
    MR.resetRace(G);
    const TL = G.track.trackLength;
    G.player.totalDist = 3 * TL + 260;
    G.player.x = 0.05;
    G.player.speed = MR.MAX_SPEED * 0.3;
    G.raceTime = 63.642;
    G.bestLap = 20.0;
    G.lastLap = 20.4;
    G.lapTimes = [21.8, 21.44, 20.4];
    G.driftPoints = 2310;
    G.newBest = true;
    // Championship round 2: round-1 points carry into the table, and
    // finalizeResults banks this race's 10-8-6-5-4-3-2-1 on top.
    G.champRound = 1;
    G.champPoints = { TOMA: 10, YOU: 8, SABLE: 6, JUNO: 5, PIKE: 4, MIRA: 3, OTTO: 2, VERA: 1 };
    G.champAwarded = false;
    const finishData = {
      TOMA: [63.418, 19.98], SABLE: [63.55, 20.04], JUNO: [63.9, 20.1],
      PIKE: [64.2, 20.2], MIRA: [64.35, 20.28], OTTO: [64.5, 20.3], VERA: [64.8, 20.44],
    };
    const finishSpots = { TOMA: [2100, 0.3], SABLE: [1500, -0.3], JUNO: [1100, -0.45], PIKE: [2700, 0.15], MIRA: [3300, -0.15], OTTO: [3900, 0.35], VERA: [4500, -0.35] };
    G.rivals.forEach(function (rival) {
      const d = finishData[rival.name];
      rival.finishTime = d[0];
      rival.bestLap = d[1];
      rival.totalDist = G.player.totalDist + finishSpots[rival.name][0];
      rival.x = finishSpots[rival.name][1];
      rival.speed = MR.MAX_SPEED * 0.3;
    });
    G.player.finishTime = 63.642;
    G.player.bestLap = 20.0;
    MR.finalizeResults(G);
    G.state = 'finished';
  }
  MR.refreshStandings(G);
};
