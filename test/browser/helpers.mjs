// Aiuti per i test nel browser: server statico della cartella del pacchetto, Chrome di sistema (playwright-core,
// channel 'chrome'), registro di ogni richiesta esterna (servita con una risposta vuota: i test non escono in rete).
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml' };
export const AXE_PATH = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const POSTER = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"><rect width="16" height="9" fill="#888"/></svg>';

export async function setup() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/poster.svg') return res.writeHead(200, { 'content-type': TYPES['.svg'] }).end(POSTER);
    try {
      const file = normalize(join(ROOT, path));
      if (!file.startsWith(normalize(ROOT))) throw new Error('fuori');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({ channel: process.env.LEGAL_CONSENT_CHANNEL || 'chrome', headless: true });
  return {
    base,
    browser,
    async close() {
      await browser.close();
      await new Promise((r) => server.close(r));
    },
  };
}

/**
 * Pagina servita da una stringa sullo stesso host. `before` va nel <head> prima dello script (per esempio un finto
 * window.legalConsent), `body` è il markup, `build` sceglie 'min' (IIFE) o 'esm'.
 */
export async function pageWith(env, { body = '', before = '', build = 'min', lang = 'it' } = {}) {
  const context = await env.browser.newContext({ viewport: { width: 1024, height: 800 }, reducedMotion: 'reduce' });
  const external = [];
  const local = new URL(env.base).host;
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.host === local) return route.continue();
    external.push(url.href);
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>finto</title>' });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  const loader = build === 'esm' ? `<script type="module">import '/dist/embed.esm.js';</script>` : `<script src="/dist/embed.min.js"></script>`;
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>Prova</title>${before}${loader}</head><body><main><h1>Prova</h1>${body}</main></body></html>`;
  await page.route('**/test-page.html', (route) => route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
  await page.goto(env.base + '/test-page.html', { waitUntil: 'load' });
  await page.waitForFunction(() => !!customElements.get('sa-embed'));
  return { context, page, external, errors };
}

export async function settle(page, ms = 300) {
  await page.waitForTimeout(ms);
}

/** Finto banner: window.legalConsent con has/set ed eventi legal:consent. */
export const fakeBanner = (granted = {}) => `<script>
(() => {
  const state = ${JSON.stringify(granted)};
  window.legalConsent = {
    has: (c) => state[c] === true,
    set: (cats) => { Object.assign(state, cats); document.dispatchEvent(new CustomEvent('legal:consent', { detail: { categories: { ...state } } })); return state; },
    get: () => state,
  };
})();
</script>`;

export async function axe(page, include) {
  await page.addScriptTag({ path: AXE_PATH });
  return page.evaluate(async (sel) => {
    const r = await window.axe.run(sel ? { include: [sel] } : document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.map((n) => n.target.join(' ') + ' — ' + n.failureSummary) }));
  }, include);
}
