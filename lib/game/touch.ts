/** Touch input shared between the TouchControls overlay (writer) and the controllers (readers). */
export const touch = {
  enabled: false,
  /** left stick: x = right, y = forward, each -1..1 */
  move: { x: 0, y: 0 },
  /** accumulated look drag in pixels since the last frame (3D) */
  look: { x: 0, y: 0 },
  /** right stick in 2D: screen direction, -1..1 (y = up on screen) */
  aim: { x: 0, y: 0, active: false },
  fire: false,
};

export function isTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window;
}

export function resetTouch(): void {
  touch.move.x = touch.move.y = 0;
  touch.look.x = touch.look.y = 0;
  touch.aim.x = touch.aim.y = 0;
  touch.aim.active = false;
  touch.fire = false;
}
