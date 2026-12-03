// input.js — keyboard and mouse state, smoothed steering, menu clicks.
// The game reads MR.input each step; menus read clicks through MR.input.clicks.
window.MR = window.MR || {};

MR.input = {
  up: false,
  down: false,
  left: false,
  right: false,
  drift: false,
  steer: 0, // smoothed -1..1
  mouseX: 0,
  mouseY: 0,
  mouseDown: false,
  clicks: [], // {x, y} in canvas coordinates, drained by menus
  pressed: {}, // one-step key presses: enter, escape, r, p, m, arrows
  anyInput: false,
};

MR.initInput = function initInput(canvas) {
  const input = MR.input;
  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'drift',
  };
  window.addEventListener('keydown', function (e) {
    input.anyInput = true;
    if (keyMap[e.code]) { input[keyMap[e.code]] = true; e.preventDefault(); }
    if (e.code === 'Enter') input.pressed.enter = true;
    if (e.code === 'Escape') input.pressed.escape = true;
    if (e.code === 'KeyR') input.pressed.r = true;
    if (e.code === 'KeyP') input.pressed.p = true;
    if (e.code === 'KeyM') input.pressed.m = true;
    if (e.code === 'Digit1') input.pressed.m1 = true;
    if (e.code === 'Digit2') input.pressed.m2 = true;
    if (e.code === 'Digit3') input.pressed.m3 = true;
    if (e.code === 'Tab') { input.pressed.tab = true; e.preventDefault(); }
    if (e.code === 'ArrowLeft') input.pressed.left = true;
    if (e.code === 'ArrowRight') input.pressed.right = true;
    if (e.code === 'ArrowUp') input.pressed.up = true;
    if (e.code === 'ArrowDown') input.pressed.down = true;
    if (MR.audio) MR.audio.unlock();
  });
  window.addEventListener('keyup', function (e) {
    if (keyMap[e.code]) { input[keyMap[e.code]] = false; e.preventDefault(); }
  });

  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * MR.WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * MR.HEIGHT,
    };
  }
  canvas.addEventListener('mousemove', function (e) {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', function (e) {
    input.anyInput = true;
    input.mouseDown = true;
    const p = toCanvas(e);
    input.clicks.push(p);
    if (MR.audio) MR.audio.unlock();
  });
  window.addEventListener('mouseup', function () { input.mouseDown = false; });
  canvas.addEventListener('touchstart', function (e) {
    input.anyInput = true;
    const t = e.touches[0];
    const p = toCanvas(t);
    input.clicks.push(p);
    if (MR.audio) MR.audio.unlock();
    e.preventDefault();
  }, { passive: false });
};

// Steering eases toward the held direction so taps give fine control.
MR.updateSteer = function updateSteer(dt, steerRate) {
  const input = MR.input;
  let target = 0;
  if (input.left) target -= 1;
  if (input.right) target += 1;
  const rate = 7.5 * (steerRate || 1);
  if (input.steer < target) input.steer = Math.min(target, input.steer + rate * dt);
  else if (input.steer > target) input.steer = Math.max(target, input.steer - rate * dt);
  return input.steer;
};

MR.drainClicks = function drainClicks() {
  const clicks = MR.input.clicks;
  MR.input.clicks = [];
  return clicks;
};

MR.clearPressed = function clearPressed() {
  MR.input.pressed = {};
};
