import { describe, it, expect } from 'vitest'
import { CHARACTER_REGISTRY, getCharacter } from '../../src/config/CharacterRegistry.js'

describe('CharacterRegistry — struttura', () => {
  it('contiene 7 PG', () => {
    expect(CHARACTER_REGISTRY).toHaveLength(7)
  })

  it('tutti gli id sono univoci', () => {
    const ids = CHARACTER_REGISTRY.map(e => e.id)
    expect(new Set(ids).size).toBe(7)
  })

  it('ogni entry ha campi obbligatori', () => {
    for (const e of CHARACTER_REGISTRY) {
      expect(typeof e.id).toBe('string')
      expect(typeof e.name).toBe('string')
      expect(typeof e.tagline).toBe('string')
      expect(typeof e.playstyle).toBe('string')
      expect(typeof e.classRef).toBe('function')
      expect(typeof e.abilities).toBe('object')
      expect(typeof e.unlockedByDefault).toBe('boolean')
      expect(typeof e.accentColor).toBe('string')
      expect(typeof e.cardImage).toBe('string')
    }
  })

  it('aetherion e korvan sono unlockedByDefault', () => {
    expect(getCharacter('aetherion').unlockedByDefault).toBe(true)
    expect(getCharacter('korvan').unlockedByDefault).toBe(true)
  })

  it('gli altri 5 non sono unlockedByDefault e hanno unlockHint non-null', () => {
    const lockedIds = ['mira', 'damian', 'silas', 'zeryth', 'veyra']
    for (const id of lockedIds) {
      const e = getCharacter(id)
      expect(e.unlockedByDefault).toBe(false)
      expect(typeof e.unlockHint).toBe('string')
    }
  })

  it('getCharacter ritorna undefined per id sconosciuto', () => {
    expect(getCharacter('nonesiste')).toBeUndefined()
  })
})

describe('CharacterRegistry — manifest assets (pilota Veyra)', () => {
  it('veyra ha un manifest assets ben formato', () => {
    const a = getCharacter('veyra').assets
    expect(a).toBeDefined()
    expect(typeof a.atlas).toBe('string')
    expect(a.displaySize).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    expect(a.hitbox).toEqual({ w: 14, h: 26 })   // resta la collisione attuale
    expect(a.shadow).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    for (const state of ['idle', 'run', 'attack', 'hurt', 'death']) {
      expect(a.anims[state]).toEqual({ frames: expect.any(Number), rate: expect.any(Number) })
    }
  })
})

describe('CharacterRegistry — manifest assets (aetherion)', () => {
  it('aetherion ha un manifest assets ben formato', () => {
    const a = getCharacter('aetherion').assets
    expect(a).toBeDefined()
    expect(typeof a.atlas).toBe('string')
    expect(a.displaySize).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    expect(a.hitbox).toEqual({ w: 14, h: 26 })
    expect(a.shadow).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    for (const state of ['idle', 'run', 'attack', 'hurt', 'death']) {
      expect(a.anims[state]).toEqual({ frames: expect.any(Number), rate: expect.any(Number) })
    }
  })
})

describe('CharacterRegistry — manifest assets (korvan)', () => {
  it('korvan ha un manifest assets ben formato', () => {
    const a = getCharacter('korvan').assets
    expect(a).toBeDefined()
    expect(typeof a.atlas).toBe('string')
    expect(a.displaySize).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    expect(a.hitbox).toEqual({ w: 22, h: 36 })
    expect(a.shadow).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    for (const state of ['idle', 'run', 'attack', 'hurt', 'death']) {
      expect(a.anims[state]).toEqual({ frames: expect.any(Number), rate: expect.any(Number) })
    }
  })
})

describe('CharacterRegistry — manifest assets (damian)', () => {
  it('damian ha un manifest assets ben formato', () => {
    const a = getCharacter('damian').assets
    expect(a).toBeDefined()
    expect(typeof a.atlas).toBe('string')
    expect(a.displaySize).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    expect(a.hitbox).toEqual({ w: 20, h: 28 })
    expect(a.shadow).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    for (const state of ['idle', 'run', 'attack', 'hurt', 'death']) {
      expect(a.anims[state]).toEqual({ frames: expect.any(Number), rate: expect.any(Number) })
    }
  })
})

describe('CharacterRegistry — manifest assets (silas)', () => {
  it('silas ha un manifest assets ben formato', () => {
    const a = getCharacter('silas').assets
    expect(a).toBeDefined()
    expect(typeof a.atlas).toBe('string')
    expect(a.displaySize).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    expect(a.hitbox).toEqual({ w: 16, h: 24 })
    expect(a.shadow).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    for (const state of ['idle', 'run', 'attack', 'hurt', 'death']) {
      expect(a.anims[state]).toEqual({ frames: expect.any(Number), rate: expect.any(Number) })
    }
  })
})

describe('CharacterRegistry — manifest assets (zeryth)', () => {
  it('zeryth ha un manifest assets ben formato', () => {
    const a = getCharacter('zeryth').assets
    expect(a).toBeDefined()
    expect(typeof a.atlas).toBe('string')
    expect(a.displaySize).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    expect(a.hitbox).toEqual({ w: 20, h: 28 })
    expect(a.shadow).toEqual({ w: expect.any(Number), h: expect.any(Number) })
    for (const state of ['idle', 'run', 'attack', 'hurt', 'death']) {
      expect(a.anims[state]).toEqual({ frames: expect.any(Number), rate: expect.any(Number) })
    }
  })
})
