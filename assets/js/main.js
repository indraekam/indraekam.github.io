// Without this file every panel and module is visible, so the page stays readable.
const root = document.documentElement;
root.classList.add('js');

const motion = window.gsap && matchMedia('(prefers-reduced-motion: no-preference)').matches;
const themeColor = document.querySelector('meta[name="theme-color"]');
const paintTheme = () => themeColor.setAttribute('content', root.dataset.theme === 'dark' ? '#0d0e16' : '#f4f5f9');
paintTheme();
document.querySelector('.theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  paintTheme();
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

const icon = (name) => `<i class="icon3d" aria-hidden="true"><svg><use href="#i-${name}"/></svg></i>`;

// Module explorer: one click on a module shows it large.
document.querySelectorAll('.explorer').forEach((explorer) => {
  const views = [...explorer.querySelectorAll('.view')];
  const list = document.createElement('div');
  list.className = 'modules';
  const show = (index, animate) => {
    views.forEach((view, i) => { view.hidden = i !== index; });
    [...list.children].forEach((b, i) => b.setAttribute('aria-pressed', i === index));
    if (animate && motion) {
      gsap.fromTo(views[index], { autoAlpha: 0, rotationY: -7, x: 30, transformPerspective: 900 },
        { autoAlpha: 1, rotationY: 0, x: 0, duration: 0.55, ease: 'expo.out', overwrite: true });
    }
    if (counter) counter.textContent = `${index + 1} of ${views.length}`;
    current = index;
    // Only modules the visitor can actually see count as explored.
    if (animate) document.dispatchEvent(new CustomEvent('module:view', { detail: { pane: explorer.closest('.pane'), index } }));
    window.ScrollTrigger?.refresh();
  };
  let current = 0;
  let counter;
  views.forEach((view, i) => {
    const emblem = `<div class="emblem" aria-hidden="true">${icon(view.dataset.icon)}</div>`;
    if (!view.querySelector('figure')) view.insertAdjacentHTML('afterbegin', emblem);
    // Some screenshots are not published; show the icon stage if a file is missing.
    view.querySelectorAll('figure img').forEach((img) => img.addEventListener('error', () => {
      const figure = img.closest('figure');
      if (figure) figure.outerHTML = emblem;
    }));
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = `${icon(view.dataset.icon)}<span></span>`;
    button.querySelector('span').textContent = view.querySelector('h3').textContent;
    button.addEventListener('click', () => show(i, true));
    list.append(button);
  });
  explorer.prepend(list);

  // Arrows, keys and swipe step through modules without going back to the list.
  if (views.length > 1) {
    const stepper = document.createElement('div');
    stepper.className = 'stepper';
    const arrow = (label, path, by) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'round';
      b.setAttribute('aria-label', label);
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
      b.addEventListener('click', () => step(by));
      return b;
    };
    counter = document.createElement('span');
    stepper.append(arrow('Previous module', 'm15 5-7 7 7 7', -1), counter, arrow('Next module', 'm9 5 7 7-7 7', 1));
    explorer.querySelector('.views').append(stepper);
  }
  const step = (by) => {
    const next = (current + by + views.length) % views.length;
    show(next, true);
    const button = list.children[next];
    list.scrollTo({ left: button.offsetLeft - list.offsetLeft - list.clientWidth / 2 + button.clientWidth / 2, behavior: 'smooth' });
  };
  explorer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  let startX = null;
  const stage = explorer.querySelector('.views');
  stage.addEventListener('pointerdown', (e) => { startX = e.pointerType === 'mouse' ? null : e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (startX !== null && Math.abs(e.clientX - startX) > 50) step(e.clientX < startX ? 1 : -1);
    startX = null;
  });
  show(0, false);
});

// Click a screenshot to read it at full size.
const zoom = document.querySelector('.zoom');
document.querySelectorAll('figure img').forEach((img) => {
  img.tabIndex = 0;
  img.setAttribute('role', 'button');
  const open = () => {
    const big = zoom.querySelector('img');
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    zoom.showModal();
  };
  img.addEventListener('click', open);
  img.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
});
zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });

const tabs = [...document.querySelectorAll('[role="tab"]')];
const thumb = document.querySelector('.thumb');
function moveThumb() {
  const active = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
  thumb.style.width = `${active.offsetWidth}px`;
  thumb.style.transform = `translateX(${active.offsetLeft}px)`;
}
function select(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
  });
  moveThumb();
  window.ScrollTrigger?.refresh();
}
const noteOpenModule = () => {
  const pane = document.querySelector('.pane:not([hidden])');
  const index = [...pane.querySelectorAll('.modules button')].findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  if (index >= 0) document.dispatchEvent(new CustomEvent('module:view', { detail: { pane, index } }));
};
new IntersectionObserver((entries, watch) => {
  if (entries[0].isIntersecting) { noteOpenModule(); watch.disconnect(); }
}, { threshold: 0.5 }).observe(document.querySelector('.segmented'));

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => { select(tab); noteOpenModule(); });
  tab.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    next.focus();
    select(next);
  });
});
select(tabs[0]);
window.addEventListener('resize', moveThumb);
document.fonts?.ready.then(moveThumb);

if (motion) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.from('.intro > *', { y: 24, autoAlpha: 0, duration: 0.7, stagger: 0.1, ease: 'expo.out' });
  const mm = gsap.matchMedia();
  // Desktop: the staircase rises step by step, then leans toward the pointer.
  mm.add('(min-width: 62rem)', () => {
    const stairs = document.querySelector('.stairs');
    gsap.set(stairs, { rotationX: 6, rotationY: -8 });
    gsap.from('.stairs li', { y: 80, autoAlpha: 0, duration: 0.9, delay: 0.4, stagger: 0.14, ease: 'expo.out' });
    if (!matchMedia('(pointer: fine)').matches) return;
    const tiltY = gsap.quickTo(stairs, 'rotationY', { duration: 0.8, ease: 'power2.out' });
    const tiltX = gsap.quickTo(stairs, 'rotationX', { duration: 0.8, ease: 'power2.out' });
    const lean = (e) => {
      tiltY((e.clientX / innerWidth - 0.5) * 16 - 4);
      tiltX(6 - (e.clientY / innerHeight - 0.5) * 8);
    };
    window.addEventListener('pointermove', lean);
    return () => window.removeEventListener('pointermove', lean);
  });
}
