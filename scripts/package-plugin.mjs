import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = join(__dirname, '..');
const RELEASE_ROOT = join(ROOT, 'release');
const RELEASE_DIR = join(RELEASE_ROOT, 'antigravity-pulse');

async function packagePlugin() {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  const version = pkg.version || '0.1.0';
  const zipName = `antigravity-pulse-v${version}.zip`;
  const zipPath = join(RELEASE_ROOT, zipName);

  await rm(RELEASE_DIR, { recursive: true, force: true });
  await rm(zipPath, { force: true });
  await mkdir(RELEASE_DIR, { recursive: true });

  const filesToCopy = [
    'plugin.json',
    'mcp_config.json',
    'hooks.json',
    'README.md',
    'LICENSE',
    'NOTICE',
    'CHANGELOG.md',
  ];

  for (const file of filesToCopy) {
    await cp(join(ROOT, file), join(RELEASE_DIR, file));
  }

  await cp(join(ROOT, 'assets'), join(RELEASE_DIR, 'assets'), { recursive: true });
  await cp(join(ROOT, 'dist'), join(RELEASE_DIR, 'dist'), { recursive: true });

  if (process.platform === 'win32') {
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path '${RELEASE_DIR}' -DestinationPath '${zipPath}' -Force`,
      ],
      { stdio: 'inherit' },
    );
  } else {
    execFileSync('zip', ['-r', '-q', zipPath, 'antigravity-pulse'], {
      cwd: RELEASE_ROOT,
      stdio: 'inherit',
    });
  }

  const zipBytes = await readFile(zipPath);
  const sha256 = createHash('sha256').update(zipBytes).digest('hex');
  await writeFile(`${zipPath}.sha256`, `${sha256}  ${zipName}\n`, 'utf8');

  console.log(`Packaged plugin directory: ${RELEASE_DIR}`);
  console.log(`Packaged distributable archive: ${zipPath} (${zipBytes.length} bytes)`);
  console.log(`SHA-256: ${sha256}`);
}

packagePlugin().catch((err) => {
  console.error(err);
  process.exit(1);
});
