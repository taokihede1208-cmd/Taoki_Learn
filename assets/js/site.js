/* 每一頁共用：導覽、換頁、文字效果、動畫磚、程式碼與 PDF 視窗 */
(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { CODES, fileText } = window.PORTFOLIO, SIMS = window.SIMS, root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const frames = [], SITE = window.SITE = { $, $$, el, clamp, reduce, paused: reduce, frames };

  /* ---------- 暫停動畫（跨頁記住） ---------- */
  try { if (localStorage.getItem('still')) SITE.paused = true; } catch {}
  const btn = $('#motion'), setMotion = () => {
    btn.replaceChildren(SITE.paused ? '播放' : '暫停', el('span', { textContent: '動畫' })); root.classList.toggle('still', SITE.paused);
  };
  btn.onclick = () => { SITE.paused = !SITE.paused; try { SITE.paused ? localStorage.setItem('still', 1) : localStorage.removeItem('still'); } catch {} setMotion(); };
  setMotion();

  /* ---------- 換頁轉場 ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || reduce || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    const here = location.href.split('#')[0], to = a.href.split('#')[0];
    if (to === here || !/\.html$/.test(to.split('?')[0]) || a.protocol !== location.protocol || a.host !== location.host) return;
    e.preventDefault(); try { sessionStorage.setItem('wipe', 1); } catch {}
    root.classList.add('leave'); setTimeout(() => { location.href = a.href; }, 340);
  });
  addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('leave', 'enter'); });

  /* ---------- 文字效果 ---------- */
  const split = SITE.split = node => {
    const text = node.textContent; node.textContent = '';
    node.append(el('span', { className: 'sr', textContent: text }));
    const box = el('span'); box.setAttribute('aria-hidden', 'true');
    [...text].forEach((ch, i) => { const s = el('span', { className: 'ch', textContent: ch === ' ' ? '\u00a0' : ch }); s.style.setProperty('--i', i); box.append(s); });
    node.append(box); return $$('.ch', box);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { threshold: .2 });
  SITE.reveal = (r = document) => {
    $$('[data-blur]', r).forEach(h => { if (h.classList.contains('blur')) return; split(h); h.classList.add('blur'); io.observe(h); });
    $$('[data-rise]', r).forEach(n => { n.classList.add('rise'); io.observe(n); });
  };
  const lits = $$('.lit').map(node => {
    const chars = split(node), i = node.querySelector('.sr').textContent.indexOf('Velastra');
    if (i >= 0) { const m = el('mark'), seg = chars.slice(i, i + 8); seg[0].before(m); m.append(...seg); m.style.whiteSpace = 'nowrap'; }
    // 英文單字不拆行，空格後面可以換行
    const text = node.querySelector('.sr').textContent;
    for (const m of text.matchAll(/[A-Za-z0-9"]{2,}/g)) {
      const seg = chars.slice(m.index, m.index + m[0].length);
      if (seg[0].parentNode.tagName === 'MARK') continue;
      const w = el('span'); w.style.whiteSpace = 'nowrap'; seg[0].before(w); w.append(...seg);
    }
    chars.forEach(c => { if (c.textContent === '\u00a0') c.after(el('wbr')); });
    return { node, chars };
  });

  /* ---------- 畫布 ---------- */
  const fit = SITE.fit = (cv, w, h) => {
    const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d), c = cv.getContext('2d');
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    c.setTransform(d, 0, 0, d, 0, 0); return c;
  };
  const warm = SITE.warm = (sim, s) => { for (let t = 0; t < s; t += 1 / 60) sim.step(1 / 60); };

  /* 把模擬接到某個區塊：滑桿、按鈕、拖曳、點擊 */
  SITE.mount = (node, name) => {
    const cv = $('canvas', node), out = $('.out', node); let last = '';
    const sim = SIMS[name]({ out(t) { if (out && t !== last) out.textContent = last = t; } });
    const nudge = s => { if (SITE.paused) warm(sim, s); };
    $$('[data-param]', node).forEach(i => i.addEventListener('input', () => { i.nextElementSibling.textContent = i.value; sim.set(i.dataset.param, +i.value); nudge(1.6); }));
    $$('[data-act]', node).forEach(b => b.addEventListener('click', () => { sim.act(b.dataset.act, b); nudge(1); }));
    if (node.hasAttribute('data-quiet')) return { cv, sim };
    let on = 0, px = 0; const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => {
      if (sim.grab) { if (!sim.grab(...pos(e))) return; } else if (!sim.drag) return;
      on = 1; px = e.clientX; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', e => { if (!on) return; if (sim.drag) sim.drag(e.clientX - px); if (sim.move) sim.move(...pos(e)); px = e.clientX; });
    const end = () => { if (on && sim.release) { sim.release(); nudge(1.2); } on = 0; cv.style.cursor = sim.drag || sim.grab ? 'grab' : sim.tap ? 'crosshair' : ''; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); end();
    if (sim.tap) cv.addEventListener('click', e => { sim.tap(...pos(e)); nudge(.5); });
    if (sim.grab) cv.addEventListener('touchstart', e => { if (sim.grab(...pos(e.touches[0]))) e.preventDefault(); }, { passive: false });
    return { cv, sim };
  };

  /* 動畫磚：<div data-tile="orbit" data-x=".7">，進入畫面才運算 */
  const tiles = [];
  SITE.tiles = (r = document) => $$('[data-tile]', r).forEach(node => tiles.push({ node, x: +node.dataset.x || .5, ready: false, ...SITE.mount(node, node.dataset.tile) }));
  frames.push((dt, H) => tiles.forEach(t => {
    const r = t.cv.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= H || !r.width) return;
    const w = r.width, h = r.height, m = w <= 820, a = { cx: w * (m ? .5 : t.x), cy: h * (m && t.x !== .5 ? .34 : .5), s: Math.min(w * (t.x === .5 ? .8 : m ? .9 : .52), h * (m && t.x !== .5 ? .56 : .88)), m: false };
    t.sim.draw(fit(t.cv, w, h), w, h, a);
    if (!t.ready) { t.ready = true; if (SITE.paused) warm(t.sim, 2); }
    if (!SITE.paused) t.sim.step(dt);
  }));

  /* ---------- 程式碼視窗 ---------- */
  const esc = s => s.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const TOK = /(#.*$)|(f?"[^"]*")|\b(while|for|if|else|elif|in|and|or|not|def|return|break)\b|\b(True|False|\d+(?:\.\d+)?)\b|\b(arrow|sphere|box|vec|vector|rate|print|range|len|round|min|abs|sqrt|sin|cos|tan|atan2|dot|norm|mag|curve|int|random|sleep)\b(?=\()/g;
  const paint = s => { let o = '', i = 0; s.replace(TOK, (m, c, str, k, n, f, at) => { o += esc(s.slice(i, at)) + `<span class="${c ? 'c' : str ? 's' : k ? 'k' : n ? 'n' : 'f'}">${esc(m)}</span>`; i = at + m.length; return m; }); return o + esc(s.slice(i)); };
  let dlg, pre, notes, tabs, current;
  const closer = d => $$('[data-close]', d).forEach(b => { b.onclick = () => d.close(); });
  function buildCode() {
    dlg = el('dialog', { className: 'code' }); dlg.setAttribute('aria-labelledby', 'code-title');
    dlg.innerHTML = `<div class="code-head"><h2 id="code-title"></h2><p id="code-meta"></p><div class="code-tabs"></div>
      <div class="code-acts"><button type="button" id="code-copy">複製</button><a id="code-dl">下載 .py</a><button type="button" data-close>關閉</button></div></div>
      <div class="code-body"><pre tabindex="0" aria-label="程式碼"></pre><div class="code-notes"></div></div><p class="sr" aria-live="polite"></p>`;
    document.body.append(dlg); pre = $('pre', dlg); notes = $('.code-notes', dlg); tabs = $('.code-tabs', dlg); closer(dlg);
    $('#code-copy').onclick = async e => {
      const b = e.currentTarget, text = fileText(current); let ok = true;
      try { await navigator.clipboard.writeText(text); } catch { const a = el('textarea', { value: text }); dlg.append(a); a.select(); ok = document.execCommand('copy'); a.remove(); }
      b.textContent = $('.sr', dlg).textContent = ok ? '已複製' : '無法複製'; setTimeout(() => { b.textContent = '複製'; }, 1600);
    };
  }
  function show(id) {
    const c = current = CODES[id];
    $('#code-title').textContent = c.title; $('#code-meta').textContent = `${c.file} 完整程式${c.ai ? '，AI 輔助生成' : ''}`;
    const d = $('#code-dl'); d.href = 'files/code/' + c.file; d.download = c.file;
    pre.innerHTML = fileText(c).trimEnd().split('\n').map((l, i) => `<span class="ln" data-n="${i + 1}"><i>${i + 1}</i>${paint(l)}</span>`).join('');
    notes.textContent = '';
    const pick = (b, n, scroll) => {
      $$('button', notes).forEach(x => x.setAttribute('aria-pressed', x === b));
      $$('.ln', pre).forEach(x => x.classList.toggle('hot', +x.dataset.n >= n.l[0] && +x.dataset.n <= n.l[1]));
      const hot = $('.hot', pre); if (hot && scroll) pre.scrollTo({ top: hot.offsetTop - pre.offsetTop - pre.clientHeight * .35, behavior: reduce ? 'auto' : 'smooth' });
    };
    c.notes.forEach((n, i) => {
      const b = el('button', { type: 'button' }, el('code', { textContent: n.q }), el('span', { textContent: n.t }));
      b.onclick = () => pick(b, n, true); notes.append(b); if (!i) pick(b, n, false);
    });
    if (c.extra) {
      notes.append(el('h3', { textContent: c.extra[0] }), el('p', { textContent: c.extra[1] }));
      if (c.extra[2]) notes.append(el('a', { href: c.extra[2], target: '_blank', rel: 'noopener', textContent: c.extra[2] }));
    }
    pre.onclick = e => { const l = e.target.closest('.ln'); if (!l) return; const i = c.notes.findIndex(n => +l.dataset.n >= n.l[0] && +l.dataset.n <= n.l[1]); if (i >= 0) pick($$('button', notes)[i], c.notes[i], false); };
    pre.scrollLeft = notes.scrollTop = 0;
    const first = $('.hot', pre); pre.scrollTop = first ? first.offsetTop - pre.offsetTop - pre.clientHeight * .35 : 0; // 直接停在第一個重點
    $$('button', tabs).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
  }
  SITE.openCode = ids => {
    if (!dlg) buildCode(); tabs.textContent = '';
    if (ids.length > 1) ids.forEach(id => { const b = el('button', { type: 'button', textContent: CODES[id].tab, onclick: () => show(id) }); b.dataset.id = id; tabs.append(b); });
    dlg.showModal(); show(ids[0]);
  };
  $$('[data-code]').forEach(b => b.addEventListener('click', () => SITE.openCode(b.dataset.code.split(','))));

  /* ---------- PDF 視窗 ---------- */
  let pdf;
  SITE.openPdf = (title, href) => {
    // 手機瀏覽器多半無法在頁面裡翻 PDF，直接開新分頁
    if (matchMedia('(max-width:820px)').matches) { window.open(href, '_blank', 'noopener'); return; }
    if (!pdf) {
      pdf = el('dialog', { className: 'pdf' }); pdf.setAttribute('aria-labelledby', 'pdf-title');
      pdf.innerHTML = `<div class="pdf-head"><h2 id="pdf-title"></h2><a id="pdf-open" target="_blank" rel="noopener">在新分頁開啟</a><a id="pdf-dl" download>下載 PDF</a><button type="button" data-close>關閉</button></div><iframe title="PDF 內容"></iframe>`;
      document.body.append(pdf); closer(pdf); pdf.addEventListener('close', () => $('iframe', pdf).removeAttribute('src'));
    }
    $('#pdf-title').textContent = title; $('#pdf-open').href = $('#pdf-dl').href = href; $('iframe', pdf).src = href; pdf.showModal();
  };

  /* ---------- 主迴圈 ---------- */
  const nav = $('.nav'); let toned;
  frames.push((dt, H) => {
    let tone = toned[0] ? toned[0].dataset.tone : 'paper';
    for (const n of toned) { const r = n.getBoundingClientRect(); if (r.top <= 28 && r.bottom > 28) tone = n.dataset.tone; }
    if (nav.dataset.tone !== tone) nav.dataset.tone = tone;
    for (const { node, chars } of lits) {
      const r = node.getBoundingClientRect(); if (r.top >= H || r.bottom <= 0) continue;
      const p = clamp((H * .86 - r.top) / (r.height + H * .3), 0, 1) * (chars.length + 6);
      chars.forEach((c, i) => { c.style.opacity = reduce ? 1 : clamp(p - i, .14, 1); });
    }
  });
  let last = performance.now();
  const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; for (const f of frames) f(dt, innerHeight); requestAnimationFrame(loop); };
  // 等各頁的程式都跑完再開始
  addEventListener('DOMContentLoaded', () => { SITE.reveal(); $$('.foot-name').forEach(split); SITE.tiles(); toned = $$('[data-tone]').filter(n => n !== nav); requestAnimationFrame(loop); });
})();
