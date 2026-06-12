import { KeyBindings } from '../config/KeyBindings.js'
import { UnlockStore } from '../systems/UnlockStore.js'
import { CHARACTER_REGISTRY } from '../config/CharacterRegistry.js'

import aetherionCard from '../../personaggi/giocabili/aetherion/card.jpg'
import korvanCard    from '../../personaggi/giocabili/korvan/card.jpg'
import miraCard      from '../../personaggi/giocabili/mira/card.jpg'
import damianCard    from '../../personaggi/giocabili/damian/card.jpg'
import silasCard     from '../../personaggi/giocabili/silas/card.jpg'
import zerythCard    from '../../personaggi/giocabili/zeryth/card.jpg'
import veyraCard     from '../../personaggi/giocabili/veyra/card.jpg'

const CARD_URL_BY_ID = {
  aetherion: aetherionCard,
  korvan:    korvanCard,
  mira:      miraCard,
  damian:    damianCard,
  silas:     silasCard,
  zeryth:    zerythCard,
  veyra:     veyraCard,
}

export class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }) }

  preload() {
    this.load.on('loaderror', (file) => {
      console.warn('[BootScene] asset load failed:', file?.key, file?.src)
    })

    for (const entry of CHARACTER_REGISTRY) {
      const url = CARD_URL_BY_ID[entry.id]
      if (url) this.load.image('card-' + entry.id, url)
    }

    // Atlas personaggi dal manifest. Caricati solo se i file sono presenti
    // (assenti finché l'arte 3D→sprite non viene prodotta): altrimenti placeholder.
    for (const entry of CHARACTER_REGISTRY) {
      const a = entry.assets
      if (a?.atlasFiles?.texture && a?.atlasFiles?.data) {
        this.load.atlas(a.atlas, a.atlasFiles.texture, a.atlasFiles.data)
      }
    }
  }

  create() {
    KeyBindings.load()
    UnlockStore.load()
    this.game.canvas.addEventListener('contextmenu', e => e.preventDefault())
    this.scene.start('CharacterSelectScene')
  }
}
