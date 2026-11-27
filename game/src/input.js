// Keyboard and mouse, read fresh every frame by the loop.
// Space / Up / W jump (hold in the air to glide), Down / S slide, F drops a feather decoy,
// hold the mouse button (or J) to charge the gobble-spit and release to fire it,
// Enter / Space confirms on menus, P pauses, R restarts from an end screen.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_JUMP = 'jump';
export const ACTION_SLIDE = 'slide';
export const ACTION_FEATHER = 'feather';
export const ACTION_PAUSE = 'pause';
export const ACTION_RESTART = 'restart';

export function createInput(canvas, onCharge) {
  const held = new Set();
  const pressed = new Set();
  let mouseDown = false;
  let mousePressed = false;

  function codeToAction(code) {
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter') return ACTION_JUMP;
    if (code === 'ArrowDown' || code === 'KeyS') return ACTION_SLIDE;
    if (code === 'KeyF') return ACTION_FEATHER;
    if (code === 'KeyJ') return 'charge';
    if (code === 'KeyP' || code === 'Escape') return ACTION_PAUSE;
    if (code === 'KeyR') return ACTION_RESTART;
    return null;
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const action = codeToAction(event.code);
    if (action === null) return;
    event.preventDefault();
    if (action === ACTION_JUMP) pressed.add(ACTION_CONFIRM);
    pressed.add(action);
    held.add(action);
  }

  function onKeyUp(event) {
    const action = codeToAction(event.code);
    if (action !== null) held.delete(action);
  }

  function onMouseDown(event) {
    event.preventDefault();
    mouseDown = true;
    mousePressed = true;
    onCharge(true);
  }

  function onMouseUp() {
    mouseDown = false;
    onCharge(false);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('touchstart', onMouseDown, { passive: false });
  canvas.addEventListener('touchend', onMouseUp);

  return {
    /** True while the key or button is held down. */
    isHeld(action) {
      return held.has(action) || (action === 'charge' && mouseDown);
    },
    /** True once, on the frame the key or button went down; consumed by endFrame. */
    wasPressed(action) {
      if (action === ACTION_JUMP && mousePressed) return true;
      return pressed.has(action);
    },
    endFrame() {
      pressed.clear();
      mousePressed = false;
    },
  };
}
