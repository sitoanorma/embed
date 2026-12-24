import { defineEmbed } from './element.ts';
import { embedUrl } from './url.ts';

// <script src="embed.min.js" data-css="false"> non inserisce lo stile di base (per il file CSS separato).
const script = typeof document !== 'undefined' ? document.currentScript : null;
defineEmbed({ css: script?.getAttribute('data-css') !== 'false', nonce: script?.nonce || undefined });
(globalThis as { SitoANormaEmbed?: unknown }).SitoANormaEmbed = { defineEmbed, embedUrl };
