// HudKit.js — pure geometry for resource bars. No Phaser, no side effects.
// I Rectangle di Phaser hanno origine al centro: per tenere il bordo sinistro
// ancorato a originX, la x del centro è originX + width/2.

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

// Ritorna { x, y, width, height } per la porzione riempita di una barra.
export function hudBarGeometry(originX, originY, fullWidth, height, ratio) {
  const w = fullWidth * clamp(ratio, 0, 1)
  return { x: originX + w / 2, y: originY, width: w + 1, height }
}
