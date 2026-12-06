#!/usr/bin/env node
// Capture the acceptance screenshots with a headless Chromium-based browser.
// Usage: node scripts/capture-screenshots.mjs
// Env: PREVIEW_URL (default http://127.0.0.1:4173), BROWSER_BIN, OUT_DIR (default docs/screenshots)
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const baseUrl = (process.env.PREVIEW_URL ?? 'http://localhost:4173').replace(/\/+$/, '');
const outDir = resolve(root, process.env.OUT_DIR ?? 'docs/screenshots');

const CANDIDATES = [
  process.env.BROWSER_BIN,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean);

const browser = CANDIDATES.find((candidate) => existsSync(candidate));
if (!browser) {
  console.error('No Chromium-based browser found. Set BROWSER_BIN to the executable path.');
  process.exit(2);
}

// width/height are tuned per scene so one screenshot always covers that acceptance point.
const SHOTS = [
  { scene: 'default', file: '01-step-output-all-fields.png', width: 1440, height: 1400 },
  { scene: 'error', file: '02-server-field-error.png', width: 1440, height: 1400 },
  { scene: 'skip', file: '03-skip-dialog-validation.png', width: 1280, height: 820 },
  { scene: 'block', file: '04-block-dialog-validation.png', width: 1280, height: 900 },
  { scene: 'blocked', file: '05-blocked-state-resolve.png', width: 1440, height: 1400 },
  { scene: 'preview', file: '06-template-editor-preview.png', width: 1440, height: 1200 },
  { scene: 'relation', file: '07-relation-combobox.png', width: 1440, height: 1600 },
];

mkdirSync(outDir, { recursive: true });

let failed = 0;
for (const shot of SHOTS) {
  const target = resolve(outDir, shot.file);
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${resolve(root, 'node_modules/.cache/capture-profile')}`,
    `--window-size=${shot.width},${shot.height}`,
    '--virtual-time-budget=8000',
    `--screenshot=${target}`,
    `${baseUrl}/?scene=${shot.scene}`,
  ];
  const result = spawnSync(browser, args, { stdio: 'ignore' });
  if (result.status === 0 && existsSync(target)) {
    console.log(`ok   ${shot.file}  scene=${shot.scene}  ${shot.width}x${shot.height}`);
  } else {
    failed += 1;
    console.error(`fail ${shot.file}  scene=${shot.scene}  exit=${result.status}`);
  }
}

if (failed > 0) {
  console.error(`${failed} screenshot(s) failed. Is the preview server running at ${baseUrl}?`);
  process.exit(1);
}
console.log(`all ${SHOTS.length} screenshots written to ${outDir}`);