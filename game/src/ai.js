// ai.js — rival drivers and the demo autopilot.
// Rivals read the road ahead, brake for bends, aim at apexes and rubber-band
// gently so the field stays close without obvious cheating.
window.MR = window.MR || {};

MR.styleTopSpeed = function styleTopSpeed(style) {
  if (style === 'v8') return 1.02;
  if (style === 'hatch') return 0.94;
  return 0.99;
};

// Speed a bend of this strength allows, as a fraction of top speed.
MR.cornerSpeedLimit = function cornerSpeedLimit(curve, skill) {
  const base = MR.clamp(1.14 - Math.abs(curve) * 0.118, 0.4, 1.06);
  return base * (0.9 + skill * 0.14);
};

MR.stepRival = function stepRival(G, rival, dt) {
  if (rival.delay > 0) { rival.delay -= dt; return; }
  const track = G.track;
  const segIndex = Math.floor((rival.totalDist % track.trackLength) / MR.SEGMENT_LENGTH);
  const speedPercent = rival.speed / MR.MAX_SPEED;
  const lookCount = Math.floor(24 + speedPercent * 34);
  const ahead = MR.curveAhead(track, segIndex + 2, lookCount);
  const segment = MR.segmentAt(track, segIndex);

  // Rubber band: trailing rivals find a little pace, leaders ease a touch.
  const gap = G.player.totalDist - rival.totalDist;
  let rubber;
  if (gap > 0) rubber = MR.clamp(1 + (gap / track.trackLength) * 0.11, 1, 1.08);
  else rubber = MR.clamp(1 + (gap / track.trackLength) * 0.05, 0.97, 1);

  const base = MR.MAX_SPEED * MR.styleTopSpeed(rival.style) * rival.skill * rubber;
  // Rivals respect the wet road too: corner speeds drop in the night rain.
  const wet = track.circuit.weather === 'night-rain' ? 0.94 : 1;
  const cornerLimit = MR.MAX_SPEED * MR.cornerSpeedLimit(ahead.curve, rival.skill) * rubber * wet;
  const target = Math.min(base, cornerLimit);
  rival.braking = target < rival.speed - 60;
  if (rival.speed < target) rival.speed = Math.min(target, rival.speed + (MR.MAX_SPEED / 4.8) * dt);
  else rival.speed = Math.max(target, rival.speed - (MR.MAX_SPEED / 1.7) * dt);

  // Lateral line: apex on bends, a home lane on straights, room for traffic.
  let targetX;
  if (Math.abs(ahead.curve) > 1.2) targetX = -Math.sign(ahead.curve) * 0.52;
  else targetX = rival.lane;
  const racers = G.rivals.concat([G.player]);
  for (let i = 0; i < racers.length; i++) {
    const other = racers[i];
    if (other === rival) continue;
    const dz = other.totalDist - rival.totalDist;
    if (dz > 0 && dz < MR.SEGMENT_LENGTH * 2.2 && Math.abs(other.x - rival.x) < 0.62) {
      targetX = rival.x + (rival.x <= other.x ? -0.75 : 0.75);
      if (rival.speed > other.speed) rival.speed = Math.max(other.speed * 0.97, rival.speed - MR.MAX_SPEED * 0.35 * dt);
    }
  }
  targetX = MR.clamp(targetX, -0.85, 0.85);
  const latRate = 1.5 * (0.65 + speedPercent * 0.6);
  if (rival.x < targetX) rival.x = Math.min(targetX, rival.x + latRate * dt);
  else rival.x = Math.max(targetX, rival.x - latRate * dt);
  // A hint of centrifugal drift so fast rivals run a little wide.
  rival.x -= segment.curve * 0.05 * speedPercent * dt;
  rival.x = MR.clamp(rival.x, -1.25, 1.25);

  rival.totalDist += rival.speed * dt;
};

// Demo autopilot: drives the player car with the same corner reading as the
// rivals, drifting the tightest hairpins. Used by ?demo=1 playtests.
MR.autopilotControls = function autopilotControls(G) {
  const track = G.track;
  const player = G.player;
  const segIndex = Math.floor((player.totalDist % track.trackLength) / MR.SEGMENT_LENGTH);
  const speedPercent = player.speed / (MR.MAX_SPEED * G.car.topSpeed);
  const lookCount = Math.floor(26 + speedPercent * 36);
  const ahead = MR.curveAhead(track, segIndex + 2, lookCount);
  const wet = track.circuit.weather === 'night-rain' ? 0.92 : 1;
  const limit = MR.cornerSpeedLimit(ahead.curve, 0.82 + G.car.grip * 0.16) * G.car.topSpeed * wet;
  let targetX = Math.abs(ahead.curve) > 1.2 ? -Math.sign(ahead.curve) * 0.5 : 0;
  for (let i = 0; i < G.rivals.length; i++) {
    const dz = G.rivals[i].totalDist - player.totalDist;
    if (dz > 0 && dz < MR.SEGMENT_LENGTH * 2.4 && Math.abs(G.rivals[i].x - player.x) < 0.7) {
      targetX = player.x + (player.x <= G.rivals[i].x ? -0.8 : 0.8);
    }
  }
  targetX = MR.clamp(targetX, -0.85, 0.85);
  const steer = MR.clamp((targetX - player.x) * 3.0, -1, 1);
  const braking = speedPercent > limit + 0.04 && ahead.at < lookCount * 0.55;
  const drifting = Math.abs(ahead.curve) >= 4.4 && speedPercent > 0.5 && ahead.at < 10;
  return { throttle: !braking, brake: braking, steer: steer, drift: drifting };
};
