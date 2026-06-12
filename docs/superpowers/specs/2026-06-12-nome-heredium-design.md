# Nome & Lockup del Gioco — Design Spec

*HEREDIUM | 2026-06-12*

> Definisce il nome ufficiale del gioco, il sottotitolo e il lockup del marchio (wordmark,
> sottotitolo, trattamento "cenere"). Esito della sessione di brainstorming sul ribattezzo
> da *Fractured Inheritance* a **HEREDIUM**. La fonte CSS completa e renderizzata vive in
> `.superpowers/brainstorm/6397-1781257728/content/heredium-lockup-finale.html`.

---

## Decisioni bloccate

| Ambito | Scelta |
|---|---|
| Nome | **HEREDIUM** (sostituisce *Fractured Inheritance*) |
| Sottotitolo | **«The Legacy of Ash»** — inglese, sempre in coppia col nome nei lockup completi |
| Wordmark | **A4+ "Cattedrale"** — Cinzel Decorative 700, `letter-spacing .1em` |
| Ornamento | **——— ✦ ———** sopra il nome (due filetti + glifo `✦`) |
| Trattamento | **Cenere C4** — le lettere si sgretolano dal basso (mask-gradient + particelle che salgono) |
| Targa sottotitolo | **Filetti P4** — due filetti fini in linea ai lati del testo, **niente placca** |
| Atmosfera | Alone freddo + fascio di luce dall'alto, **brace** calda alla base |

> Il nome non cambia il gameplay né la lore: resta il roguelite real-time definito nelle altre
> spec. È puro branding/identità visiva. La parola *Heredium* (lat. *heredium* = "podere ereditato")
> evoca l'eredità contesa al cuore della storia, mantenendo il tema di *Fractured Inheritance*
> in una forma più compatta e pronunciabile come marchio.

---

## Wordmark — A4+ "Cattedrale"

- **Font:** `Cinzel Decorative` peso **700** (fallback `Cinzel`, poi `serif`).
- **Tracking:** `letter-spacing: .1em` (con `padding-left: .1em` per compensare il tracking sull'ultima lettera).
- **Scala marchio:** `font-size: clamp(44px, 7.6vw, 82px)`.
- **Colore lettere:** `#ece5d5` (avorio caldo, vicino a `--ash`).
- **Glow/incisione:**
  `text-shadow: 0 0 24px rgba(205,212,222,.28), 0 0 2px rgba(233,226,210,.32), 0 1px 0 rgba(0,0,0,.55)`
  — alone freddo lontano + bordo netto + ombra di stacco sotto.

### Atmosfera attorno al wordmark (3 strati dietro, `z-index:-1`)
- **Halo (alone freddo):** radial-gradient `rgba(205,212,222,.24)` in alto-centro + accenno caldo
  `rgba(192,122,50,.07)` in basso; `filter: blur(5px)`. Posizionato `left:50% top:38%`, `118% × 165%`.
- **Shaft (fascio di luce dall'alto):** linear-gradient verticale `rgba(220,226,234,.12) → trasparente`,
  `clip-path: polygon(40% 0, 60% 0, 100% 100%, 0 100%)`, `blur(7px)` — cono di luce che scende sul nome.
- **Ember (brace alla base):** radial-gradient caldo `rgba(192,122,50,.32) → rgba(155,34,38,.10) → trasparente`
  ancorato in basso, `blur(4px)` — il calore da cui sale la cenere.

### Ornamento — sopra il nome
- Riga `——— ✦ ———`: due filetti `88px × 1px` (sfumati verso il centro, colore `--bone`) + glifo `✦` (`10px`, `--bone`).
- `gap: 13px`, `opacity: .62`, `margin-bottom: 15px`.

---

## Trattamento "cenere" — C4

Due livelli combinati danno l'effetto "le lettere si sfaldano salendo come cenere":

1. **Fade del fondo lettere (mask):** sul wordmark
   `mask-image: linear-gradient(180deg, #000 48%, rgba(0,0,0,.34) 86%, rgba(0,0,0,.04) 100%)`
   — la metà inferiore delle lettere svanisce progressivamente (niente bordo netto in basso).
2. **Particelle che salgono:** strato `.cr` sovrapposto al nome con ~8 radial-gradient minuscoli
   (1.2–1.6px, toni `rgba(224,214,194)` / `rgba(206,160,100)`), animati verso l'alto:
   `@keyframes crumb { 0% {translateY(4px); opacity:0} 26% {opacity:.9} 100% {translateY(-26px); opacity:0} }`,
   `animation: crumb 5s linear infinite`.

> In contesti **statici** (favicon, og-image, stampa) si usa solo il livello 1 (mask): la cenere
> resta leggibile come sfumatura. Le particelle (livello 2) sono per le superfici animate (titolo, menu).

---

## Sottotitolo — filetti P4

- **Testo:** `The Legacy of Ash` — `Cinzel` peso **500**, `letter-spacing: .34em`, **MAIUSCOLO**, `white-space: nowrap`.
- **Scala:** `font-size: clamp(11px, 1.4vw, 14px)`; colore `#bfb6a3` con leggero glow `0 0 11px rgba(205,212,222,.28)`.
- **Filetti:** un filetto `38px × 1px` per lato, in linea col testo, sfumati verso il testo
  (`rgba(203,187,155,.55)`), `gap: 18px`. **Nessuna placca/box** dietro al testo.
- Spaziatura dal wordmark: `margin-top: 20px`.

---

## Palette del marchio

| Token | HEX | Uso |
|---|---|---|
| `--ash` | `#d8d0c2` | testo base / avorio |
| `--bone` | `#cbbb9b` | ornamenti, filetti |
| `--blood` | `#9b2226` | brace (rosso profondo) |
| `--ember` | `#c07a32` | brace (arancio) |
| `--fog` | `#8a8276` | etichette, testo secondario |
| `--moon` | `#cdd2da` | alone/luce fredda |
| — | `#ece5d5` / `#ece4d4` | riempimento lettere wordmark |

**Font stack:** `Cinzel Decorative` (wordmark) · `Cinzel` (sottotitolo + UI titoli) · `Cormorant Garamond` (testo corrente).

---

## Scale d'uso (UI)

Stesso wordmark a tre taglie, sempre `Cinzel Decorative 700`, `letter-spacing .1em`, colore `#e7e0d0`:

| Livello | Size | Sottotitolo |
|---|---|---|
| `title` (schermata titolo) | `34px` | sì |
| `header` (UI / hub) | `22px` | sì |
| `piccolo` (badge / firma) | `15px` | no |

Sotto i ~15px la cenere e l'ornamento si omettono: resta solo il wordmark pulito.

---

## Roll-out del rename (HEREDIUM ← Fractured Inheritance)

Applicato in questa sessione (file di progetto "vivi"):

- [x] `index.html` — `<title>` → `HEREDIUM — The Legacy of Ash`
- [x] `package.json` — `name` → `heredium`
- [x] `package-lock.json` — `name` (×2) → `heredium`
- [x] `docs/lore/zone/zone.md` — intestazione → `HEREDIUM`
- [x] Questa spec + memory del lockup

**Volutamente non toccato:**
- Header datati delle spec storiche (`*Fractured Inheritance | <data>*`): sono record con data, non branding vivo.
- `mockups/*.html`: artefatti di lavorazione (WIP, untracked).
- Nome cartella/repo `fractured-inheritance`: il nome npm non deve combaciare; rename del repo è decisione a parte.

**Da fare in seguito (non in scope ora):** favicon/og-image dal lockup; eventuale schermata-titolo che renderizzi il wordmark in gioco (oggi nessuna scena mostra il nome).
