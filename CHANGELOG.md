# Changelog

## [0.15.0] - 2026-12-24

- Con più categorie in `category` o `data-legal-category` servono tutte: prima contava solo la prima.
- «Accetta sempre» non compare se la categoria non esiste: il clic registrava un rifiuto.
- Il segnaposto porta `data-legal-placeholder` con l'id del servizio, come chiede lo standard.
- `maps`: rifiutati gli indirizzi come `google.evil.com`; restano validi i domini nazionali di Google.
- CSP con nonce: lo stile inserito usa il nonce del tag `<script>`, oppure `defineEmbed({ nonce })`.
- Tolto `allowfullscreen` dagli iframe: basta `fullscreen` in `allow`, e Chrome non avvisa più in console.
- Licenza: da MIT a PolyForm Shield 1.0.0 (codice visibile, uso libero anche nei siti dei clienti, vietati i prodotti concorrenti). Le versioni già pubblicate su npm restano MIT.
- Autore «SitoANorma» nel `package.json`; titolare dei diritti EDX Media SRLS nel `LICENSE` (riga `Required Notice`).

## 0.14.0

- Prima versione pubblica nel repository `sitoanorma/embed`: elemento `<sa-embed>` (YouTube, Vimeo, Google Maps,
  generico), `defineEmbed()`, `embedUrl()`, build ESM e IIFE, CSS, tipi per JSX e React.
