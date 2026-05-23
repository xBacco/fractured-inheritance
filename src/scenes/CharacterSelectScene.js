import { CHARACTER_REGISTRY, getCharacter } from '../config/CharacterRegistry.js'
import { UnlockStore } from '../systems/UnlockStore.js'

const HEADER_HEIGHT = 80
const FOOTER_HEIGHT = 80
const LIST_X        = 80
const LIST_WIDTH    = 440
const DETAIL_X      = 540
const DETAIL_WIDTH  = 660
const ROW_HEIGHT    = 60
const ROW_STRIDE    = 70
const LIST_TOP_Y    = HEADER_HEIGHT + 20

const COLOR_BG               = 0x0d0d1a
const COLOR_ROW_DEFAULT      = 0x14141f
const COLOR_ROW_HOVER        = 0x1c1c2a
const COLOR_TEXT_PRIMARY     = '#ffffff'
const COLOR_TEXT_SECONDARY   = '#aaaaaa'
const COLOR_TEXT_MUTED       = '#666666'
const COLOR_TEXT_LOCKED      = '#666677'
const COLOR_TEXT_LOCKED_SUB  = '#555566'

function hexToNumber(hex) {
  // '#c44' → 0xcc4444  ;  '#ffeeaa' → 0xffeeaa
  let s = hex.replace('#', '')
  if (s.length === 3) s = s.split('').map(c => c + c).join('')
  return parseInt(s, 16)
}

export class CharacterSelectScene extends Phaser.Scene {
  constructor() { super({ key: 'CharacterSelectScene' }) }

  create() {
    this.cameras.main.setBackgroundColor(COLOR_BG)
    this._buildHeader()
    this._buildList()
    this._buildDetail()
    this._buildFooter()

    this.selectedIndex = this._firstUnlockedIndex()
    this._buildSelectionIndicator()
    this._setSelection(this.selectedIndex)
    this._wireInput()
    this._playIntro()
  }

  _firstUnlockedIndex() {
    return CHARACTER_REGISTRY.findIndex(e => UnlockStore.isUnlocked(e.id))
  }

  _buildSelectionIndicator() {
    // Bordo sx 4px che scorre tra le righe
    this.selectionIndicator = this.add.rectangle(LIST_X - 6, LIST_TOP_Y, 4, ROW_HEIGHT, 0xffffff)
      .setOrigin(0, 0)
      .setAlpha(0.9)
    // Anche un overlay sottile per la riga selezionata
    this.selectionBg = this.add.rectangle(LIST_X, LIST_TOP_Y, LIST_WIDTH, ROW_HEIGHT, 0xffffff, 0.08)
      .setOrigin(0, 0)
  }

  _setSelection(index) {
    if (index < 0 || index >= CHARACTER_REGISTRY.length) return

    // ripristina background delle altre righe
    this.rows.forEach((r, i) => {
      if (i !== index) r.bg.setFillStyle(COLOR_ROW_DEFAULT)
    })

    this.selectedIndex = index
    const row = this.rows[index]
    const entry = row.entry
    const accent = hexToNumber(entry.accentColor)

    // colore accent e bg selezione (immediato)
    this.selectionIndicator.setFillStyle(accent)
    this.selectionBg.setFillStyle(accent, 0.18)

    // animazione posizione su indicator + bg
    this.tweens.add({
      targets: [this.selectionIndicator, this.selectionBg],
      y: row.y,
      duration: 120,
      ease: 'Cubic.easeOut',
    })

    this._renderDetail(entry)
  }

  _wireInput() {
    this.input.keyboard.on('keydown-UP',    () => this._move(-1))
    this.input.keyboard.on('keydown-DOWN',  () => this._move(+1))
    this.input.keyboard.on('keydown-W',     () => this._move(-1))
    this.input.keyboard.on('keydown-S',     () => this._move(+1))
    this.input.keyboard.on('keydown-ENTER', () => this._startRun())
    this.input.keyboard.on('keydown-SPACE', () => this._startRun())
    this.input.keyboard.on('keydown-TAB',   (e) => {
      e.preventDefault?.()
      if (!this.scene.isActive('SettingsScene')) {
        this.scene.pause()
        this.scene.launch('SettingsScene', { from: 'CharacterSelectScene' })
      }
    })
  }

  _move(delta) {
    if (this._transitioning) return
    const n = CHARACTER_REGISTRY.length
    const next = (this.selectedIndex + delta + n) % n
    this._setSelection(next)
  }

  _startRun() {
    if (this._transitioning) return

    const entry = CHARACTER_REGISTRY[this.selectedIndex]

    if (!UnlockStore.isUnlocked(entry.id)) {
      this._playLockedFeedback()
      return
    }

    this._transitioning = true
    // Flash bianco breve + fade-to-black, poi start scene
    this.cameras.main.flash(100, 255, 255, 255)
    this.cameras.main.fade(200, 0, 0, 0)
    this.time.delayedCall(220, () => {
      this.scene.start('GameScene', { characterId: entry.id })
    })
  }

  _playLockedFeedback() {
    // shake del pannello destro (8px x 4 cicli)
    const targets = this.detailObjects
    this.tweens.add({
      targets,
      x: '+=8',
      duration: 50,
      yoyo: true,
      repeat: 3,
      ease: 'Sine.easeInOut',
    })

    // flash sull'icona lucchetto della riga corrente
    const row = this.rows[this.selectedIndex]
    if (row.lockIcon) {
      // Fix Conflict A: kill pulse loop first, reset scale, then feedback tween
      this.tweens.killTweensOf(row.lockIcon)
      row.lockIcon.setScale(1)
      this.tweens.add({
        targets: row.lockIcon,
        scale: 1.4,
        duration: 100,
        yoyo: true,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          // ripristina il pulse loop
          this.tweens.add({
            targets: row.lockIcon,
            scale: 1.1,
            duration: 1200,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        }
      })
    }
  }

  _buildHeader() {
    const cx = this.cameras.main.width / 2
    this.headerObjs = []

    this.headerObjs.push(this.add.text(cx, 28, 'FRACTURED INHERITANCE', {
      fontSize: '28px', color: COLOR_TEXT_PRIMARY, fontFamily: 'monospace',
    }).setOrigin(0.5))

    this.headerObjs.push(this.add.text(cx, 58, '── SELECT CHARACTER ──', {
      fontSize: '14px', color: COLOR_TEXT_SECONDARY, fontFamily: 'monospace',
    }).setOrigin(0.5))
  }

  _buildFooter() {
    const cx = this.cameras.main.width / 2
    const cy = this.cameras.main.height - FOOTER_HEIGHT / 2
    this.footerObjs = []

    this.footerObjs.push(this.add.text(cx, cy,
      '↑/↓  navigate     ENTER  start     TAB  settings',
      { fontSize: '14px', color: COLOR_TEXT_MUTED, fontFamily: 'monospace' }
    ).setOrigin(0.5))
  }

  _buildDetail() {
    this.detailObjects = []
  }

  _renderDetail(entry) {
    const oldObjects = this.detailObjects
    this.detailObjects = []

    // build new objects immediately at alpha 0
    const newObjects = this._buildDetailObjects(entry)
    newObjects.forEach(o => o.setAlpha(0))
    this.detailObjects = newObjects

    if (oldObjects.length > 0) {
      // Fix Conflict B: kill any competing tweens (e.g. shake) before fade-out.
      // Chain fade-in inside onComplete to avoid the delay:80 race window —
      // Phaser's killTweensOf does not cancel pending/delayed tweens.
      this.tweens.killTweensOf(oldObjects)
      this.tweens.add({
        targets: oldObjects,
        alpha: 0,
        duration: 80,
        onComplete: () => {
          oldObjects.forEach(o => o.destroy())
          this.tweens.add({
            targets: newObjects,
            alpha: 1,
            duration: 150,
          })
        },
      })
    } else {
      // first render: no fade-out, fade-in immediately
      this.tweens.add({
        targets: newObjects,
        alpha: 1,
        duration: 150,
      })
    }
  }

  _buildDetailObjects(entry) {
    const created = []
    const unlocked = UnlockStore.isUnlocked(entry.id)
    const accent = entry.accentColor
    const accentNum = hexToNumber(accent)
    let y = LIST_TOP_Y

    // Nome grande
    const name = this.add.text(DETAIL_X, y, entry.name, {
      fontSize: '48px',
      color: unlocked ? accent : '#444455',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    })
    created.push(name)
    y += 60

    // Tagline (word-wrapped sulla colonna sx ~330)
    const tagline = this.add.text(DETAIL_X, y, entry.tagline, {
      fontSize: '18px',
      color: unlocked ? '#cccccc' : '#666677',
      fontFamily: 'monospace',
      wordWrap: { width: 320 },
    })
    created.push(tagline)
    y += tagline.height + 12

    // Divisoria (larghezza ridotta — colonna left ~330)
    const divider = this.add.rectangle(DETAIL_X, y, 330, 1, 0x333344).setOrigin(0, 0)
    created.push(divider)
    y += 16

    if (unlocked) {
      // Playstyle (word-wrapped sulla colonna sx ~330)
      const playstyle = this.add.text(DETAIL_X, y, entry.playstyle, {
        fontSize: '15px',
        color: COLOR_TEXT_SECONDARY,
        fontFamily: 'monospace',
        wordWrap: { width: 320 },
      })
      created.push(playstyle)
      y += playstyle.height + 24

      // Abilities header
      const header = this.add.text(DETAIL_X, y, 'ABILITIES', {
        fontSize: '13px',
        color: '#777777',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      })
      created.push(header)
      y += 24

      // Abilities table
      for (const [key, label] of Object.entries(entry.abilities)) {
        const keyText = this.add.text(DETAIL_X, y, key.padEnd(5, ' '), {
          fontSize: '15px',
          color: accent,
          fontFamily: 'monospace',
          fontStyle: 'bold',
        })
        const labelText = this.add.text(DETAIL_X + 60, y, label, {
          fontSize: '15px',
          color: '#eeeeee',
          fontFamily: 'monospace',
          wordWrap: { width: 280 },
        })
        created.push(keyText, labelText)
        y += Math.max(22, labelText.height + 4)
      }
    }

    // Colonna destra — cornice + card (sempre presente, tintata se locked)
    const frameAlpha = unlocked ? 0.18 : 0.3
    const frame = this.add.rectangle(1050, 99, 282, 402, accentNum, frameAlpha)
      .setOrigin(0.5, 0)
    created.push(frame)

    const textureKey = 'card-' + entry.id
    if (this.textures.exists(textureKey)) {
      const card = this.add.image(1050, 100, textureKey)
        .setOrigin(0.5, 0)
        .setDisplaySize(280, 400)
      if (!unlocked) {
        card.setTint(0x444455)
        card.setAlpha(0.4)
      }
      created.push(card)
    } else {
      // Fallback: placeholder rettangolo + nome centrato
      const placeholder = this.add.rectangle(1050, 100, 280, 400, accentNum, unlocked ? 0.35 : 0.15)
        .setOrigin(0.5, 0)
      const placeholderLabel = this.add.text(1050, 300, entry.name, {
        fontSize: '18px',
        color: unlocked ? '#ffffff' : '#666677',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      }).setOrigin(0.5)
      created.push(placeholder, placeholderLabel)
    }

    if (!unlocked) {
      // Box "BLOCCATO" + hint ancorati sotto la card a y=520
      const lockBox = this.add.rectangle(1050, 520, 300, 100, 0x000000, 0)
        .setStrokeStyle(1, 0x555566)
        .setOrigin(0.5, 0)
      created.push(lockBox)

      const lockTitle = this.add.text(1050, 540, '🔒  BLOCCATO', {
        fontSize: '18px',
        color: '#888899',
        fontFamily: 'monospace',
      }).setOrigin(0.5, 0)
      created.push(lockTitle)

      const hint = this.add.text(1050, 572, entry.unlockHint ?? 'Sblocca giocando.', {
        fontSize: '13px',
        color: '#777788',
        fontFamily: 'monospace',
        wordWrap: { width: 280 },
        align: 'center',
      }).setOrigin(0.5, 0)
      created.push(hint)
    }

    return created
  }

  _buildList() {
    this.rows = []

    CHARACTER_REGISTRY.forEach((entry, i) => {
      const y = LIST_TOP_Y + i * ROW_STRIDE
      const unlocked = UnlockStore.isUnlocked(entry.id)
      const accent = hexToNumber(entry.accentColor)

      const bg = this.add.rectangle(LIST_X, y, LIST_WIDTH, ROW_HEIGHT, COLOR_ROW_DEFAULT)
        .setOrigin(0, 0)

      bg.setInteractive({ useHandCursor: true })

      bg.on('pointerover', () => {
        if (this.selectedIndex !== i) bg.setFillStyle(COLOR_ROW_HOVER)
      })

      bg.on('pointerout', () => {
        if (this.selectedIndex !== i) bg.setFillStyle(COLOR_ROW_DEFAULT)
      })

      bg.on('pointerdown', (pointer) => {
        if (this._transitioning) return
        this._setSelection(i)
        if (pointer.button === 0 && this._lastClickIndex === i && Date.now() - (this._lastClickTime ?? 0) < 350) {
          // double-click
          this._startRun()
        }
        this._lastClickIndex = i
        this._lastClickTime = Date.now()
      })

      const accentStripe = this.add.rectangle(LIST_X, y + 10, 4, ROW_HEIGHT - 20, accent)
        .setOrigin(0, 0)
        .setAlpha(0.5)

      const nameColor = unlocked ? COLOR_TEXT_PRIMARY : COLOR_TEXT_LOCKED
      const taglineColor = unlocked ? COLOR_TEXT_SECONDARY : COLOR_TEXT_LOCKED_SUB

      const nameText = this.add.text(LIST_X + 20, y + 10, entry.name, {
        fontSize: '20px',
        color: nameColor,
        fontFamily: 'monospace',
        fontStyle: 'bold',
      })

      const taglineText = this.add.text(LIST_X + 20, y + 34, entry.tagline, {
        fontSize: '13px',
        color: taglineColor,
        fontFamily: 'monospace',
      })

      let lockIcon = null
      if (!unlocked) {
        lockIcon = this.add.text(LIST_X + LIST_WIDTH - 30, y + ROW_HEIGHT / 2, '🔒', {
          fontSize: '20px',
        }).setOrigin(0.5)

        // pulse loop sottile
        this.tweens.add({
          targets: lockIcon,
          scale: 1.1,
          duration: 1200,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        })
      }

      this.rows.push({ entry, unlocked, bg, accentStripe, nameText, taglineText, lockIcon, y })
    })
  }

  _playIntro() {
    const listObjs = this.rows.flatMap(r => [r.bg, r.accentStripe, r.nameText, r.taglineText, r.lockIcon].filter(Boolean))
    const indicatorObjs = [this.selectionIndicator, this.selectionBg]

    ;[...this.headerObjs, ...listObjs, ...this.detailObjects, ...this.footerObjs, ...indicatorObjs].forEach(o => o.setAlpha(0))

    this.tweens.add({ targets: this.headerObjs,    alpha: 1, duration: 250, delay: 0   })
    this.tweens.add({ targets: listObjs,           alpha: 1, duration: 250, delay: 80  })
    this.tweens.add({ targets: indicatorObjs,      alpha: 1, duration: 250, delay: 160 })
    this.tweens.add({ targets: this.detailObjects, alpha: 1, duration: 250, delay: 160 })
    this.tweens.add({ targets: this.footerObjs,    alpha: 1, duration: 250, delay: 240 })
  }
}
