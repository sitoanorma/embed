/**
 * <sa-embed>: segnaposto leggero che carica l'embed solo dopo il clic o il consenso alla sua categoria.
 *
 * Prima di allora nell'elemento non c'è nessun iframe e nessuna immagine remota: niente richieste esterne. Il DOM è
 * light (niente shadow DOM), così il sito lo stila con le sue regole. Compatibile con @sitoanorma/cookie-banner:
 * l'iframe creato non porta data-legal-category, quindi il banner non lo blocca una seconda volta; se l'elemento ha
 * data-legal-src e data-legal-category, il banner lo attiva (data-legal-activated) e l'elemento carica.
 */
import { embedUrl, isProvider, PROVIDER_NAMES, SERVICE_IDS, type Provider } from './url.ts';
import { format, pickTexts } from './i18n.ts';
import css from './styles.css';

export const TAG = 'sa-embed';
const ACTIVE = 'data-legal-activated';

interface ConsentApi {
  has(category: string): boolean;
  set(categories: Record<string, boolean>): unknown;
}

export type LoadReason = 'click' | 'consent';

export interface DefineOptions {
  /** Nome del tag (predefinito sa-embed). */
  tag?: string;
  /** Inserisce nel documento il CSS di base (predefinito true; a specificità zero, si sovrascrive con qualsiasi regola). */
  css?: boolean;
  /** Nonce CSP per lo <style> inserito. La build per <script> usa quello del proprio tag. */
  nonce?: string;
}

const consentApi = (): ConsentApi | undefined => {
  const api = (globalThis as { legalConsent?: ConsentApi }).legalConsent;
  return api && typeof api.has === 'function' ? api : undefined;
};

function injectCss(doc: Document, nonce?: string): void {
  if (doc.querySelector('style[data-sa-embed]')) return;
  const style = doc.createElement('style');
  style.setAttribute('data-sa-embed', '');
  if (nonce) style.nonce = nonce;
  style.textContent = css;
  (doc.head || doc.documentElement).prepend(style);
}

function createClass(): CustomElementConstructor {
  return class SaEmbed extends HTMLElement {
    static observedAttributes = ['provider', 'video-id', 'src', 'q', 'data-legal-src', 'title', 'poster', 'aspect', 'category', 'data-legal-category', ACTIVE];

    /** null = segnaposto; altrimenti come è stato caricato. */
    loadedBy: LoadReason | null = null;
    private onConsent = () => this.sync();

    get provider(): Provider {
      const p = this.getAttribute('provider');
      return isProvider(p) ? p : 'generic';
    }

    /** Categorie richieste: con più di una servono tutte, come per gli elementi bloccati dal banner. */
    get categories(): string[] {
      const list = (this.getAttribute('data-legal-category') || this.getAttribute('category') || '').split(/\s+/).filter(Boolean);
      return list.length ? list : ['marketing'];
    }

    get category(): string {
      return this.categories[0]!;
    }

    get service(): string {
      return this.getAttribute('data-legal-service') || SERVICE_IDS[this.provider];
    }

    /** Indirizzo dell'iframe, o null se la configurazione non è valida. */
    get url(): string | null {
      try {
        return embedUrl(this.provider, {
          videoId: this.getAttribute('video-id') || undefined,
          q: this.getAttribute('q') || undefined,
          src: this.getAttribute('data-legal-src') || this.getAttribute('src') || undefined,
          start: Number(this.getAttribute('start')) || undefined,
          zoom: Number(this.getAttribute('zoom')) || undefined,
          autoplay: this.loadedBy === 'click' && this.provider !== 'maps' && this.provider !== 'generic',
        });
      } catch {
        return null;
      }
    }

    connectedCallback(): void {
      const doc = this.ownerDocument;
      doc.addEventListener('legal:consent', this.onConsent);
      doc.addEventListener('legal:ready', this.onConsent);
      this.applyAspect();
      if (!this.sync()) this.render();
    }

    disconnectedCallback(): void {
      const doc = this.ownerDocument;
      doc.removeEventListener('legal:consent', this.onConsent);
      doc.removeEventListener('legal:ready', this.onConsent);
    }

    attributeChangedCallback(name: string, oldValue: string | null, value: string | null): void {
      if (!this.isConnected || oldValue === value) return;
      if (name === 'aspect') return this.applyAspect();
      if (name === ACTIVE) {
        if (value !== null) this.load('consent');
        else if (this.loadedBy === 'consent') this.unload();
        return;
      }
      if (!this.sync()) this.render();
    }

    /** Carica l'embed (anche senza banner). */
    load(reason: LoadReason = 'click'): void {
      if (this.loadedBy) return;
      this.loadedBy = reason;
      this.render();
      this.dispatchEvent(new CustomEvent('sa-embed:load', { bubbles: true, detail: { reason, provider: this.provider } }));
    }

    /** Torna al segnaposto (rimuove l'iframe). */
    unload(): void {
      if (!this.loadedBy) return;
      this.loadedBy = null;
      this.render();
    }

    /** Segue lo stato del consenso. Restituisce true se ha già disegnato. */
    private sync(): boolean {
      const api = consentApi();
      const granted = this.hasAttribute(ACTIVE) || (!!api && this.categories.every((c) => safeHas(api, c)));
      if (granted && !this.loadedBy) {
        this.load('consent');
        return true;
      }
      if (!granted && this.loadedBy === 'consent') {
        this.unload();
        return true;
      }
      return false;
    }

    private applyAspect(): void {
      const a = (this.getAttribute('aspect') || (this.provider === 'maps' ? '4/3' : '16/9')).replace(/\s+/g, '');
      if (/^\d+(\.\d+)?\/\d+(\.\d+)?$/.test(a)) this.style.setProperty('--sa-embed-aspect', a.replace('/', ' / '));
    }

    private render(): void {
      const doc = this.ownerDocument;
      const t = pickTexts(this.closest('[lang]')?.getAttribute('lang') || doc.documentElement.lang);
      const hadFocus = this.contains(doc.activeElement);
      const url = this.url;
      const title = this.getAttribute('title') || '';
      this.replaceChildren();

      if (this.loadedBy && url) {
        const f = doc.createElement('iframe');
        f.src = url;
        f.title = title || t.frameTitle;
        f.setAttribute('loading', this.loadedBy === 'click' ? 'eager' : 'lazy');
        f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        if (this.provider === 'youtube' || this.provider === 'vimeo') {
          f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
        }
        if (this.service) f.setAttribute('data-legal-service', this.service);
        this.append(f);
        if (hadFocus) f.focus();
        return;
      }

      const ph = doc.createElement('div');
      ph.className = 'sa-embed__ph';
      ph.setAttribute('data-legal-placeholder', this.service);
      const providerName = PROVIDER_NAMES[this.provider] || this.getAttribute('provider-name') || '';
      ph.setAttribute('role', 'group');
      ph.setAttribute('aria-label', [title, providerName].filter(Boolean).join(' – ') || t.frameTitle);
      const poster = this.getAttribute('poster');
      if (poster && isLocal(poster, doc)) {
        const img = doc.createElement('img');
        img.className = 'sa-embed__poster';
        img.src = poster;
        img.alt = '';
        img.setAttribute('loading', 'lazy');
        ph.append(img);
      }
      if (title) ph.append(el(doc, 'p', 'sa-embed__title', title));
      if (!url) {
        ph.append(el(doc, 'p', 'sa-embed__text', t.invalid));
        this.append(ph);
        return;
      }
      ph.append(el(doc, 'p', 'sa-embed__text', providerName ? format(t.notice, { provider: providerName }) : t.noticeGeneric));
      const label = this.getAttribute('load-label') || (this.provider === 'maps' ? t.loadMap : this.provider === 'generic' ? t.loadContent : t.loadVideo);
      const btn = el(doc, 'button', 'sa-embed__load', label) as HTMLButtonElement;
      btn.type = 'button';
      btn.addEventListener('click', () => this.load('click'));
      ph.append(btn);
      const api = consentApi();
      const cats = this.categories;
      // Una categoria scritta male non si può salvare: il banner registrerebbe un rifiuto di tutto.
      if (api && typeof api.set === 'function' && cats.every((c) => Object.hasOwn(t.categories, c))) {
        const always = el(doc, 'button', 'sa-embed__always', format(t.always, { category: cats.map((c) => t.categories[c]).join(' + ') })) as HTMLButtonElement;
        always.type = 'button';
        always.addEventListener('click', () => {
          api.set(Object.fromEntries(cats.map((c) => [c, true])));
          this.sync();
        });
        ph.append(always);
      }
      this.append(ph);
      if (hadFocus) btn.focus();
    }
  };
}

function safeHas(api: ConsentApi, category: string): boolean {
  try {
    return api.has(category) === true;
  } catch {
    return false;
  }
}

function el(doc: Document, tag: string, cls: string, text: string): HTMLElement {
  const e = doc.createElement(tag);
  e.className = cls;
  e.textContent = text;
  return e;
}

/** Solo immagini dello stesso sito: un poster remoto sarebbe una richiesta esterna prima del consenso. */
function isLocal(src: string, doc: Document): boolean {
  try {
    const u = new URL(src, doc.baseURI);
    return u.origin === new URL(doc.baseURI).origin || u.protocol === 'data:';
  } catch {
    return false;
  }
}

/** Registra l'elemento (una volta sola; nessun effetto fuori dal browser). */
export function defineEmbed(options: DefineOptions = {}): void {
  if (typeof window === 'undefined' || typeof customElements === 'undefined') return;
  if (options.css !== false) injectCss(document, options.nonce);
  const tag = options.tag || TAG;
  if (!customElements.get(tag)) customElements.define(tag, createClass());
}
