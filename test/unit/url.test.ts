import { test } from 'node:test';
import assert from 'node:assert/strict';
import { embedUrl, isProvider, SERVICE_IDS } from '../../src/url.ts';

test('youtube: dominio nocookie, rel=0, autoplay e start opzionali', () => {
  assert.equal(embedUrl('youtube', { videoId: 'dQw4w9WgXcQ' }), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0');
  assert.equal(embedUrl('youtube', { videoId: 'dQw4w9WgXcQ', autoplay: true, start: 42.7 }), 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&autoplay=1&start=42');
  assert.equal(embedUrl('youtube', { videoId: 'abcd', start: -3 }), 'https://www.youtube-nocookie.com/embed/abcd?rel=0');
});

test('youtube: id non valido', () => {
  assert.throws(() => embedUrl('youtube', {}), TypeError);
  assert.throws(() => embedUrl('youtube', { videoId: '../x?y' }), TypeError);
  assert.throws(() => embedUrl('youtube', { videoId: 'a b c d' }), TypeError);
});

test('vimeo: dnt=1, id numerico, start come frammento', () => {
  assert.equal(embedUrl('vimeo', { videoId: '76979871' }), 'https://player.vimeo.com/video/76979871?dnt=1');
  assert.equal(embedUrl('vimeo', { videoId: '76979871', autoplay: true, start: 10 }), 'https://player.vimeo.com/video/76979871?dnt=1&autoplay=1#t=10s');
  assert.throws(() => embedUrl('vimeo', { videoId: 'abc' }), TypeError);
});

test('maps: output=embed senza chiave API, q codificato, zoom limitato', () => {
  const u = new URL(embedUrl('maps', { q: 'Piazza del Duomo, Milano' }));
  assert.equal(u.origin + u.pathname, 'https://www.google.com/maps');
  assert.equal(u.searchParams.get('q'), 'Piazza del Duomo, Milano');
  assert.equal(u.searchParams.get('output'), 'embed');
  assert.equal(u.searchParams.has('key'), false);
  assert.equal(new URL(embedUrl('maps', { q: 'Roma', zoom: 40 })).searchParams.get('z'), '21');
  assert.throws(() => embedUrl('maps', { q: '  ' }), TypeError);
});

test('maps: src già pronto solo da Google', () => {
  const src = 'https://www.google.com/maps/embed?pb=!1m18';
  assert.equal(embedUrl('maps', { src }), src);
  assert.equal(embedUrl('maps', { src: 'https://maps.google.co.uk/maps?q=x' }), 'https://maps.google.co.uk/maps?q=x');
  for (const src of ['https://evil.example/maps', 'https://google.evil.com/maps', 'https://www.google.com.evil.it/maps', 'https://evilgoogle.com/maps']) assert.throws(() => embedUrl('maps', { src }), TypeError, src);
});

test('generic: solo http e https', () => {
  assert.equal(embedUrl('generic', { src: 'https://example.org/widget?a=1' }), 'https://example.org/widget?a=1');
  assert.throws(() => embedUrl('generic', { src: 'javascript:alert(1)' }), TypeError);
  assert.throws(() => embedUrl('generic', { src: 'data:text/html,x' }), TypeError);
  assert.throws(() => embedUrl('generic', {}), TypeError);
});

test('fornitore sconosciuto e vocabolario dei servizi', () => {
  assert.throws(() => embedUrl('flash' as never, {}), TypeError);
  assert.equal(isProvider('maps'), true);
  assert.equal(isProvider('Maps'), false);
  assert.deepEqual(SERVICE_IDS, { youtube: 'youtube', vimeo: 'vimeo', maps: 'google-maps', generic: '' });
});

test('build ESM importata in Node senza DOM: nessun errore, defineEmbed non fa niente', async () => {
  const mod = await import('../../dist/embed.esm.js');
  assert.equal(typeof mod.defineEmbed, 'function');
  mod.defineEmbed();
});
