#!/usr/bin/env node
// Builds Crate-Digger's user manual: every feature in docs/features.md, grouped as the app is,
// each with a video of the story that plays it. The videos are filmed by zen's story recorder
// (zen's src/harness/stories/record.mjs, the one the story-video action uses), against the
// Storybook dev server, which this starts when it isn't already running.
//
//   npm run manual                  everything, into manual/
//   npm run manual -- --only Trim   one area again (its videos; the page is rebuilt whole)
//
// Options: --url (http://127.0.0.1:6006), --out (manual), --zen DIR (where zen's source is:
// $ZEN_SOURCE, else node_modules/@satoramoto/zen), --pace MS (1100: the pause before each click), --glide MS
// (650: the pointer's travel), --hold MS (2800),
// --mode dark|light (dark: how Crate-Digger looks).
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { withCursor } from './manual-cursor.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { values } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://127.0.0.1:6006' },
    out: { type: 'string', default: 'manual' },
    zen: { type: 'string', default: process.env.ZEN_SOURCE || path.join(ROOT, 'node_modules/@satoramoto/zen') },
    only: { type: 'string', default: '' },
    pace: { type: 'string', default: '1100' },
    glide: { type: 'string', default: '650' },
    hold: { type: 'string', default: '2800' },
    mode: { type: 'string', default: 'dark' },
  },
});
const out = path.resolve(ROOT, values.out);
const videos = path.join(out, 'videos');
const say = (s) => console.log(s);

// ---- The features, from docs/features.md ----
const doc = fs.readFileSync(path.join(ROOT, 'docs/features.md'), 'utf8');
const areas = [];
for (const block of doc.split(/^## /m).slice(1)) {
  const [head, ...rows] = block.split('\n');
  const m = head.match(/^(.*?) \(`(.*?)`\)/);
  if (!m) continue;
  const area = { heading: m[1], title: m[2], stories: new Map() };
  for (const row of rows) {
    const cells = row.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length !== 2 || cells[0] === 'Feature' || /^-+$/.test(cells[0])) continue;
    const [feature, story] = cells;
    if (!area.stories.has(story)) area.stories.set(story, []);
    area.stories.get(story).push(feature);
  }
  areas.push(area);
}

// ---- The recorder, from zen ----
const recorderFile = path.join(values.zen, 'src/harness/stories/record.mjs');
if (!fs.existsSync(recorderFile)) {
  console.error(`zen's story recorder isn't at ${recorderFile}.\nIt arrives with satoramoto/zen#271; until crate-digger's zen pin has it, point at a zen checkout that does:\n  ZEN_SOURCE=~/Code/zen npm run manual`);
  process.exit(2);
}
const { recordStories, loadChromium, fileName } = await import(pathToFileURL(recorderFile).href);
const chromium = await loadChromium([ROOT, values.zen]);
if (!chromium) {
  console.error('Playwright is needed to film the stories: npm install --save-dev playwright && npx playwright install chromium');
  process.exit(2);
}

// ---- Storybook ----
async function index() {
  try {
    const res = await fetch(`${values.url}/index.json`);
    if (res.ok) return Object.values((await res.json()).entries).filter((e) => e.type === 'story');
  } catch {}
  return null;
}
let entries = await index();
let child = null;
if (!entries) {
  say(`Starting Storybook at ${values.url}…`);
  const port = new URL(values.url).port || '6006';
  child = spawn('npx', ['storybook', 'dev', '--ci', '--no-open', '--disable-telemetry', '--host', '127.0.0.1', '--port', port], { cwd: ROOT, detached: true, stdio: 'ignore' });
  for (let i = 0; i < 150 && !entries; i++) { await new Promise((r) => setTimeout(r, 2000)); entries = await index(); }
  if (!entries) throw new Error(`Storybook didn't answer at ${values.url}`);
}

try {
  // Each area's stories, matched to the doc by title and name.
  const wanted = [];
  for (const area of areas) {
    if (values.only && !area.title.endsWith(`/${values.only}`) && area.heading !== values.only) continue;
    for (const name of area.stories.keys()) {
      const e = entries.find((x) => x.title === area.title && x.name === name);
      if (e) wanted.push(e);
    }
  }
  // A story that only shows a state, with no play, is a screenshot; the rest are filmed.
  const played = wanted.filter(hasPlay), stills = wanted.filter((e) => !hasPlay(e));
  fs.mkdirSync(videos, { recursive: true });
  const results = fs.existsSync(path.join(out, 'stories.json')) ? JSON.parse(fs.readFileSync(path.join(out, 'stories.json'), 'utf8')) : {};
  say(`Screenshots of ${stills.length} stories…`);
  const browser = await chromium.launch({ headless: true });
  try {
    for (const e of stills) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
      const pg = await context.newPage();
      await pg.goto(`${values.url}/iframe.html?id=${encodeURIComponent(e.id)}&viewMode=story&globals=mode:${values.mode}`, { waitUntil: 'networkidle' });
      await pg.waitForTimeout(1500);
      const file = `videos/${fileName(e.id)}.png`;
      await pg.screenshot({ path: path.join(out, file) });
      await context.close();
      for (const old of ['mp4', 'jpg']) fs.rmSync(path.join(videos, `${fileName(e.id)}.${old}`), { force: true });
      results[e.id] = { ok: true, problems: [], image: file };
      say(`  ▣ ${e.title} / ${e.name}`);
    }
  } finally { await browser.close(); }

  say(`Filming ${played.length} stories…`);
  const raw = path.join(out, '.raw');
  const recorded = await recordStories({
    chromium: withCursor(chromium, { glide: Number(values.glide) }), base: values.url, stories: played, out: raw, warm: true,
    viewport: { width: 1280, height: 800 }, pace: Number(values.pace), hold: Number(values.hold), globals: { mode: values.mode },
    log: (r) => say(`  ${r.ok ? '✓' : '✗'} ${r.title} / ${r.name}${r.ok ? '' : `: ${r.problems[0]}`}`),
  });

  // Each video as an MP4 from its first frame, and a poster.
  for (const r of recorded) {
    if (!r.video) continue;
    const stem = path.join(videos, fileName(r.id));
    const ss = (r.startMs / 1000).toFixed(2);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', ss, '-i', r.video, '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${stem}.mp4`]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-sseof', '-0.3', '-i', `${stem}.mp4`, '-frames:v', '1', '-q:v', '4', `${stem}.jpg`]);
    fs.rmSync(path.join(videos, `${fileName(r.id)}.png`), { force: true });
    results[r.id] = { ok: r.ok, problems: r.problems, video: `videos/${fileName(r.id)}.mp4`, poster: `videos/${fileName(r.id)}.jpg`, seconds: Math.round((r.ms - r.startMs) / 1000) };
  }
  fs.rmSync(raw, { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'stories.json'), JSON.stringify(results, null, 2) + '\n');
  fs.writeFileSync(path.join(out, 'index.html'), page(results));
  const failed = recorded.filter((r) => !r.ok);
  say(`\nWrote ${path.relative(ROOT, path.join(out, 'index.html'))}: ${Object.values(results).filter((r) => r.video).length} videos and ${Object.values(results).filter((r) => r.image).length} screenshots${failed.length ? `, ${failed.length} whose play failed (filmed anyway)` : ''}.`);
} finally {
  if (child) try { process.kill(-child.pid, 'SIGTERM'); } catch {}
}

// Does the story's export in its file have a play function?
function hasPlay(e) {
  const src = fs.readFileSync(path.join(ROOT, e.importPath), 'utf8');
  const at = src.indexOf(`export const ${e.exportName}`);
  if (at < 0) return true;
  const next = src.indexOf('\nexport const ', at + 1);
  return /\bplay\s*:/.test(src.slice(at, next < 0 ? undefined : next));
}

// ---- The page ----
function page(results) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const logo = fs.readFileSync(path.join(ROOT, 'app/img/logo.svg'), 'utf8');
  const nav = areas.map((a) => `<a href="#${slug(a.heading)}">${esc(a.heading)}</a>`).join('');
  const sections = areas.map((a) => {
    const cards = [], later = [];
    for (const [name, features] of a.stories) {
      const e = entries.find((x) => x.title === a.title && x.name === name);
      const r = e && results[e.id];
      const list = features.length > 1 ? `<ul>${features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : `<p>${esc(features[0])}</p>`;
      if (!r) { later.push(...features); continue; }
      cards.push(`<article class="feature" id="${slug(a.heading)}-${slug(name)}">
  ${r.image ? `<img src="${r.image}" alt="${esc(name)}" loading="lazy">` : `<video src="${r.video}" poster="${r.poster}" controls muted playsinline preload="none"></video>`}
  <div class="text"><h3>${esc(name)}</h3>${list}</div>
</article>`);
    }
    const rest = later.length ? `<div class="later"><h4>Also in ${esc(a.heading.toLowerCase())}</h4><ul>${later.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : '';
    return `<section id="${slug(a.heading)}"><h2>${esc(a.heading)}</h2>${cards.join('\n')}${rest}</section>`;
  }).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Crate-Digger user manual</title>
<style>
  :root { color-scheme: dark; --ground: #0a0a0a; --raised: #151515; --line: #222; --text: #fff; --soft: #a3a3a3; --gold: #e2b13c; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--ground); color: var(--text); font: 15px/1.55 -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif; }
  header { display: flex; align-items: center; gap: 16px; padding: 40px 32px 24px; max-width: 1100px; margin: 0 auto; }
  header svg { width: 72px; height: auto; flex: none; }
  header h1 { margin: 0; font-size: 28px; letter-spacing: -0.01em; }
  header p { margin: 4px 0 0; color: var(--soft); }
  nav { position: sticky; top: 0; z-index: 1; background: color-mix(in srgb, var(--ground) 90%, transparent); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); }
  nav div { max-width: 1100px; margin: 0 auto; padding: 10px 32px; display: flex; flex-wrap: wrap; gap: 4px 18px; }
  nav a { color: var(--soft); text-decoration: none; font-size: 13px; font-weight: 500; }
  nav a:hover { color: var(--gold); }
  main { max-width: 1100px; margin: 0 auto; padding: 8px 32px 80px; }
  section { padding-top: 32px; scroll-margin-top: 48px; }
  h2 { font-size: 20px; margin: 0 0 16px; padding-bottom: 8px; border-bottom: 1px solid var(--line); color: var(--gold); }
  .feature { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 24px; align-items: start; padding: 16px 0; border-bottom: 1px solid var(--line); scroll-margin-top: 48px; }
  .feature video, .feature img { display: block; width: 100%; height: auto; border-radius: 8px; border: 1px solid var(--line); background: var(--raised); aspect-ratio: 16 / 10; }
  h3 { margin: 4px 0 8px; font-size: 16px; }
  .text p, .text ul { margin: 0; color: var(--soft); }
  .text ul { padding-left: 18px; }
  .text li + li { margin-top: 4px; }
  .later { margin-top: 16px; padding: 14px 18px; background: var(--raised); border-radius: 8px; color: var(--soft); }
  .later h4 { margin: 0 0 6px; font-size: 13px; color: var(--text); }
  .later ul { margin: 0; padding-left: 18px; }
  @media (max-width: 760px) { .feature { grid-template-columns: 1fr; } header, main, nav div { padding-left: 18px; padding-right: 18px; } }
</style>
</head>
<body>
<header>${logo}<div><h1>Crate-Digger</h1><p>Dig free archives for samples, grab the part you want, and export it ready for your sampler. Each feature below has a short video of it in use.</p></div></header>
<nav><div>${nav}</div></nav>
<main>
${sections}
</main>
<script>
  // One video at a time; each starts when you press play.
  document.addEventListener('play', (e) => { for (const v of document.querySelectorAll('video')) if (v !== e.target) v.pause(); }, true);
</script>
</body>
</html>
`;
}
