/* お問い合わせのフォーム（見本）：送るボタンを押したら、ページの中で入力を確かめる。
   どこにも送らない（外のサービス・fetch・mailto で開く形などは付けない）。正しく入れると「見本です」と知らせる。
   ワードプレス（Contact Form 7）に移すときは、このファイルを外す。入力欄の name はそのまま使える。
   文は原稿「4. お問い合わせのページ」のとおり。句の切れ目で折れるよう、文を句に分けて持ち、<wbr> でつなぐ（つなげると原稿と同じ文） */
(() => {
  'use strict';
  const form = document.querySelector('[data-cform]');
  if (!form) return;
  const button = form.querySelector('[data-cform-submit]');
  const status = form.querySelector('[data-cform-status]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  const TEXT = {
    name: ['お名前を', '入れてください。'],
    email: ['メールアドレスを', '入れてください。'],
    emailShape: ['メールアドレスの', '形を', 'お確かめください。'],
    message: ['ご相談の', '内容を', '入れてください。'],
    consent: ['個人情報の', '取り扱いへの', '同意に', 'チェックを', '入れてください。'],
    sample: ['この画面は', '見本です。', 'まだ', '送信は', 'できません。'],
  };
  // 句を <wbr> でつないで要素に入れる（文字は textContent で入れる）
  function write(element, parts) {
    element.replaceChildren();
    parts.forEach((part, index) => {
      if (index) element.appendChild(document.createElement('wbr'));
      element.appendChild(document.createTextNode(part));
    });
  }

  // JavaScript が動くときだけ、送るボタンにする（HTML では type="button"＝押しても送られない）
  form.noValidate = true;
  if (button) button.type = 'submit';

  const controls = {
    name: form.elements['your-name'],
    email: form.elements['your-email'],
    message: form.elements['your-message'],
    consent: form.elements['your-consent'],
  };
  // 空白（半角・全角の空白・改行）と、見えない幅0の文字だけのときは、入れていないのと同じに扱う
  const isBlank = value => value.replace(/[\s\u200B-\u200D\uFEFF]/g, '') === '';
  // メールの形：英数字と記号の@英数字のドメイン（ドットを1つ以上含む）。全角の文字・空白・@ が2つは不可
  const EMAIL = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

  function problemOf(key) {
    const control = controls[key];
    if (!control) return null;
    if (key === 'consent') return control.checked ? null : TEXT.consent;
    const value = control.value;
    if (isBlank(value)) return TEXT[key];
    if (key === 'email' && !EMAIL.test(value.trim())) return TEXT.emailShape;
    return null;
  }

  // 間違いの文をその欄のすぐ下に出し、読み上げに伝わるようにする（aria-invalid・aria-describedby）
  function show(key, parts) {
    const control = controls[key];
    if (!control) return;
    const box = document.getElementById(`${control.id}-error`);
    const ids = (control.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && box && id !== box.id);
    if (parts && box) {
      write(box, parts);
      control.setAttribute('aria-invalid', 'true');
      ids.push(box.id);
    } else {
      if (box) box.replaceChildren();
      control.removeAttribute('aria-invalid');
    }
    if (ids.length) control.setAttribute('aria-describedby', ids.join(' '));
    else control.removeAttribute('aria-describedby');
    control.closest('.cf-field')?.classList.toggle('is-invalid', Boolean(parts));
  }

  // 1回送ろうとしたあとは、直した欄から順に間違いの文を消す（入れ直すたびに確かめる）
  let tried = false;
  function recheck(event) {
    if (status) status.replaceChildren();
    if (!tried) return;
    const key = Object.keys(controls).find(k => controls[k] === event.target);
    if (key && event.target.getAttribute('aria-invalid') === 'true') show(key, problemOf(key));
  }
  form.addEventListener('input', recheck);
  form.addEventListener('change', recheck);

  // 高さが変わったことを、ページの飾り（節をつなぐ線など）に知らせる
  const relayout = () => window.dispatchEvent(new Event('resize'));

  form.addEventListener('submit', event => {
    event.preventDefault();
    tried = true;
    if (status) status.replaceChildren();
    const wrong = [];
    for (const key of ['name', 'email', 'message', 'consent']) {
      const parts = problemOf(key);
      show(key, parts);
      if (parts) wrong.push(controls[key]);
    }
    if (wrong.length) {
      // 最初の間違いの欄へ移る（上の帯に隠れないよう、画面の真ん中へ）
      const first = wrong[0];
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
      relayout();
      return;
    }
    // 正しく入っている：どこにも送らずに、見本だと知らせる（続けて押しても読み上げに伝わるよう、1コマあけて入れる）
    // 送るボタンが画面の下の端にあっても知らせが見えるよう、知らせの箱を画面の中へ動かす
    if (status) window.requestAnimationFrame(() => {
      write(status, TEXT.sample);
      relayout();
      status.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
    });
  });
})();
