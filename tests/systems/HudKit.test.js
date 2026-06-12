import { describe, it, expect } from 'vitest'
import { hudBarGeometry } from '../../src/systems/HudKit.js'

// Replica la centratura usata oggi: un Rectangle Phaser ha origine al centro,
// quindi per tenere il bordo sinistro a originX la x va spostata di width/2.
describe('HudKit — hudBarGeometry', () => {
  it('a ratio 0 la barra è vuota e ancorata a originX', () => {
    expect(hudBarGeometry(20, 100, 80, 6, 0)).toEqual({ x: 20, y: 100, width: 1, height: 6 })
  })
  it('a ratio 1 la barra è piena', () => {
    expect(hudBarGeometry(20, 100, 80, 6, 1)).toEqual({ x: 60, y: 100, width: 81, height: 6 })
  })
  it('a ratio 0.5 la barra è a metà', () => {
    expect(hudBarGeometry(20, 100, 80, 6, 0.5)).toEqual({ x: 40, y: 100, width: 41, height: 6 })
  })
  it('clampa ratio sopra 1', () => {
    expect(hudBarGeometry(0, 0, 80, 6, 2)).toEqual({ x: 40, y: 0, width: 81, height: 6 })
  })
  it('clampa ratio sotto 0', () => {
    expect(hudBarGeometry(0, 0, 80, 6, -1)).toEqual({ x: 0, y: 0, width: 1, height: 6 })
  })
})
