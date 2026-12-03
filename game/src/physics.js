// physics.js — player car physics: throttle, braking, centrifugal push,
// off-road drag, drift-built boost and contact with rivals.
// Braking early is rewarded: enter a bend too fast and the road throws you wide.
window.MR = window.MR || {};

MR.spawnParticle = function spawnParticle(G, p) {
  if (G.particles.length > 260) G.particles.shift();
  G.particles.push(p);
};

MR.stepPlayer = function stepPlayer(G, dt, controls) {
  const car = G.car;
  const player = G.player;
  const maxSpeed = MR.MAX_SPEED * car.topSpeed;
  const boosting = G.boostTime > 0;
  const speedPercent = player.speed / maxSpeed;
  const segment = MR.findSegment(G.track, player.totalDist + MR.PLAYER_Z);

  // Slipstream: tucked in behind a rival, the tow adds pace and a little
  // top speed. It rewards closing in before pulling out to pass.
  G.slipstream = false;
  G.slipstreamTarget = null;
  if (speedPercent > 0.45 && !boosting) {
    for (let i = 0; i < G.rivals.length; i++) {
      const r = G.rivals[i];
      const dz = r.totalDist - player.totalDist;
      if (dz > 150 && dz < 1500 && Math.abs(r.x - player.x) < 0.45) {
        G.slipstream = true;
        G.slipstreamTarget = r.name;
        break;
      }
    }
  }
  const maxEff = boosting ? maxSpeed * 1.3 : G.slipstream ? maxSpeed * 1.05 : maxSpeed;

  // Night rain (Aurora Ridge): the wet road is genuinely slicker — less
  // steering grip, stronger centrifugal push, longer braking distances.
  const rain = G.track.circuit.weather === 'night-rain';

  // Longitudinal: throttle, brake, coast-down, boost surge.
  const accelRate = (maxSpeed / 4.4) * car.accel;
  const brakeRate = (maxSpeed / 1.55) * car.brake * (rain ? MR.RAIN_BRAKE : 1);
  if (controls.throttle) player.speed += accelRate * dt;
  else if (controls.brake) player.speed -= brakeRate * dt;
  else player.speed -= (maxSpeed / 10) * dt;
  if (boosting) {
    G.boostTime -= dt;
    player.speed += maxSpeed * 0.6 * dt;
    MR.spawnParticle(G, {
      kind: 'flame', x: player.x, z: player.totalDist - 40,
      vx: (G.rng() - 0.5) * 0.4, life: 0.32, age: 0, size: 0.5 + G.rng() * 0.5,
    });
    MR.spawnParticle(G, {
      kind: 'spark', x: player.x + (G.rng() - 0.5) * 0.5, z: player.totalDist - 60,
      vx: (G.rng() - 0.5) * 2.6, life: 0.3, age: 0, size: 0.35 + G.rng() * 0.4,
    });
  }
  if (G.slipstream) player.speed += maxSpeed * 0.11 * dt;

  // Off the asphalt: heavy drag and a rumble through the camera.
  const offroad = Math.abs(player.x) > 1;
  G.offroad = offroad;
  if (offroad && player.speed > maxSpeed * MR.OFFROAD_LIMIT) {
    player.speed -= (maxSpeed / 1.35) * dt;
  }
  if (offroad && player.speed > maxSpeed * 0.12) {
    MR.spawnParticle(G, {
      kind: 'dust', x: player.x, z: player.totalDist - 30,
      vx: (G.rng() - 0.5) * 0.8, life: 0.7, age: 0, size: 0.6 + G.rng() * 0.8,
    });
  }
  player.speed = MR.clamp(player.speed, 0, maxEff);

  // Drift: hold Space through a bend to charge boost; release to fire it.
  const wantDrift = controls.drift && Math.abs(controls.steer) > 0.25 && speedPercent > 0.42;
  if (wantDrift) {
    G.drifting = true;
    G.boostCharge = Math.min(1, G.boostCharge + dt * 0.52);
    player.speed -= maxSpeed * 0.055 * dt;
    // Drift points: faster, harder drifts score more; the chain banks into
    // the race total the moment the drift ends.
    const gained = dt * (90 + speedPercent * 170) * (1 + Math.abs(controls.steer) * 0.6);
    G.driftChain = (G.driftChain || 0) + gained;
    G.driftPoints = (G.driftPoints || 0) + gained;
    for (let i = 0; i < 3; i++) {
      MR.spawnParticle(G, {
        kind: 'smoke', x: player.x + (G.rng() - 0.5) * 0.36, z: player.totalDist - 50,
        vx: -controls.steer * (0.6 + G.rng() * 0.9), life: 1.0, age: 0, size: 0.6 + G.rng() * 1.0,
      });
    }
  } else if (G.drifting) {
    G.drifting = false;
    G.driftChain = 0;
    if (!controls.drift && G.boostCharge >= 0.3) {
      G.boostTime = 0.7 + G.boostCharge * 1.6;
      G.boostJustFired = true;
    }
    G.boostCharge = 0;
  }

  // Lateral: steering fights the centrifugal push of the bend.
  const dx = dt * 2.05 * speedPercent;
  const grip = car.grip * (G.drifting ? 1.3 : 1) * (rain ? MR.RAIN_GRIP : 1);
  player.x += dx * controls.steer * grip;
  const push = (G.drifting ? MR.CENTRIFUGAL * 0.5 : MR.CENTRIFUGAL) * (rain ? MR.RAIN_PUSH : 1);
  player.x -= dx * speedPercent * segment.curve * push;
  if (player.x > 2.35) { player.x = 2.35; G.shake = Math.max(G.shake, 0.35); }
  if (player.x < -2.35) { player.x = -2.35; G.shake = Math.max(G.shake, 0.35); }

  // Contact with rivals: a scrape costs speed and throws sparks.
  G.scraping = false;
  for (let i = 0; i < G.rivals.length; i++) {
    const rival = G.rivals[i];
    const dz = rival.totalDist - player.totalDist;
    if (Math.abs(dz) < MR.SEGMENT_LENGTH * 0.9 && MR.overlap(player.x, MR.CAR_WIDTH, rival.x, MR.CAR_WIDTH, 0.8)) {
      if (player.speed > rival.speed) player.speed = Math.max(rival.speed * 0.94, player.speed - maxSpeed * 0.5 * dt * 4);
      player.x += (player.x < rival.x ? -1 : 1) * dt * 1.7;
      G.scraping = true;
      G.shake = Math.max(G.shake, 0.5);
      MR.spawnParticle(G, {
        kind: 'spark', x: player.x, z: player.totalDist,
        vx: (G.rng() - 0.5) * 2.2, life: 0.28, age: 0, size: 0.3 + G.rng() * 0.4,
      });
    }
  }

  player.totalDist += player.speed * dt;
  G.shake = Math.max(0, G.shake - dt * 2.2);
};

MR.stepParticles = function stepParticles(G, dt) {
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.age += dt;
    p.x += (p.vx || 0) * dt;
    if (p.age >= p.life) G.particles.splice(i, 1);
  }
};
