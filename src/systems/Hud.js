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
