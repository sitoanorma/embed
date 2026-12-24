<p align="center">
  <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=embed">
    <img src="https://raw.githubusercontent.com/sitoanorma/embed/main/.github/logo.svg" alt="SitoANorma" width="72" height="72">
  </a>
</p>

<h1 align="center">@sitoanorma/embed</h1>

<p align="center">
  Embed di YouTube, Vimeo, Google Maps e altri servizi che si caricano solo dopo il consenso o un clic.<br>
  Un progetto source-available di <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=embed"><strong>SitoANorma</strong></a>. Nessuna richiesta esterna prima della scelta del visitatore.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@sitoanorma/embed"><img src="https://img.shields.io/npm/v/@sitoanorma/embed?color=1a56db" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/licenza-PolyForm_Shield-1a56db" alt="Licenza PolyForm Shield 1.0.0"></a>
</p>

- **Nessuna richiesta a terze parti** prima del clic o del consenso: niente iframe, niente miniature remote.
- **Consenso puntuale**: «Carica il video» carica solo quell'embed; «Accetta sempre» salva il consenso nel banner.
- **Compatibile con [@sitoanorma/cookie-banner](https://github.com/sitoanorma/cookie-banner)** e con lo standard `data-legal`; funziona anche senza banner.
- **Accessibile**: pulsanti veri, focus gestito, iframe con `title`, rispetto di `prefers-reduced-motion`.
- **Stilabile**: DOM normale (niente shadow DOM), CSS a specificità zero, variabili `--sa-embed-*`. Circa 4 KB gzip.

English: [README.en.md](README.en.md)

## Installazione

```sh
npm i @sitoanorma/embed
```

```js
import '@sitoanorma/embed'; // registra <sa-embed>
```

Senza build, con un tag `<script>`:

```html
<script src="https://cdn.jsdelivr.net/npm/@sitoanorma/embed@0/dist/embed.min.js" defer></script>
```

oppure copia `dist/embed.min.js` tra i file statici del sito.

## Uso

```html
<sa-embed provider="youtube" video-id="dQw4w9WgXcQ" title="Presentazione dello studio"></sa-embed>

<sa-embed provider="vimeo" video-id="76979871" title="Intervista" poster="/img/intervista.jpg"></sa-embed>

<sa-embed provider="maps" q="Piazza del Duomo, Milano" title="Dove siamo"></sa-embed>

<sa-embed provider="generic" src="https://prenotazioni.example/widget" title="Prenota un tavolo"
          data-legal-service="prenotazioni" aspect="4/3"></sa-embed>
```

Finché il visitatore non sceglie, al posto dell'embed c'è un segnaposto con il titolo, il nome del fornitore, una
riga di spiegazione e il pulsante «Carica il video» (o «Carica la mappa»). Se nella pagina c'è un banner compatibile
compare anche «Accetta sempre per marketing», che salva il consenso per tutta la categoria.

L'embed si carica da solo quando la categoria è già consentita (`window.legalConsent.has(categoria)`), e si aggiorna
con gli eventi `legal:ready` e `legal:consent`: se il visitatore revoca il consenso, gli embed caricati per consenso
tornano segnaposto. Quelli caricati con un clic restano fino al cambio di pagina.

### Attributi

| Attributo | Valore | Note |
| --- | --- | --- |
| `provider` | `youtube`, `vimeo`, `maps`, `generic` | predefinito `generic` |
| `video-id` | id del video | YouTube e Vimeo |
| `q` | indirizzo o luogo | Google Maps |
| `src` | indirizzo dell'iframe | `generic`, oppure un URL di incorporamento di Google Maps |
| `title` | testo | titolo del segnaposto e dell'iframe (consigliato) |
| `category` | `marketing`, `analytics`, `preferences` | categoria del consenso, predefinita `marketing`, se sono più d'una servono tutte |
| `poster` | immagine locale | ignorata se è su un altro dominio |
| `aspect` | es. `16/9`, `4/3` | predefinito `16/9`, `4/3` per le mappe |
| `start` | secondi | YouTube e Vimeo |
| `zoom` | 1-21 | Google Maps |
| `load-label` | testo | sostituisce «Carica il video» |
| `provider-name` | testo | nome del fornitore per `generic` |
| `data-legal-category`, `data-legal-service`, `data-legal-src` | standard `data-legal` | alternativi a `category`, servizio e `src` |

I testi sono in italiano; con `lang="en"` sulla pagina o su un contenitore passano all'inglese.

### Indirizzi usati

- **YouTube**: `https://www.youtube-nocookie.com/embed/<id>?rel=0`
- **Vimeo**: `https://player.vimeo.com/video/<id>?dnt=1`
- **Google Maps**: `https://www.google.com/maps?q=<luogo>&output=embed`, senza chiave API

Con un clic il video parte subito (`autoplay=1`), così non serve un secondo clic.

## Con @sitoanorma/cookie-banner

Non serve configurare niente: `<sa-embed>` legge `window.legalConsent` e ascolta i suoi eventi. L'iframe creato non
ha `data-legal-category`, quindi il banner non mette un secondo segnaposto.

Si può anche usare il markup dello standard: con `data-legal-category` e `data-legal-src` sull'elemento il banner lo
attiva al consenso (attributo `data-legal-activated`) e `<sa-embed>` carica l'iframe.

```html
<sa-embed provider="generic" title="Mappa interattiva"
          data-legal-category="marketing" data-legal-service="mappa"
          data-legal-src="https://mappe.example/embed/123"></sa-embed>
```

Con un altro gestore del consenso basta esporre `window.legalConsent` con `has(categoria)` e `set({ categoria: true })`
ed emettere `legal:consent` su `document` quando la scelta cambia.

## Stile

Le regole di base usano `:where()`, quindi qualsiasi selettore del sito le sostituisce. Le variabili:

```css
sa-embed {
  --sa-embed-bg: #e8eaed;
  --sa-embed-fg: #1f2328;
  --sa-embed-muted: #4a5058;
  --sa-embed-radius: 8px;
  --sa-embed-button-bg: #1f2328;
  --sa-embed-button-fg: #ffffff;
  --sa-embed-focus: #1a56db;
  --sa-embed-font: inherit;
}
```

Classi del segnaposto: `.sa-embed__ph`, `.sa-embed__poster`, `.sa-embed__title`, `.sa-embed__text`,
`.sa-embed__load`, `.sa-embed__always`.

Il CSS di base viene inserito nella pagina alla registrazione. Con una Content Security Policy senza
`style-src 'unsafe-inline'` usa il file separato e registra l'elemento a mano:

```js
import { defineEmbed } from '@sitoanorma/embed/element'; // non registra niente all'import
import '@sitoanorma/embed/css'; // oppure <link rel="stylesheet" href=".../dist/embed.css">

defineEmbed({ css: false });
```

Con il tag `<script>`: `<script src=".../embed.min.js" data-css="false" defer></script>`.

## API

```ts
import { defineEmbed, embedUrl } from '@sitoanorma/embed';

defineEmbed({ tag: 'sa-embed', css: true }); // già chiamata dall'import, non fa niente se ripetuta

embedUrl('youtube', { videoId: 'dQw4w9WgXcQ', start: 30 });
// 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&start=30'
```

`embedUrl(provider, opzioni)` è una funzione pura (anche sul server, da `@sitoanorma/embed/url`) e lancia `TypeError`
se i dati non sono validi. Opzioni: `videoId`, `q`, `src`, `autoplay`, `start`, `zoom`.

Sull'elemento: `el.load()`, `el.unload()`, `el.loadedBy` (`'click'`, `'consent'` o `null`) e l'evento
`sa-embed:load` con `detail.reason`.

### TypeScript e JSX

I tipi dichiarano `<sa-embed>` in `HTMLElementTagNameMap` e nel namespace globale `JSX` (Preact, Solid, Astro). Per
React 19:

```ts
import type {} from '@sitoanorma/embed/react';
```

## Licenza

[PolyForm Shield 1.0.0](LICENSE) © [Magazzini UFO](https://magazziniufo.it): codice visibile, uso libero nei propri siti e in quelli dei clienti, anche per
lavoro. Non si può usare per realizzare un prodotto concorrente, nemmeno gratuito.
