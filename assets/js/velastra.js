/* Velastra 頁：截圖書櫃。滑鼠移過或按一下翻開，再按一下看大圖 */
(function () {
  const { $, $$, reduce } = window.SITE;
  const row = $('.books-row'), books = $$('.book', row), btns = books.map(b => $('button', b));
  const dlg = $('#shot'), big = $('img', dlg), title = $('#shot-title');
  let now = books.findIndex(b => b.classList.contains('open'));

  const scrolls = () => row.scrollWidth > row.clientWidth + 1;
  const center = i => {
    if (!scrolls()) return;
    const b = books[i]; row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  };
  const open = i => {
    if (i === now) return;
    now = i;
    books.forEach((b, k) => { b.classList.toggle('open', k === i); btns[k].setAttribute('aria-expanded', k === i); });
    if (reduce) center(i);
  };
  // 寬度動畫結束後再置中，位置才準
  row.addEventListener('transitionend', e => { if (e.target === books[now] && e.propertyName === 'flex-basis') center(now); });

  const show = i => {
    i = (i + books.length) % books.length; open(i);
    const im = $('img', books[i]); big.src = im.src; big.alt = im.alt; title.textContent = $('span', books[i]).textContent;
  };
  btns.forEach((b, i) => {
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') open(i); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) open(i); });
    b.addEventListener('click', () => { if (i !== now) return open(i); show(i); dlg.showModal(); });
  });
  row.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const i = btns.indexOf(document.activeElement) + d; if (btns[i]) { e.preventDefault(); btns[i].focus(); }
  });

  $$('[data-step]', dlg).forEach(b => { b.onclick = () => show(now + +b.dataset.step); });
  $('[data-close]', dlg).onclick = () => dlg.close();
  dlg.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); show(now + d); } });
  // 手機：左右滑換圖
  let sx = null, sy = 0;
  big.addEventListener('touchstart', e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
  big.addEventListener('touchend', e => {
    if (sx === null) return; const x = e.changedTouches[0].clientX - sx, y = e.changedTouches[0].clientY - sy; sx = null;
    if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y) * 1.5) show(now + (x < 0 ? 1 : -1));
  });
  dlg.addEventListener('close', () => btns[now].focus({ preventScroll: true }));
})();
