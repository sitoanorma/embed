/** Tipi dell'elemento per JSX (Preact, Solid, Astro e altri che usano il namespace globale JSX). */

export interface SaEmbedAttributes {
  provider?: 'youtube' | 'vimeo' | 'maps' | 'generic';
  'video-id'?: string;
  src?: string;
  q?: string;
  title?: string;
  category?: 'necessary' | 'preferences' | 'analytics' | 'marketing';
  poster?: string;
  aspect?: string;
  start?: number | string;
  zoom?: number | string;
  lang?: string;
  'load-label'?: string;
  'provider-name'?: string;
  'data-legal-category'?: string;
  'data-legal-service'?: string;
  'data-legal-src'?: string;
  class?: string;
  className?: string;
  id?: string;
  style?: unknown;
  children?: unknown;
  key?: string | number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'sa-embed': SaEmbedAttributes;
    }
  }
  interface HTMLElementTagNameMap {
    'sa-embed': HTMLElement & { load(reason?: 'click' | 'consent'): void; unload(): void; loadedBy: 'click' | 'consent' | null };
  }
}
