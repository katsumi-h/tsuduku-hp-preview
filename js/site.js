(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.site-nav');
  const backdrop = document.querySelector('.menu-backdrop');
  const mobile = window.matchMedia('(max-width: 768px)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let savedScroll = 0;
  let restoreStyles;
  let closeTimer;

  function isOpen() { return toggle?.getAttribute('aria-expanded') === 'true'; }
  function setMenu(open, returnFocus = false) {
    if (!toggle || !nav || !backdrop) return;
    open = Boolean(open && mobile.matches);
    if (open === isOpen()) return;
    window.clearTimeout(closeTimer);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close' : 'Menu');
    if (open) {
      savedScroll = window.scrollY;
      restoreStyles = { position: body.style.position, top: body.style.top, width: body.style.width, overflow: body.style.overflow };
      body.style.position = 'fixed';
      body.style.top = `-${savedScroll}px`;
      body.style.width = '100%';
      body.style.overflow = 'hidden';
      backdrop.hidden = false;
      // Resolve the initial offscreen state before starting the panel transition.
      void backdrop.offsetWidth;
      body.classList.add('menu-open');
      nav.inert = false;
    } else {
      body.classList.remove('menu-open');
      if (restoreStyles) Object.assign(body.style, restoreStyles);
      window.scrollTo({ top: savedScroll, behavior: 'instant' });
      nav.inert = mobile.matches;
      closeTimer = window.setTimeout(() => { backdrop.hidden = true; }, reduced.matches ? 0 : 400);
      if (returnFocus) toggle.focus();
    }
  }
  toggle?.addEventListener('click', () => setMenu(!isOpen()));
  // 幕はクリックだけで閉じる（指で押したときに下のページへクリックが抜けないように。閉じたあとは三本線へ戻す）
  backdrop?.addEventListener('click', () => setMenu(false, true));
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (!isOpen()) return;
    if (event.key === 'Escape') { event.preventDefault(); setMenu(false, true); }
    if (event.key === 'Tab') {
      const items = [toggle, ...nav.querySelectorAll('a')];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  function syncMobile() {
    if (!mobile.matches) setMenu(false);
    if (nav) nav.inert = mobile.matches && !isOpen();
  }
  mobile.addEventListener('change', syncMobile);
  syncMobile();
  function syncHeader() { header?.classList.toggle('is-scrolled', (isOpen() ? savedScroll : window.scrollY) > 100); }
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();

  // All text remains normal HTML; only decorative character wrappers are added.
  const motto = document.querySelector('.hero-motto');
  if (motto) {
    motto.setAttribute('aria-label', [...motto.children].map(line => line.textContent).join(' '));
    let index = 0;
    motto.querySelectorAll('.motto-line').forEach(line => {
      line.setAttribute('aria-hidden', 'true');
      // スマホで折り返す切れ目（motto-chunk）を残したまま、1字ずつに分ける
      const parts = [...line.querySelectorAll('.motto-chunk')];
      (parts.length ? parts : [line]).forEach(part => {
        const text = part.textContent;
        part.replaceChildren(...Array.from(text, character => {
          const span = document.createElement('span');
          span.className = 'motto-char';
          span.textContent = character;
          span.style.setProperty('--i', index++);
          return span;
        }));
      });
    });
  }
  const sections = [...document.querySelectorAll('[data-reveal]')];
  const headings = [...document.querySelectorAll('.section-heading')];
  const rows = [...document.querySelectorAll('.company-row')];
  const steps = [...document.querySelectorAll('.timeline li')];
  const targets = [...new Set([...sections, ...headings, ...rows, ...steps])];
  steps.forEach((step, index) => step.style.setProperty('--step-delay', '.2s'));
  sections.forEach(section => {
    section.style.setProperty('--reveal-duration', '.8s');
  });
  let observer;
  let resizeFrame;
  function show(element) {
    element.classList.add('is-visible');
    element.querySelectorAll('.section-heading, .company-row, .timeline li').forEach(child => child.classList.add('is-visible'));
  }
  function observe() {
    observer?.disconnect();
    if (reduced.matches || !('IntersectionObserver' in window)) {
      targets.forEach(show);
      return;
    }
    const trigger = .9;
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { show(entry.target); observer.unobserve(entry.target); }
      });
    }, { rootMargin: `0px 0px -${window.innerHeight * (1 - trigger)}px 0px`, threshold: 0 });
    targets.filter(element => !element.classList.contains('is-visible')).forEach(element => {
      if (element.getBoundingClientRect().top <= window.innerHeight * trigger) show(element);
      else observer.observe(element);
    });
  }
  // Hidden reveal states are enabled only after all interactive handlers exist.
  root.classList.add('motion-ready');
  observe();
  window.addEventListener('resize', () => {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(observe);
  }, { passive: true });
  reduced.addEventListener('change', observe);
})();
