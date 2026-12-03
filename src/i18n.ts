/** Testi del segnaposto. La lingua segue l'attributo lang dell'elemento o del documento. */

export interface Texts {
  loadVideo: string;
  loadMap: string;
  loadContent: string;
  always: string;
  /** {provider} = nome del fornitore */
  notice: string;
  noticeGeneric: string;
  frameTitle: string;
  invalid: string;
  categories: Record<string, string>;
}

export const TEXTS: Record<'it' | 'en', Texts> = {
  it: {
    loadVideo: 'Carica il video',
    loadMap: 'Carica la mappa',
    loadContent: 'Carica il contenuto',
    always: 'Accetta sempre per {category}',
    notice: 'Il contenuto è fornito da {provider}, che può usare cookie e raccogliere dati di navigazione. Si carica solo se lo chiedi.',
    noticeGeneric: 'Il contenuto è fornito da un servizio esterno, che può usare cookie e raccogliere dati di navigazione. Si carica solo se lo chiedi.',
    frameTitle: 'Contenuto incorporato',
    invalid: 'Contenuto non disponibile: configurazione non valida.',
    categories: { marketing: 'marketing', analytics: 'statistiche', preferences: 'preferenze', necessary: 'necessari' },
  },
  en: {
    loadVideo: 'Load the video',
    loadMap: 'Load the map',
    loadContent: 'Load the content',
    always: 'Always accept {category}',
    notice: 'This content is provided by {provider}, which may use cookies and collect browsing data. It loads only if you ask.',
    noticeGeneric: 'This content is provided by an external service, which may use cookies and collect browsing data. It loads only if you ask.',
    frameTitle: 'Embedded content',
    invalid: 'Content unavailable: invalid configuration.',
    categories: { marketing: 'marketing', analytics: 'statistics', preferences: 'preferences', necessary: 'necessary' },
  },
};

export const pickTexts = (lang: string | null | undefined): Texts => (/^en\b/i.test(lang || '') ? TEXTS.en : TEXTS.it);

export const format = (s: string, values: Record<string, string>): string => s.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? '');
