// shots.js — deterministic screenshot scenes (?shot=cover|drift|overtake|finish).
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
  } else {
    G.gapText = 'LEADER';
  }
};

MR.setupShot = function setupShot(G, shotName) {
  G.frozen = true;
  G.frame = 240;
  G.state = 'race';
  G.particles = [];

  if (shotName === 'cover') {
    // Lap 2, charging at the gantry: chequered line, LAP, speed and minimap
    // all share the frame.
    G.carIndex = 0;
    G.trackIndex = 0;
    MR.resetRace(G);
    const TL = G.track.trackLength;
    G.player.totalDist = 2 * TL - 9 * MR.SEGMENT_LENGTH;
    G.player.x = -0.18;
    G.player.speed = MR.MAX_SPEED * 0.835;
    G.raceTime = 43.142;
    G.bestLap = 23.6;
    G.lapStart = 23.6;
    G.boostCharge = 0.72;
    G.steerVisual = 0.06;
    MR.placeRival(G, 'TOMA', 1900, 0.35, 0.85);
    MR.placeRival(G, 'SABLE', 3400, -0.25, 0.86);
    MR.placeRival(G, 'JUNO', -1400, 0.4, 0.8);
    MR.placeRival(G, 'VERA', -2100, -0.35, 0.79);
    MR.placeRival(G, 'PIKE', -3300, 0.15, 0.77);
    MR.placeRival(G, 'MIRA', -4500, -0.1, 0.76);
    MR.placeRival(G, 'OTTO', -5800, 0.3, 0.74);
    MR.setBanner(G, 'LAP 2', 2.0);
    G.state = 'race';
  } else if (shotName === 'drift') {
    // Final lap in the canyon, mid-drift through Cactus Hairpin.
    G.carIndex = 1;
    G.trackIndex = 1;
    MR.resetRace(G);
    const TL = G.track.trackLength;
    const cornerSeg = G.track.corners[0].segment;
    G.player.totalDist = 2 * TL + (cornerSeg - 4) * MR.SEGMENT_LENGTH;
    G.player.x = 0.38;
    G.player.speed = MR.MAX_SPEED * 0.66;
    G.raceTime = 55.913;
    G.bestLap = 23.9;
    G.lapStart = 50.9;
    G.drifting = true;
    G.boostCharge = 0.62;
    G.steerVisual = 0.85;
    MR.placeRival(G, 'TOMA', 620, 0.25, 0.7);
    MR.placeRival(G, 'PIKE', 2400, -0.45, 0.72);
    MR.placeRival(G, 'VERA', 3900, 0.15, 0.74);
    MR.placeRival(G, 'SABLE', 5600, -0.2, 0.75);
    MR.placeRival(G, 'JUNO', 350, -0.2, 0.68);
    MR.placeRival(G, 'MIRA', -1500, 0.2, 0.66);
    MR.placeRival(G, 'OTTO', -2900, -0.25, 0.64);
    const rng = MR.makeRng(4242);
    for (let i = 0; i < 18; i++) {
      G.particles.push({
        kind: 'smoke', x: G.player.x - 0.08 - rng() * 0.22, z: 0,
        vx: -1.1 - rng() * 0.9, life: 0.95, age: rng() * 0.85, size: 0.55 + rng() * 0.8,
      });
    }
    MR.setBanner(G, 'DRIFT BOOST!', 2.0);
    G.state = 'race';
  } else if (shotName === 'overtake') {
    // Boosting past VERA on Aurora Ridge with a corner billboard in view.
    G.carIndex = 0;
    G.trackIndex = 2;
    MR.resetRace(G);
    const TL = G.track.trackLength;
    const cornerSeg = G.track.corners[0].segment;
    G.player.totalDist = TL + (cornerSeg - 21) * MR.SEGMENT_LENGTH;
    G.player.x = -0.32;
    G.player.speed = MR.MAX_SPEED * 1.02;
    G.raceTime = 27.704;
    G.bestLap = 23.2;
    G.lapStart = 23.2;
    G.boostTime = 1.4;
    G.boostCharge = 0;
    G.steerVisual = -0.45;
    MR.placeRival(G, 'VERA', 260, 0.05, 0.88);
    MR.placeRival(G, 'MIRA', 1500, -0.1, 0.9);
    MR.placeRival(G, 'TOMA', 3400, 0.25, 0.92);
    MR.placeRival(G, 'PIKE', -800, -0.4, 0.85);
    MR.placeRival(G, 'JUNO', -1900, 0.3, 0.84);
    MR.placeRival(G, 'SABLE', -3100, -0.2, 0.83);
    MR.placeRival(G, 'OTTO', -4400, 0.1, 0.81);
    G.banner = null;
    G.state = 'race';
  } else if (shotName === 'finish') {
    // The results table after a close three-lap fight on Meridian Coast.
    G.carIndex = 0;
    G.trackIndex = 0;
    MR.resetRace(G);
    const TL = G.track.trackLength;
    G.player.totalDist = 3 * TL + 260;
    G.player.x = 0.05;
    G.player.speed = MR.MAX_SPEED * 0.3;
    G.raceTime = 63.642;
    G.bestLap = 20.0;
    G.newBest = true;
    const finishData = {
      TOMA: [63.418, 19.98], SABLE: [63.55, 20.04], JUNO: [63.9, 20.1],
      PIKE: [64.2, 20.2], MIRA: [64.35, 20.28], OTTO: [64.5, 20.3], VERA: [64.8, 20.44],
    };
    const finishSpots = { TOMA: [900, 0.3], SABLE: [500, -0.3], JUNO: [300, -0.45], PIKE: [1200, 0.15], MIRA: [1700, -0.15], OTTO: [2200, 0.35], VERA: [2700, -0.35] };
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
  } else if (shotName === 'menu') {
    G.frozen = false;
    G.state = 'menu';
    return;
  }
  MR.refreshStandings(G);
};
