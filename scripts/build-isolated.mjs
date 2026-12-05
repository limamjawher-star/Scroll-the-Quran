import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ISOLATED_NEXT_DIST_DIR, resolveNextDistDir } from '../lib/build/next-dist-dir.mjs';

const root = process.cwd();
const distDir = resolveNextDistDir(process.env.AYATI_NEXT_DIST_DIR || ISOLATED_NEXT_DIST_DIR);

if (distDir === '.next') {
  throw new Error('build-isolated requires a non-default AYATI_NEXT_DIST_DIR such as .next-verify.');
}

const protectedFiles = ['tsconfig.json', 'next-env.d.ts'];
const snapshots = new Map();
for (const relPath of protectedFiles) {
  const fullPath = join(root, relPath);
  if (existsSync(fullPath)) {
    snapshots.set(relPath, readFileSync(fullPath, 'utf8'));
  }
}

function runCommand(command, args, env) {
  const result = spawnSync(command, args, {
    cwd: root,
    env,
    stdio: 'inherit',
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    const error = new Error(`Command failed (${command} ${args.join(' ')}): exit ${result.status ?? 1}`);
    error.exitCode = result.status ?? 1;
    throw error;
  }
}

const env = {
  ...process.env,
  NODE_ENV: 'production',
  AYATI_NEXT_DIST_DIR: distDir,
};

let exitCode = 0;
try {
  runCommand(process.execPath, ['scripts/build-reader-packs.mjs'], env);
  runCommand(process.execPath, ['scripts/build-study-manifest.mjs'], env);
  runCommand(process.execPath, ['scripts/build-reader-chapters.mjs'], env);
  runCommand('npx', ['next', 'build'], env);
  runCommand(process.execPath, ['scripts/build-offline-manifest.mjs'], env);
} catch (error) {
  exitCode = typeof error?.exitCode === 'number' ? error.exitCode : 1;
  if (!(error instanceof Error && 'exitCode' in error)) {
    console.error(error);
  }
} finally {
  for (const [relPath, original] of snapshots.entries()) {
    const fullPath = join(root, relPath);
    if (!existsSync(fullPath) || readFileSync(fullPath, 'utf8') !== original) {
      writeFileSync(fullPath, original, 'utf8');
    }
  }
}

if (exitCode !== 0) {
  process.exit(exitCode);
}
