// A mouse for the manual's videos. A story's play clicks and types with synthetic events, so
// nothing on screen shows where it's working. This draws a pointer that glides to each element a
// `userEvent` call is about to touch, settles on it, and presses: the recorder (zen's
// record.mjs) then waits its pace, marks the click with a ring and lets the call land.
//
// With `zoom` (a scale, 0 for none) the camera eases in on each target as the pointer travels,
// about the target itself so it holds still on screen, stays in while the next steps are close
// by, and eases back out when the play goes quiet, so the result shows whole.
//
// `withCursor(chromium, { glide, zoom })` gives back a `chromium` whose every browser context runs the
// pointer's script, so it slots into zen's recordStories unchanged.

/** Runs in each page, before Storybook. */
function cursor({ glide, zoom }) {
  const SVG = '<span style="position:absolute;left:-22px;top:-22px;width:48px;height:48px;border-radius:50%;background:radial-gradient(#f0c45566,#f0c45500 70%)"></span>'
    + '<svg style="position:relative;display:block" width="40" height="46" viewBox="0 0 26 30" xmlns="http://www.w3.org/2000/svg"><path d="M2 2 L2 23 L7.5 18 L11.5 27.5 L15.5 25.8 L11.6 16.6 L19 16.6 Z" fill="#fff" stroke="#000" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  let el = null;
  let at = { x: innerWidth * 0.62, y: innerHeight * 0.72 };
  const ensure = () => {
    if (el?.isConnected) return el;
    el = document.createElement('div');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('data-story-video', '');
    el.innerHTML = SVG;
    el.style.cssText = `position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;filter:drop-shadow(0 2px 3px #0008);transform:translate(${at.x}px,${at.y}px);transition:transform ${glide}ms cubic-bezier(.45,.05,.25,1);will-change:transform`;
    document.documentElement.appendChild(el);
    return el;
  };
  const press = () => {
    const c = ensure().lastChild;
    c.style.transition = 'transform 120ms';
    c.style.transform = 'scale(.82)';
    setTimeout(() => { c.style.transform = ''; }, 160);
  };
  addEventListener('pointerdown', press, true);
  // Where on an element the pointer aims: the middle of a small one, the left of a wide field.
  const aim = (target) => {
    const r = target.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    if (!(r.bottom > 0 && r.top < innerHeight)) target.scrollIntoView({ block: 'center' });
    const s = target.getBoundingClientRect();
    const x = s.width > 220 ? s.left + Math.min(60, s.width / 4) : s.left + s.width / 2;
    return { x, y: s.top + s.height / 2 };
  };
  // The camera: the page's body scaled about a point, which stays where it is on screen.
  let cam = null, idle = 0;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const lens = (scale, origin, ms) => {
    const b = document.body;
    // What shows around the page while it's scaled: its own ground, not the browser's.
    const ground = getComputedStyle(document.querySelector('.lib-root, #storybook-root > *') ?? b).backgroundColor;
    document.documentElement.style.background = ground && ground !== 'rgba(0, 0, 0, 0)' ? ground : '#0a0a0a';
    b.style.transition = `transform ${ms}ms cubic-bezier(.45,.05,.25,1)`;
    if (origin) b.style.transformOrigin = `${origin.x}px ${origin.y}px`;
    b.style.transform = scale === 1 ? '' : `scale(${scale})`;
  };
  const zoomOut = async () => {
    if (!cam) return;
    cam = null;
    lens(1, null, 700);
    await wait(720);
  };
  const moveTo = async (target) => {
    clearTimeout(idle);
    if (!(target instanceof Element)) return;
    // Still zoomed, and the next target is on screen near where the camera points: stay in.
    if (cam) {
      const p = aim(target);
      const near = p && Math.hypot(p.x - cam.x, p.y - cam.y) < 260 && p.x > 30 && p.x < innerWidth - 30 && p.y > 30 && p.y < innerHeight - 30;
      if (!near) await zoomOut();
    }
    const p = aim(target);
    if (!p) return;
    const node = ensure();
    const far = Math.hypot(p.x - at.x, p.y - at.y) > 4;
    if (zoom && !cam) {
      // The body's own coordinates of the point, so zooming about it keeps it put.
      const b = document.body.getBoundingClientRect();
      cam = { x: p.x, y: p.y };
      lens(zoom, { x: p.x - b.left, y: p.y - b.top }, glide);
    }
    at = p;
    requestAnimationFrame(() => { node.style.transform = `translate(${p.x - 2}px,${p.y - 2}px)`; });
    if (far || cam) await wait(glide + 80);
  };
  const settle = () => { clearTimeout(idle); idle = setTimeout(zoomOut, 1300); };
  // Outside the recorder's pacing, so the pointer travels, then the pace passes, then the call lands.
  const hook = () => {
    const inst = window.__STORYBOOK_ADDON_INTERACTIONS_INSTRUMENTER__;
    if (!inst || inst.__cursor) return;
    inst.__cursor = true;
    const intercept = inst.intercept;
    inst.intercept = function (fn, object, call, options) {
      if (call?.path?.[0] !== 'userEvent') return intercept.call(this, fn, object, call, options);
      const target = (call.args ?? []).find((a) => a instanceof Element);
      return moveTo(target).then(() => intercept.call(this, fn, object, call, options)).finally(settle);
    };
  };
  const timer = setInterval(hook, 25);
  addEventListener('load', () => { hook(); ensure(); });
  setTimeout(() => clearInterval(timer), 60000);
}

export function withCursor(chromium, { glide = 1400, zoom = 1.5 } = {}) {
  return {
    ...chromium,
    async launch(options) {
      const browser = await chromium.launch(options);
      const newContext = browser.newContext.bind(browser);
      browser.newContext = async (o) => {
        const context = await newContext(o);
        await context.addInitScript(cursor, { glide, zoom });
        return context;
      };
      return browser;
    },
  };
}
