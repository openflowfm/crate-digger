#!/usr/bin/env node
// Builds Crate-Digger's user manual: every feature in docs/features.md, grouped as the app is,
// each with a video of the story that plays it. The videos are filmed by zen's story recorder
// (zen's src/harness/stories/record.mjs, the one the story-video action uses), against the
// Storybook dev server, which this starts when it isn't already running.
//
//   npm run manual                  everything, into manual/
//   npm run manual -- --only Trim   one area again (its videos; the pages are rebuilt whole)
//   npm run manual -- --only none   nothing filmed: the pages and trailer from what's there
//
// It writes three things into manual/: index.html, the whole manual; quickstart.html, the
// stories tagged `guide` as numbered steps; and trailer.mp4, the stories tagged `trailer` cut
// together with captions and title cards.
//
// Options: --url (http://127.0.0.1:6006), --out (manual), --zen DIR (where zen's source is:
// $ZEN_SOURCE, else node_modules/@satoramoto/zen), --pace MS (900: the pause on a target before it clicks), --glide MS
// (1400: the pointer's travel), --zoom X (1.5: how far the
// camera eases in on each target; 0 for none), --hold MS (2800),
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
    pace: { type: 'string', default: '900' },
    glide: { type: 'string', default: '1400' },
    zoom: { type: 'string', default: '1.5' },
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
  const hasPlay = (e) => (e.tags ?? []).includes('play-fn');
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
    chromium: withCursor(chromium, { glide: Number(values.glide), zoom: Number(values.zoom) }), base: values.url, stories: played, out: raw, warm: true,
    viewport: { width: 1280, height: 800 }, pace: Number(values.pace), hold: Number(values.hold), globals: { mode: values.mode },
    log: (r) => say(`  ${r.ok ? '✓' : '✗'} ${r.title} / ${r.name}${r.ok ? '' : `: ${r.problems[0]}`}`),
  });

  // Each video as an MP4 from its first frame, and a poster.
  for (const r of recorded) {
    if (!r.video) continue;
    const stem = path.join(videos, fileName(r.id));
    // From the first frame the app has painted: the frames before it are the blank page.
    const ss = (r.startMs / 1000 + blankLead(r.video, r.startMs / 1000)).toFixed(2);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', ss, '-i', r.video, '-c:v', 'libx264', '-crf', '26', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', `${stem}.mp4`]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-sseof', '-0.3', '-i', `${stem}.mp4`, '-frames:v', '1', '-q:v', '4', `${stem}.jpg`]);
    fs.rmSync(path.join(videos, `${fileName(r.id)}.png`), { force: true });
    results[r.id] = { ok: r.ok, problems: r.problems, video: `videos/${fileName(r.id)}.mp4`, poster: `videos/${fileName(r.id)}.jpg`, seconds: Math.round((r.ms - r.startMs) / 1000) };
  }
  fs.rmSync(raw, { recursive: true, force: true });
  fs.writeFileSync(path.join(out, 'stories.json'), JSON.stringify(results, null, 2) + '\n');
  const trailerMade = await trailer(results);
  fs.writeFileSync(path.join(out, 'index.html'), page(results, 'manual', trailerMade));
  fs.writeFileSync(path.join(out, 'quickstart.html'), page(results, 'guide', trailerMade));
  const failed = recorded.filter((r) => !r.ok);
  say(`\nWrote ${path.relative(ROOT, out)}/: ${Object.values(results).filter((r) => r.video).length} videos and ${Object.values(results).filter((r) => r.image).length} screenshots${failed.length ? `, ${failed.length} whose play failed (filmed anyway)` : ''}; index.html, quickstart.html${trailerMade ? ', trailer.mp4' : ''}.`);
} finally {
  if (child) try { process.kill(-child.pid, 'SIGTERM'); } catch {}
}

// How long a video stays blank (nearly all white) from `from` seconds in, at 30 frames a second.
function blankLead(file, from = 0) {
  const W = 32, H = 20, n = W * H;
  const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-ss', String(from), '-i', file, '-t', '2', '-vf', `scale=${W}:${H},fps=30`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { maxBuffer: 1 << 24 });
  for (let i = 0; i * n < raw.length; i++) {
    let sum = 0;
    for (let j = i * n; j < (i + 1) * n; j++) sum += raw[j];
    if (sum / n < 230) return i / 30;
  }
  return 0;
}

// Every documented story with a story in Storybook, in the manual's order, with its area and
// what it shows.
function ordered() {
  const list = [];
  for (const area of areas) for (const [name, features] of area.stories) {
    const e = entries.find((x) => x.title === area.title && x.name === name);
    if (e) list.push({ e, area, name, features, tags: e.tags ?? [] });
  }
  return list;
}
// A story's line for a caption or a step: its first feature, up to the first colon or semicolon.
function headline(features) { return features[0].split(/[:;]/)[0].trim(); }

// ---- The trailer ----
async function trailer(results) {
  const clips = ordered().filter((s) => s.tags.includes('trailer') && results[s.e.id]?.video);
  if (!clips.length) return false;
  say(`Cutting the trailer from ${clips.length} stories…`);
  const work = path.join(out, '.trailer');
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  const logo = fs.readFileSync(path.join(ROOT, 'app/img/logo.svg'), 'utf8');
  const font = "-apple-system, BlinkMacSystemFont, 'Inter', system-ui, sans-serif";
  const card = (big, small) => `<body style="margin:0;width:1280px;height:800px;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,#1c1708,#0a0a0a 70%);font-family:${font};color:#fff"><div style="text-align:center"><div style="width:220px;margin:0 auto 28px">${logo.replace('<svg', '<svg style="width:100%;height:auto"')}</div><div style="font-size:64px;font-weight:700;letter-spacing:-0.02em">${big}</div><div style="margin-top:14px;font-size:26px;color:#e2b13c">${small}</div></div></body>`;
  const caption = (n, text) => `<body style="margin:0;width:1280px;height:800px;background:transparent;font-family:${font}"><div style="position:absolute;left:40px;bottom:40px;display:flex;align-items:center;gap:14px;padding:14px 22px 14px 14px;border-radius:14px;background:#0a0a0ae6;box-shadow:0 8px 30px #000a;border:1px solid #e2b13c55"><span style="display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#e2b13c;color:#0a0a0a;font-weight:800;font-size:19px">${n}</span><span style="font-size:28px;font-weight:650;color:#fff">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span></div></body>`;
  const browser = await chromium.launch({ headless: true });
  try {
    const shoot = async (html, file, transparent = false) => {
      const pg = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      await pg.setContent(html);
      await pg.screenshot({ path: path.join(work, file), omitBackground: transparent });
      await pg.close();
    };
    await shoot(card('Crate-Digger', 'Free samples from the world’s open archives'), 'open.png');
    await shoot(card('Dig. Trim. Separate. Export.', 'Crate-Digger'), 'close.png');
    for (const [i, c] of clips.entries()) await shoot(caption(i + 1, headline(c.features)), `cap${i}.png`, true);
  } finally { await browser.close(); }

  const enc = ['-c:v', 'libx264', '-crf', '22', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-r', '30', '-an'];
  const fade = (d) => `fade=t=in:st=0:d=0.4,fade=t=out:st=${(d - 0.45).toFixed(2)}:d=0.45`;
  const parts = [];
  const still = (png, d, name) => {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-t', String(d), '-i', path.join(work, png), '-vf', `scale=1280:800,format=yuv420p,${fade(d)}`, ...enc, path.join(work, name)]);
    parts.push(name);
  };
  still('open.png', 3, 'p-open.mp4');
  const LONGEST = 12;
  for (const [i, c] of clips.entries()) {
    const src = path.join(out, results[c.e.id].video);
    const d0 = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], { encoding: 'utf8' }));
    // A long one is sped up to fit, so it keeps its ending.
    const speed = d0 > LONGEST ? d0 / LONGEST : 1, d = d0 / speed;
    const name = `p${i}.mp4`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-i', path.join(work, `cap${i}.png`), '-filter_complex',
      `[0:v]setpts=PTS/${speed.toFixed(4)},scale=1280:800,fps=30[v];[v][1:v]overlay=0:0:enable='between(t,0.3,${(d - 0.3).toFixed(2)})',${fade(d)}`, ...enc, path.join(work, name)]);
    parts.push(name);
  }
  still('close.png', 3, 'p-close.mp4');
  fs.writeFileSync(path.join(work, 'list.txt'), parts.map((p) => `file '${p}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(work, 'list.txt'), ...enc, '-movflags', '+faststart', path.join(out, 'trailer.mp4')]);
  fs.copyFileSync(path.join(work, 'open.png'), path.join(out, 'trailer.png'));
  fs.rmSync(work, { recursive: true, force: true });
  return true;
}

// ---- The pages ----
function page(results, kind, withTrailer) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const logo = fs.readFileSync(path.join(ROOT, 'app/img/logo.svg'), 'utf8');
  const media = (r, alt) => (r.image ? `<img src="${r.image}" alt="${esc(alt)}" loading="lazy">` : `<video src="${r.video}" poster="${r.poster}" controls muted playsinline preload="none"></video>`);
  const list = (features) => (features.length > 1 ? `<ul>${features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : `<p>${esc(features[0])}</p>`);
  const film = withTrailer ? `<div class="trailer"><video src="trailer.mp4" poster="trailer.png" controls playsinline preload="none"></video></div>` : '';
  let title, intro, nav, body;
  if (kind === 'guide') {
    const steps = ordered().filter((s) => s.tags.includes('guide') && results[s.e.id]);
    title = 'Getting started with Crate-Digger';
    intro = `From a search to WAVs ready for your sampler, in ${steps.length} steps. Each one has a short video of it in use.`;
    nav = `<a href="index.html">The full manual →</a>`;
    body = `<section>${steps.map((s, i) => `<article class="feature step" id="step-${i + 1}">
  ${media(results[s.e.id], s.name)}
  <div class="text"><div class="num">${i + 1}</div><h3>${esc(headline(s.features))}</h3>${list(s.features)}<p class="where">In ${esc(s.area.heading.toLowerCase())}</p></div>
</article>`).join('\n')}</section>`;
  } else {
    title = 'Crate-Digger user manual';
    intro = 'Dig free archives for samples, grab the part you want, and export it ready for your sampler. Each feature below has a short video or a picture of it in use.';
    nav = `<a class="quick" href="quickstart.html">Quick start</a>` + areas.map((a) => `<a href="#${slug(a.heading)}">${esc(a.heading)}</a>`).join('');
    body = areas.map((a) => {
      const cards = [], later = [];
      for (const [name, features] of a.stories) {
        const e = entries.find((x) => x.title === a.title && x.name === name);
        const r = e && results[e.id];
        if (!r) { later.push(...features); continue; }
        cards.push(`<article class="feature" id="${slug(a.heading)}-${slug(name)}">
  ${media(r, name)}
  <div class="text"><h3>${esc(name)}</h3>${list(features)}</div>
</article>`);
      }
      const rest = later.length ? `<div class="later"><h4>Also in ${esc(a.heading.toLowerCase())}</h4><ul>${later.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : '';
      return `<section id="${slug(a.heading)}"><h2>${esc(a.heading)}</h2>${cards.join('\n')}${rest}</section>`;
    }).join('\n');
  }
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  :root { color-scheme: dark; --ground: #0a0a0a; --raised: #151515; --line: #222; --text: #fff; --soft: #a3a3a3; --gold: #e2b13c; }
  * { box-sizing: border-box; min-width: 0; }
  body { margin: 0; background: var(--ground); color: var(--text); font: 15px/1.55 -apple-system, BlinkMacSystemFont, "Inter", system-ui, sans-serif; }
  header { display: flex; align-items: center; gap: 16px; padding: 40px 32px 24px; max-width: 1100px; margin: 0 auto; }
  header svg { width: 72px; height: auto; flex: none; }
  header h1 { margin: 0; font-size: 28px; letter-spacing: -0.01em; }
  header p { margin: 4px 0 0; color: var(--soft); }
  nav { position: sticky; top: 0; z-index: 1; background: color-mix(in srgb, var(--ground) 90%, transparent); backdrop-filter: blur(8px); border-bottom: 1px solid var(--line); }
  nav div { max-width: 1100px; margin: 0 auto; padding: 10px 32px; display: flex; flex-wrap: wrap; gap: 4px 18px; }
  nav a { color: var(--soft); text-decoration: none; font-size: 13px; font-weight: 500; }
  nav a:hover, nav a.quick { color: var(--gold); }
  main { max-width: 1100px; margin: 0 auto; padding: 8px 32px 80px; }
  .trailer { padding-top: 24px; }
  .trailer video { display: block; width: 100%; border-radius: 10px; border: 1px solid var(--line); background: var(--raised); aspect-ratio: 16 / 10; }
  section { padding-top: 32px; scroll-margin-top: 48px; }
  h2 { font-size: 20px; margin: 0 0 16px; padding-bottom: 8px; border-bottom: 1px solid var(--line); color: var(--gold); }
  .feature { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 24px; align-items: start; padding: 16px 0; border-bottom: 1px solid var(--line); scroll-margin-top: 48px; }
  .feature video, .feature img { display: block; width: 100%; height: auto; border-radius: 8px; border: 1px solid var(--line); background: var(--raised); aspect-ratio: 16 / 10; }
  h3 { margin: 4px 0 8px; font-size: 16px; }
  .step h3 { font-size: 19px; }
  .num { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--gold); color: var(--ground); font-weight: 800; margin-bottom: 10px; }
  .where { margin-top: 10px !important; font-size: 13px; }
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
<header>${logo}<div><h1>${title}</h1><p>${intro}</p></div></header>
<nav><div>${nav}</div></nav>
<main>
${film}
${body}
</main>
<script>
  // One video at a time; each starts when you press play.
  document.addEventListener('play', (e) => { for (const v of document.querySelectorAll('video')) if (v !== e.target) v.pause(); }, true);
</script>
</body>
</html>
`;
}
