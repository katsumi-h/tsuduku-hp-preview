/* つづく制作室 パターンB：メニュー・上の帯・現れる動き・光の位置・節をつなぐ線と旅する光
   文はすべて HTML のまま。ここでは飾りの位置と、現れる合図だけを足す。
   最初の画面の動きは head の小さな台本が始める（このファイルが届かなくても文は出る） */
(() => {
  'use strict';
  const root = document.documentElement;
  const body = document.body;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = window.matchMedia('(max-width: 719px)');

  /* ---------- メニュー（スマホ幅） ---------- */
  const header = document.querySelector('.site-header');
  const main = document.querySelector('main');
  const footer = document.querySelector('.site-footer');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');
  let savedScroll = 0;
  let savedStyle = null;
  const isOpen = () => toggle?.getAttribute('aria-expanded') === 'true';
  function setMenu(open, returnFocus) {
    if (!toggle || !nav) return;
    open = Boolean(open && mobile.matches);
    if (open === isOpen()) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    // 開いている間は、裏の本文と下の帯に触れない
    if (main) main.inert = open;
    if (footer) footer.inert = open;
    if (open) {
      savedScroll = window.scrollY;
      savedStyle = { position: body.style.position, top: body.style.top, width: body.style.width };
      body.style.position = 'fixed';
      body.style.top = `-${savedScroll}px`;
      body.style.width = '100%';
      nav.inert = false;
      body.classList.add('menu-open');
      nav.querySelector('a')?.focus({ preventScroll: true });
    } else {
      body.classList.remove('menu-open');
      if (savedStyle) Object.assign(body.style, savedStyle);
      window.scrollTo({ top: savedScroll, behavior: 'instant' });
      nav.inert = mobile.matches;
      if (returnFocus) toggle.focus({ preventScroll: true });
    }
    syncHeader();
  }
  toggle?.addEventListener('click', () => setMenu(!isOpen(), false));
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false, false)));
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
    if (!mobile.matches) setMenu(false, false);
    if (nav) nav.inert = mobile.matches && !isOpen();
  }
  mobile.addEventListener('change', syncMobile);
  syncMobile();

  /* ---------- 上の帯：少し下へ動いたら紙の色を敷く ---------- */
  function syncHeader() {
    const y = isOpen() ? savedScroll : window.scrollY;
    header?.classList.toggle('is-scrolled', y > 24);
  }

  /* ---------- 1ページ目：句点「。」の丸の真ん中に、十字と円の線を合わせる ---------- */
  const hero = document.querySelector('.hero');
  const kuten = document.querySelector('.kuten');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  function measureLight() {
    if (!hero || !kuten || !ctx) return;
    const style = getComputedStyle(kuten);
    const size = parseFloat(style.fontSize);
    ctx.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`;
    const metric = ctx.measureText('。');
    const range = document.createRange();
    range.selectNodeContents(kuten);
    const box = range.getBoundingClientRect();
    const frame = hero.getBoundingClientRect();
    if (!box.width || !metric.fontBoundingBoxAscent) return;
    const inkLeft = -metric.actualBoundingBoxLeft;
    const inkRight = metric.actualBoundingBoxRight;
    const inkTop = -metric.actualBoundingBoxAscent;
    const inkBottom = metric.actualBoundingBoxDescent;
    // 範囲の上端＝字の高さの上端。そこから字の基準線までが fontBoundingBoxAscent
    const baseline = box.top + metric.fontBoundingBoxAscent;
    // 3行目が現れる動きの途中でも、動き終わった位置で合わせる
    const moving = kuten.closest('.m-text');
    const shift = moving ? new DOMMatrixReadOnly(getComputedStyle(moving).transform === 'none' ? undefined : getComputedStyle(moving).transform) : null;
    const x = box.left + (inkLeft + inkRight) / 2 - frame.left - (shift ? shift.m41 : 0);
    const y = baseline + (inkTop + inkBottom) / 2 - frame.top - (shift ? shift.m42 : 0);
    hero.style.setProperty('--lx', `${x.toFixed(1)}px`);
    hero.style.setProperty('--ly', `${y.toFixed(1)}px`);
    hero.style.setProperty('--fs', `${size}px`);
    if (!hero.classList.contains('is-measured')) {
      hero.classList.add('is-measured');
      // 2回目からの測り直しは、跳ばずになめらかに動かす
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => hero.classList.add('is-settled')));
    }
  }
  measureLight();

  /* 方眼の十字の行を、番号の札から半目（32px）離す（札の上に十字が重ならないように） */
  const gridHosts = [...document.querySelectorAll('.hero, .page-hero')];
  function alignGrid() {
    gridHosts.forEach(host => {
      const label = host.querySelector('.sheet-label');
      const grids = host.querySelectorAll('.hero-grid, .hero-warm');
      if (!label || !grids.length) return;
      let y = 0;
      for (let element = label; element && element !== host; element = element.offsetParent) y += element.offsetTop;
      const center = y + label.offsetHeight / 2;
      const offset = ((center + 32 - 32.5) % 64 + 64) % 64;
      grids.forEach(grid => { grid.style.backgroundPositionY = `${offset.toFixed(1)}px`; });
    });
  }
  alignGrid();

  /* ---------- 現れる動き ---------- */
  const targets = [...document.querySelectorAll('[data-reveal]')];
  // 並んだものは少しずつ遅らせる
  document.querySelectorAll('.checks, .process, .parts, .biz, .contact-grid, .titleblock').forEach(group => {
    [...group.querySelectorAll(':scope > [data-reveal], :scope > *')].forEach((item, index) => {
      item.style.setProperty('--d', `${Math.min(index, 5) * 0.09}s`);
    });
  });
  // 確かめ表と流れは行ごとに合図を受ける
  document.querySelectorAll('.check, .step').forEach(item => { if (!item.hasAttribute('data-reveal')) item.setAttribute('data-reveal', ''); });
  const allTargets = [...new Set([...targets, ...document.querySelectorAll('[data-reveal]')])];
  let observer = null;
  function show(element) { element.classList.add('is-in'); }
  function observe() {
    observer?.disconnect();
    if (reduced.matches || !('IntersectionObserver' in window)) { allTargets.forEach(show); return; }
    observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { show(entry.target); observer.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    allTargets.filter(element => !element.classList.contains('is-in')).forEach(element => observer.observe(element));
  }
  observe();
  reduced.addEventListener('change', observe);

  /* ---------- 節をつなぐ線：読んだ所まで墨で引く ---------- */
  const sheets = [...document.querySelectorAll('.sheet')];
  let frame = 0;

  /* 旅する光：句点の光 → 節をつなぐ線 → 相談の入口（メールのボタンの光の点） */
  const light = sheets.length ? document.createElement('span') : null;
  if (light) { light.className = 'thread-light'; light.setAttribute('aria-hidden', 'true'); body.appendChild(light); }
  // 1ページ目だけ：句点から下りる光が引いていく縦の線（墨）
  const trail = light && hero && kuten ? document.createElement('span') : null;
  const trailH = trail ? document.createElement('span') : null;
  if (trail) {
    trail.className = 'thread-trail'; trailH.className = 'thread-trail is-h';
    [trail, trailH].forEach(line => { line.setAttribute('aria-hidden', 'true'); body.appendChild(line); });
  }
  // 光のにじみが届くいちばん外側（本体の半径＋box-shadow のずれ・ぼかし・広がり）
  function lightReach() {
    const style = getComputedStyle(light);
    let reach = 0;
    for (const part of (style.boxShadow || 'none').split(/,(?![^()]*\))/)) {
      if (part.trim() === 'none') continue;
      const [ox = 0, oy = 0, blur = 0, spread = 0] = part.replace(/rgba?\([^)]*\)/, '').trim().split(/\s+/).map(parseFloat).filter(n => !Number.isNaN(n));
      reach = Math.max(reach, Math.max(Math.abs(ox), Math.abs(oy)) + blur + spread);
    }
    return light.offsetWidth / 2 + reach;
  }
  let geo = null;
  let landed = false;
  let moveTimer = 0;
  const docPos = element => { let x = 0; let y = 0; while (element) { x += element.offsetLeft; y += element.offsetTop; element = element.offsetParent; } return { x, y }; };
  function layoutThread() {
    if (!light) return;
    const first = sheets[0];
    const padTop = sheet => parseFloat(getComputedStyle(sheet).paddingTop) || 0;
    const firstPos = docPos(first);
    const lineX = firstPos.x + (parseFloat(getComputedStyle(first, '::before').left) || 0) + 0.5;
    const contact = document.querySelector('.sheet.contact');
    const dotElement = contact?.querySelector('.btn-primary .dot') || null;
    const endSheet = contact || sheets[sheets.length - 1];
    const endPos = docPos(endSheet);
    const endY = dotElement ? endPos.y + padTop(endSheet) : endPos.y + endSheet.offsetHeight - 1;
    const startY = firstPos.y + padTop(first);
    let origin = null;
    if (trail && hero.classList.contains('is-measured')) {
      const heroPos = docPos(hero);
      const x = heroPos.x + parseFloat(hero.style.getPropertyValue('--lx'));
      const y = heroPos.y + parseFloat(hero.style.getPropertyValue('--ly'));
      const size = parseFloat(hero.style.getPropertyValue('--fs')) || 64;
      // 句点の字の箱の下端（3行目が現れる動きの途中でも、動き終わった位置で）
      const range = document.createRange();
      range.selectNodeContents(kuten);
      const moving = kuten.closest('.m-text');
      const t = moving ? getComputedStyle(moving).transform : 'none';
      const shiftY = t && t !== 'none' ? new DOMMatrixReadOnly(t).m42 : 0;
      const boxBottom = range.getBoundingClientRect().bottom + window.scrollY - shiftY;
      // 光は、にじみが句点の字の箱から離れてから見せる
      const clearY = Math.max(y, boxBottom) + lightReach() + 1.5;
      const trailTop = y + size * 0.95;
      origin = { x, y, clearY, trailTop };
      trail.style.left = `${(x - 0.5).toFixed(1)}px`;
      trail.style.top = `${trailTop.toFixed(1)}px`;
      trail.style.height = `${Math.max(0, startY - trailTop).toFixed(1)}px`;
      // 横線の上をすべった所も墨にする（左の線から句点の真下まで）
      trailH.style.left = `${lineX.toFixed(1)}px`;
      trailH.style.top = `${startY.toFixed(1)}px`;
      trailH.style.width = `${Math.max(0, x - lineX).toFixed(1)}px`;
    }
    geo = { lineX, startY, endY, origin, firstTop: firstPos.y, firstHeight: first.offsetHeight, dot: dotElement ? { element: dotElement, ...dotCenter(dotElement) } : null };
  }
  // ボタンの光の点の真ん中（現れる動きの途中でも、動き終わった位置で）
  function dotCenter(element) {
    const rect = element.getBoundingClientRect();
    const moving = element.closest('[data-reveal]');
    const t = moving ? getComputedStyle(moving).transform : 'none';
    const shift = t && t !== 'none' ? new DOMMatrixReadOnly(t) : { m41: 0, m42: 0 };
    return { x: rect.left + rect.width / 2 + window.scrollX - shift.m41, y: rect.top + rect.height / 2 + window.scrollY - shift.m42 };
  }
  function placeLight() {
    if (!light || !geo) return;
    const top = window.scrollY;
    const read = top + window.innerHeight * 0.62;
    const view = window.innerHeight;
    const onRail = scroll => ({ x: geo.lineX, y: Math.min(geo.endY, Math.max(geo.startY, scroll + view * 0.62)) });
    let target = onRail(top);
    let visible = read >= geo.startY;
    hero?.classList.toggle('is-left', top > 8);
    if (geo.origin) {
      // 1ページ目：光は句点から縦の線を下り、ビジョンの節の上の横線まで来たら、
      // その横線の上をすべって左の線に移り、そのあと読んだ所を追う。どの段でも文字の上は通らない
      const o = geo.origin;
      const ruleY = geo.startY;
      const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const top1 = Math.max(ruleY - view * 0.62, view * 0.2);
      const glide = view * 0.22;
      const top2 = top1 + glide;
      const catchUp = view * 0.3;
      geo.phase = { top1, top2, catchUp };
      if (top <= top1) target = { x: o.x, y: o.y + (ruleY - o.y) * Math.max(0, top) / top1 };
      else if (top < top2) target = { x: o.x + (geo.lineX - o.x) * easeIO((top - top1) / glide), y: ruleY };
      else {
        const lag = top2 + view * 0.62 - ruleY;
        const u = Math.min(1, (top - top2) / catchUp);
        target = { x: geo.lineX, y: Math.min(geo.endY, Math.max(ruleY, read - lag * (1 - (1 - Math.pow(1 - u, 3))))) };
      }
      const departed = !reduced.matches && target.y >= o.clearY;
      visible = departed;
      hero.classList.toggle('is-departed', departed);
      const length = ruleY - o.trailTop;
      const drawn = length > 0 ? Math.min(1, Math.max(0, (target.y - o.trailTop) / length)) : 0;
      trail.style.transform = `scaleY(${(departed ? drawn : 0).toFixed(4)})`;
      const across = o.x - geo.lineX;
      trailH.style.transform = `scaleX(${(departed && across > 0 ? Math.min(1, Math.max(0, (o.x - target.x) / across)) : 0).toFixed(4)})`;
      // ビジョンの節の左の線は、光が着いた印から光のいる所までを墨にする（光がいつも墨の線の先頭にいる）
      const first = sheets[0];
      if (reduced.matches) { first.style.removeProperty('--ink-from'); first.style.removeProperty('--ink-len'); }
      else {
        const from = ruleY - geo.firstTop;
        const onLine = top >= top2;
        first.style.setProperty('--ink-from', `${from.toFixed(1)}px`);
        first.style.setProperty('--ink-len', `${(onLine ? Math.min(geo.firstHeight - from, Math.max(0, target.y - ruleY)) : 0).toFixed(1)}px`);
        first.classList.toggle('is-reached', onLine);
      }
    }
    const arrive = Boolean(geo.dot) && read >= geo.endY;
    if (arrive !== landed) {
      landed = arrive;
      if (arrive) Object.assign(geo.dot, dotCenter(geo.dot.element));
      light.classList.add('is-moving');
      window.clearTimeout(moveTimer);
      moveTimer = window.setTimeout(() => light.classList.remove('is-moving'), 1150);
      geo.dot.element.classList.toggle('is-lit', arrive);
    }
    if (landed) target = { x: geo.dot.x, y: geo.dot.y };
    light.style.transform = `translate3d(${target.x.toFixed(1)}px, ${target.y.toFixed(1)}px, 0)`;
    light.classList.toggle('is-on', visible && !landed);
    light.classList.toggle('is-landed', landed);
  }
  window.__patternBLight = () => ({ geo, landed, transform: light?.style.transform || '' });

  function drawThread() {
    frame = 0;
    const view = window.innerHeight;
    const mark = view * 0.62;
    sheets.forEach(sheet => {
      const rect = sheet.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (mark - rect.top) / Math.max(1, rect.height)));
      sheet.style.setProperty('--p', progress.toFixed(3));
      sheet.classList.toggle('is-reached', rect.top + Math.min(200, rect.height * 0.2) < mark);
    });
    placeLight();
  }
  function onScroll() {
    syncHeader();
    if (!frame) frame = window.requestAnimationFrame(drawThread);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(() => { measureLight(); alignGrid(); layoutThread(); drawThread(); });
  }, { passive: true });
  // 字体があとから届いたら、光の位置と線の長さを測り直す
  const relayout = () => { measureLight(); alignGrid(); layoutThread(); drawThread(); };
  document.fonts?.addEventListener?.('loadingdone', relayout);
  document.fonts?.ready?.then(relayout);
  window.addEventListener('load', relayout);
  syncHeader();
  layoutThread();
  drawThread();

  window.__patternB = true;
})();
