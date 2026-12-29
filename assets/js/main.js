// Header gains a background after 24px of scroll
const header = document.querySelector('.header');
const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu: a modal <dialog> gives the focus trap, Esc to close and focus return
const menu = document.querySelector('.menu');
document.querySelector('[data-menu-open]').addEventListener('click', () => menu.showModal());
menu.addEventListener('click', (event) => {
  if (event.target.closest('a, [data-menu-close]')) menu.close();
});
matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
  if (event.matches) menu.close();
});

// Copy buttons
document.querySelectorAll('[data-copy]').forEach((button) => {
  const label = button.innerHTML;
  const status = button.parentElement.querySelector('[role="status"]');
  let timer;
  button.addEventListener('click', async () => {
    let message = 'Copied';
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
    } catch {
      message = 'Copy failed';
    }
    button.firstChild.textContent = message;
    status.textContent = message;
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.innerHTML = label;
      status.textContent = '';
    }, 2000);
  });
});

// Reveal sections as they enter the viewport (CSS skips this for reduced motion)
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    observer.unobserve(entry.target);
  });
});
document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

// On Home, the words settle in each time they come on screen, from either direction.
// Only this script hides them, so without it everything simply shows.
if (document.querySelector('.scene--home')) {
  const intro = document.querySelector('.intro__text');
  const items = [...document.querySelectorAll('.intro__photo, .intro__text > div > *, .intro__proof, .service__text > *, .closing > *')];
  items.forEach((item) => item.classList.add('settle'));
  let last = scrollY;

  const update = () => {
    const live = document.documentElement.classList.contains('live');
    const top = header.getBoundingClientRect().bottom;
    // Beside the model, her photo and the greeting wait until the camera reaches the window
    const early = live && intro.getBoundingClientRect().top > innerHeight * 0.38;
    const boxes = items.map((item) => item.getBoundingClientRect());
    const from = scrollY < last ? '-12px' : '12px';
    let turn = 0;
    items.forEach((item, i) => {
      const box = boxes[i];
      if (item.classList.contains('is-settled')) {
        if (box.top >= innerHeight || box.bottom < top - 24) item.classList.remove('is-settled');
        return;
      }
      if (box.top > innerHeight * 0.92 || box.bottom < top + 16) return;
      if (early && intro.contains(item)) return;
      item.style.setProperty('--turn', Math.min(turn, 5));
      if (!item.matches('.intro__photo')) turn++; // her photo arrives with the greeting
      item.style.setProperty('--from', from);
      item.classList.add('is-settled');
    });
    last = scrollY;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  new ResizeObserver(update).observe(document.body);
}

// On Home, mark Services in the header while the services are on screen, and the one being read in the phone menu
const services = document.querySelectorAll('main .service[id]');
if (services.length) {
  const links = document.querySelectorAll('.nav a[href="index.html#services"]');
  const visible = new Set();
  const mark = (link, on) => (on ? link?.setAttribute('aria-current', 'true') : link?.removeAttribute('aria-current'));
  const servicesObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      visible[entry.isIntersecting ? 'add' : 'delete'](entry.target);
      mark(menu.querySelector(`[href$="#${entry.target.id}"]`), entry.isIntersecting);
    });
    links.forEach((link) => mark(link, visible.size));
  }, { rootMargin: '-50% 0px' });
  services.forEach((service) => servicesObserver.observe(service));
}
