# Migrazione Personaggi → Container + Sprite (Pilota: Veyra) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Portare `BaseCharacter` da `Rectangle` a `Container` (shadow + sprite visivo + arma), introdurre `CharacterAnimator` con facing verso la mira, spostare il feedback da `fillColor` a tint, aggiungere il manifest `assets` e l'estrazione HUD — tutto pilotato su **Veyra**, senza rompere gli altri 6 personaggi.

**Architecture:** `BaseCharacter` diventa un `Phaser.GameObjects.Container` che mantiene la stessa firma di costruttore `(scene, x, y, width, height, color)` per retro-compatibilità con tutti i 7 PG. Il corpo fisico arcade resta su `this.body` (Container), lo sprite visivo è `this.sprite` (placeholder texture generata finché non arriva l'arte 3D→sprite). I 6 personaggi non ancora migrati continuano a funzionare grazie a uno **shim transitorio** `fillColor` che mappa su tint. La logica pura testabile (quantizzazione direzione, geometria barre HUD) vive in kit puri stile `VeyraKit`, testati con vitest; la glue Phaser (Container, Animator, Hud, BootScene) si verifica con `npm test` verde + playtest manuale, coerente col fatto che nel codebase scene e GameObject non hanno unit test (non sono istanziabili sotto vitest).

**Tech Stack:** Phaser 3.80, Vite, Vitest. JS ESM (`"type": "module"`).

---

## Nota sul confine di testing

Le classi personaggio estendono GameObject di Phaser e **non sono istanziabili** nel runner vitest (lo stub in `tests/setup.js` fornisce solo classi vuote per far risolvere `extends`). Quindi:

- **TDD vero (failing test → impl → green)** dove la logica è pura: `FacingKit.js`, `HudKit.js`, e la forma del manifest nel Registry.
- **Verifica manuale** (playtest + suite verde) per la glue Phaser: `BaseCharacter` Container, `CharacterAnimator`, `Hud`, `BootScene`. Ogni task di glue elenca cosa osservare a schermo.

Questo rispecchia il codebase attuale (nessun test su scene/GameObject) e non introduce test finti.

## Decisioni di design (vincolanti per l'esecutore)

1. **`this.body` = corpo fisico arcade del Container.** Lo sprite visivo è **`this.sprite`** (la spec scriveva `this.body.setTint`, ma `this.body` è il body arcade: si usa `this.sprite`).
2. **Placeholder texture generata** (rounded-rect bianco) tintata col colore del personaggio: niente asset su disco richiesti per far girare il gioco. La tint mostra il colore base; `setTintFill(white)` fa il flash danno; `setTint(stateColor)` fa i tint di stato.
3. **Shim `fillColor` transitorio** su `BaseCharacter`: i 6 PG non migrati continuano a usare `this.fillColor = …` senza modifiche. Verrà rimosso a roll-out completato (fuori scope qui).
4. **Pilota = Veyra** (appena rifattorizzato con `VeyraKit` + 24 test; nessuna modifica pendente nel working tree, a differenza di Mira).
5. **Niente depth-sort globale per-Y in questo piano** (è lo step 4 della spec, insieme al reskin mappa). Qui i figli del Container sono ordinati internamente (shadow < sprite < weapon) e l'HUD sta su un depth alto.

---

### Task 1: Stub Phaser dei test — aggiungere Container/Ellipse/Sprite

Cambiando la base-class di `BaseCharacter` da `Rectangle` a `Container`, il caricamento dei moduli personaggio (via `CharacterRegistry.test.js`) valuta `extends Phaser.GameObjects.Container`: la classe deve esistere nello stub. Si aggiunge **prima** del cambio di base, così resta tutto verde.

**Files:**
- Modify: `tests/setup.js`

- [ ] **Step 1: Estendere lo stub con le classi usate dalla migrazione**

Sostituire l'intero contenuto di `tests/setup.js` con:

```javascript
// Minimal Phaser stub for vitest — character classes extend Phaser GameObjects
// but the registry only stores their constructors; no instantiation happens during tests.
if (typeof globalThis.Phaser === 'undefined') {
  const Noop = class { constructor() {} }
  globalThis.Phaser = {
    GameObjects: {
      Rectangle: class Rectangle { constructor() {} },
      Container: class Container { constructor() {} },
      Ellipse:   class Ellipse { constructor() {} },
      Sprite:    class Sprite { constructor() {} },
      Graphics:  Noop,
    },
    Math: {
      Clamp: (v, min, max) => Math.min(Math.max(v, min), max),
    },
  }
}
```

- [ ] **Step 2: Eseguire la suite per confermare che resta verde**

Run: `npm test`
Expected: PASS — stessi test di prima, nessuna regressione (le classi aggiunte sono inerti finché nessuno le usa).

- [ ] **Step 3: Commit**

```bash
git add tests/setup.js
git commit -m "test(setup): stub Container/Ellipse/Sprite per la migrazione personaggi"
```

---

### Task 2: `FacingKit.js` — quantizzazione mira → 8 direzioni (puro, TDD)

Logica pura che mappa il vettore mira `(dx, dy)` su una delle 8 direzioni, riducendole a **5 set base** con mirroring (W=E, NW=NE, SW=SE specchiati). È il cuore riusabile dell'`Animator`.

**Files:**
- Create: `src/characters/FacingKit.js`
- Test: `tests/characters/FacingKit.test.js`

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `tests/characters/FacingKit.test.js`:

```javascript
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
```

- [ ] **Step 2: Lanciare il test per verificare che fallisca**

Run: `npm test -- FacingKit`
Expected: FAIL — `quantizeAim is not a function` / modulo non trovato.

- [ ] **Step 3: Implementare `FacingKit.js`**

Creare `src/characters/FacingKit.js`:

```javascript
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
```

- [ ] **Step 4: Lanciare il test per verificare che passi**

Run: `npm test -- FacingKit`
Expected: PASS — tutti i casi verdi.

- [ ] **Step 5: Commit**

```bash
git add src/characters/FacingKit.js tests/characters/FacingKit.test.js
git commit -m "feat(characters): FacingKit puro — mira → 8 direzioni (5 set base + mirror)"
```

---

### Task 3: `HudKit.js` — geometria barre risorse (puro, TDD)

La matematica fragile del posizionamento barra (centratura per via dell'origine-centro dei Rectangle Phaser) oggi è inline in `Veyra._updateVisual`. La estraiamo pura e testata, pronta per il sistema HUD del Task 9.

**Files:**
- Create: `src/systems/HudKit.js`
- Test: `tests/systems/HudKit.test.js`

- [ ] **Step 1: Scrivere il test che fallisce**

Creare `tests/systems/HudKit.test.js`:

```javascript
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
```

- [ ] **Step 2: Lanciare il test per verificare che fallisca**

Run: `npm test -- HudKit`
Expected: FAIL — modulo `HudKit.js` non trovato.

- [ ] **Step 3: Implementare `HudKit.js`**

Creare `src/systems/HudKit.js`:

```javascript
// HudKit.js — pure geometry for resource bars. No Phaser, no side effects.
// I Rectangle di Phaser hanno origine al centro: per tenere il bordo sinistro
// ancorato a originX, la x del centro è originX + width/2.

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

// Ritorna { x, y, width, height } per la porzione riempita di una barra.
export function hudBarGeometry(originX, originY, fullWidth, height, ratio) {
  const w = fullWidth * clamp(ratio, 0, 1)
  return { x: originX + w / 2, y: originY, width: w + 1, height }
}
```

- [ ] **Step 4: Lanciare il test per verificare che passi**

Run: `npm test -- HudKit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/systems/HudKit.js tests/systems/HudKit.test.js
git commit -m "feat(systems): HudKit puro — geometria barre risorse"
```

---

### Task 4: `BaseCharacter` → `Container` (shadow + sprite + tint + aim)

Cuore della migrazione. Riscrittura completa di `BaseCharacter`: estende `Container`, costruisce shadow ellisse + sprite placeholder, corpo fisico arcade centrato, helper tint (`flash`/`setStateTint`/`clearStateTint`), shim `fillColor` per i PG non migrati, e tracking della mira (`aimX/aimY`). Firma di costruttore **invariata** → i 7 PG continuano a istanziarlo uguale.

**Files:**
- Modify (rewrite): `src/characters/BaseCharacter.js`

- [ ] **Step 1: Riscrivere `BaseCharacter.js`**

Sostituire l'intero contenuto di `src/characters/BaseCharacter.js` con:

```javascript
import { TILE_SIZE, PLAYER_SPEED, MIN_ZOOM, MAX_ZOOM } from '../config/GameConfig.js'
import { KeyBindings } from '../config/KeyBindings.js'

const PLACEHOLDER_KEY = '__char_placeholder'
const PLACEHOLDER_W = 64
const PLACEHOLDER_H = 96

// Genera una sola volta una texture rounded-rect bianca, tintabile per personaggio.
function ensurePlaceholderTexture(scene) {
  if (scene.textures.exists(PLACEHOLDER_KEY)) return
  const g = scene.make.graphics({ x: 0, y: 0, add: false })
  g.fillStyle(0xffffff, 1)
  g.fillRoundedRect(0, 0, PLACEHOLDER_W, PLACEHOLDER_H, 12)
  g.generateTexture(PLACEHOLDER_KEY, PLACEHOLDER_W, PLACEHOLDER_H)
  g.destroy()
}

export class BaseCharacter extends Phaser.GameObjects.Container {
  constructor(scene, x, y, width, height, color) {
    super(scene, x, y)
    scene.add.existing(this)

    this._origColor = color

    // Ombra a terra (ellisse appiattita), figlio sotto il corpo.
    this.shadow = scene.add.ellipse(0, height / 2 - 2, width * 1.6, height * 0.4, 0x000000, 0.35)

    // Corpo visivo: sprite su texture placeholder, tintato col colore del PG.
    // Dimensione visiva = hitbox di default; i PG migrati la sovrascrivono dal manifest.
    ensurePlaceholderTexture(scene)
    this.sprite = scene.add.sprite(0, 0, PLACEHOLDER_KEY)
      .setDisplaySize(width, height)
      .setTint(color)

    this.add([this.shadow, this.sprite])

    // Corpo fisico arcade SUL Container. Centrato sull'origine del container.
    scene.physics.add.existing(this)
    this.body.setCollideWorldBounds(false)
    this.body.setSize(width, height)
    this.body.setOffset(-width / 2, -height / 2)

    this.wasd = {
      up:    scene.input.keyboard.addKey(KeyBindings.keyCode('up')),
      down:  scene.input.keyboard.addKey(KeyBindings.keyCode('down')),
      left:  scene.input.keyboard.addKey(KeyBindings.keyCode('left')),
      right: scene.input.keyboard.addKey(KeyBindings.keyCode('right')),
    }

    this._setupCamera(scene)
    this._setupZoom(scene)
    this.speed = PLAYER_SPEED
    this.facingX = 1
    this.facingY = 0
    this.aimX = 1
    this.aimY = 0
    this._lmbDown = false
    this._rmbDown = false
    this._setupMouseInput(scene)
  }

  // ── Feedback visivo (tint) ───────────────────────────────────────────

  // Flash pieno (silhouette) e ritorno al colore base dopo ms.
  flash(color = 0xffffff, ms = 80) {
    if (!this.sprite) return
    this.sprite.setTintFill(color)
    this.scene.time.delayedCall(ms, () => {
      if (this.active && this.sprite) this.sprite.setTint(this._origColor)
    })
  }

  setStateTint(color) { this.sprite?.setTint(color) }
  clearStateTint()    { this.sprite?.setTint(this._origColor) }

  // Shim transitorio: i PG non ancora migrati usano `this.fillColor = …`.
  // Rimuovere a roll-out completato (tutti i PG passati a flash/setStateTint).
  get fillColor() { return this._origColor }
  set fillColor(c) {
    if (!this.sprite) return
    if (c === 0xffffff) this.sprite.setTintFill(0xffffff)
    else this.sprite.setTint(c)
  }

  // ── Camera / input ───────────────────────────────────────────────────

  _setupCamera(scene) {
    scene.cameras.main.startFollow(this, true, 0.1, 0.1)
  }

  _setupZoom(scene) {
    scene.input.on('wheel', (_pointer, _objs, _dx, deltaY) => {
      const cam = scene.cameras.main
      cam.zoom = Phaser.Math.Clamp(cam.zoom - deltaY * 0.001, MIN_ZOOM, MAX_ZOOM)
    })
  }

  _setupMouseInput(scene) {
    scene.input.on('pointerdown', (pointer) => {
      if (pointer.button === 0) this._lmbDown = true
      if (pointer.button === 2) this._rmbDown = true
    })
    scene.input.on('pointerup', (pointer) => {
      if (pointer.button === 0) this._lmbDown = false
      if (pointer.button === 2) this._rmbDown = false
    })
  }

  // Aggiorna il vettore mira (mouse) in coordinate mondo.
  _updateAim(scene) {
    const p = scene.input.activePointer
    if (!p) return
    const wp = scene.cameras.main.getWorldPoint(p.x, p.y)
    const dx = wp.x - this.x
    const dy = wp.y - this.y
    if (dx * dx + dy * dy > 1) { this.aimX = dx; this.aimY = dy }
  }

  // ── Movimento (invariato nella logica) ───────────────────────────────

  handleMovement(scene) {
    const body = this.body
    let vx = 0
    let vy = 0

    if (this.wasd.left.isDown)  vx -= 1
    if (this.wasd.right.isDown) vx += 1
    if (this.wasd.up.isDown)    vy -= 1
    if (this.wasd.down.isDown)  vy += 1

    if (vx !== 0 || vy !== 0) {
      const len = Math.sqrt(vx * vx + vy * vy)
      vx = (vx / len) * this.speed
      vy = (vy / len) * this.speed
      this.facingX = vx > 0 ? 1 : vx < 0 ? -1 : this.facingX
      this.facingY = vy > 0 ? 1 : vy < 0 ? -1 : this.facingY
    }

    const nextX = this.x + vx * (1 / 60)
    const nextY = this.y + vy * (1 / 60)
    const tileX = Math.floor(nextX / TILE_SIZE)
    const tileY = Math.floor(nextY / TILE_SIZE)

    if (scene.isWalkable(tileX, tileY)) {
      body.setVelocity(vx, vy)
    } else {
      const tileXOnly = Math.floor(nextX / TILE_SIZE)
      const tileYCurr = Math.floor(this.y / TILE_SIZE)
      const tileCurrX = Math.floor(this.x / TILE_SIZE)
      const tileYOnly = Math.floor(nextY / TILE_SIZE)

      body.setVelocityX(scene.isWalkable(tileXOnly, tileYCurr) ? vx : 0)
      body.setVelocityY(scene.isWalkable(tileCurrX, tileYOnly) ? vy : 0)
    }
  }

  rebindMovement(scene) {
    Object.values(this.wasd).forEach(k => scene.input.keyboard.removeKey(k))
    this.wasd = {
      up:    scene.input.keyboard.addKey(KeyBindings.keyCode('up')),
      down:  scene.input.keyboard.addKey(KeyBindings.keyCode('down')),
      left:  scene.input.keyboard.addKey(KeyBindings.keyCode('left')),
      right: scene.input.keyboard.addKey(KeyBindings.keyCode('right')),
    }
  }

  update(scene) {
    this.handleMovement(scene)
    this._updateAim(scene)
  }
}
```

- [ ] **Step 2: Eseguire la suite — deve restare verde**

Run: `npm test`
Expected: PASS — `CharacterRegistry.test.js` carica i 7 PG attraverso la nuova base (Container dallo stub del Task 1); nessuna regressione.

- [ ] **Step 3: Verifica manuale in gioco**

Run: `npm run dev` poi aprire `http://localhost:5173` nel browser.
Osservare, selezionando **un personaggio qualsiasi** (es. Aetherion):
- Il PG appare come corpo arrotondato **con ombra a terra** sotto i piedi.
- WASD muove; le collisioni coi muri funzionano come prima.
- Subendo danno il corpo **lampeggia bianco** (via shim `fillColor`) e torna al colore.
- Zoom con la rotella e camera che segue: invariati.

Chiudere con Ctrl-C nel terminale del dev server.

- [ ] **Step 4: Commit**

```bash
git add src/characters/BaseCharacter.js
git commit -m "refactor(characters): BaseCharacter da Rectangle a Container (shadow+sprite+tint+aim)"
```

---

### Task 5: `CharacterAnimator.js` + facing verso la mira

Classe glue posseduta da ogni attore: usa `FacingKit` per orientare lo sprite verso la mira (flipX) e, quando esisterà un'animazione registrata per `(stato, direzione)`, la gioca. Col placeholder a 1 frame fa comunque una cosa visibile: **il corpo si gira verso il mouse**.

**Files:**
- Create: `src/characters/CharacterAnimator.js`
- Modify: `src/characters/BaseCharacter.js` (istanzia e aggiorna l'animator)

- [ ] **Step 1: Creare `CharacterAnimator.js`**

```javascript
import { quantizeAim } from './FacingKit.js'

// Glue Phaser: orienta lo sprite verso la mira e gioca la clip (stato, direzione)
// se registrata nel manager animazioni. Senza atlas reale, applica solo il flipX.
export class CharacterAnimator {
  constructor(scene, sprite, manifest = null) {
    this.scene = scene
    this.sprite = sprite
    this.manifest = manifest        // { atlas, anims, ... } o null col placeholder
    this.state = 'idle'
  }

  setState(state) { this.state = state }

  // aimX/aimY: vettore mira (mouse) in coordinate mondo.
  update(aimX, aimY) {
    if (!this.sprite) return
    const { base, flipX } = quantizeAim(aimX, aimY)
    this.sprite.setFlipX(flipX)

    if (!this.manifest) return
    const key = `${this.manifest.atlas}-${this.state}-${base}`
    if (this.scene.anims.exists(key)) {
      const current = this.sprite.anims?.getName?.()
      if (current !== key) this.sprite.play(key, true)
    }
  }
}
```

- [ ] **Step 2: Collegare l'animator in `BaseCharacter`**

In `src/characters/BaseCharacter.js`, aggiungere l'import in cima (sotto gli import esistenti):

```javascript
import { CharacterAnimator } from './CharacterAnimator.js'
```

Nel costruttore, **subito dopo** `this.add([this.shadow, this.sprite])`, aggiungere:

```javascript
    this.animator = new CharacterAnimator(scene, this.sprite, null)
```

Sostituire il metodo `update` con la versione che aggiorna stato e animator:

```javascript
  update(scene) {
    this.handleMovement(scene)
    this._updateAim(scene)
    const moving = this.body && (this.body.velocity.x !== 0 || this.body.velocity.y !== 0)
    this.animator.setState(moving ? 'run' : 'idle')
    this.animator.update(this.aimX, this.aimY)
  }
```

- [ ] **Step 3: Eseguire la suite — deve restare verde**

Run: `npm test`
Expected: PASS — nessun test tocca l'animator direttamente; la direzione pura è già coperta da `FacingKit.test.js`.

- [ ] **Step 4: Verifica manuale**

Run: `npm run dev`, aprire il gioco, scegliere un PG.
Osservare: muovendo il **mouse a sinistra/destra** del personaggio, lo sprite si **specchia orizzontalmente** per "guardare" verso il cursore (flipX). Movimento e combattimento invariati.

- [ ] **Step 5: Commit**

```bash
git add src/characters/CharacterAnimator.js src/characters/BaseCharacter.js
git commit -m "feat(characters): CharacterAnimator — facing verso la mira (flipX) + hook clip"
```

---

### Task 6: Manifest `assets` di Veyra nel Registry (TDD sulla forma)

Aggiungere il manifest dichiarativo per Veyra, autorato in `Veyra.js` (vicino alla classe) ed esposto nell'entry del Registry. Un test verifica la forma del manifest senza istanziare nulla.

**Files:**
- Modify: `src/characters/Veyra.js` (esporta `VEYRA_ASSETS`)
- Modify: `src/config/CharacterRegistry.js` (importa e appende `assets`)
- Test: `tests/config/CharacterRegistry.test.js` (nuovo blocco)

- [ ] **Step 1: Scrivere il test che fallisce**

In `tests/config/CharacterRegistry.test.js`, aggiungere in fondo al file (dopo l'ultimo `describe`):

```javascript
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
```

- [ ] **Step 2: Lanciare il test per verificare che fallisca**

Run: `npm test -- CharacterRegistry`
Expected: FAIL — `getCharacter('veyra').assets` è `undefined`.

- [ ] **Step 3: Esportare `VEYRA_ASSETS` da `Veyra.js`**

In `src/characters/Veyra.js`, dopo le costanti in cima (dopo `const VISION_DUR = 1500`), aggiungere:

```javascript
// Manifest dichiarativo degli asset. `displaySize` è placeholder (spec aperta):
// con l'arte 3D→sprite reale verrà ritarata. `atlasFiles` assente finché non c'è arte
// → BootScene non carica nulla e si usa il placeholder generato.
export const VEYRA_ASSETS = Object.freeze({
  atlas: 'veyra',
  displaySize: { w: 64, h: 96 },
  hitbox: { w: 14, h: 26 },
  shadow: { w: 30, h: 11 },
  anims: {
    idle:   { frames: 4, rate: 6 },
    run:    { frames: 6, rate: 12 },
    attack: { frames: 5, rate: 18 },
    hurt:   { frames: 2, rate: 12 },
    death:  { frames: 6, rate: 12 },
  },
})
```

- [ ] **Step 4: Appendere `assets` all'entry Veyra nel Registry**

In `src/config/CharacterRegistry.js`, cambiare l'import di Veyra (riga 7) da:

```javascript
import { Veyra }     from '../characters/Veyra.js'
```

a:

```javascript
import { Veyra, VEYRA_ASSETS } from '../characters/Veyra.js'
```

Poi, nell'entry con `id: 'veyra'`, aggiungere il campo `assets` subito dopo `cardImage: 'personaggi/giocabili/veyra/card.jpg',`:

```javascript
    cardImage: 'personaggi/giocabili/veyra/card.jpg',
    assets: VEYRA_ASSETS,
```

- [ ] **Step 5: Lanciare i test per verificare che passino**

Run: `npm test -- CharacterRegistry`
Expected: PASS — nuovo blocco verde; i test struttura esistenti (che non vietano campi extra) restano verdi.

- [ ] **Step 6: Commit**

```bash
git add src/characters/Veyra.js src/config/CharacterRegistry.js tests/config/CharacterRegistry.test.js
git commit -m "feat(veyra): manifest assets nel Registry (atlas/displaySize/hitbox/anims)"
```

---

### Task 7: Migrazione Veyra — `flash()` + sprite dal manifest

Veyra diventa il primo PG "pienamente migrato": niente più `this.fillColor` (usa `flash()`), sprite dimensionato dal manifest, animator alimentato dal manifest. Lo shim resta solo per gli altri 6.

**Files:**
- Modify: `src/characters/Veyra.js`

- [ ] **Step 1: Usare il manifest nel costruttore**

In `src/characters/Veyra.js`, importare il manifest accanto agli altri import locali (in cima è già esportato dallo stesso file, quindi è già in scope come `VEYRA_ASSETS`).

Nel costruttore, **dopo** `super(scene, x, y, 14, 26, BASE_COLOR)`, aggiungere:

```javascript
    // Sprite visivo dal manifest (più grande della hitbox: voluto, si ritara con l'arte).
    this.sprite.setDisplaySize(VEYRA_ASSETS.displaySize.w, VEYRA_ASSETS.displaySize.h)
    this.shadow.setSize(VEYRA_ASSETS.shadow.w, VEYRA_ASSETS.shadow.h)
    this.animator.manifest = VEYRA_ASSETS
```

- [ ] **Step 2: Sostituire `fillColor` con `flash()` in `takeDamage`**

In `src/characters/Veyra.js`, sostituire il metodo `takeDamage` con:

```javascript
  takeDamage(amount) {
    if (!this.alive) return
    this.hp = Math.max(0, this.hp - amount)
    if (this.hp <= 0) this.alive = false
    this.flash(0xffffff, 80)
  }
```

- [ ] **Step 3: Eseguire la suite — deve restare verde**

Run: `npm test`
Expected: PASS — Veyra non è istanziata nei test; nessuna regressione.

- [ ] **Step 4: Verifica manuale (il playtest chiave del pilota)**

Run: `npm run dev`, sbloccare/selezionare **Veyra** e avviare una run.
Osservare:
- Veyra ha corpo + ombra; lo **sprite è più grande della hitbox** (64×96 vs 14×26) — atteso, da ritarare con l'arte.
- Il corpo si **gira verso il mouse** (flipX) mentre miri.
- Subendo danno **lampeggia bianco** via `flash()` (non più via shim).
- Arco, corvi (RMB/Q), dash (F): invariati.

- [ ] **Step 5: Commit**

```bash
git add src/characters/Veyra.js
git commit -m "feat(veyra): migrazione a sprite+flash dal manifest (pilota completo)"
```

---

### Task 8: `BootScene` precarica gli atlas dal Registry

Predisporre il meccanismo: `BootScene` itera `registry.assets` e carica l'atlas **se** ci sono i file (`atlasFiles`). Oggi nessuno li ha → no-op, il gioco usa il placeholder. Pronto al drop dell'arte senza altre modifiche di codice.

**Files:**
- Modify: `src/scenes/BootScene.js`

- [ ] **Step 1: Aggiungere il loop di preload atlas**

In `src/scenes/BootScene.js`, dentro `preload()`, **dopo** il loop che carica le card (dopo la chiusura del `for (const entry of CHARACTER_REGISTRY) { … }` esistente), aggiungere:

```javascript
    // Atlas personaggi dal manifest. Caricati solo se i file sono presenti
    // (assenti finché l'arte 3D→sprite non viene prodotta): altrimenti placeholder.
    for (const entry of CHARACTER_REGISTRY) {
      const a = entry.assets
      if (a?.atlasFiles?.texture && a?.atlasFiles?.data) {
        this.load.atlas(a.atlas, a.atlasFiles.texture, a.atlasFiles.data)
      }
    }
```

- [ ] **Step 2: Eseguire la suite — deve restare verde**

Run: `npm test`
Expected: PASS — `BootScene` non ha test; nessun import nuovo, nessuna regressione altrove.

- [ ] **Step 3: Verifica manuale**

Run: `npm run dev`. Il gioco **boota** fino alla selezione personaggio senza errori in console (nessun atlas viene caricato perché `atlasFiles` è assente).

- [ ] **Step 4: Commit**

```bash
git add src/scenes/BootScene.js
git commit -m "feat(boot): BootScene precarica atlas personaggi dal manifest (no-op senza arte)"
```

---

### Task 9: HUD estratto in `systems/Hud.js` — barre risorse fuori dal personaggio

Spostare la barra focus di Veyra in un sistema HUD generico che legge dal player via `getHudBars()`, usando `HudKit` per la geometria. Rimuove la duplicazione e prepara il roll-out.

**Files:**
- Create: `src/systems/Hud.js`
- Modify: `src/characters/Veyra.js` (espone `getHudBars()`, rimuove `_focusBar`)
- Modify: `src/scenes/GameScene.js` (crea/aggiorna/distrugge l'HUD)
- Modify: `src/config/GameConfig.js` (costante depth HUD)

- [ ] **Step 1: Aggiungere la costante depth HUD**

In `src/config/GameConfig.js`, dopo `export const MAX_ZOOM = 2.0`, aggiungere:

```javascript
export const DEPTH_HUD = 1000
```

- [ ] **Step 2: Creare il sistema `Hud.js`**

Creare `src/systems/Hud.js`:

```javascript
import { hudBarGeometry } from './HudKit.js'
import { DEPTH_HUD } from '../config/GameConfig.js'

// HUD leggero: legge le barre dal player (getHudBars()) e le disegna fisse a schermo.
// Ogni barra: { label, value, max, color } → una traccia di sfondo + un riempimento.
export class Hud {
  constructor(scene, player) {
    this.scene = scene
    this.player = player
    this.bars = []   // { bg, fill }
  }

  // Posizione di ancoraggio della i-esima barra (impilate dal basso a sinistra).
  _origin(i) {
    const x = 20
    const y = this.scene.game.config.height - 40 - i * 14
    return { x, y }
  }

  update() {
    if (!this.player || typeof this.player.getHudBars !== 'function') return
    const defs = this.player.getHudBars()
    const FULL_W = 80
    const H = 6

    defs.forEach((def, i) => {
      const { x, y } = this._origin(i)
      let bar = this.bars[i]
      if (!bar) {
        const bg = this.scene.add.rectangle(x + FULL_W / 2, y, FULL_W + 1, H, 0x000000, 0.5)
          .setScrollFactor(0).setDepth(DEPTH_HUD)
        const fill = this.scene.add.rectangle(x, y, 1, H, def.color)
          .setScrollFactor(0).setDepth(DEPTH_HUD + 1)
        bar = { bg, fill }
        this.bars[i] = bar
      }
      const ratio = def.max > 0 ? def.value / def.max : 0
      const g = hudBarGeometry(x, y, FULL_W, H, ratio)
      bar.fill.setPosition(g.x, g.y).setSize(g.width, g.height).setFillStyle(def.color)
    })
  }

  destroy() {
    this.bars.forEach(b => { b.bg?.destroy(); b.fill?.destroy() })
    this.bars = []
  }
}
```

- [ ] **Step 3: Veyra espone `getHudBars()` e smette di disegnare la barra focus**

In `src/characters/Veyra.js`:

(a) Importare il colore della barra dal kit — `focusBarColor` è già importato. Aggiungere il metodo `getHudBars()` (es. dopo `applyDisorient`):

```javascript
  getHudBars() {
    return [
      { label: 'focus', value: this._focus, max: FOCUS_DEF.max, color: focusBarColor(this._focus) },
    ]
  }
```

(b) Rimuovere la creazione del `_focusBar` nel costruttore. Cancellare la riga:

```javascript
    this._focusBar        = scene.add.rectangle(0, 0, 80, 6, 0x3a7a88).setScrollFactor(0).setDepth(20)
```

(c) In `_updateVisual`, rimuovere il blocco che posiziona la barra focus. Cancellare:

```javascript
    const hx  = 20
    const hy  = scene.game.config.height - 40
    const barW = 80
    const ff  = this._focus / FOCUS_DEF.max
    this._focusBar
      .setPosition(hx + (barW * ff) / 2, hy)
      .setSize(barW * ff + 1, 6)
      .setFillStyle(focusBarColor(this._focus))
```

(d) In `destroy()`, rimuovere le due righe relative al `_focusBar`:

```javascript
    this._focusBar?.destroy();  this._focusBar  = null
```

(e) In `_checkDeath()`, rimuovere la riga relativa al `_focusBar`:

```javascript
      this._chargeBar?.destroy(); this._chargeBar = null
      this._focusBar?.destroy();  this._focusBar  = null
```

→ lasciando solo la riga del `_chargeBar`:

```javascript
      this._chargeBar?.destroy(); this._chargeBar = null
```

- [ ] **Step 4: `GameScene` crea, aggiorna e distrugge l'HUD**

In `src/scenes/GameScene.js`:

(a) Aggiungere l'import in cima (accanto agli altri import di sistema):

```javascript
import { Hud } from '../systems/Hud.js'
```

(b) In `create()`, **dopo** `this.player = new PGClass(this, spawnX, spawnY)`, aggiungere:

```javascript
    this.hud = new Hud(this, this.player)
```

(c) In `update()`, **dopo** il blocco `if (this.player) this.player.update(this, delta)`, aggiungere:

```javascript
    if (this.hud) this.hud.update()
```

- [ ] **Step 5: Eseguire la suite — deve restare verde**

Run: `npm test`
Expected: PASS — `Hud` usa `HudKit` (già testato); nessun test istanzia la scena.

- [ ] **Step 6: Verifica manuale**

Run: `npm run dev`, selezionare **Veyra**, avviare una run.
Osservare:
- In basso a sinistra c'è la **barra focus** disegnata dall'HUD (traccia scura + riempimento colorato).
- Spendendo focus (arco carico, corvo RMB/Q) la barra **cala**; in rigenerazione **risale**; sotto soglia cambia colore (warn).
- La barra resta **sopra** il personaggio e l'overlay di pausa tattica (depth HUD alto), senza essere coperta.
- Gli altri PG (es. Aetherion) **non** mostrano barre dall'HUD (non implementano ancora `getHudBars()`): è atteso, arriva nel roll-out.

- [ ] **Step 7: Commit**

```bash
git add src/systems/Hud.js src/characters/Veyra.js src/scenes/GameScene.js src/config/GameConfig.js
git commit -m "feat(systems): HUD estratto in systems/Hud.js, barra focus Veyra fuori dal personaggio"
```

---

## Out of scope (fasi successive della spec — NON in questo piano)

- **Roll-out** su Aetherion, Korvan, Mira, Damian, Silas, Zeryth (stesso pattern: manifest + `flash()`/`setStateTint()` al posto di `fillColor`, `getHudBars()`), poi **rimozione dello shim `fillColor`**.
- **Reskin mappa** a diorama painterly + **depth-sort globale per-Y** (con relativo riallineo dei depth HUD/overlay).
- **Post-FX** painterly (bloom/vignettatura/grana).
- **VFX armi/proiettili** da `scene.add.rectangle` a sprite (incl. `_bowGfx`/`_chargeBar` di Veyra come `this.weapon`).
- **Nemici**: stessa migrazione su `BaseEnemy`.
- **Produzione arte** 3D→sprite e drop degli `atlasFiles` reali nel manifest (BootScene è già pronto a caricarli).

## Self-review (eseguita)

- **Copertura spec:** Container base ✓(T4), tint/flash ✓(T4), CharacterAnimator ✓(T5), facing 8-dir verso mira ✓(T2+T5), manifest assets ✓(T6), BootScene da manifest ✓(T8), HUD estratto ✓(T9), kit puri mantenuti/estesi ✓(T2,T3). Depth-sort globale e reskin mappa: correttamente rinviati (step 4 spec).
- **Scostamenti dalla spec, motivati:** lo sprite visivo è `this.sprite` (non `this.body`, che è il corpo arcade); aggiunto shim `fillColor` transitorio per non rompere i 6 PG non migrati durante il pilota.
- **Placeholder scan:** nessun "TBD/handle edge cases"; ogni step ha codice o comando concreto.
- **Coerenza tipi/nomi:** `this.sprite`, `this.shadow`, `this.animator`, `quantizeAim`, `hudBarGeometry`, `VEYRA_ASSETS`, `getHudBars()`, `DEPTH_HUD` usati in modo coerente tra i task.
```
