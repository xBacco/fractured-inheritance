# Grafica, Camera & Struttura Personaggi — Design Spec
*Fractured Inheritance | 2026-06-12*

> Definisce la "strada" visiva e architetturale del gioco: stile grafico, camera/proiezione,
> pipeline asset e struttura dei personaggi nel codice. Esito di una sessione `/grill-me`.
> **Il gameplay non cambia:** resta un roguelite d'azione real-time.

---

## Decisioni bloccate

| Ambito | Scelta |
|---|---|
| Genere | Roguelite real-time (**invariato**) |
| Motore | Phaser 3 (**invariato** — nessun motore 3D runtime) |
| Camera | Fissa 3/4 dall'alto, segue il player, **no rotazione**, **no griglia** |
| Mondo | Mappa libera continua (rif. Hades / Ravenswatch / Jotunnslayer) |
| Pipeline asset | **3D low-poly → render offline → sprite 2D** |
| Look bersaglio | **Dipinto / painterly** (Hades / Ravenswatch) |
| Direzioni sprite | **8 direzioni** |
| Facing del corpo | **Verso la mira (mouse)** |

I riferimenti **Pokémon DPP / Triangle Strategy** valevano *solo per la grafica dall'alto*,
non per griglia o combattimento a turni. Quelli sono esclusi.

---

## Camera & Proiezione

- **Proiezione:** 2.5D dall'alto inclinata (vista 3/4), **asse-allineato** (niente isometrico,
  niente diamanti). WASD resta su/giù/sx/dx puliti; la mira col mouse resta intuitiva.
- **Camera:** fissa nell'angolazione, **segue il player** con lerp morbido (come `BaseCharacter._setupCamera`
  oggi: `startFollow(this, true, 0.1, 0.1)`). Nessuna rotazione.
- **Zoom:** si mantiene il range attuale (`MIN_ZOOM 0.4` – `MAX_ZOOM 2.0`).
- **Profondità:** ordinamento per Y (depth = y world) di tutte le entità, così chi sta davanti
  copre chi sta dietro. È il trucco che vende il diorama in 2D.
- **L'inclinazione la dà l'ARTE, non la camera.** Phaser resta ortografico; gli sprite sono
  renderizzati dall'angolo 3/4 e disegnati come billboard in piedi con ombra a terra.

### Post-FX (per avvicinare l'anima painterly)
Pipeline di post-processing Phaser sopra la scena: bloom morbido, vignettatura,
luce/contatto a terra, leggera grana. Tarati **caldi e soffusi** (Hades/Ravenswatch),
**senza** downsample-a-pixel.

---

## Pipeline asset (il cuore della qualità)

**Principio:** la coerenza è ciò che separa "pro" da "amatoriale". Il drift (proporzioni,
palette, silhouette che ballano tra frame e tra personaggi) è il nemico. Il 3D→sprite lo
elimina per costruzione: modelli e animi **una volta**, e ogni frame/angolo combacia.

1. **Modello 3D low-poly** per personaggio (Blender; ammesso bootstrap con AI-3D tipo
   Meshy/Tripo, poi cleanup/rig manuale).
2. **Rig + animazioni** (idle, run, attack, hurt, death — vedi sotto).
3. **Render offline** dall'**angolo fisso della camera**, a **8 direzioni**.
   - Mirroring: Ovest = Est specchiato, NO/SO = NE/SE specchiati → ~5 set unici per stato.
4. **Shader/render tarato painterly** + esportazione in **atlas/spritesheet**.
5. In gioco: solo sprite 2D in Phaser. **Nessun 3D a runtime.**

**Perché 3D→sprite e non pixel-a-mano o AI-2D:** da soli, l'animazione coerente a mano è
il lavoro più costoso e l'AI sul pixel/2D coerente è inaffidabile. Il 3D dà coerenza,
animazione fluida via rig, e scala a 6 eroi + nemici + orde.

---

## Struttura personaggi (codice)

### Cosa si tiene (già buono)
- **Kit puri** (`VeyraKit.js`, `MiraAlchemy.js`, ecc.): matematica/costanti senza Phaser,
  testati con vitest. Pattern da mantenere ed estendere a tutti i personaggi.
- **`CharacterRegistry.js`** dichiarativo: punto naturale dove appendere gli asset.

### Cosa cambia
1. **Base attore: da `Rectangle` a `Container`.**
   `BaseCharacter extends Phaser.GameObjects.Container` con figli:
   - `shadow` (ellisse appiattita a terra)
   - `body` (Sprite animato)
   - `weapon` (Sprite opzionale per overlay arma/effetto, es. arco di Veyra)
   Il body fisico arcade sta sul Container. `this.x/this.y` e `this.body` restano validi.
2. **Feedback: da `fillColor` a tint.** Tutti gli usi di `this.fillColor` (flash al danno,
   colore da disorientato, ecc.) diventano `this.body.setTint()/clearTint()`.
   Helper su `BaseCharacter`: `flash(color, ms)`, `setStateTint(color)`.
3. **`CharacterAnimator.js` (NUOVO).** Classe riusabile posseduta dall'attore: mappa
   `(stato, direzione) → clip` e la gioca sul `body`. Disaccoppia animazione da logica abilità.
4. **HUD estratto: `src/systems/Hud.js` (NUOVO).** Le barre risorse (focus/temp/gloves/hp),
   oggi create dentro ogni personaggio con `setScrollFactor(0)`, si spostano in un sistema
   HUD che legge dal player. Niente più duplicazione per-personaggio.
5. **`assets` nel Registry.** Ogni entry guadagna un manifest dichiarativo:
   ```js
   assets: {
     atlas: 'veyra',
     displaySize: { w: 64, h: 96 },
     hitbox: { w: 14, h: 26 },          // resta la dimensione di collisione attuale
     shadow: { w: 30, h: 11 },
     anims: {
       idle:   { frames: 4,  rate: 6 },
       run:    { frames: 6,  rate: 12 },
       attack: { frames: 5,  rate: 18 },
       hurt:   { frames: 2,  rate: 12 },
       death:  { frames: 6,  rate: 12 },
     },
   }
   ```
6. **`BootScene.js`** precarica gli atlas leggendo `registry.assets`.

### Facing & direzioni
- **8 direzioni**, il **corpo guarda la mira** (cursore), non il movimento.
  L'attore quantizza l'angolo mira a 8 bucket e l'`Animator` sceglie il set direzionale.
- Movimento omnidirezionale sotto (fisica invariata): si può camminare "all'indietro"
  rispetto alla mira — normale e accettato nel genere.

### Stati di animazione (set base)
`idle · run · attack · hurt · death` (×8 direzioni, con mirroring). Dash/abilità speciali
possono riusare `attack` o aggiungere clip dedicate per-personaggio nel manifest.

---

## Cosa NON cambia
- Logica di combattimento (proiettili, overlap fisici, `FormationSystem`, pausa tattica).
- I **kit puri** e i loro test.
- I nemici (stessa migrazione sprite applicabile dopo, stesso pattern).
- Generazione mappa (BSP/FloorBuilder) — cambia solo il *rendering* del pavimento/muri
  verso un diorama, non la logica di walkability.

---

## Migrazione incrementale (per non rompere tutto)

1. **Pilota su 1 personaggio** (consigliato **Veyra** o **Mira**): porta `BaseCharacter` a
   Container, crea `CharacterAnimator`, aggiungi `assets` solo per quel personaggio,
   sweep `fillColor → tint`. Provare in gioco.
2. **Estrai HUD** in `systems/Hud.js`, togli le barre dal personaggio pilota.
3. **Roll-out** sugli altri 5 personaggi (stesso pattern, manifest per ciascuno).
4. **Reskin mappa** (pavimento/muri come diorama painterly + depth-sort).
5. **VFX armi/proiettili** da `scene.add.rectangle` a sprite (per-abilità, dopo).
6. **Nemici** stessa migrazione.

Per un **primo playable veloce** è ammesso partire a **4 direzioni** e salire a 8 dopo:
il manifest `assets` e l'`Animator` reggono entrambi senza riscrivere codice. Bersaglio
qualità resta **8 / aim**.

---

## Questioni aperte
- **Tooling 3D definitivo:** Blender puro vs bootstrap AI-3D (Meshy/Tripo) + cleanup. Da provare.
- **HUD:** sistema (`systems/Hud.js`) vs scena dedicata in overlay. Propendo per sistema leggero.
- **Conteggi frame reali** per stato (i numeri nel manifest sono placeholder da tarare sull'arte).
- **Ombra:** ellisse semplice (ora) vs blob-shadow renderizzato. Partire semplice.
- **Risoluzione sprite / displaySize** definitiva (placeholder 64×96).

---

## Mockup di studio (interattivi)
In `mockups/` (aperti nel browser durante il grill):
- `projection-demo.html` — top-down piatto vs 2.5D quadrato vs isometrico.
- `art-style-demo.html` — dipinto vs cel/3D-stilizzato vs pixel HD-2D.
- `pipeline-consistency-demo.html` — coerenza 3D→sprite vs drift fatto-a-mano.
- `facing-directions-demo.html` — 4 vs 8 direzioni, corpo verso mira vs movimento.
