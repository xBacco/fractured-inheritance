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
