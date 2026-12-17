import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const testDir = join(process.cwd(), 'dist-tests', 'tests');
const files = readdirSync(testDir)
  .filter((name) => name.endsWith('.test.js'))
  .sort()
  .map((name) => join(testDir, name));

if (files.length === 0) {
  console.error(`No compiled test files found in ${testDir}`);
  process.exit(1);
}

execFileSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
