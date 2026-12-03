// config.js — cars, circuits, rivals and shared constants for Meridian Rush GP.
// Tuning lives here so physics, AI and rendering all read the same numbers.
window.MR = window.MR || {};

MR.WIDTH = 1280;
MR.HEIGHT = 720;
MR.SEGMENT_LENGTH = 200;
MR.RUMBLE = 3;
MR.ROAD_WIDTH = 2100;
MR.CAMERA_HEIGHT = 1150;
MR.CAMERA_DEPTH = 0.84;
MR.PLAYER_Z = MR.CAMERA_HEIGHT * MR.CAMERA_DEPTH;
MR.DRAW_DISTANCE = 230;
MR.FOG_DENSITY = 4.6;
MR.LAPS_TOTAL = 3;
MR.STEP = 1 / 60;
MR.MAX_SPEED = 12400; // world units per second; displayed as ~300 km/h
MR.CENTRIFUGAL = 0.315;
MR.OFFROAD_LIMIT = 0.34; // fraction of top speed allowed off the asphalt
MR.CAR_WIDTH = 0.62; // lateral half-width used for contact checks, in road units
MR.RAIN_GRIP = 0.82; // wet-road grip factor on the night-rain circuit
MR.RAIN_PUSH = 1.18; // wet roads throw the car wider: centrifugal push grows
MR.RAIN_BRAKE = 0.92; // longer wet braking distances

// Race modes. Championship runs the three circuits in order; points below
// are awarded per finishing position (P1..P8) after every championship race.
MR.MODES = [
  { id: 'quick', name: 'Quick Race', blurb: 'One race, 8 racers' },
  { id: 'championship', name: 'Championship', blurb: '3 circuits · points' },
  { id: 'timetrial', name: 'Time Trial', blurb: 'Solo · ghost lap' },
];
MR.CHAMP_POINTS = [10, 8, 6, 5, 4, 3, 2, 1];

MR.kmh = function kmh(speed) {
  return Math.round((speed / MR.MAX_SPEED) * 302);
};

MR.CARS = [
  {
    id: 'kestrel-gt',
    name: 'Kestrel GT',
    tag: 'Balanced grand tourer',
    style: 'gt',
    body: '#e33b2e',
    trim: '#ffd23e',
    glass: '#bfe9ff',
    topSpeed: 1.0,
    accel: 1.0,
    grip: 1.0,
    steer: 1.0,
    brake: 1.0,
    bars: { speed: 0.78, brake: 0.74, grip: 0.8, drift: 0.72 },
  },
  {
    id: 'dart-hatch',
    name: 'Dart Hatch',
    tag: 'Nimble, darts through hairpins',
    style: 'hatch',
    body: '#12b5a5',
    trim: '#eafffb',
    glass: '#d8f6ff',
    topSpeed: 0.93,
    accel: 1.12,
    grip: 1.14,
    steer: 1.22,
    brake: 1.1,
    bars: { speed: 0.64, brake: 0.88, grip: 0.94, drift: 0.92 },
  },
  {
    id: 'bruiser-v8',
    name: 'Bruiser V8',
    tag: 'Heavy top end, brave on straights',
    style: 'v8',
    body: '#f59e0b',
    trim: '#1f2937',
    glass: '#ffe9c4',
    topSpeed: 1.07,
    accel: 0.94,
    grip: 0.88,
    steer: 0.84,
    brake: 0.92,
    bars: { speed: 0.95, brake: 0.68, grip: 0.62, drift: 0.58 },
  },
];

MR.RIVALS = [
  { name: 'JUNO', body: '#0ea5a4', trim: '#ecfeff', style: 'gt', skill: 0.965 },
  { name: 'TOMA', body: '#f97316', trim: '#fff7ed', style: 'v8', skill: 0.985 },
  { name: 'PIKE', body: '#ec4899', trim: '#fdf2f8', style: 'hatch', skill: 0.94 },
  { name: 'VERA', body: '#8b5cf6', trim: '#f5f3ff', style: 'gt', skill: 0.955 },
  { name: 'OTTO', body: '#334155', trim: '#facc15', style: 'v8', skill: 0.925 },
  { name: 'MIRA', body: '#eab308', trim: '#fefce8', style: 'hatch', skill: 0.95 },
  { name: 'SABLE', body: '#1e3a5f', trim: '#93c5fd', style: 'gt', skill: 0.975 },
];

// Circuit blueprints. Each section: [enter, hold, leave, curve, hill].
// curve sign: positive bends right. hill is the rise across the section.
MR.CIRCUITS = [
  {
    id: 'meridian-coast',
    name: 'Meridian Coast',
    theme: 'coast',
    weather: 'dry',
    blurb: 'Sunset harbour run',
    sky: ['#7ec8e3', '#f7b267', '#f4845f'],
    sun: '#fff3c4',
    mountains: '#8a6d8f',
    hills: '#5f8f5a',
    ground: ['#79b657', '#6aa84d'],
    fog: '#f2a56b',
    rumble: ['#e8e3d8', '#d64541'],
    corners: [
      { at: 0.16, name: 'Lighthouse Bend' },
      { at: 0.46, name: 'Harbour Hairpin' },
      { at: 0.74, name: 'Regatta Sweeper' },
    ],
    sections: [
      [48, 48, 48, 0, 0],
      [42, 58, 42, 3, 6],
      [36, 36, 36, 0, -4],
      [44, 48, 44, -2, 8],
      [32, 64, 32, -5, 0],
      [50, 30, 50, 0, -6],
      [40, 42, 40, 2, 4],
      [36, 48, 36, -3, 4],
      [44, 44, 44, 0, -12],
    ],
  },
  {
    id: 'kestrel-canyon',
    name: 'Kestrel Canyon',
    theme: 'canyon',
    weather: 'dry',
    blurb: 'Red-rock switchbacks',
    sky: ['#8ec9e8', '#f6c177', '#e07a5f'],
    sun: '#ffedb8',
    mountains: '#9c6644',
    hills: '#b08968',
    ground: ['#d9a05b', '#c98f4e'],
    fog: '#e8a06a',
    rumble: ['#efe6d5', '#c0392b'],
    corners: [
      { at: 0.2, name: 'Cactus Hairpin' },
      { at: 0.5, name: 'Mesa Sweeper' },
      { at: 0.8, name: 'Coyote Switchback' },
    ],
    sections: [
      [40, 40, 40, 0, 0],
      [30, 58, 30, 6, 4],
      [34, 34, 34, -3, 6],
      [40, 40, 40, 0, -6],
      [36, 54, 36, -4, 8],
      [30, 32, 30, 4, -10],
      [36, 36, 36, 0, 6],
      [30, 60, 30, -6, 0],
      [42, 42, 42, 2, -8],
    ],
  },
  {
    id: 'aurora-ridge',
    name: 'Aurora Ridge',
    theme: 'ridge',
    weather: 'night-rain',
    blurb: 'Alpine night rain',
    sky: ['#0a0f24', '#1b2a4a', '#33506e'],
    sun: '#e8eef7',
    mountains: '#232f45',
    hills: '#1d2b26',
    ground: ['#2e4a38', '#263f2f'],
    fog: '#16233a',
    rumble: ['#9fb0c3', '#24507e'],
    corners: [
      { at: 0.24, name: 'Aurora Sweeper' },
      { at: 0.55, name: 'Pinecrest Kink' },
      { at: 0.82, name: 'Summit Hairpin' },
    ],
    sections: [
      [46, 46, 46, 0, 6],
      [48, 64, 48, 4, 8],
      [40, 40, 40, -2, -8],
      [28, 34, 28, -5, 4],
      [46, 46, 46, 0, 6],
      [42, 50, 42, 3, -12],
      [34, 34, 34, -3, 6],
      [30, 54, 30, 5, 10],
      [46, 46, 46, 0, -20],
    ],
  },
];
