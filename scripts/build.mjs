// Build: dist/embed.esm.js (ESM, registra l'elemento), dist/embed.min.js (IIFE per <script>), dist/url.js (solo funzioni
// pure), dist/embed.css, dist/types.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const banner = `/*! @sitoanorma/embed ${pkg.version} | PolyForm Shield 1.0.0 https://polyformproject.org/licenses/shield/1.0.0 | https://github.com/sitoanorma/embed */`;
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist');

const css = await build({ entryPoints: ['src/styles.css'], bundle: true, minify: true, write: false, logLevel: 'warning' });
const cssText = css.outputFiles[0].text.trim();
const cssPlugin = { name: 'css-min', setup(b) { b.onLoad({ filter: /styles\.css$/ }, () => ({ contents: cssText, loader: 'text' })); } };
const common = { bundle: true, target: ['es2020', 'chrome90', 'firefox98', 'safari15.4'], legalComments: 'none', banner: { js: banner }, logLevel: 'warning', plugins: [cssPlugin] };

await build({ ...common, entryPoints: ['src/iife.ts'], format: 'iife', minify: true, outfile: 'dist/embed.min.js' });
await build({ ...common, entryPoints: ['src/index.ts'], format: 'esm', outfile: 'dist/embed.esm.js' });
await build({ ...common, entryPoints: ['src/url.ts'], format: 'esm', outfile: 'dist/url.js' });
await build({ ...common, entryPoints: ['src/element-entry.ts'], format: 'esm', outfile: 'dist/element.js' });
await build({ entryPoints: ['src/styles.css'], minify: true, outfile: 'dist/embed.css', banner: { css: banner }, logLevel: 'warning' });

const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.json', '--noEmit', 'false', '--emitDeclarationOnly', '--declaration', '--rewriteRelativeImportExtensions', '--outDir', 'dist/types', '--rootDir', 'src'], { stdio: 'inherit' });

rmSync('dist/types/iife.d.ts', { force: true });
writeFileSync('dist/types/css.d.ts', ['// Import a solo effetto: nessun valore esportato.', 'export {};', ''].join('\n'));
writeFileSync('dist/types/script.d.ts', ['// Build per <script>: registra <sa-embed> e window.SitoANormaEmbed.', 'export {};', ''].join('\n'));
writeFileSync(
  'dist/types/react.d.ts',
  [
    "// Tipi per React 19, che usa React.JSX: import type {} from '@sitoanorma/embed/react';",
    "import type { SaEmbedAttributes } from './jsx.js';",
    "declare module 'react' {",
    '  namespace JSX {',
    '    interface IntrinsicElements {',
    "      'sa-embed': SaEmbedAttributes;",
    '    }',
    '  }',
    '}',
    'export {};',
    '',
  ].join('\n'),
);
