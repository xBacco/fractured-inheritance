// FacingKit.js — pure logic mapping an aim vector to one of 8 directions,
// reduced to 5 base sets via horizontal mirroring. No Phaser, no side effects.
// Screen coordinates: y grows downward (N = up = negative y).

// Le 8 direzioni in ordine orario partendo da Est.
const ORDER = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE']

// Ogni direzione → set base + se va specchiata orizzontalmente.
const MIRROR = {
  E:  { base: 'E',  flipX: false },
  W:  { base: 'E',  flipX: true  },
  NE: { base: 'NE', flipX: false },
  NW: { base: 'NE', flipX: true  },
  SE: { base: 'SE', flipX: false },
  SW: { base: 'SE', flipX: true  },
  N:  { base: 'N',  flipX: false },
  S:  { base: 'S',  flipX: false },
}

const TWO_PI = Math.PI * 2
const SECTOR = Math.PI / 4 // 45°

// Restituisce { dir, base, flipX }. Vettore nullo → default Est.
export function quantizeAim(dx, dy) {
  if (dx === 0 && dy === 0) return { dir: 'E', base: 'E', flipX: false }
  // atan2 con y-down: 0 = Est, +PI/2 = Sud, -PI/2 = Nord.
  let a = Math.atan2(dy, dx)
  if (a < 0) a += TWO_PI               // normalizza a [0, 2PI)
  const idx = Math.round(a / SECTOR) % 8 // bucket di 45°, centrato sulle direzioni
  const dir = ORDER[idx]
  return { dir, ...MIRROR[dir] }
}
