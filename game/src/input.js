// Keyboard + mouse input. read() returns play input and menu edges, then clears the edges.
import { BOARD, W, H } from './config.js';

const TOOL_KEYS = { Digit1: 'cork', Digit2: 'lint', Digit3: 'pick', Numpad1: 'cork', Numpad2: 'lint', Numpad3: 'pick' };

export function createInput(canvas) {
  const held = new Set();
  const edges = new Set();
  let mouseX = W / 2, mouseY = H / 2;
  let clickEdge = false, anyEdge = false;

  const block = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);

  function onKeyDown(e) {
    if (block.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      edges.add(e.code);
      anyEdge = true;
    }
    held.add(e.code);
  }
  function onKeyUp(e) {
    held.delete(e.code);
  }
  function toCanvas(e) {
    const r = canvas.getBoundingClientRect();
    const sx = r.width > 0 ? W / r.width : 1;
    const sy = r.height > 0 ? H / r.height : 1;
    mouseX = (e.clientX - r.left) * sx;
    mouseY = (e.clientY - r.top) * sy;
  }
  function onMove(e) { toCanvas(e); }
  function onDown(e) {
    toCanvas(e);
    if (e.button === 0) { clickEdge = true; anyEdge = true; }
    e.preventDefault();
  }
  function onContext(e) { e.preventDefault(); }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMove);
  canvas.addEventListener('mousedown', onDown);
  canvas.addEventListener('contextmenu', onContext);
  window.addEventListener('blur', () => held.clear());

  function down(...codes) { return codes.some((c) => held.has(c)); }
  function edge(...codes) { return codes.some((c) => edges.has(c)); }

  function read() {
    const mx = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
    const my = (down('KeyS', 'ArrowDown') ? 1 : 0) - (down('KeyW', 'ArrowUp') ? 1 : 0);
    let selectTool = null;
    for (const code of edges) {
      if (TOOL_KEYS[code]) selectTool = TOOL_KEYS[code];
    }
    const input = {
      mx, my,
      sneak: down('ShiftLeft', 'ShiftRight'),
      aimX: mouseX - BOARD.x,
      aimY: mouseY - BOARD.y,
      interact: down('KeyE'),
      interactPressed: edge('KeyE'),
      throwPressed: clickEdge,
      selectTool,
    };
    const menu = {
      enter: edge('Enter', 'Space', 'NumpadEnter'),
      pause: edge('KeyP', 'Escape'),
      retry: edge('KeyR'),
      rounds: edge('KeyL'),
      up: edge('ArrowUp', 'KeyW'),
      down: edge('ArrowDown', 'KeyS'),
      left: edge('ArrowLeft', 'KeyA'),
      right: edge('ArrowRight', 'KeyD'),
      click: clickEdge,
      any: anyEdge,
      mx: mouseX, my: mouseY,
    };
    edges.clear();
    clickEdge = false;
    anyEdge = false;
    return { input, menu };
  }

  return { read };
}
