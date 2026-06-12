import { TILE_SIZE, PLAYER_SPEED, MIN_ZOOM, MAX_ZOOM } from '../config/GameConfig.js'
import { KeyBindings } from '../config/KeyBindings.js'
import { CharacterAnimator } from './CharacterAnimator.js'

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
    this._fillColor = color

    // Ombra a terra (ellisse appiattita), figlio sotto il corpo.
    this._groundShadow = scene.add.ellipse(0, height / 2 - 2, width * 1.6, height * 0.4, 0x000000, 0.35)

    // Corpo visivo: sprite su texture placeholder, tintato col colore del PG.
    // Dimensione visiva = hitbox di default; i PG migrati la sovrascrivono dal manifest.
    ensurePlaceholderTexture(scene)
    this.sprite = scene.add.sprite(0, 0, PLACEHOLDER_KEY)
      .setDisplaySize(width, height)
      .setTint(color)

    this.add([this._groundShadow, this.sprite])
    this.animator = new CharacterAnimator(scene, this.sprite, null)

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
  get fillColor() { return this._fillColor }
  set fillColor(c) {
    this._fillColor = c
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
    const moving = this.body && (this.body.velocity.x !== 0 || this.body.velocity.y !== 0)
    this.animator.setState(moving ? 'run' : 'idle')
    this.animator.update(this.aimX, this.aimY)
  }
}
