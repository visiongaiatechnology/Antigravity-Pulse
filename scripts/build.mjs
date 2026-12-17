import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');
const DIST = join(ROOT, 'dist');

async function build() {
  await mkdir(DIST, { recursive: true });

  // 1. Bundle UI TypeScript into a single browser-ready script
  const uiResult = await esbuild.build({
    entryPoints: [join(ROOT, 'src', 'ui', 'app.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    minify: true,
  });

  const bundledJs = uiResult.outputFiles[0]?.text ?? '';
  const safeJs = bundledJs.replace(/<\/script>/gi, '<\\/script>');
  const css = await readFile(join(ROOT, 'src', 'ui', 'styles.css'), 'utf8');
  const htmlTemplate = await readFile(join(ROOT, 'src', 'ui', 'index.html'), 'utf8');

  const singleFileHtml = htmlTemplate
    .replace('/* __INLINE_CSS__ */', () => css)
    .replace('/* __INLINE_JS__ */', () => safeJs);

  await writeFile(join(DIST, 'ui.html'), singleFileHtml, 'utf8');

  // 2. Bundle MCP server into a self-contained Node ESM file
  await esbuild.build({
    entryPoints: [join(ROOT, 'src', 'server', 'index.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: ['node20'],
    outfile: join(DIST, 'server.mjs'),
    banner: {
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
  });

  // 3. Bundle lightweight lifecycle hook for active conversation tracking
  await esbuild.build({
    entryPoints: [join(ROOT, 'src', 'server', 'hook.ts')],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: ['node20'],
    outfile: join(DIST, 'hook.mjs'),
  });

  console.log('Build complete: dist/ui.html, dist/server.mjs, and dist/hook.mjs');
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
