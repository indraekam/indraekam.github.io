// The career path works like a level select, and whatever has been opened gets a green mark.
// The page works without this file.
(() => {
  const levels = [...document.querySelector('.stairs').children];
  const card = document.querySelector('.level-card');
  const motion = window.gsap && matchMedia('(prefers-reduced-motion: no-preference)').matches;
  let current = levels.length - 1;

  function open(index, byUser) {
    current = (index + levels.length) % levels.length;
    const li = levels[current];
    levels.forEach((el, i) => {
      el.classList.toggle('selected', i === current);
      el.querySelector('.pick').setAttribute('aria-pressed', i === current);
    });
    card.querySelector('.level-number').textContent = `Level ${current + 1} of ${levels.length}`;
    card.querySelector('h3').textContent = li.querySelector('.pick').textContent;
    card.querySelector('ul').replaceChildren(...li.dataset.skills.split(',').map((skill) => {
      const chip = document.createElement('li');
      chip.textContent = skill.trim();
      return chip;
    }));
    const link = card.querySelector('.open-work');
    link.hidden = !li.dataset.tab;
    link.dataset.tab = li.dataset.tab || '';
    if (!byUser) return;
    li.classList.add('seen');
    if (motion) {
      gsap.fromTo(card.querySelectorAll('li'), { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, stagger: 0.04, duration: 0.35, ease: 'back.out(2)', overwrite: true });
      gsap.fromTo(li.querySelector('.info'), { y: -10 }, { y: 0, duration: 0.5, ease: 'elastic.out(1, .4)' });
    }
  }

  levels.forEach((li, i) => {
    const title = li.querySelector('b');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pick';
    button.textContent = title.textContent;
    title.replaceChildren(button);
    button.addEventListener('click', () => open(i, true));
  });
  card.querySelector('.previous').addEventListener('click', () => open(current - 1, true));
  card.querySelector('.next').addEventListener('click', () => open(current + 1, true));
  card.querySelector('.open-work').addEventListener('click', (e) => {
    document.getElementById(e.currentTarget.dataset.tab).click();
    document.getElementById('work').scrollIntoView();
  });
  card.hidden = false;
  open(current, false);

  const onScreen = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('play', e.isIntersecting)));
  document.querySelectorAll('.research a, .clouds > li').forEach((el) => onScreen.observe(el));

  document.addEventListener('module:view', (e) => {
    const { pane, index } = e.detail;
    pane.querySelectorAll('.modules button')[index].classList.add('seen');
  });
})();
