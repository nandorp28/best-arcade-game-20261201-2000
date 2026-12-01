// input.js — keyboard and mouse, both live at once. The skiff answers in the
// same frame a key is pressed: keys are read straight from a held-set each tick,
// and the mouse target is tracked on every pointer move.

export function createInput(canvas) {
  const held = new Set();
  const mouse = { x: null, y: null, active: false };
  const pressed = new Set(); // one-shot keys, consumed by the game each frame

  const KEY_ACTIONS = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Enter: 'start', Space: 'start',
    KeyR: 'restart',
    KeyM: 'mute',
    KeyP: 'pause',
  };

  function onKeyDown(event) {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) {
      held.add(action);
      pressed.add(action);
    }
  }

  function onKeyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (action) held.delete(action);
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    mouse.active = true;
  }

  function onPointerDown(event) {
    onPointerMove(event);
    pressed.add('start');
  }

  function onBlur() {
    held.clear();
    mouse.active = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    held,
    mouse,
    // Take and clear the one-shot presses since the last frame.
    consumePressed() {
      const out = new Set(pressed);
      pressed.clear();
      return out;
    },
  };
}
