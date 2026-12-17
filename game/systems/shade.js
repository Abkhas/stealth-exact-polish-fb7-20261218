// Cloud shade: a drifting ellipse that hides the player from distant wardens.
export function inShadeEllipse(e, x, y) {
  if (!e) return false;
  const dx = (x - e.x) / e.rx;
  const dy = (y - e.y) / e.ry;
  return dx * dx + dy * dy <= 1;
}
