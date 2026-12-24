// <sa-embed> nel browser: nessuna richiesta esterna prima del clic o del consenso, caricamento, accessibilità.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { setup, pageWith, settle, fakeBanner, axe } from './helpers.mjs';

let env;
before(async () => (env = await setup()));
after(async () => env?.close());

const YT = '<sa-embed id="yt" provider="youtube" video-id="dQw4w9WgXcQ" title="Video di presentazione" poster="/poster.svg"></sa-embed>';
const MAP = '<sa-embed id="map" provider="maps" q="Piazza del Duomo, Milano" title="Dove siamo"></sa-embed>';
const VIMEO = '<sa-embed id="vi" provider="vimeo" video-id="76979871" title="Intervista"></sa-embed>';
const fmt = (v) => JSON.stringify(v, null, 2);

for (const build of ['min', 'esm']) {
  test(`${build}: nessuna richiesta esterna prima del clic, poi carica solo l'embed cliccato`, async () => {
    const { page, context, external, errors } = await pageWith(env, { body: YT + MAP + VIMEO, build });
    await settle(page);
    assert.deepEqual(external, [], 'nessuna richiesta esterna prima del clic');
    assert.equal(await page.locator('iframe').count(), 0);
    assert.equal(await page.locator('#yt img.sa-embed__poster').count(), 1, 'poster locale');
    assert.equal(await page.locator('#yt .sa-embed__always').count(), 0, 'senza banner niente «Accetta sempre»');

    await page.click('#yt button.sa-embed__load');
    await settle(page);
    const src = await page.getAttribute('#yt iframe', 'src');
    assert.match(src, /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?rel=0&autoplay=1$/);
    assert.equal(await page.getAttribute('#yt iframe', 'title'), 'Video di presentazione');
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'IFRAME', 'il focus passa all\'iframe');
    assert.deepEqual([...new Set(external.map((u) => new URL(u).hostname))], ['www.youtube-nocookie.com'], 'solo YouTube');
    assert.equal(await page.locator('#map iframe, #vi iframe').count(), 0, 'gli altri restano segnaposto');

    await page.click('#map button.sa-embed__load');
    await settle(page);
    assert.match(await page.getAttribute('#map iframe', 'src'), /^https:\/\/www\.google\.com\/maps\?q=.*&output=embed$/);
    assert.deepEqual(errors, []);
    await context.close();
  });
}

test('carica subito se legalConsent.has(categoria) è true', async () => {
  const { page, context, external } = await pageWith(env, { before: fakeBanner({ marketing: true }), body: YT + '<sa-embed id="an" provider="vimeo" video-id="1" category="analytics"></sa-embed>' });
  await settle(page);
  assert.match(await page.getAttribute('#yt iframe', 'src'), /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?rel=0$/, 'senza autoplay se non c\'è stato un clic');
  assert.equal(await page.locator('#an iframe').count(), 0, 'categoria diversa: resta segnaposto');
  assert.deepEqual([...new Set(external.map((u) => new URL(u).hostname))], ['www.youtube-nocookie.com']);
  await context.close();
});

test('«Accetta sempre» chiama legalConsent.set e attiva tutti gli embed della categoria; la revoca li toglie', async () => {
  const { page, context, external } = await pageWith(env, { before: fakeBanner({}), body: YT + VIMEO });
  await settle(page);
  assert.deepEqual(external, []);
  assert.deepEqual(await page.locator('.sa-embed__ph').evaluateAll((l) => l.map((e) => e.getAttribute('data-legal-placeholder'))), ['youtube', 'vimeo']);
  assert.equal((await page.textContent('#yt .sa-embed__always')).trim(), 'Accetta sempre per marketing');
  await page.click('#yt .sa-embed__always');
  await settle(page);
  assert.equal(await page.evaluate(() => window.legalConsent.has('marketing')), true);
  assert.equal(await page.locator('#yt iframe').count(), 1);
  assert.equal(await page.locator('#vi iframe').count(), 1);
  await page.evaluate(() => window.legalConsent.set({ marketing: false }));
  await settle(page, 100);
  assert.equal(await page.locator('iframe').count(), 0, 'revoca: tornano i segnaposto');
  await context.close();
});

test('più categorie: servono tutte; con una categoria sconosciuta «Accetta sempre» non c\'è', async () => {
  const body = '<sa-embed id="due" provider="vimeo" video-id="76979871" category="analytics marketing"></sa-embed><sa-embed id="ignota" provider="vimeo" video-id="76979872" category="pubblicita"></sa-embed>';
  const { page, context, external } = await pageWith(env, { before: fakeBanner({ analytics: true }), body });
  await settle(page);
  assert.equal(await page.locator('iframe').count(), 0);
  assert.deepEqual(external, []);
  assert.equal(await page.locator('#ignota .sa-embed__always').count(), 0);
  assert.equal((await page.textContent('#due .sa-embed__always')).trim(), 'Accetta sempre per statistiche + marketing');
  await page.click('#due .sa-embed__always');
  await settle(page);
  assert.equal(await page.locator('#due iframe').count(), 1);
  assert.equal(await page.locator('#ignota iframe').count(), 0);
  await context.close();
});

test('legal:ready dopo il caricamento attiva gli embed (banner caricato dopo)', async () => {
  const { page, context } = await pageWith(env, { body: YT });
  await settle(page, 100);
  assert.equal(await page.locator('iframe').count(), 0);
  await page.evaluate(() => {
    window.legalConsent = { has: (c) => c === 'marketing', set() {} };
    document.dispatchEvent(new CustomEvent('legal:ready', { detail: {} }));
  });
  await settle(page, 100);
  assert.equal(await page.locator('#yt iframe').count(), 1);
  await context.close();
});

test('compatibile con il blocco del banner: data-legal-src + data-legal-activated', async () => {
  const body = '<sa-embed id="g" provider="generic" title="Prenotazioni" data-legal-category="marketing" data-legal-service="booking" data-legal-src="https://booking.example/widget"></sa-embed>';
  const { page, context, external } = await pageWith(env, { body });
  await settle(page);
  assert.deepEqual(external, []);
  // il banner, al consenso, imposta data-legal-activated e src sull'elemento
  await page.evaluate(() => {
    const e = document.getElementById('g');
    e.setAttribute('data-legal-activated', '');
    e.setAttribute('src', e.getAttribute('data-legal-src'));
  });
  await settle(page);
  assert.equal(await page.getAttribute('#g iframe', 'src'), 'https://booking.example/widget');
  assert.equal(await page.getAttribute('#g iframe', 'data-legal-category'), null, 'l\'iframe interno non è bloccato una seconda volta');
  assert.equal(await page.getAttribute('#g iframe', 'data-legal-service'), 'booking');
  await page.evaluate(() => {
    const e = document.getElementById('g');
    e.removeAttribute('data-legal-activated');
    e.removeAttribute('src');
  });
  await settle(page, 100);
  assert.equal(await page.locator('#g iframe').count(), 0, 'revoca dal banner');
  await context.close();
});

test('poster remoto ignorato, configurazione non valida segnalata, testi in inglese', async () => {
  const body = '<sa-embed id="r" provider="youtube" video-id="abcd" poster="https://i.ytimg.com/vi/abcd/hq.jpg"></sa-embed><sa-embed id="bad" provider="youtube"></sa-embed>';
  const { page, context, external } = await pageWith(env, { body, lang: 'en' });
  await settle(page);
  assert.deepEqual(external, [], 'nessuna miniatura remota');
  assert.equal(await page.locator('#r img').count(), 0);
  assert.equal((await page.textContent('#r button')).trim(), 'Load the video');
  assert.equal(await page.locator('#bad button').count(), 0);
  await context.close();
});

test('axe-core: segnaposto (con e senza banner) e iframe caricato, zero violazioni', async () => {
  const { page, context } = await pageWith(env, { before: fakeBanner({}), body: YT + MAP + VIMEO });
  await settle(page);
  let v = await axe(page);
  assert.deepEqual(v, [], fmt(v));
  await page.click('#map button.sa-embed__load');
  await settle(page);
  v = await axe(page);
  assert.deepEqual(v, [], fmt(v));
  await context.close();
});

test('tastiera: Tab raggiunge il pulsante, Invio carica', async () => {
  const { page, context } = await pageWith(env, { body: VIMEO });
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.className), 'sa-embed__load');
  await page.keyboard.press('Enter');
  await settle(page);
  assert.match(await page.getAttribute('#vi iframe', 'src'), /player\.vimeo\.com\/video\/76979871\?dnt=1&autoplay=1/);
  await context.close();
});
