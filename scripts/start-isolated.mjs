import { spawn } from 'node:child_process';
import { ISOLATED_NEXT_DIST_DIR, resolveNextDistDir } from '../lib/build/next-dist-dir.mjs';

const distDir = resolveNextDistDir(process.env.AYATI_NEXT_DIST_DIR || ISOLATED_NEXT_DIST_DIR);
const extraArgs = process.argv.slice(2);

const child = spawn('npx', ['next', 'start', ...extraArgs], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    NODE_ENV: 'production',
    AYATI_NEXT_DIST_DIR: distDir,
  },
  stdio: 'inherit',
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    if (!child.killed) {
      child.kill(sig);
    }
  });
}

child.on('error', (error) => {
  console.error(error);
  process.exit(1);
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
