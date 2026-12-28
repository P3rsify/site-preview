// Turns and reshapes the building as the page scrolls. Elements marked data-view name what it should show;
// the views themselves are at the end of model.js.
(() => {
  const root = document.documentElement;
  const stage = document.querySelector('.stage');
  if (!stage || !root.classList.contains('live')) return;

  const canvas = stage.querySelector('canvas');
  const scene = stage.closest('.scene');
  const keys = [...document.querySelectorAll('[data-view]')];
  const blocks = scene.querySelectorAll('.act__text, .intro__text, .service__text');
  // Stills suit reduced motion, and phones held sideways, where the model would be tiny
  const stills = matchMedia('(prefers-reduced-motion: reduce), (max-width: 1023.98px) and (max-height: 500px)');
  const wide = matchMedia('(min-width: 1024px)');
  const giveUp = () => root.classList.remove('live');

  let draw, stops, quality, frame, last, place;
  let slow = 0;
  let drawn = 0;
  let now = null;

  // A view as a flat list of numbers, so two can be blended
  const names = ['turn', 'tilt', 'zoom', 'flood', 'apart', 'stack', 'built', 'inside'];
  // On small screens a last number is added: how far the model is raised
  const flat = (view) => [...names.map((name) => view[name]), ...view.grow];
  const full = (list) => ({ ...Object.fromEntries(names.map((name, i) => [name, list[i]])), grow: list.slice(8, 13) });

  function measure() {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const scale = Math.min(devicePixelRatio, wide.matches ? 2 : 1.75) * quality;
    const [width, height] = [Math.round(box.width * scale), Math.round(box.height * scale)];
    // Setting the size clears the canvas, so only do it when the size has changed
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    // With room, the stage fills the screen and the model stands right of the words. Otherwise it is centred.
    const beside = wide.matches;
    const half = box.height / 2;
    place = {
      ratio: box.width / box.height,
      half,
      beside,
      x: beside ? (0.23 * box.width) / half : 0,
      y: beside ? -0.09 : 0,
      size: beside ? Math.min(0.86, (0.5 * box.width) / box.height) : Math.min(0.62, box.width / box.height),
    };

    if (!beside) return measureTall();
    stops = keys.map((key) => {
      const rect = key.getBoundingClientRect();
      return { at: rect.top + scrollY + rect.height / 2 - innerHeight * 0.5, view: flat(MODEL_VIEWS[key.dataset.view]), name: key.dataset.view };
    });
    stops[0].at = 0;
    // The last view has to arrive while the model is still pinned
    if (beside) stops.at(-1).at = Math.min(stops.at(-1).at, scene.offsetTop + scene.offsetHeight - innerHeight);
  }

  // On small screens the model moves in the gaps between the words: it holds still until one block is
  // leaving the screen, and has arrived by the time the next one comes in
  function measureTall() {
    const stop = (at, name) => {
      const view = MODEL_VIEWS[name];
      // The opening leaves room for the headline above the building. The city view comes closer, to fill the height.
      const [closer, raised] = { corner: [1, -0.52], office: [1, 0], where: [1.6, 0.2] }[name] ?? [1.15, 0.2];
      return { at, name, view: [...flat({ ...view, zoom: view.zoom * closer }), raised] };
    };
    let previous;
    stops = [];
    blocks.forEach((block) => {
      const rect = block.getBoundingClientRect();
      const section = block.closest('section');
      const names = [...new Set([section, ...section.querySelectorAll('[data-view]')].map((key) => key.dataset.view).filter(Boolean))];
      if (!previous) stops.push(stop(0, names[0]));
      else {
        const start = stops.length > 1 ? previous.bottom - innerHeight * 0.95 : 0;
        const end = rect.top + scrollY - innerHeight * 0.85;
        if (start) stops.push(stop(start, previous.name));
        names.forEach((name, i) => stops.push(stop(start + ((end - start) * (i + 1)) / names.length, name)));
      }
      previous = { bottom: rect.bottom + scrollY, name: names.at(-1) };
    });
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
    const shading = draw({ ...view, x: place.x, y: place.y + (now[13] ?? 0), size: place.size * view.zoom });
    if (++drawn === 4) stage.classList.add('is-drawn'); // its first shading takes four frames
    if (settled) last = null;
    if (!settled || shading) request();
  }
  const request = () => { frame ??= requestAnimationFrame(tick); };
  const onScroll = () => {
    const box = stage.getBoundingClientRect();
    root.classList.toggle('in-scene', scene.getBoundingClientRect().bottom > 72);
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
