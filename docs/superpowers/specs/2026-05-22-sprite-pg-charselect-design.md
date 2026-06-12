# Sprite PG nel Character Select — Design

**Data:** 2026-05-22
**Stato:** Approvato, in attesa di plan implementativo

## Obiettivo

Mostrare `card.jpg` di ciascun personaggio nel pannello di dettaglio del Character Select. Le card sono "trading card" multi-pannello già esistenti in `personaggi/giocabili/<id>/card.jpg` (formato verticale ~590×830px, key art con ritratto + dettagli + action panels).

**Fuori scope:** il rendering in-game dei PG resta `Phaser.GameObjects.Rectangle` (BaseCharacter). Le card.jpg sono key art, non sprite top-down — usarle come texture player produrrebbe un risultato visivamente sbagliato. Sprite gameplay dedicati saranno asset futuri (da annotare in `project_specs_status.md` "Da fare").

## Architettura

- **BootScene** preloada le 7 card iterando `CHARACTER_REGISTRY`: per ogni entry chiama `this.load.image('card-' + entry.id, entry.cardImage)`. Aggiunge un listener `this.load.on('loaderror', ...)` che logga warning con l'id del PG mancante.
- **CharacterSelectScene** estende `_buildDetailObjects(entry)` per costruire anche la card. Il rendering è proprietà della scene, nessun nuovo modulo.
- Nessun caching custom. Phaser tiene la texture in cache; ad ogni cambio selezione `_renderDetail` distrugge i vecchi GameObject e ne crea di nuovi.

File toccati:
- `src/scenes/BootScene.js` — aggiunta preload + loaderror handler
- `src/scenes/CharacterSelectScene.js` — modifica `_buildDetailObjects`, ridimensiona text column

## Layout

Detail panel (DETAIL_X=540, area 660×560 dentro canvas 1280×720, escluso header/footer da 80px):

### Colonna sinistra (testo)
- x da 540 a ~870, larghezza ~330
- Contenuto: nome (48px), tagline (20px), divider, playstyle (15px), abilities table
- `wordWrap.width` di playstyle: 320 (oggi 600)
- Stessi font/colori dello stato attuale

### Colonna destra (card)
- Cornice: Rectangle 282×402 a (x=1050, y=99), `setOrigin(0.5, 0)`, fill `accentColor` con alpha 0.18. Funziona da bordo "alone" dietro la card.
- Card: `this.add.image(1050, 100, 'card-' + entry.id).setOrigin(0.5, 0).setDisplaySize(280, 400)`

### PG bloccato
- Card visibile ma `setTint(0x444455)` + `setAlpha(0.4)`
- Cornice accent a `alpha: 0.3` (più tenue)
- Box "🔒 BLOCCATO" + hint testo: spostati SOTTO la card, ancorati a (x=1050, y=520), `setOrigin(0.5, 0)`. Non sostituiscono la card, la affiancano sotto.

## Fallback asset mancante

In `_buildDetailObjects`, prima di creare l'Image:

```js
const textureKey = 'card-' + entry.id
if (this.textures.exists(textureKey)) {
  // crea Image come da layout
} else {
  // placeholder: Rectangle 280×400 colore accent + Text con entry.name centrato
}
```

Niente crash, niente broken image icon. Il loaderror handler in BootScene avrà già loggato il warning.

## Cross-fade e intro

Nessun nuovo timing — la card è uno degli oggetti restituiti da `_buildDetailObjects` e partecipa al cross-fade esistente:
- Cambio selezione: kill tweens vecchi → fade-out 80ms → destroy → fade-in 150ms (gestito in `_renderDetail`)
- Intro: `detailObjects` già nel tween con `delay: 160` in `_playIntro`
- Locked shake: `this.detailObjects` partecipa al shake, card inclusa — comportamento atteso

## Vite static asset

`personaggi/` è una cartella fuori da `src/`. Phaser carica via URL relativo al document root. Verificare durante implementazione che `personaggi/giocabili/<id>/card.jpg` sia raggiungibile via `/personaggi/...` con la config Vite corrente. Se non lo è, opzioni:
1. Spostare `personaggi/` dentro `public/` (Vite default static folder)
2. Configurare `publicDir` in `vite.config.js`

Decidere durante implementazione in base allo stato corrente del repo.

## Test

Vitest coverage da aggiungere/mantenere:
- Unit: `CHARACTER_REGISTRY` ha `cardImage` valorizzato per tutti i 7 PG (smoke check sul registry)
- Manual: Playwright verifica che dopo navigazione `keydown-DOWN/UP` la card visibile cambia (controllando l'esistenza di un GameObject Image nel detail). Test già esistenti sui flow di selezione non devono regredire.

Numero test atteso post-implementazione: 170+ pass, 5 fail (TacticalPause pre-esistenti).
