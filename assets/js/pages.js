/* 首頁、學習歷程、檔案庫：內容由 data.js 產生 */
(function () {
  const { $, $$, el, clamp, reduce, frames, fit, openCode, openPdf } = SITE, { YEARS, TYPES, ENTRIES } = RECORD, { CODES } = PORTFOLIO;

  /* ---------- 首頁 ---------- */
  const hero = $('.hero');
  if (hero) {
    const hb = $('.hero-back'), hf = $('.hero-front'), hs = SIMS.hero(), img = $('.hero-img img'), name = $('.hero-name');
    let sy = scrollY;
    addEventListener('pointermove', e => hs.point(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
    frames.push(dt => {
      const W = hero.clientWidth, H = hero.offsetHeight; sy += (scrollY - sy) * (SITE.paused ? 1 : Math.min(1, dt * 10));
      if (scrollY >= H) return;
      if (!SITE.paused) hs.step(dt);
      hs.draw2(fit(hb, W, H), fit(hf, W, H), W, H);
      if (!reduce) { img.style.transform = `translateY(${sy * .1 - H * .06}px) scale(1.06)`; name.style.transform = `translateY(${sy * .28}px)`; }
    });
  }
  $$('[data-count]').forEach(n => { const k = ENTRIES.filter(e => e.type === n.dataset.count).length; n.textContent = k ? `${k} 件` : '待補'; });

  /* ---------- 學習歷程 ---------- */
  const list = $('#journey');
  if (list) {
    list.textContent = '';
    YEARS.forEach((y, yi) => {
      const mine = ENTRIES.filter(e => e.year === y), body = el('div', { className: 'chapter-body' });
      if (!mine.length) body.append(el('p', { className: 'todo', textContent: '待補' }));
      else for (const [key, label] of Object.entries(TYPES)) {
        const group = el('section', { className: 'kind' }, el('h3', { textContent: label })), es = mine.filter(e => e.type === key);
        if (!yi) group.id = key;
        if (!es.length) group.append(el('p', { className: 'todo', textContent: '待補' }));
        for (const e of es) {
          const art = el('article', { className: 'entry' });
          if (e.sim) { const t = el('div', { className: 'art art-' + e.sim }, el('canvas')); t.dataset.tile = e.sim; t.setAttribute('data-quiet', ''); t.setAttribute('aria-hidden', 'true'); art.append(t); }
          else if (e.image) art.append(el('img', { src: e.image, alt: e.imageAlt || '', loading: 'lazy' }));
          const h = el('h4', {}, e.href ? el('a', { href: e.href, textContent: e.title }) : e.title), acts = el('p', { className: 'acts' });
          if (e.pdf) acts.append(el('button', { type: 'button', textContent: '翻閱 PDF', onclick: () => openPdf(e.title, e.pdf.href) }));
          if (e.code) acts.append(el('button', { type: 'button', textContent: '看程式碼', onclick: () => e.code.length > 1 ? go('files.html') : openCode(e.code) }));
          (e.files || []).forEach(f => acts.append(el('a', { href: f.href, download: '', textContent: f.name })));
          art.append(el('div', { className: 'entry-text' }, h, el('p', { className: 'entry-date', textContent: e.date }), el('p', { textContent: e.desc }), acts));
          art.setAttribute('data-rise', ''); group.append(art);
        }
        body.append(group);
      }
      const head = el('div', { className: 'chapter-head' }, el('h2', { textContent: y }));
      const ch = el('section', { className: 'chapter' + (mine.length ? '' : ' empty') }, head, body); list.append(ch);
    });
    if (location.hash) addEventListener('load', () => { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView({ behavior: 'instant' }); });
  }
  function go(href) { const a = el('a', { href }); document.body.append(a); a.click(); a.remove(); }

  /* ---------- 檔案庫 ---------- */
  const shelf = $('#shelf');
  if (shelf) {
    const all = [];
    for (const e of ENTRIES) {
      if (e.pdf) all.push({ year: e.year, kind: 'PDF', title: e.title, info: e.pdf.info, href: e.pdf.href, see: () => openPdf(e.title, e.pdf.href), label: '翻閱' });
      for (const file of new Set((e.code || []).map(id => CODES[id].file))) {
        const ids = e.code.filter(id => CODES[id].file === file); // 同一支程式只列一次
        all.push({ year: e.year, kind: '程式碼', title: CODES[ids[0]].title, info: `${file}  完整程式`, href: 'files/code/' + file, name: file, see: () => openCode(ids), label: '看程式碼' });
      }
      (e.files || []).forEach(f => all.push({ year: e.year, kind: /\.pdf$/i.test(f.href) ? 'PDF' : '程式碼', title: f.name, info: e.title, href: f.href }));
    }
    const pick = { year: '全部', kind: '全部' }, total = $('#total');
    const draw = () => {
      const rows = all.filter(f => (pick.year === '全部' || f.year === pick.year) && (pick.kind === '全部' || f.kind === pick.kind));
      total.textContent = `${rows.length} 個檔案`;
      shelf.replaceChildren(...(rows.length ? rows.map(f => {
        const a = el('a', { href: f.href, download: f.name || '', textContent: '下載' }); a.setAttribute('aria-label', `下載${f.title}`);
        const r = el('div', { className: 'row' + (f.kind === 'PDF' ? ' big' : '') }, el('b', { textContent: f.title }), el('span', { textContent: `${f.year}  ${f.info}` }));
        if (f.see) { const b = el('button', { type: 'button', textContent: f.label, onclick: f.see }); b.setAttribute('aria-label', f.label + '：' + f.title); r.append(b); } else r.append(el('i'));
        r.append(a); return r;
      }) : [el('p', { className: 'todo', textContent: '這裡還沒有檔案' })]));
    };
    const bar = (key, opts) => {
      const g = $(`[data-filter=${key}]`);
      opts.forEach(o => { const b = el('button', { type: 'button', textContent: o }); b.setAttribute('aria-pressed', o === pick[key]); b.onclick = () => { pick[key] = o; $$('button', g).forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); }; g.append(b); });
    };
    bar('year', ['全部', ...YEARS]); bar('kind', ['全部', 'PDF', '程式碼']); draw();
  }
})();
