import { describe, it, expect } from 'vitest'
import { quantizeAim } from '../../src/characters/FacingKit.js'

// Coordinate schermo: y cresce verso il basso. N = (0,-1), S = (0,+1).
describe('FacingKit — quantizeAim direzioni cardinali', () => {
  it('Est: nessun mirror', () => {
    expect(quantizeAim(1, 0)).toEqual({ dir: 'E', base: 'E', flipX: false })
  })
  it('Ovest: base E specchiata', () => {
    expect(quantizeAim(-1, 0)).toEqual({ dir: 'W', base: 'E', flipX: true })
  })
  it('Nord (y negativo)', () => {
    expect(quantizeAim(0, -1)).toEqual({ dir: 'N', base: 'N', flipX: false })
  })
  it('Sud (y positivo)', () => {
    expect(quantizeAim(0, 1)).toEqual({ dir: 'S', base: 'S', flipX: false })
  })
})

describe('FacingKit — quantizeAim diagonali', () => {
  it('Nord-Est', () => {
    expect(quantizeAim(1, -1)).toEqual({ dir: 'NE', base: 'NE', flipX: false })
  })
  it('Nord-Ovest: base NE specchiata', () => {
    expect(quantizeAim(-1, -1)).toEqual({ dir: 'NW', base: 'NE', flipX: true })
  })
  it('Sud-Est', () => {
    expect(quantizeAim(1, 1)).toEqual({ dir: 'SE', base: 'SE', flipX: false })
  })
  it('Sud-Ovest: base SE specchiata', () => {
    expect(quantizeAim(-1, 1)).toEqual({ dir: 'SW', base: 'SE', flipX: true })
  })
})

describe('FacingKit — robustezza', () => {
  it('vettore nullo: default Est stabile', () => {
    expect(quantizeAim(0, 0)).toEqual({ dir: 'E', base: 'E', flipX: false })
  })
  it('usa solo 5 set base', () => {
    const inputs = [[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]
    const bases = new Set(inputs.map(([x,y]) => quantizeAim(x, y).base))
    expect(bases).toEqual(new Set(['E', 'NE', 'SE', 'N', 'S']))
  })
  it('è stabile vicino ai bordi di settore (poco oltre 22.5°)', () => {
    // poco sopra l'orizzontale verso Est resta E, non NE/SE
    expect(quantizeAim(1, -0.2).base).toBe('E')
    expect(quantizeAim(1,  0.2).base).toBe('E')
  })
})
