import {execFileSync, spawn} from 'node:child_process';
import {accessSync, constants} from 'node:fs';

const chromeCandidates = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
];

function findChrome() {
  for (const candidate of chromeCandidates) {
    try {
      accessSync(candidate, constants.X_OK);
      return candidate;
    } catch {
      continue;
    }
  }

  try {
    return execFileSync('where', ['chrome'], {encoding: 'utf8'}).split(/\r?\n/)[0].trim();
  } catch {
    return null;
  }
}

const vite = spawn('npx.cmd', ['vite', '--host', '127.0.0.1'], {
  stdio: ['inherit', 'pipe', 'pipe'],
  shell: true,
});

let browserOpened = false;
let outputBuffer = '';

const startChrome = (url) => {
  if (browserOpened) return;

  const chrome = findChrome();
  if (!chrome) {
    console.error('Google Chrome was not found. Open %s manually.', url);
    return;
  }

  browserOpened = true;
  spawn(chrome, [url], {detached: true, stdio: 'ignore'}).unref();
  console.log(`Opened ${url} in Google Chrome.`);
};

vite.stdout.on('data', (chunk) => {
  const output = chunk.toString();
  process.stdout.write(output);
  outputBuffer += output.replace(/\u001b\[[0-?]*[ -\/]*[@-~]/g, '');
  const match = outputBuffer.match(/Local:\s+(https?:\/\/[^\s]+)/);
  if (match) startChrome(match[1].replace(/\/$/, ''));
  outputBuffer = outputBuffer.slice(-1000);
});
vite.stderr.on('data', (chunk) => process.stderr.write(chunk));
vite.once('exit', () => {
  if (!browserOpened) console.error('Vite stopped before a local URL was available.');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    vite.kill(signal);
  });
}