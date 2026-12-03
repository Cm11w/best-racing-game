// track.js — builds a circuit's road segments, scenery, corner billboards
// and the 2D minimap outline from the blueprint in config.js.
window.MR = window.MR || {};

MR.buildTrack = function buildTrack(circuit, seed) {
  const rng = MR.makeRng(seed * 7919 + circuit.id.length * 131);
  const segments = [];
  let lastY = 0;

  function addSegment(curve, y) {
    const n = segments.length;
    segments.push({
      index: n,
      curve: curve,
      p1: { world: { y: lastY, z: n * MR.SEGMENT_LENGTH }, camera: {}, screen: {} },
      p2: { world: { y: y, z: (n + 1) * MR.SEGMENT_LENGTH }, camera: {}, screen: {} },
      sprites: [],
      cars: [],
      color: Math.floor(n / MR.RUMBLE) % 2,
      fog: 0,
      clip: 0,
      looped: false,
    });
    lastY = y;
  }

  function addSection(enter, hold, leave, curve, hill) {
    const startY = lastY;
    const endY = startY + hill * MR.SEGMENT_LENGTH;
    const total = enter + hold + leave;
    let n;
    for (n = 0; n < enter; n++) addSegment(MR.easeInOut(0, curve, n / enter), MR.easeInOut(startY, endY, n / total));
    for (n = 0; n < hold; n++) addSegment(curve, MR.easeInOut(startY, endY, (enter + n) / total));
    for (n = 0; n < leave; n++) addSegment(MR.easeInOut(curve, 0, n / leave), MR.easeInOut(startY, endY, (enter + hold + n) / total));
  }

  circuit.sections.forEach(function (s) { addSection(s[0], s[1], s[2], s[3], s[4]); });

  const total = segments.length;
  const trackLength = total * MR.SEGMENT_LENGTH;

  // Named corners land on segment indexes; a billboard stands just before each.
  const corners = circuit.corners.map(function (c) {
    return { name: c.name, segment: Math.floor(c.at * total) };
  });

  // Scenery: theme props scattered on both verges, denser away from the line.
  const props = {
    coast: ['palm', 'palm', 'harbour', 'rock', 'sign', 'palm', 'buoy'],
    canyon: ['cactus', 'mesa', 'rock', 'cactus', 'arch', 'sign'],
    ridge: ['pine', 'pine', 'cabin', 'snowrock', 'pine', 'sign'],
  }[circuit.theme];

  for (let i = 8; i < total; i++) {
    // Dense verges: a near prop on most segments, a mid prop on over
    // half, and a far backdrop layer — both sides of the road stay
    // populated through every corner without covering the asphalt.
    if (rng() < 0.88) {
      const side = rng() < 0.5 ? -1 : 1;
      segments[i].sprites.push({
        type: props[Math.floor(rng() * props.length)],
        offset: side * (1.35 + rng() * 2.2),
        scale: 0.95 + rng() * 0.8,
      });
    }
    if (rng() < 0.58) {
      const side2 = rng() < 0.5 ? -1 : 1;
      segments[i].sprites.push({
        type: props[Math.floor(rng() * props.length)],
        offset: side2 * (2.2 + rng() * 3.2),
        scale: 0.85 + rng() * 1.0,
      });
    }
    if (rng() < 0.3) {
      const side3 = rng() < 0.5 ? -1 : 1;
      segments[i].sprites.push({
        type: props[Math.floor(rng() * props.length)],
        offset: side3 * (3.6 + rng() * 2.6),
        scale: 1.2 + rng() * 1.0,
      });
    }
  }
  // Landmarks: one lighthouse on the coast, one big mesa in the canyon, one summit cabin.
  // The lighthouse stands just past the start straight so the cover frame
  // (looking at the gantry from 9 segments back) reads it clearly.
  if (circuit.theme === 'coast') {
    segments[22].sprites.push({ type: 'lighthouse', offset: 2.35, scale: 2.2 });
    segments[Math.floor(total * 0.5)].sprites.push({ type: 'harbour', offset: 2.6, scale: 1.3 });
    segments[Math.floor(total * 0.72)].sprites.push({ type: 'harbour', offset: -2.4, scale: 1.1 });
  }
  // Grandstands flank the start/finish straight on every circuit, close
  // enough to the road to read in the cover frame.
  segments[5].sprites.push({ type: 'grandstand', offset: 1.9, scale: 2.7 });
  segments[20].sprites.push({ type: 'grandstand', offset: -1.9, scale: 2.5 });
  segments[30].sprites.push({ type: 'grandstand', offset: 2.0, scale: 2.2 });
  if (circuit.theme === 'canyon') {
    segments[Math.floor(total * 0.48)].sprites.push({ type: 'mesa', offset: -4.2, scale: 1.8 });
    segments[Math.floor(total * 0.78)].sprites.push({ type: 'arch', offset: 3.2, scale: 1.4 });
  }
  if (circuit.theme === 'ridge') {
    segments[Math.floor(total * 0.8)].sprites.push({ type: 'cabin', offset: -3.0, scale: 1.4 });
  }
  corners.forEach(function (c) {
    const idx = (c.segment - 6 + total) % total;
    segments[idx].sprites.push({ type: 'billboard', offset: 1.5, scale: 1, text: c.name.toUpperCase() });
    const idx2 = (c.segment - 26 + total) % total;
    segments[idx2].sprites.push({ type: 'billboard', offset: -1.6, scale: 0.9, text: 'MERIDIAN GP' });
    // Corner furniture on the outside of the bend: braking boards count
    // down 150 / 100 / 50, chevrons point through the turn, tyre stacks
    // guard the apex, and skid marks darken the drift line.
    const curveHere = segments[c.segment].curve || segments[(c.segment + 6) % total].curve || 1;
    const outside = curveHere >= 0 ? -1 : 1; // right bend -> furniture on the left verge
    const dir = curveHere >= 0 ? 1 : -1;
    [[20, '150'], [14, '100'], [8, '50']].forEach(function (b) {
      segments[(c.segment - b[0] + total) % total].sprites.push({ type: 'brakeboard', offset: outside * 1.45, scale: 1, text: b[1] });
    });
    [4, 2, 0].forEach(function (back) {
      segments[(c.segment - back + total) % total].sprites.push({ type: 'chevron', offset: outside * 1.4, scale: 1, dir: dir });
    });
    segments[(c.segment + 3) % total].sprites.push({ type: 'tyres', offset: outside * 1.3, scale: 0.85 });
    segments[(c.segment + 6) % total].sprites.push({ type: 'tyres', offset: outside * 1.35, scale: 0.75 });
  });
  // Skid marks wherever the road bends hard enough to drift.
  segments.forEach(function (s) { if (Math.abs(s.curve) > 3.1) s.skid = true; });
  // Start gantry marker on segment 0 (rendered as a full-width arch).
  segments[0].gantry = true;

  // Minimap outline: walk the centreline, turning with each segment's curve.
  // The turn rate is scaled so a full lap turns exactly 2π and the outline
  // closes; distinct section mixes give distinct, recognisable shapes.
  let curveSum = 0;
  segments.forEach(function (s) { curveSum += s.curve; });
  const turnRate = Math.abs(curveSum) > 1 ? (Math.PI * 2) / curveSum : 0.0042;
  const points = [];
  let heading = -Math.PI / 2;
  let mx = 0;
  let my = 0;
  for (let i = 0; i < total; i++) {
    points.push({ x: mx, y: my });
    heading += segments[i].curve * turnRate;
    mx += Math.cos(heading);
    my += Math.sin(heading);
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  points.forEach(function (p) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  });
  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const scale = 1 / Math.max(spanX, spanY);
  const mapPoints = points.map(function (p) {
    return { x: (p.x - minX) * scale + (1 - spanX * scale) / 2, y: (p.y - minY) * scale + (1 - spanY * scale) / 2 };
  });

  return {
    circuit: circuit,
    segments: segments,
    total: total,
    trackLength: trackLength,
    corners: corners,
    mapPoints: mapPoints,
  };
};

MR.findSegment = function findSegment(track, z) {
  const wrapped = ((z % track.trackLength) + track.trackLength) % track.trackLength;
  return track.segments[Math.floor(wrapped / MR.SEGMENT_LENGTH) % track.total];
};

MR.segmentAt = function segmentAt(track, index) {
  return track.segments[((index % track.total) + track.total) % track.total];
};

// The strongest bend within the next `count` segments — what braking reads.
MR.curveAhead = function curveAhead(track, fromIndex, count) {
  let worst = 0;
  let worstAt = 0;
  for (let i = 0; i < count; i++) {
    const c = MR.segmentAt(track, fromIndex + i).curve;
    if (Math.abs(c) > Math.abs(worst)) { worst = c; worstAt = i; }
  }
  return { curve: worst, at: worstAt };
};

// Next named corner at or after a segment index (wraps around the lap).
MR.nextCorner = function nextCorner(track, fromIndex) {
  let best = null;
  let bestDist = Infinity;
  track.corners.forEach(function (c) {
    let d = c.segment - fromIndex;
    if (d < 0) d += track.total;
    if (d < bestDist) { bestDist = d; best = c; }
  });
  return { corner: best, distance: bestDist };
};
