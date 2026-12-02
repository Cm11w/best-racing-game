// random.js — seeded randomness and small numeric helpers.
// Every random choice in Meridian Rush GP flows through a seeded generator so
// screenshot scenes and demo runs reproduce exactly, frame for frame.
window.MR = window.MR || {};

MR.makeRng = function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

MR.clamp = function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
};

MR.lerp = function lerp(a, b, t) {
  return a + (b - a) * t;
};

MR.easeInOut = function easeInOut(a, b, t) {
  return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5);
};

MR.overlap = function overlap(x1, w1, x2, w2, percent) {
  const half = (percent || 1) / 2;
  const min1 = x1 - w1 * half;
  const max1 = x1 + w1 * half;
  const min2 = x2 - w2 * half;
  const max2 = x2 + w2 * half;
  return !(max1 < min2 || min1 > max2);
};

MR.formatTime = function formatTime(seconds) {
  if (!isFinite(seconds) || seconds === null || seconds === undefined) return '--:--.---';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds - Math.floor(seconds)) * 1000);
  const ss = s < 10 ? '0' + s : '' + s;
  const mss = ('' + ms).padStart(3, '0');
  return m + ':' + ss + '.' + mss;
};

MR.formatGap = function formatGap(seconds) {
  if (!isFinite(seconds)) return '--';
  return '+' + seconds.toFixed(3);
};
