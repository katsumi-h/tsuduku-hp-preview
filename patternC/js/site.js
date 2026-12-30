/* パターンC：スマホのメニューと、上の帯の線だけを動かす（字が現れる動きは付けない）
   メニュー：開いている間は後ろ（main と footer）を inert にして触れなくし、ページを動かさない。
   Esc で閉じて元のボタンへ戻る。Tab はメニューの中で回る。幅を広げると閉じる */
(() => {
  'use strict';
  window.__patternC = true;
  const root = document.documentElement;
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  const main = document.querySelector('main');
  const footer = document.querySelector('.site-footer');
  const mobile = window.matchMedia('(max-width: 719px)');

  const isOpen = () => toggle?.getAttribute('aria-expanded') === 'true';

  function setMenu(open, returnFocus = false) {
    if (!toggle || !nav) return;
    open = Boolean(open && mobile.matches);
    if (open === isOpen()) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    root.classList.toggle('menu-open', open);
    nav.inert = !open && mobile.matches;
    if (main) main.inert = open;
    if (footer) footer.inert = open;
    if (!open && returnFocus) toggle.focus();
  }

  toggle?.addEventListener('click', () => setMenu(!isOpen()));
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (!isOpen()) return;
    if (event.key === 'Escape') { event.preventDefault(); setMenu(false, true); return; }
    if (event.key === 'Tab') {
      const items = [toggle, ...nav.querySelectorAll('a')];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  function syncMobile() {
    if (!mobile.matches) setMenu(false);
    if (nav) nav.inert = mobile.matches && !isOpen();
  }
  mobile.addEventListener('change', syncMobile);
  syncMobile();

  // 下へ送ったら、上の帯の下に細い線を出す
  const syncHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', syncHeader, { passive: true });
  syncHeader();
})();
