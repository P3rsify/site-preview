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

// Contact: the subject says which link brought the visitor here, and the message opens in their own email app
const mail = document.querySelector('.mail');
if (mail) {
  const subjects = {
    mandate: 'Discussing a mandate',
    strategy: 'Strategy and positioning',
    capital: 'Capital raising and investor relations',
    product: 'Fund and product design',
    debt: 'Real estate debt',
    platform: 'Platform building and operations',
    question: 'A strategy or capital question',
  };
  const about = new URLSearchParams(location.search).get('about');
  if (Object.hasOwn(subjects, about)) mail.elements.subject.value = subjects[about];
  mail.addEventListener('submit', (event) => {
    event.preventDefault();
    const { subject, body } = mail.elements;
    location.href = `${mail.action}?subject=${encodeURIComponent(subject.value)}&body=${encodeURIComponent(body.value)}`;
  });
}

// Reveal sections as they enter the viewport (CSS skips this for reduced motion)
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    observer.unobserve(entry.target);
  });
});
document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

// Beside the model, one section's words show at a time: the old ones fade out, and only then do the new ones settle in,
// in either direction. Only this script hides them, so without it everything simply shows.
if (document.querySelector('.scene--full') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const intro = document.querySelector('.intro__text');
  const wide = matchMedia('(min-width: 768px)');
  const groups = [...document.querySelectorAll('.act__text, .intro__text, .service__text')].map((box) => ({
    box,
    items: box === intro ? [...box.querySelectorAll('.intro__photo, :scope > div > *')] : [...box.children],
  }));
  const hide = ({ items }) => items.forEach((item) => { item.classList.add('settle'); item.classList.remove('is-settled'); });
  let shown = groups[0]; // the opening is there from the start
  // Have her photo ready before the camera arrives
  if (intro) addEventListener('load', () => { const photo = intro.querySelector('.intro__photo'); photo.loading = 'eager'; photo.decode().catch(() => {}); });
  groups.slice(1).forEach(hide);
  let fades = null; // the old words on their way out
  let last = scrollY;
  let from = '12px';

  // The section being read: where words and picture sit side by side, the one nearest the middle of the screen.
  // On phones, the last one whose words have come up into view.
  const reading = () => {
    const boxes = groups.map(({ box }) => box.getBoundingClientRect());
    let next = 0;
    if (wide.matches) {
      const off = boxes.map((box) => Math.abs((box.top + box.bottom - innerHeight) / 2));
      next = off.indexOf(Math.min(...off));
      // Beside the model, her photo and the greeting wait until the camera reaches the window
      if (document.documentElement.classList.contains('live') && groups[next].box === intro && boxes[next].top > innerHeight * 0.38) return null;
    } else {
      next = Math.max(boxes.findLastIndex((box) => box.top < innerHeight * 0.8), 0);
    }
    return groups[next];
  };

  const settle = () => {
    if (shown) hide(shown);
    fades?.forEach((fade) => fade.cancel());
    fades = null;
    shown = reading();
    let turn = 0;
    shown?.items.forEach((item) => {
      item.style.setProperty('--turn', Math.min(turn, 5));
      if (!item.matches('.intro__photo')) turn++; // her photo arrives with the greeting
      item.style.setProperty('--from', from);
      item.classList.add('is-settled');
    });
  };

  const update = () => {
    if (scrollY !== last) from = scrollY < last ? '-12px' : '12px';
    last = scrollY;
    if (fades || reading() === shown) return;
    if (!shown) return settle();
    fades = shown.items.map((item) => item.animate({ opacity: [getComputedStyle(item).opacity, 0] }, { duration: 200, easing: 'ease-out', fill: 'forwards' }));
    fades[0].finished.then(settle);
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  new ResizeObserver(update).observe(document.body);
  update();
}

// On Home, mark Services in the header while the services are on screen, and the one being read in the phone menu
const services = document.querySelectorAll('.scene--home .service[id]');
if (services.length) {
  const links = document.querySelectorAll('.nav a[href="index.html#strategy"]');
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
