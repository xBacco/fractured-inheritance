// VeyraKit.js — pure logic for Veyra's bow / focus / mobility kit.
// No Phaser, no side effects: every export is a pure function or a frozen constant.
// Mirrors the test-driven style of MiraAlchemy / SilasTemp / AetherionBurst.

// Arco Caricabile — hold scales damage, speed and focus cost.
export const ARROW_DEF = Object.freeze({
  chargeMaxMs:  1500,
  minDmg:       15,
  maxDmg:       45,
  minSpd:       300,
  maxSpd:       580,
  focusMax:     25,    // focus cost at full charge
  minFireRatio: 0.05,  // below this charge ratio the shot is not released
})

// Focus — the resource powering bow and crows; regenerates passively.
export const FOCUS_DEF = Object.freeze({
  max:         100,
  regenPerSec: 8,
  lowRatio:    0.3,        // at or below this fraction the HUD bar warns
  colorNormal: 0x3a7a88,
  colorWarn:   0x886633,
})

// Dash — instant hop resolved in discrete walkability-gated steps.
export const DASH_DEF = Object.freeze({
  distPx: 72,
  steps:  9,
})

// Corvo Esploratore — area slow + scouting.
export const SCOUT_DEF = Object.freeze({
  radiusPx:   100,
  slowMult:   0.55,
  durationMs: 8000,
  maxActive:  2,
})

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v))
}

// charge ratio 0..1 over chargeMaxMs
export function chargeRatio(heldMs) {
  return clamp(heldMs / ARROW_DEF.chargeMaxMs, 0, 1)
}

export function arrowDamage(t) {
  return ARROW_DEF.minDmg + (ARROW_DEF.maxDmg - ARROW_DEF.minDmg) * t
}

export function arrowSpeed(t) {
  return ARROW_DEF.minSpd + (ARROW_DEF.maxSpd - ARROW_DEF.minSpd) * t
}

export function arrowFocusCost(t) {
  return ARROW_DEF.focusMax * t
}

export function canFire(t) {
  return t >= ARROW_DEF.minFireRatio
}

export function regenFocus(focus, dtSec) {
  return Math.min(FOCUS_DEF.max, focus + FOCUS_DEF.regenPerSec * dtSec)
}

export function focusBarColor(focus) {
  return focus / FOCUS_DEF.max > FOCUS_DEF.lowRatio
    ? FOCUS_DEF.colorNormal
    : FOCUS_DEF.colorWarn
}

// Walks DASH_DEF.distPx in (dirX, dirY) over DASH_DEF.steps increments,
// stopping at the last position the predicate accepts. `isWalkablePx` takes
// pixel coordinates (the scene wraps its tile check). Returns {x, y}.
export function dashEndpoint(x, y, dirX, dirY, isWalkablePx) {
  const stepSize = DASH_DEF.distPx / DASH_DEF.steps
  let tx = x, ty = y
  for (let i = 0; i < DASH_DEF.steps; i++) {
    const nx = tx + dirX * stepSize
    const ny = ty + dirY * stepSize
    if (!isWalkablePx(nx, ny)) break
    tx = nx
    ty = ny
  }
  return { x: tx, y: ty }
}
