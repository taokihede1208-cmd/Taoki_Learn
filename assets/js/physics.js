/* 《讓物理動起來》頁：標題掉落、作品停留、切換 */
(function () {
  const { $, $$, clamp, reduce, frames, fit, warm, mount, split, openPdf } = SITE;

  /* ---------- 標題照重力掉下來 ---------- */
  const letters = $$('.drop-title span').map((n, i) => ({ n, i, y: 0, v: 0, r: 0, wait: 0 }));
  const drop = () => letters.forEach(l => { l.y = -innerHeight * 1.1; l.v = 0; l.r = (l.i % 2 ? 1 : -1) * (14 + l.i * 3); l.wait = .25 + l.i * .13; });
  const hop = l => { l.v = -1100 - Math.random() * 500; l.r = Math.random() * 30 - 15; };
  if (!SITE.paused) drop();
  addEventListener('intro-out', () => { if (!SITE.paused) drop(); }); // 載入動畫播完再掉一次
  $('#again').onclick = () => { if (!reduce) drop(); };
  letters.forEach(l => l.n.addEventListener('pointerdown', () => { if (!SITE.paused) hop(l); }));
  frames.push(dt => {
    if (scrollY > innerHeight) return;
    for (const l of letters) {
      if (SITE.paused) { l.y = l.v = l.r = 0; }
      else if (l.wait > 0) l.wait -= dt;
      else if (l.y < 0 || l.v) {
        l.v += 3600 * dt; l.y += l.v * dt;
        if (l.y >= 0) { l.y = 0; l.v = l.v > 260 ? -l.v * .42 : 0; l.r *= l.v ? .35 : 0; }
      }
      l.n.style.transform = l.y || l.r ? `translateY(${l.y}px) rotate(${l.y < 0 ? l.r * Math.min(1, -l.y / 220) : 0}deg)` : '';
    }
  });

  $('#read-pdf').addEventListener('click', e => { e.preventDefault(); openPdf('讓物理動起來', e.currentTarget.href); });

  /* ---------- 作品：停留、依序出現、再換下一件 ---------- */
  const stack = $('#stack'), holds = $$('.hold', stack);
  const scenes = $$('.scene').map((node, i) => {
    const h = $('h3', node); split(h); h.classList.add('blur');
    return { node, h, hold: holds[i], inner: $('.inner', node), ready: false, t: 0, stage: 0, ...mount(node, node.dataset.scene) };
  });
  const pager = $('#pager'), line = $('.pager-line'), count = $('#count'), prev = $('#prev'), next = $('#next');
  let cur = -1, starts = [], endY = 0;

  const measure = () => {
    let y = stack.getBoundingClientRect().top + scrollY;
    starts = scenes.map(s => { const at = y; y += s.node.offsetHeight + s.hold.offsetHeight; return at; }); endY = y;
  };
  frames.push((dt, H) => {
    const top = stack.getBoundingClientRect(); if (top.top > H || top.bottom < 0) { pager.classList.remove('on'); return; }
    measure();
    const y = scrollY, sticky = getComputedStyle(scenes[0].node).position === 'sticky';
    let at = 0; starts.forEach((s, i) => { if (y >= s - H * .5) at = i; });
    const tops = scenes.map(s => s.node.getBoundingClientRect());
    scenes.forEach((s, i) => {
      const r = tops[i], nt = tops[i + 1] ? tops[i + 1].top : r.bottom, hold = s.hold.offsetHeight || 1, p = (y - starts[i]) / hold;
      if (y > starts[i] - H * .3) s.h.classList.add('seen');
      // 先動畫，再說明，再操作，最後是程式碼
      if (s.stage < 3 && (!sticky || reduce || y >= starts[i] - 4)) {
        s.t += dt; const g = !sticky || reduce ? 3 : Math.min(3, Math.floor(Math.max(s.t / 1.2, p / .16)));
        if (g > s.stage) { s.stage = g; for (let k = 1; k <= g; k++) s.node.classList.add('s' + k); }
      }
      if (r.top >= H || r.bottom <= 0 || nt <= 0) return;
      const cover = sticky && tops[i + 1] ? clamp(1 - nt / H, 0, 1) : 0;
      s.inner.style.setProperty('--cover', cover); s.inner.style.transform = reduce ? '' : `translateY(${-cover * 16}%)`;
      if (!s.ready) { s.ready = true; if (SITE.paused) warm(s.sim, 1.4); }
      const w = r.width, h = r.height, m = w <= 820;
      const a = m ? { cx: w * .5, cy: h * .26, s: Math.min(w * .92, h * .36), m } : { cx: w * .69, cy: h * .49, s: Math.min(w * .54, h * .78), m };
      if (!SITE.paused) s.sim.step(dt);
      s.sim.draw(fit(s.cv, w, h), w, h, a);
    });
    const on = sticky && y >= starts[0] - H * .3 && y < endY - H * .7;
    pager.classList.toggle('on', on);
    line.style.transform = `scaleY(${clamp((y - starts[at]) / (scenes[at].hold.offsetHeight || 1), 0, 1)})`;
    if (at !== cur) {
      cur = at; pager.classList.toggle('dark', scenes[at].node.classList.contains('light'));
      count.textContent = `${at + 1} / ${scenes.length}`; prev.textContent = at ? '上一件' : '回列表'; next.textContent = at < scenes.length - 1 ? '下一件' : '看做法';
    }
  });

  const jump = (i, smooth) => { measure(); scrollTo({ top: starts[i], behavior: smooth && !reduce ? 'smooth' : 'instant' }); };
  const move = d => {
    const i = cur + d;
    if (i < 0) $('#works').scrollIntoView(); else if (i >= scenes.length) $('#method').scrollIntoView(); else jump(i, true);
  };
  prev.onclick = () => move(-1); next.onclick = () => move(1);
  addEventListener('keydown', e => {
    if (!pager.classList.contains('on') || document.querySelector('dialog[open]') || e.target.matches('input,textarea,pre') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
  });

  const byHash = h => scenes.findIndex(s => '#' + s.node.id === h);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#w-"]'); if (!a) return; e.preventDefault();
    const i = byHash(a.getAttribute('href')); history.pushState(null, '', a.getAttribute('href')); jump(i, false);
    const h = scenes[i].h; h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true });
  });
  addEventListener('popstate', () => { const i = byHash(location.hash); if (i >= 0) jump(i, false); });
  if (byHash(location.hash) >= 0) addEventListener('load', () => requestAnimationFrame(() => jump(byHash(location.hash), false)));
  // 用鍵盤移到被蓋住的作品時，把它帶到最上面
  scenes.forEach((s, i) => s.node.addEventListener('focusin', e => { if (e.target.matches(':focus-visible') && i !== cur) jump(i, false); }));

  /* ---------- 做法與心得的捲動效果 ---------- */
  const method = $('.method'), plate = $('.method img'), refl = $('.reflection'), sky = $('.sky'), skyImg = $('.sky img');
  if (!reduce) frames.push((dt, H) => {
    const m = method.getBoundingClientRect();
    if (m.top < H && m.bottom > 0) plate.style.setProperty('--scan', clamp((H * .75 - plate.getBoundingClientRect().top) / (H * .6) + (innerWidth > 820 ? clamp(-m.top / H, 0, 1) : 0), .04, 1));
    const q = refl.getBoundingClientRect();
    if (q.top < H && q.bottom > 0) { skyImg.style.transform = `translateY(${-clamp(-q.top / (q.height - H), 0, 1) * 13}%)`; sky.style.setProperty('--dim', clamp(-q.top / (H * .45), 0, 1)); }
  });
  $$('.method h2, .words h2').forEach(n => n.setAttribute('data-blur', ''));
  $$('.method li, .words p').forEach(n => n.setAttribute('data-rise', ''));
})();
