/** Indirizzi degli embed: funzioni pure, senza DOM, usabili anche sul server. */

export type Provider = 'youtube' | 'vimeo' | 'maps' | 'generic';

export interface EmbedOptions {
  /** Id del video (YouTube, Vimeo). */
  videoId?: string;
  /** Ricerca o indirizzo per la mappa (Google Maps). */
  q?: string;
  /** Indirizzo completo dell'embed (generic, oppure maps con un URL di incorporamento già pronto). */
  src?: string;
  /** Avvia la riproduzione appena caricato (usato quando l'embed parte da un clic). */
  autoplay?: boolean;
  /** Secondo da cui partire (YouTube, Vimeo). */
  start?: number;
  /** Livello di zoom della mappa (1-21). */
  zoom?: number;
}

export const PROVIDERS: readonly Provider[] = ['youtube', 'vimeo', 'maps', 'generic'];

/** Id di servizio del vocabolario data-legal-service. */
export const SERVICE_IDS: Record<Provider, string> = {
  youtube: 'youtube',
  vimeo: 'vimeo',
  maps: 'google-maps',
  generic: '',
};

/** Nome leggibile del fornitore. */
export const PROVIDER_NAMES: Record<Provider, string> = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  maps: 'Google Maps',
  generic: '',
};

export const isProvider = (v: unknown): v is Provider => typeof v === 'string' && (PROVIDERS as readonly string[]).includes(v);

const VIDEO_ID = /^[A-Za-z0-9_-]{4,64}$/;

function httpUrl(src: string | undefined, what: string): URL {
  let u: URL;
  try {
    u = new URL(String(src ?? ''));
  } catch {
    throw new TypeError(`${what}: indirizzo non valido`);
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new TypeError(`${what}: serve un indirizzo http o https`);
  return u;
}

function videoId(id: string | undefined, provider: string): string {
  const v = String(id ?? '').trim();
  if (!VIDEO_ID.test(v)) throw new TypeError(`${provider}: videoId non valido`);
  return v;
}

function seconds(n: number | undefined): number | null {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

/**
 * Restituisce l'indirizzo da mettere nell'iframe. YouTube usa youtube-nocookie.com, Vimeo dnt=1, Maps l'incorporamento
 * pubblico senza chiave API (output=embed). Lancia TypeError se mancano o non sono validi i dati richiesti.
 */
export function embedUrl(provider: Provider, opts: EmbedOptions = {}): string {
  switch (provider) {
    case 'youtube': {
      const u = new URL(`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId(opts.videoId, 'youtube'))}`);
      u.searchParams.set('rel', '0');
      if (opts.autoplay) u.searchParams.set('autoplay', '1');
      const s = seconds(opts.start);
      if (s) u.searchParams.set('start', String(s));
      return u.href;
    }
    case 'vimeo': {
      const id = videoId(opts.videoId, 'vimeo');
      if (!/^\d+$/.test(id)) throw new TypeError('vimeo: videoId deve essere numerico');
      const u = new URL(`https://player.vimeo.com/video/${id}`);
      u.searchParams.set('dnt', '1');
      if (opts.autoplay) u.searchParams.set('autoplay', '1');
      const s = seconds(opts.start);
      return s ? `${u.href}#t=${s}s` : u.href;
    }
    case 'maps': {
      if (opts.src) {
        const u = httpUrl(opts.src, 'maps');
        if (!/(^|\.)google\.(com|[a-z]{2}|(com|co)\.[a-z]{2})$/.test(u.hostname)) throw new TypeError('maps: src deve essere un indirizzo di Google Maps');
        return u.href;
      }
      const q = String(opts.q ?? '').trim();
      if (!q) throw new TypeError('maps: serve q (indirizzo o luogo)');
      const u = new URL('https://www.google.com/maps');
      u.searchParams.set('q', q);
      const z = seconds(opts.zoom);
      if (z) u.searchParams.set('z', String(Math.min(21, z)));
      u.searchParams.set('output', 'embed');
      return u.href;
    }
    case 'generic':
      return httpUrl(opts.src, 'generic').href;
    default:
      throw new TypeError(`fornitore sconosciuto: ${String(provider)}`);
  }
}
