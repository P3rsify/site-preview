// Turns and reshapes the building as the page scrolls. Elements marked data-view name what it should show;
// the views themselves are at the end of model.js.
(() => {
  const root = document.documentElement;
  const stage = document.querySelector('.stage');
  if (!stage || !root.classList.contains('live')) return;

  const canvas = stage.querySelector('canvas');
  const scene = stage.closest('.scene');
  const keys = [...document.querySelectorAll('[data-view]')];
  // Phones, tablets and reduced motion get a still picture in each section instead
  const stills = matchMedia('(prefers-reduced-motion: reduce), (max-width: 1023.98px)');
  const giveUp = () => root.classList.remove('live');

  let draw, stops, quality, frame, last, place;
  let slow = 0;
  let drawn = 0;
  let now = null;

  // A view as a flat list of numbers, so two can be blended
  const names = ['turn', 'tilt', 'zoom', 'flood', 'apart', 'stack', 'built', 'inside'];
  const flat = (view) => [...names.map((name) => view[name]), ...view.grow];
  const full = (list) => ({ ...Object.fromEntries(names.map((name, i) => [name, list[i]])), grow: list.slice(8) });

  function measure() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const scale = Math.min(devicePixelRatio, 2) * quality;
    const [width, height] = [Math.round(box.width * scale), Math.round(box.height * scale)];
    // Setting the size clears the canvas, so only do it when the size has changed
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    // The stage fills the screen and the model stands right of the words
    const half = box.height / 2;
    place = {
      ratio: box.width / box.height,
      half,
      x: (0.23 * box.width) / half,
      y: -0.09,
      size: Math.min(0.86, (0.5 * box.width) / box.height),
    };

    stops = keys.map((key) => {
      const rect = key.getBoundingClientRect();
      return { at: rect.top + scrollY + rect.height / 2 - innerHeight * 0.5, view: flat(MODEL_VIEWS[key.dataset.view]), name: key.dataset.view };
    });
    stops[0].at = 0;
    // The last view has to arrive while the model is still pinned
    stops.at(-1).at = Math.min(stops.at(-1).at, scene.offsetTop + scene.offsetHeight - innerHeight);
  }

  // Hold each view while its words are being read, and move in between
  function wanted() {
    let i = 0;
    while (i < stops.length - 2 && scrollY > stops[i + 1].at) i++;
    const [from, to] = [stops[i], stops[i + 1]];
    const along = Math.min(Math.max((scrollY - from.at) / (to.at - from.at), 0), 1);
    const t = Math.min(Math.max((along - 0.2) / 0.6, 0), 1);
    const eased = t * t * (3 - 2 * t);
    scene.dataset.now = (eased < 0.5 ? from : to).name;
    return from.view.map((value, n) => value + (to.view[n] - value) * eased);
  }

  function tick(time) {
    frame = null;
    if (!root.classList.contains('live') || !place) return;
    const goal = wanted();
    const step = last ? time - last : 16;
    last = time;
    const follow = now ? 1 - Math.exp(-Math.min(step, 60) / 110) : 1;
    now = goal.map((value, n) => (now ? now[n] + (value - now[n]) * follow : value));
    const settled = goal.every((value, n) => Math.abs(value - now[n]) < (n < 2 ? 0.02 : 0.004));
    if (settled) now = goal;

    // Drop the resolution if this device cannot keep up
    slow = step > 26 && step < 400 ? slow + 1 : Math.max(slow - 1, 0);
    if (slow > 14 && quality > 0.6) { quality *= 0.7; slow = 0; measure(); }

    const view = full(now);
    const shading = draw({ ...view, x: place.x, y: place.y, size: place.size * view.zoom });
    if (++drawn === 4) stage.classList.add('is-drawn'); // its first shading takes four frames
    if (settled) last = null;
    if (!settled || shading) request();
  }
  const request = () => { frame ??= requestAnimationFrame(tick); };
  const onScroll = () => {
    const box = stage.getBoundingClientRect();
    if (box.bottom > 0 && box.top < innerHeight && box.width) request();
  };

  async function start() {
    quality = 1;
    draw = await createModel(canvas);
    if (!draw) return giveUp();
    canvas.addEventListener('webglcontextlost', giveUp);
    stills.addEventListener('change', (event) => { if (event.matches) giveUp(); });
    addEventListener('scroll', onScroll, { passive: true });
    new ResizeObserver(() => { measure(); onScroll(); }).observe(document.body);
    addEventListener('resize', () => { measure(); onScroll(); });
    measure();
    request();
  }

  // Let the words appear first
  requestAnimationFrame(() => setTimeout(start));
})();
