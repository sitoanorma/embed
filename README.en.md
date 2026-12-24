<p align="center">
  <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=embed">
    <img src="https://raw.githubusercontent.com/sitoanorma/embed/main/.github/logo.svg" alt="SitoANorma" width="72" height="72">
  </a>
</p>

<h1 align="center">@sitoanorma/embed</h1>

<p align="center">
  Embeds for YouTube, Vimeo, Google Maps and other services that load only after consent or a click.<br>
  A source-available project by <a href="https://sitoanorma.it/?utm_source=github&amp;utm_medium=readme&amp;utm_campaign=embed"><strong>SitoANorma</strong></a>. No external requests before the visitor chooses.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@sitoanorma/embed"><img src="https://img.shields.io/npm/v/@sitoanorma/embed?color=1a56db" alt="npm"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm_Shield-1a56db" alt="PolyForm Shield 1.0.0 license"></a>
</p>

- **No third-party requests** before a click or consent: no iframe, no remote thumbnails.
- **Per-embed consent**: "Load the video" loads only that embed; "Always accept" saves consent in the banner.
- **Works with [@sitoanorma/cookie-banner](https://github.com/sitoanorma/cookie-banner)** and the `data-legal` standard; also works without a banner.
- **Accessible**: real buttons, managed focus, iframe with `title`, honours `prefers-reduced-motion`.
- **Stylable**: regular DOM (no shadow DOM), zero-specificity CSS, `--sa-embed-*` variables. About 4 KB gzip.

Italiano: [README.md](README.md)

## Install

```sh
npm i @sitoanorma/embed
```

```js
import '@sitoanorma/embed'; // registers <sa-embed>
```

Without a build step, with a `<script>` tag:

```html
<script src="https://cdn.jsdelivr.net/npm/@sitoanorma/embed@0/dist/embed.min.js" defer></script>
```

or copy `dist/embed.min.js` into the site's static files.

## Usage

```html
<sa-embed provider="youtube" video-id="dQw4w9WgXcQ" title="About the studio"></sa-embed>

<sa-embed provider="vimeo" video-id="76979871" title="Interview" poster="/img/interview.jpg"></sa-embed>

<sa-embed provider="maps" q="Piazza del Duomo, Milano" title="Where we are"></sa-embed>

<sa-embed provider="generic" src="https://booking.example/widget" title="Book a table"
          data-legal-service="booking" aspect="4/3"></sa-embed>
```

Until the visitor chooses, the embed is replaced by a placeholder with the title, the provider name, a short
explanation and a "Load the video" (or "Load the map") button. When a compatible banner is on the page, an "Always
accept marketing" button also appears and saves consent for the whole category.

The embed loads on its own when the category is already granted (`window.legalConsent.has(category)`) and follows the
`legal:ready` and `legal:consent` events: when consent is withdrawn, embeds loaded by consent go back to placeholders.
Embeds loaded by a click stay until the next page.

### Attributes

| Attribute | Value | Notes |
| --- | --- | --- |
| `provider` | `youtube`, `vimeo`, `maps`, `generic` | default `generic` |
| `video-id` | video id | YouTube and Vimeo |
| `q` | address or place | Google Maps |
| `src` | iframe URL | `generic`, or a Google Maps embed URL |
| `title` | text | placeholder and iframe title (recommended) |
| `category` | `marketing`, `analytics`, `preferences` | consent category, default `marketing`; with several, all are required |
| `poster` | local image | ignored when on another domain |
| `aspect` | e.g. `16/9`, `4/3` | default `16/9`, `4/3` for maps |
| `start` | seconds | YouTube and Vimeo |
| `zoom` | 1-21 | Google Maps |
| `load-label` | text | replaces "Load the video" |
| `provider-name` | text | provider name for `generic` |
| `data-legal-category`, `data-legal-service`, `data-legal-src` | `data-legal` standard | alternatives to `category`, service and `src` |

Texts are in Italian; with `lang="en"` on the page or on a container they switch to English.

### URLs

- **YouTube**: `https://www.youtube-nocookie.com/embed/<id>?rel=0`
- **Vimeo**: `https://player.vimeo.com/video/<id>?dnt=1`
- **Google Maps**: `https://www.google.com/maps?q=<place>&output=embed`, no API key

After a click the video starts right away (`autoplay=1`), so a second click is not needed.

## With @sitoanorma/cookie-banner

No configuration needed: `<sa-embed>` reads `window.legalConsent` and listens to its events. The iframe it creates has
no `data-legal-category`, so the banner does not add a second placeholder.

The standard markup works too: with `data-legal-category` and `data-legal-src` on the element, the banner activates it
on consent (`data-legal-activated` attribute) and `<sa-embed>` loads the iframe.

```html
<sa-embed provider="generic" title="Interactive map"
          data-legal-category="marketing" data-legal-service="map"
          data-legal-src="https://maps.example/embed/123"></sa-embed>
```

With another consent manager, expose `window.legalConsent` with `has(category)` and `set({ category: true })` and
dispatch `legal:consent` on `document` when the choice changes.

## Styling

Base rules use `:where()`, so any selector of the site overrides them. Variables:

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

Placeholder classes: `.sa-embed__ph`, `.sa-embed__poster`, `.sa-embed__title`, `.sa-embed__text`,
`.sa-embed__load`, `.sa-embed__always`.

The base CSS is inserted into the page on registration. With a Content Security Policy without
`style-src 'unsafe-inline'`, use the separate file and register the element yourself:

```js
import { defineEmbed } from '@sitoanorma/embed/element'; // registers nothing on import
import '@sitoanorma/embed/css'; // or <link rel="stylesheet" href=".../dist/embed.css">

defineEmbed({ css: false });
```

With the `<script>` tag: `<script src=".../embed.min.js" data-css="false" defer></script>`.

## API

```ts
import { defineEmbed, embedUrl } from '@sitoanorma/embed';

defineEmbed({ tag: 'sa-embed', css: true }); // already called by the import, no-op when repeated

embedUrl('youtube', { videoId: 'dQw4w9WgXcQ', start: 30 });
// 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&start=30'
```

`embedUrl(provider, options)` is a pure function (server-side too, from `@sitoanorma/embed/url`) and throws
`TypeError` on invalid input. Options: `videoId`, `q`, `src`, `autoplay`, `start`, `zoom`.

On the element: `el.load()`, `el.unload()`, `el.loadedBy` (`'click'`, `'consent'` or `null`) and the `sa-embed:load`
event with `detail.reason`.

### TypeScript and JSX

The types declare `<sa-embed>` in `HTMLElementTagNameMap` and in the global `JSX` namespace (Preact, Solid, Astro).
For React 19:

```ts
import type {} from '@sitoanorma/embed/react';
```

## License

[PolyForm Shield 1.0.0](LICENSE) © [Magazzini UFO](https://magazziniufo.it): source available, free to use on your own sites and on your clients' sites, including
paid work. You may not use it to build a competing product, not even a free one.
