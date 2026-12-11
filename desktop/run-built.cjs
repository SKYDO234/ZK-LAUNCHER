const { spawn } = require('node:child_process');

const electronBinary = require('electron');
const child = spawn(electronBinary, ['.'], {
  stdio: 'inherit',
  env: { ...process.env, ZK_USE_DIST: '1' },
  windowsHide: false,
});

child.once('error', (error) => {
  console.error(`Could not start Electron: ${error.message}`);
  process.exitCode = 1;
});
child.once('close', (code, signal) => {
  if (signal) {
    console.error(`Electron exited after ${signal}.`);
    process.exitCode = 1;
    return;
  }
  process.exitCode = code ?? 1;
});

for (const signal of ['SIGINT', 'SIGTERM', 'SIGUSR2']) {
  process.on(signal, () => child.kill(signal));
}
