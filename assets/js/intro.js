/* 載入動畫：星點聚成銀河，再拼出名字，最後往外炸開露出網頁。點一下、按任意鍵或「跳過」可略過 */
(function () {
  const root = document.documentElement, box = document.getElementById('intro');
  if (!root.classList.contains('intro')) { box.remove(); return; }

  const cv = box.querySelector('canvas'), c = cv.getContext('2d'), bar = box.querySelector('i');
  const COLORS = ['#ffffff', '#7fd4ff', '#5cf0c0', '#63fe13', '#ffb27a'], TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wait = ms => new Promise(r => setTimeout(r, ms));
  const inOut = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, outExpo = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);

  // 和首頁大名同樣式、同位置的隱形字，用來量星點要落在哪裡
  const word = document.querySelector('.foot-name').textContent.trim();
  const name = document.createElement('p'); name.className = 'hero-name'; name.setAttribute('aria-hidden', 'true');
  [...word].forEach(ch => { const s = document.createElement('span'); s.textContent = ch; name.append(s); });
  box.prepend(name);

  /* ---------- 真正的載入進度 ---------- */
  const jobs = [document.fonts.load('900 100px "Noto Serif TC"', word + '衛道中學習歷程檔案'), document.fonts.load('700 16px "Albert Sans"', 'a'),
    ...[...document.querySelectorAll('main img:not([loading=lazy])')].map(i => i.decode ? i.decode() : 0)];
  let done = 0, ready = false, shown = 0;
  jobs.forEach(j => Promise.resolve(j).catch(() => {}).then(() => { done++; }));
  Promise.race([Promise.allSettled(jobs), wait(4500)]).then(() => { ready = true; });

  let W, H, D, stars = [], ink = [], font = '', edge = 0, cx, cy, R, unit = 2;
  const size = () => {
    D = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    cv.width = W * D; cv.height = H * D; R = Math.hypot(W, H) * .42;
  };
  const makeStars = () => {
    size(); const n = W <= 820 ? 4200 : 9000;
    stars = Array.from({ length: n }, (_, i) => {
      const k = Math.pow(Math.random(), .62), noise = (Math.random() - .5) * (.9 + k * .9) * (i % 5 ? Math.random() : 2.4);
      return { k, a: (i % 3) * TAU / 3 + k * 4.6 + noise, w: 1.15 / (.28 + k), far: 2.2 + Math.random() * 2.6, d: Math.random(), c: k < .16 ? 4 : i % 17 === 0 ? 3 : i % 3, s: .9 + Math.random() * Math.random() * 2.4, v: .5 + Math.random() * 1.6, tx: 0, ty: 0 };
    }).sort((a, b) => a.c - b.c);
  };
  /* 把名字畫在看不見的畫布上，取出有墨的點 */
  const aim = () => {
    const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d', { willReadFrequently: true });
    const st = getComputedStyle(name), fs = parseFloat(st.fontSize), lh = parseFloat(st.lineHeight);
    x.font = `900 ${fs}px "Noto Serif TC",serif`; x.lineWidth = fs * .022; x.fillStyle = x.strokeStyle = '#fff';
    font = x.font; edge = x.lineWidth; ink = [];
    [...name.children].forEach(s => {
      const r = s.getBoundingClientRect(), m = x.measureText(s.textContent), A = m.fontBoundingBoxAscent, B = m.fontBoundingBoxDescent;
      const y = r.top + (r.height - lh) / 2 + (lh - A - B) / 2 + A; x.fillText(s.textContent, r.left, y); x.strokeText(s.textContent, r.left, y); ink.push([s.textContent, r.left, y]);
    });
    const b = name.getBoundingClientRect(), x0 = Math.max(0, Math.floor(b.left)), y0 = Math.max(0, Math.floor(b.top)), w = Math.min(W - x0, Math.ceil(b.width)), h = Math.min(H - y0, Math.ceil(b.height));
    const px = x.getImageData(x0, y0, w, h).data; let area = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 120) area++;
    unit = Math.max(1.2, Math.sqrt(area / stars.length)); const pts = [];
    for (let yy = 0; yy < h; yy += unit) for (let xx = 0; xx < w; xx += unit) if (px[(Math.floor(yy) * w + Math.floor(xx)) * 4 + 3] > 120) pts.push([x0 + xx, y0 + yy]);
    if (!pts.length) pts.push([W / 2, H / 2]);
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
    stars.forEach((s, i) => { [s.tx, s.ty] = pts[i % pts.length]; });
    cx = b.left + b.width / 2; cy = b.top + b.height / 2;
  };

  let t = 0, last = 0, gather = -1, exit = -1, skip = false;
  const leave = () => { skip = true; };
  box.addEventListener('click', leave); addEventListener('keydown', leave, { once: true });

  const back = alpha => {
    const g = c.createRadialGradient(W * .56, H * .4, 0, W * .56, H * .4, R * 1.5); g.addColorStop(0, '#143a5c'); g.addColorStop(.5, '#0b1a33'); g.addColorStop(1, '#070d1c');
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = alpha; c.fillStyle = g; c.fillRect(0, 0, W, H);
  };
  const finish = () => { root.classList.remove('intro', 'intro-out'); removeEventListener('keydown', leave); removeEventListener('resize', resized); box.remove(); };
  const resized = () => { size(); aim(); };

  const frame = now => {
    if (!root.classList.contains('intro') && exit < 0) return finish();
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
    if (gather < 0 && ready && t > 1.15) { aim(); gather = t; }
    if (exit < 0 && (skip || (gather > 0 && t - gather > 2.05))) {
      exit = t; if (gather < 0) { cx = W / 2; cy = H / 2; }
      root.classList.add('intro-out'); root.classList.remove('intro'); dispatchEvent(new Event('intro-out'));
    }
    const out = exit < 0 ? 0 : clamp((t - exit) / 1.15, 0, 1), g = gather < 0 ? -1 : t - gather;
    c.setTransform(D, 0, 0, D, 0, 0);
    if (exit < 0) back(t < .1 ? 1 : .3);
    else {
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); back(1);
      const far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.15, r = inOut(clamp(out * 1.08, 0, 1)) * far;
      if (r > 1) {
        const h = c.createRadialGradient(cx, cy, r * .72, cx, cy, r); h.addColorStop(0, '#000'); h.addColorStop(1, 'transparent');
        c.globalCompositeOperation = 'destination-out'; c.fillStyle = h; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
        c.globalCompositeOperation = 'lighter';
        [[46, .07], [18, .16], [3, .8]].forEach(([w, al], i) => { c.globalAlpha = al * (1 - out); c.strokeStyle = COLORS[[1, 2, 0][i]]; c.lineWidth = w; c.beginPath(); c.arc(cx, cy, r * .93, 0, TAU); c.stroke(); });
      }
    }

    c.globalCompositeOperation = 'lighter';
    const inK = outExpo(clamp(t / 1.5, 0, 1)), gx = W * .5, gy = H * .42, tilt = -.38, ct = Math.cos(tilt), st = Math.sin(tilt), sweep = g < 1.25 ? -1 : (g - 1.25) / .6;
    // 銀河中心的光
    const core = clamp(t * 1.6, 0, 1) * (g < 0 ? 1 : clamp(1 - g / .6, 0, 1)) * (exit < 0 ? 1 : 0);
    if (core) {
      c.save(); c.translate(gx, gy); c.rotate(tilt); c.scale(1, .5); const q = c.createRadialGradient(0, 0, 0, 0, 0, R * .5);
      q.addColorStop(0, 'rgb(255 236 205/.5)'); q.addColorStop(.18, 'rgb(255 170 110/.17)'); q.addColorStop(1, 'rgb(60 150 200/0)');
      c.globalAlpha = core * .55; c.fillStyle = q; c.beginPath(); c.arc(0, 0, R * .5, 0, TAU); c.fill(); c.restore();
    }
    let col = -1;
    for (const s of stars) {
      if (s.c !== col) { col = s.c; c.fillStyle = COLORS[col]; }
      const rad = s.k * R * (1 + (s.far - 1) * (1 - inK)), a = s.a + t * s.w, ux = Math.cos(a) * rad, uy = Math.sin(a) * rad * .4;
      let x = gx + ux * ct - uy * st, y = gy + ux * st + uy * ct, z = s.s, al = clamp(t * 2.5, 0, 1) * (.5 + .5 * (1 - s.k));
      if (g >= 0) {
        const p = inOut(clamp((g - s.d * .42) / .85, 0, 1)), curl = Math.sin(p * Math.PI) * 60 * (s.d - .5);
        x += (s.tx - x) * p + curl; y += (s.ty - y) * p - curl; z += (unit * .92 - z) * p; al += (.86 - al) * p;
        if (p === 1 && sweep >= 0) { const glow = 1 - Math.abs((s.tx - cx) / (W * .3) - (sweep * 2.6 - 1.3)) * 3; if (glow > 0) { z += glow * 1.4; al = 1; } }
      }
      if (out) {
        const dx = x - cx, dy = y - cy, q = out * out * s.v * 5.2; const nx = x + dx * q + (s.d - .5) * 260 * out * out, ny = y + dy * q + (s.s - 1.2) * 260 * out * out;
        al *= 1 - out; if (al <= .01 || nx < -20 || ny < -20 || nx > W + 20 || ny > H + 20) continue;
        c.globalAlpha = al; c.fillRect(nx, ny, z + out * 1.2, z + out * 1.2); continue;
      }
      if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
      c.globalAlpha = al; c.fillRect(x, y, z, z);
    }
    // 星點到位後，補上清楚的字
    const solid = g < 0 ? 0 : clamp((g - 1.05) / .45, 0, 1) * (1 - clamp(out * 5, 0, 1));
    if (solid) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = solid; c.font = font; c.lineWidth = edge; c.fillStyle = c.strokeStyle = '#fff'; for (const [ch, x, y] of ink) { c.fillText(ch, x, y); c.strokeText(ch, x, y); } }
    shown += (Math.min(done / jobs.length, clamp(t / 2.6, 0, 1)) - shown) * Math.min(1, dt * 7); if (exit >= 0) shown = 1;
    bar.style.transform = `scaleX(${shown})`;
    if (out >= 1) return finish();
    requestAnimationFrame(frame);
  };
  makeStars(); cx = W / 2; cy = H / 2; addEventListener('resize', resized);
  requestAnimationFrame(now => { last = now; frame(now); });
})();
