// Turns and reshapes the building as the page scrolls. Elements marked data-view name what it should show;
// the views themselves are at the end of model.js.
// On phones and tablets the page scrolls normally, and the model stands in for the still picture on screen.
(() => {
  const root = document.documentElement;
  const stage = document.querySelector('.stage');
  if (!stage || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pictures = root.classList.contains('live') ? null : [...document.querySelectorAll('.act__still')];

  const canvas = stage.querySelector('canvas');
  const scene = stage.closest('.scene');
  const keys = [...document.querySelectorAll('[data-view]')];
  const card = document.querySelector('.laptop__card'); // Contact: the card on the laptop's screen
  let opened = null; // when Contact's camera set off
  const FLIGHT = 1700;
  let flight = null; // from a service into her office, on the way to Contact
  // Phones, tablets and reduced motion get a still picture in each section instead
  const stills = matchMedia('(prefers-reduced-motion: reduce), (max-width: 1023.98px)');
  const giveUp = () => {
    root.classList.remove('live');
    root.classList.add('is-landed');
    if (pictures) { stage.remove(); showStill(); }
  };

  let draw, stops, quality, frame, last, place;
  let slow = 0;
  let drawn = 0;
  let now = null;
  let lead = null; // runs ahead of now, so the camera gathers speed as gently as it slows
  // Traffic, people and the crane move while the page does, then slow to a stop over about four seconds
  let clock = 0;
  let pace = 0;
  let moved = 0; // when the page last moved
  let picture = null; // the still the model is standing in for
  const showStill = () => picture?.classList.remove('is-replaced');

  // A view as a flat list of numbers, so two can be blended
  const names = ['turn', 'tilt', 'zoom', 'flood', 'apart', 'stack', 'built', 'inside', 'near', 'across', 'up', 'deep'];
  const flat = (view) => [...names.map((name) => view[name]), ...view.grow];
  const full = (list) => ({ ...Object.fromEntries(names.map((name, i) => [name, list[i]])), grow: list.slice(names.length) });

  // Lay the canvas exactly over the picture, cropped and faded the same way
  function cover() {
    const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = picture;
    const { objectFit, mask } = getComputedStyle(picture);
    const fit = Math[objectFit === 'cover' ? 'max' : 'min'](offsetWidth / 1000, offsetHeight / 1100);
    Object.assign(stage.style, { left: `${offsetLeft}px`, top: `${offsetTop}px`, width: `${offsetWidth}px`, height: `${offsetHeight}px`, mask });
    Object.assign(canvas.style, { width: `${1000 * fit}px`, height: `${1100 * fit}px` });
  }

  function measure() {
    if (pictures && !flight) {
      if (!picture) return;
      cover();
    }
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const scale = Math.min(devicePixelRatio, 2) * quality;
    const [width, height] = [Math.round(box.width * scale), Math.round(box.height * scale)];
    // Setting the size clears the canvas, so only do it when the size has changed
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    if (pictures) {
      if (!flight) place = { x: 0, y: 0, size: 0.84 }; // as the stills were drawn
      return;
    }

    // The stage fills the screen, and the model stands in the middle of the space the words leave
    const words = document.querySelector('.act__text').getBoundingClientRect().right;
    const top = document.querySelector('.header').offsetHeight / box.height; // the header covers this much
    place = {
      x: words / box.height,
      y: -top - 0.01,
      size: Math.min(1.04 * (1 - top), (0.92 * (box.width - words)) / box.height),
    };

    stops = keys.map((key) => {
      const rect = key.getBoundingClientRect();
      return { at: rect.top + scrollY + rect.height / 2 - innerHeight * 0.5, view: flat({ ...MODEL_VIEWS[key.dataset.view], ...MODEL_WIDE[key.dataset.view] }), name: key.dataset.view };
    });
    stops[0].at = 0;
    if (card) {
      // Come just close enough for the message to be easy to read, then lay it on the laptop's screen
      const half = box.height / 2;
      const view = MODEL_VIEWS.laptop;
      const near = (view.near * MODEL_SCREEN(view).width * half) / Math.max(0.98 * half, 400);
      const screen = MODEL_SCREEN({ ...view, near });
      stops[0].view = flat({ ...view, near });
      Object.assign(card.style, {
        left: `${box.width / 2 + place.x * half}px`,
        top: `${half * (1 - place.y - (screen.above - screen.below) / 2)}px`,
        width: `${screen.width * half * 0.93}px`,
        minHeight: `${(screen.above + screen.below) * half * 0.9}px`,
      });
    }
    // The last view has to arrive while the model is still pinned
    stops.at(-1).at = Math.min(stops.at(-1).at, scene.offsetTop + scene.offsetHeight - innerHeight);
  }

  // Hold each view while its words are being read, and move in between
  function wanted(time) {
    if (stops.length === 1) {
      opened ??= time;
      const t = Math.min((time - opened) / 1200, 1);
      if (t === 1) scene.classList.add('is-there');
      const [{ view, name }] = stops;
      const from = flat({ ...MODEL_VIEWS[name], ...MODEL_ARRIVAL[name] });
      return view.map((value, n) => from[n] + (value - from[n]) * t * t * (3 - 2 * t));
    }
    let i = 0;
    while (i < stops.length - 2 && scrollY > stops[i + 1].at) i++;
    const [from, to] = [stops[i], stops[i + 1]];
    const along = Math.min(Math.max((scrollY - from.at) / (to.at - from.at), 0), 1);
    const ease = (start, end) => { const t = Math.min(Math.max((along - start) / (end - start), 0), 1); return t * t * (3 - 2 * t); };
    // Leaving the office, the camera first backs straight out of the window it came in by, then turns and rises over the city
    const leaving = from.name === 'office' && to.name === 'where';
    const eased = leaving ? ease(0.36, 0.96) : ease(0.2, 0.8);
    const inside = leaving ? ease(0.08, 0.7) : eased;
    const { name } = eased < 0.5 ? from : to;
    if (scene.dataset.now !== name) scene.dataset.now = name; // writing it costs time even when nothing changes
    return from.view.map((value, n) => value + (to.view[n] - value) * (names[n] === 'inside' ? inside : eased));
  }

  // Follow a service link: in through the window, then round the room to her side of the desk, where Contact opens
  function fly(time) {
    const t = Math.min(Math.max((time - flight.began) / FLIGHT, 0), 1);
    const ease = (start, end) => { const s = Math.min(Math.max((t - start) / (end - start), 0), 1); return s * s * (3 - 2 * s); };
    // It faces the window before reaching it, so it never comes in through a pillar
    const [facing, coming, turning] = [ease(0, 0.45), ease(0, 0.7), ease(0.45, 1)];
    if (coming > 0.5) scene.dataset.now = 'office';
    if (pictures) {
      const { x, y, size } = flight.place;
      place = { x: x * (1 - coming), y: y * (1 - coming), size: size + (0.84 - size) * coming };
    }
    return flight.from.map((value, n) => value + (flight.window[n] - value) * (n < 2 ? facing : coming) + (flight.desk[n] - flight.window[n]) * turning);
  }

  function leave(event) {
    const link = event.target.closest('.service[id] a[href^="contact.html"]');
    if (!link || flight || !now || !stage.isConnected || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const view = MODEL_VIEWS.laptop;
    flight = { began: performance.now(), from: now, window: flat(MODEL_VIEWS.office), desk: flat({ ...view, ...MODEL_ARRIVAL.laptop }) };
    if (pictures) {
      // The model leaves its picture and takes the whole screen, starting from where the picture was
      const still = link.closest('.service').querySelector('.act__still');
      if (still !== picture) flight.from = flat(MODEL_VIEWS[nameOf(still)]);
      const { left, top, width, height } = still.getBoundingClientRect();
      const half = innerHeight / 2;
      const fit = Math[getComputedStyle(still).objectFit === 'cover' ? 'max' : 'min'](width / 1000, height / 1100);
      flight.place = { x: (left + width / 2 - innerWidth / 2) / half, y: (half - top - height / 2) / half, size: (0.84 * 550 * fit) / half };
      stage.style.cssText = canvas.style.cssText = '';
      scene.append(stage);
    }
    root.classList.add('is-flying');
    measure();
    request();
    document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: link.href }));
    setTimeout(() => { location.href = link.href; }, FLIGHT);
  }

  // Coming back with the browser's Back button, the page is as it was left
  function comeBack(event) {
    if (!event.persisted || !flight) return;
    flight = now = lead = null;
    root.classList.remove('is-flying');
    if (pictures && picture) picture.after(stage);
    measure();
    request();
  }

  const nameOf = (still) => (still.dataset.picture ?? still.closest('section').dataset.view ?? still.closest('section').querySelector('[data-view]').dataset.view);

  // Move to the lowest picture on screen. The one above it has finished moving, so its still looks the same.
  function choose() {
    const next = pictures.findLast((still) => {
      const box = still.getBoundingClientRect();
      return box.top < innerHeight && box.bottom > 0;
    });
    if (!next || next === picture) return;
    showStill();
    picture = next;
    picture.after(stage);
    now = null;
    measure();
    if (drawn >= 4) picture.classList.add('is-replaced');
  }

  // Each picture moves into its view as it rises up the screen, and back as it sinks
  function wantedInPicture() {
    const box = picture.getBoundingClientRect();
    const name = nameOf(picture);
    const view = MODEL_VIEWS[name];
    const t = Math.min(Math.max((0.92 - (box.top + box.height / 2) / innerHeight) / 0.45, 0), 1);
    const eased = t * t * (3 - 2 * t);
    const from = flat({ ...view, ...MODEL_STARTS[name] });
    return flat(view).map((value, n) => from[n] + (value - from[n]) * eased);
  }

  function tick(time) {
    frame = null;
    if (pictures && !flight) choose();
    if (!(pictures ? stage.isConnected : root.classList.contains('live')) || !place) return;
    const goal = flight ? fly(time) : pictures ? wantedInPicture() : wanted(time);
    if (flight) now = lead = goal;
    const step = last ? time - last : 16;
    last = time;
    const going = Math.min(Math.max((moved + 4000 - time) / 3000, 0), 1);
    pace += (going - pace) * Math.min(step / 400, 1);
    if (!going && pace < 0.02) pace = 0;
    clock += (Math.min(step, 60) / 1000) * pace;
    if (pictures && !flight && !drawn) now = flat(MODEL_VIEWS[nameOf(picture)]); // take over from the still unnoticed, then start moving
    const follow = now ? 1 - Math.exp(-Math.min(step, 60) / (pictures ? 260 : 90)) : 1;
    const chase = (list, target) => (list ? list.map((value, n) => value + (target[n] - value) * follow) : target);
    lead = pictures ? goal : chase(now && lead, goal);
    now = chase(now, lead);
    const settled = goal.every((value, n) => Math.abs(value - now[n]) < (n < 2 ? 0.02 : 0.004));
    if (settled) now = lead = goal;

    // Drop the resolution if this device cannot keep up
    // (phones saving battery run at 30 frames a second, which is fine)
    slow = step > (pictures ? 45 : 26) && step < 400 ? slow + 1 : Math.max(slow - 1, 0);
    if (slow > 14 && quality > 0.6) { quality *= 0.7; slow = 0; measure(); }
    if (slow > 14 && pictures) return giveUp();

    const view = full(now);
    const shading = draw({ ...view, clock, reach: pictures && !flight ? 0 : 1, x: place.x, y: place.y, size: place.size * view.zoom });
    if (++drawn === 4) { // its first shading takes four frames
      stage.classList.add('is-drawn');
      root.classList.add('is-landed');
      picture?.classList.add('is-replaced');
    }
    const resting = !flight && settled && (!opened || scene.matches('.is-there')) && !shading && !going && !pace;
    if (resting) last = null;
    else request();
  }
  const request = () => { frame ??= requestAnimationFrame(tick); };
  const onScroll = () => {
    moved = performance.now();
    if (pictures) return request();
    const box = stage.getBoundingClientRect();
    if (box.bottom > 0 && box.top < innerHeight && box.width) request();
  };

  async function start() {
    quality = 1;
    draw = await createModel(canvas);
    if (!draw) return giveUp();
    moved = performance.now();
    canvas.addEventListener('webglcontextlost', giveUp);
    if (!pictures) stills.addEventListener('change', (event) => { if (event.matches) giveUp(); });
    scene.addEventListener('click', leave);
    addEventListener('pageshow', comeBack);
    addEventListener('scroll', onScroll, { passive: true });
    new ResizeObserver(() => { measure(); onScroll(); }).observe(document.body);
    addEventListener('resize', () => { measure(); onScroll(); });
    measure();
    request();
  }

  // Let the words appear first, and on phones the whole page
  if (pictures && document.readyState !== 'complete') addEventListener('load', () => setTimeout(start, 300));
  else requestAnimationFrame(() => setTimeout(start));
})();
