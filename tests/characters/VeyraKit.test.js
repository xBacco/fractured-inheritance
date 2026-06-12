import { describe, it, expect } from 'vitest'
import {
  ARROW_DEF, FOCUS_DEF, DASH_DEF, SCOUT_DEF,
  chargeRatio, arrowDamage, arrowSpeed, arrowFocusCost, canFire,
  regenFocus, focusBarColor, dashEndpoint,
} from '../../src/characters/VeyraKit.js'

describe('VeyraKit — charge ratio', () => {
  it('is 0 at no charge', () => {
    expect(chargeRatio(0)).toBe(0)
  })
  it('is 1 at full charge time', () => {
    expect(chargeRatio(ARROW_DEF.chargeMaxMs)).toBe(1)
  })
  it('caps at 1 beyond full charge', () => {
    expect(chargeRatio(ARROW_DEF.chargeMaxMs * 2)).toBe(1)
  })
  it('is linear at half charge', () => {
    expect(chargeRatio(ARROW_DEF.chargeMaxMs / 2)).toBe(0.5)
  })
  it('never goes negative', () => {
    expect(chargeRatio(-100)).toBe(0)
  })
})

describe('VeyraKit — arrow scaling', () => {
  it('deals min damage at no charge', () => {
    expect(arrowDamage(0)).toBe(ARROW_DEF.minDmg)
  })
  it('deals max damage at full charge', () => {
    expect(arrowDamage(1)).toBe(ARROW_DEF.maxDmg)
  })
  it('interpolates damage linearly', () => {
    expect(arrowDamage(0.5)).toBe((ARROW_DEF.minDmg + ARROW_DEF.maxDmg) / 2)
  })
  it('scales speed from min to max', () => {
    expect(arrowSpeed(0)).toBe(ARROW_DEF.minSpd)
    expect(arrowSpeed(1)).toBe(ARROW_DEF.maxSpd)
    expect(arrowSpeed(0.5)).toBe((ARROW_DEF.minSpd + ARROW_DEF.maxSpd) / 2)
  })
  it('scales focus cost proportionally to charge', () => {
    expect(arrowFocusCost(0)).toBe(0)
    expect(arrowFocusCost(1)).toBe(ARROW_DEF.focusMax)
    expect(arrowFocusCost(0.5)).toBe(ARROW_DEF.focusMax / 2)
  })
})

describe('VeyraKit — fire threshold', () => {
  it('does not fire below the minimum charge', () => {
    expect(canFire(0)).toBe(false)
    expect(canFire(ARROW_DEF.minFireRatio - 0.001)).toBe(false)
  })
  it('fires at or above the minimum charge', () => {
    expect(canFire(ARROW_DEF.minFireRatio)).toBe(true)
    expect(canFire(1)).toBe(true)
  })
})

describe('VeyraKit — focus regen', () => {
  it('adds regen scaled by elapsed seconds', () => {
    expect(regenFocus(50, 1)).toBe(50 + FOCUS_DEF.regenPerSec)
  })
  it('caps at max focus', () => {
    expect(regenFocus(FOCUS_DEF.max - 2, 1)).toBe(FOCUS_DEF.max)
    expect(regenFocus(FOCUS_DEF.max, 1)).toBe(FOCUS_DEF.max)
  })
  it('handles fractional dt', () => {
    expect(regenFocus(0, 0.5)).toBe(FOCUS_DEF.regenPerSec * 0.5)
  })
})

describe('VeyraKit — focus bar color', () => {
  it('uses the normal color above the low threshold', () => {
    expect(focusBarColor(FOCUS_DEF.max)).toBe(FOCUS_DEF.colorNormal)
  })
  it('uses the warn color at or below the low threshold', () => {
    const lowFocus = FOCUS_DEF.max * FOCUS_DEF.lowRatio
    expect(focusBarColor(lowFocus)).toBe(FOCUS_DEF.colorWarn)
    expect(focusBarColor(0)).toBe(FOCUS_DEF.colorWarn)
  })
  it('switches to normal just above the threshold', () => {
    const justAbove = FOCUS_DEF.max * FOCUS_DEF.lowRatio + 1
    expect(focusBarColor(justAbove)).toBe(FOCUS_DEF.colorNormal)
  })
})

describe('VeyraKit — dash endpoint', () => {
  it('travels the full distance over open ground', () => {
    const end = dashEndpoint(0, 0, 1, 0, () => true)
    expect(end).toEqual({ x: DASH_DEF.distPx, y: 0 })
  })
  it('does not move when blocked immediately', () => {
    const end = dashEndpoint(0, 0, 1, 0, () => false)
    expect(end).toEqual({ x: 0, y: 0 })
  })
  it('stops at the last walkable step before a wall', () => {
    // wall starts past x = 40; step size is distPx/steps
    const end = dashEndpoint(0, 0, 1, 0, (x) => x <= 40)
    const stepSize = DASH_DEF.distPx / DASH_DEF.steps
    const expectedX = Math.floor(40 / stepSize) * stepSize
    expect(end).toEqual({ x: expectedX, y: 0 })
  })
  it('respects diagonal direction', () => {
    const end = dashEndpoint(0, 0, 0, -1, () => true)
    expect(end).toEqual({ x: 0, y: -DASH_DEF.distPx })
  })
})

describe('VeyraKit — scout constants sanity', () => {
  it('exposes the scout tuning used by the scene', () => {
    expect(SCOUT_DEF.radiusPx).toBeGreaterThan(0)
    expect(SCOUT_DEF.slowMult).toBeGreaterThan(0)
    expect(SCOUT_DEF.slowMult).toBeLessThan(1)
    expect(SCOUT_DEF.maxActive).toBeGreaterThanOrEqual(1)
  })
})
