/* 十件作品的網頁版。每個模擬都回傳 { step(dt), draw(c,w,h,a), set?, act?, drag?, grab? }
   a = 舞台範圍 { cx, cy, s, m }，m 代表手機版面 */
(function () {
  const TAU = Math.PI * 2, { sin, cos, sqrt, min, max, abs, floor, hypot, atan2, tan } = Math;
  const GREEN = '#63fe13', INK = '#101110';
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => min(b, max(a, v));

  function ball(c, x, y, r, rgb, alpha = 1) {
    if (r <= 0 || alpha <= 0) return;
    const [R, G, B] = rgb, g = c.createRadialGradient(x - r * .35, y - r * .4, r * .05, x, y, r);
    g.addColorStop(0, `rgb(${lerp(R, 255, .75)},${lerp(G, 255, .75)},${lerp(B, 255, .75)})`);
    g.addColorStop(.35, `rgb(${R},${G},${B})`);
    g.addColorStop(1, `rgb(${R * .42},${G * .42},${B * .42})`);
    c.globalAlpha = alpha; c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
  function line(c, pts, col, w, alpha = 1) {
    if (pts.length < 2) return;
    c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round';
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.stroke(); c.globalAlpha = 1;
  }
  function arrow2(c, x, y, dx, dy, col, w) {
    const l = hypot(dx, dy); if (l < 4) return;
    const ux = dx / l, uy = dy / l, h = w * 3.4;
    c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx - ux * h * .8, y + dy - uy * h * .8); c.stroke();
    c.beginPath(); c.moveTo(x + dx, y + dy);
    c.lineTo(x + dx - ux * h - uy * h * .5, y + dy - uy * h + ux * h * .5);
    c.lineTo(x + dx - ux * h + uy * h * .5, y + dy - uy * h - ux * h * .5); c.fill();
  }
  const turn = (p, yaw, pitch) => {
    const x = p[0] * cos(yaw) + p[2] * sin(yaw), z = -p[0] * sin(yaw) + p[2] * cos(yaw);
    return [x, p[1] * cos(pitch) - z * sin(pitch), p[1] * sin(pitch) + z * cos(pitch)];
  };

  /* 萬有引力軌道，開場與行星軌道共用。單位：AU、年，GM = 4π² */
  const GM = 4 * Math.PI * Math.PI;
  const BODIES = [
    { name: '水星', a: .387, e: .2, r: 3, rgb: [190, 190, 190] },
    { name: '金星', a: .723, e: .01, r: 5, rgb: [255, 158, 40] },
    { name: '地球', a: 1, e: .02, r: 5.5, rgb: [40, 225, 235] },
    { name: '火星', a: 1.524, e: .09, r: 4.5, rgb: [255, 70, 50] },
    { name: '穀神星', a: 2.77, e: .08, r: 3.5, rgb: [240, 240, 240] },
    { name: '彗星', a: 2.2, e: .72, r: 3, rgb: [99, 254, 19] }
  ];
  function system(keep) {
    const ps = BODIES.map(b => {
      const rp = b.a * (1 - b.e);
      return { b, x: rp, y: 0, vx: 0, vy: sqrt(GM * (1 + b.e) / rp), trail: [], done: false };
    });
    let t = 0;
    return {
      ps,
      step(dt, onLap) {
        const n = Math.ceil(dt / .0008), h = dt / n;
        for (let i = 0; i < n; i++) {
          t += h;
          for (const p of ps) {
            let k = -GM / Math.pow(p.x * p.x + p.y * p.y, 1.5) * h / 2;
            p.vx += k * p.x; p.vy += k * p.y;
            const oy = p.y; p.x += p.vx * h; p.y += p.vy * h;
            k = -GM / Math.pow(p.x * p.x + p.y * p.y, 1.5) * h / 2;
            p.vx += k * p.x; p.vy += k * p.y;
            if (oy < 0 && p.y >= 0 && p.x > 0 && !p.done) { p.done = true; onLap && onLap(p, t); }
          }
        }
        for (const p of ps) { p.trail.push([p.x, p.y]); if (p.trail.length > keep) p.trail.shift(); }
      }
    };
  }

  const S = {};

  S.hero = () => {
    const sys = system(300);
    for (let i = 0; i < 260; i++) sys.step(.0045);
    let mx = 0, my = 0, tx = 0, ty = 0;
    return {
      point(x, y) { tx = x; ty = y; },
      step(dt) { sys.step(dt * .26); mx += (tx - mx) * min(1, dt * 3); my += (ty - my) * min(1, dt * 3); },
      draw2(back, front, w, h) {
        const u = max(w * .155, 108), cx = w * .6 + mx * 26, cy = h * .47 + my * 16, rot = -.3 + mx * .12, sq = .36 + my * .1;
        const pr = (x, y) => { const X = x * u, Y = -y * u * sq; return [cx + X * cos(rot) - Y * sin(rot), cy + X * sin(rot) + Y * cos(rot)]; };
        back.clearRect(0, 0, w, h); front.clearRect(0, 0, w, h);
        for (const p of sys.ps) {
          const col = `rgb(${p.b.rgb})`, T = p.trail;
          for (let i = 6; i < T.length; i += 6) {
            const seg = T.slice(i - 6, i + 1).map(q => pr(q[0], q[1]));
            line(T[i][1] > 0 ? back : front, seg, col, 1.6 + i / T.length * 2, i / T.length);
          }
        }
        const s = pr(0, 0), g = back.createRadialGradient(s[0], s[1], 0, s[0], s[1], u * .5);
        g.addColorStop(0, 'rgba(255,244,190,.95)'); g.addColorStop(.14, 'rgba(255,220,120,.55)'); g.addColorStop(1, 'rgba(255,200,90,0)');
        back.fillStyle = g; back.fillRect(s[0] - u, s[1] - u, u * 2, u * 2);
        for (const p of sys.ps) {
          const q = pr(p.x, p.y), near = 1 - p.y * .13;
          ball(p.y > 0 ? back : front, q[0], q[1], p.b.r * 2.1 * near * clamp(w / 1200, .7, 1.4), p.b.rgb);
        }
      }
    };
  };

  S.axes = () => {
    let yaw = -.6, grow = 0;
    const A = [[[1, 0, 0], [255, 45, 40], 'x'], [[0, 1, 0], [50, 84, 255], 'y'], [[0, 0, 1], [40, 225, 60], 'z']];
    return {
      step(dt) { yaw += dt * .35; grow = min(1, grow + dt * .8); },
      drag(dx) { yaw += dx * .008; },
      draw(c, w, h, a) {
        c.clearRect(0, 0, w, h);
        const u = a.s * .5, g = 1 - Math.pow(1 - grow, 3), ox = a.cx, oy = a.cy + a.s * .16, items = [];
        const pr = p => { const q = turn(p, yaw, .42), k = 4 / (4 - q[2]); return [ox + q[0] * u * k, oy - q[1] * u * k, k, q[2]]; };
        // 地面點陣
        for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
          const q = pr([i / 4, 0, j / 4]); c.fillStyle = '#fff'; c.globalAlpha = .34 * max(0, 1 - hypot(i, j) / 8);
          c.beginPath(); c.arc(q[0], q[1], 1.5 * q[2], 0, TAU); c.fill();
        }
        c.globalAlpha = 1;
        const o = pr([0, 0, 0]);
        for (const [v, rgb, n] of A) {
          const e = pr(v.map(x => x * g)), m = pr(v.map(x => x * g * .8));
          items.push([e[3] / 2, () => {
            const lw = a.s * .034 * (o[2] + m[2]) / 2, dx = e[0] - m[0], dy = e[1] - m[1], l = hypot(m[0] - o[0], m[1] - o[1]) || 1;
            const nx = -(m[1] - o[1]) / l, ny = (m[0] - o[0]) / l, gr = c.createLinearGradient(o[0] - nx * lw, o[1] - ny * lw, o[0] + nx * lw, o[1] + ny * lw);
            gr.addColorStop(0, `rgb(${rgb.map(x => x * .4)})`); gr.addColorStop(.5, `rgb(${rgb})`); gr.addColorStop(1, `rgb(${rgb.map(x => x * .4)})`);
            c.strokeStyle = gr; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(m[0], m[1]); c.stroke();
            c.fillStyle = gr; c.beginPath(); c.moveTo(m[0] + nx * lw * 1.15, m[1] + ny * lw * 1.15); c.lineTo(m[0] + dx, m[1] + dy); c.lineTo(m[0] - nx * lw * 1.15, m[1] - ny * lw * 1.15); c.fill();
          }]);
          items.push([e[3], () => {
            ball(c, e[0], e[1], u * .1 * e[2], rgb);
            c.fillStyle = '#fff'; c.font = `700 ${max(18, a.s * .045)}px "Albert Sans"`; c.textAlign = 'center';
            const l = hypot(e[0] - o[0], e[1] - o[1]) || 1, k = u * .2 * e[2];
            c.fillText(n, e[0] + (e[0] - o[0]) / l * k, e[1] + (e[1] - o[1]) / l * k + 8);
          }]);
        }
        items.sort((p, q) => p[0] - q[0]).forEach(i => i[1]());
      }
    };
  };

  S.rise = api => {
    let n = 0, acc = 0, brk = true, wait = 0;
    return {
      act(k, el) { brk = !brk; el.setAttribute('aria-pressed', brk); n = 0; wait = 0; },
      step(dt) {
        if (brk && n >= 100) { wait += dt; api.out('opacity <= 0，程式停下來了'); if (wait > 2.8) { n = 0; wait = 0; } return; }
        acc += dt * 60; while (acc >= 1) { n++; acc--; }
        const op = 1 - n * .01;
        api.out(op > 0 ? `y = ${(n * .1).toFixed(1)}  radius = ${(2 + n * .01).toFixed(2)}  opacity = ${op.toFixed(2)}` : `球不見了，迴圈還在跑：第 ${n} 圈`);
      },
      draw(c, w, h, a) {
        c.clearRect(0, 0, w, h);
        const u = a.s / 15.5, y0 = a.cy + a.s * .35;
        for (let i = 0; i <= min(n, 99); i += 9) {
          c.strokeStyle = '#008f96'; c.globalAlpha = .65 * (1 - i * .01); c.lineWidth = 1.5;
          c.beginPath(); c.arc(a.cx, y0 - i * .1 * u, (2 + i * .01) * u, 0, TAU); c.stroke();
        }
        c.globalAlpha = 1;
        ball(c, a.cx, y0 - n * .1 * u, (2 + n * .01) * u, [0, 205, 210], clamp(1 - n * .01, 0, 1));
      }
    };
  };

  S.projectile = api => {
    let vx0 = 10, vy0 = 15, broken = false, old = [], p, wait, acc = 0;
    const start = () => { p = { x: -20, y: -8, vx: vx0, vy: vy0, pts: [[-20, -8]], live: true }; wait = 0; };
    start();
    const again = () => { if (p.pts.length > 8) { old.push(p.pts); if (old.length > 5) old.shift(); } start(); };
    return {
      set(k, v) { if (k === 'vx') vx0 = v; else vy0 = v; again(); },
      act(k, el) { broken = !broken; el.setAttribute('aria-pressed', broken); old = []; start(); },
      step(dt) {
        if (!p.live) { wait += dt; if (wait > 2.6) again(); return; }
        acc += dt * 100;
        while (acc >= 1 && p.live) {
          acc--; p.x += p.vx * .01; p.y += p.vy * .01; if (!broken) p.vy -= .1;
          p.pts.push([p.x, p.y]);
          if (p.y < -9 || p.y > 45) p.live = false;
        }
        api.out(broken ? `vy 一直是 ${p.vy.toFixed(1)}，球不會掉下來` : `vx = ${p.vx.toFixed(1)}  vy = ${p.vy.toFixed(1)}`);
      },
      draw(c, w, h, a) {
        c.clearRect(0, 0, w, h);
        const u = a.m ? w / 47 : w * .6 / 47, x0 = a.m ? w * .5 : w - 24.5 * u, gy = a.cy + a.s * .34;
        const P = q => [x0 + q[0] * u, gy - (q[1] + 10) * u];
        c.fillStyle = INK; c.fillRect(a.m ? 0 : x0 - 23 * u, gy, w, max(3, u * .4));
        old.forEach((t, i) => line(c, t.map(P), INK, 2, .14 + i * .07));
        line(c, p.pts.map(P), INK, max(3, u * .26));
        const q = P([p.x, p.y]);
        if (p.live) { arrow2(c, q[0], q[1], p.vx * u * .6, 0, '#c4006a', 4); arrow2(c, q[0], q[1], 0, -p.vy * u * .6, '#0032d6', 4); }
        ball(c, q[0], q[1], max(7, u), [20, 40, 24]);
      }
    };
  };

  S.box = api => {
    let sp = 1.2, p = [.1, .2, -.3], v = [.82, .61, .48], trail = [], flash = [0, 0, 0, 0, 0, 0], hits = 0;
    const r = .09, lim = 1 - r;
    return {
      set(k, x) { sp = x; },
      act() { const a = Math.random() * TAU, z = Math.random() * 1.2 - .6, q = sqrt(1 - z * z); v = [q * cos(a) * 1.1, q * sin(a) * 1.1, z * 1.1]; trail = []; },
      step(dt) {
        for (let i = 0; i < 3; i++) {
          p[i] += v[i] * dt * sp;
          if (abs(p[i]) > lim && p[i] * v[i] > 0) { p[i] = lim * Math.sign(p[i]); v[i] = -v[i]; flash[i * 2 + (p[i] > 0 ? 1 : 0)] = 1; hits++; }
        }
        flash = flash.map(f => max(0, f - dt * 2.4));
        trail.push([...p]); if (trail.length > 60) trail.shift();
        api.out(`撞牆 ${hits} 次  v = (${v.map(x => (x * sp).toFixed(1)).join(', ')})`);
      },
      draw(c, w, h, a) {
        const R = a.m ? 3 : 3.1, bh = a.m ? a.s * .34 : a.s * .3, bx = a.cx, by = a.cy;
        const at = (x, y, z) => { // z: 1 近、-1 遠
          const d = (1 - z) / 2, q = 1 / (1 + d * (R - 1)), k = (1 - q) / (1 - 1 / R);
          return [lerp(w / 2, bx, k) + x * lerp(w / 2, bh, k), lerp(h / 2, by, k) - y * lerp(h / 2, bh, k), lerp(min(w, h) / 2, bh, k)];
        };
        const face = (cs, base, f, dark) => {
          const P = cs.map(q => at(...q)), m1 = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], m2 = [(P[2][0] + P[3][0]) / 2, (P[2][1] + P[3][1]) / 2];
          const g = c.createLinearGradient(m1[0], m1[1], m2[0], m2[1]), t = x => `rgb(${base.map(b => lerp(b * x, 255, f * .35))})`;
          g.addColorStop(0, t(1)); g.addColorStop(1, t(dark)); c.fillStyle = g;
          c.beginPath(); P.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill();
        };
        face([[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]], [122, 4, 8], flash[0], .52);
        face([[1, -1, 1], [1, 1, 1], [1, 1, -1], [1, -1, -1]], [160, 6, 10], flash[1], .5);
        face([[-1, -1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1]], [16, 18, 150], flash[2], .55);
        face([[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [8, 9, 82], flash[3], .5);
        face([[-1, 1, -1], [1, 1, -1], [1, -1, -1], [-1, -1, -1]], [236, 238, 235], flash[4], .84);
        const sh = at(p[0], -1, p[2]); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(sh[0], sh[1], r * sh[2] * 1.2, r * sh[2] * .35, 0, 0, TAU); c.fill();
        for (let i = 1; i < trail.length; i++) {
          const A = at(...trail[i - 1]), B = at(...trail[i]); line(c, [A, B], '#1fd31a', r * B[2] * .5 * i / trail.length, i / trail.length);
        }
        const q = at(...p); ball(c, q[0], q[1], r * q[2], [40, 220, 20]);
      }
    };
  };

  S.orbit = api => {
    let sp = .4; const sys = system(420);
    return {
      set(k, v) { sp = v; },
      step(dt) {
        sys.step(dt * sp, (p, t) => api.out(`${p.b.name}  T = ${t.toFixed(2)}  a = ${p.b.a.toFixed(2)}  T²/a³ = ${(t * t / Math.pow(p.b.a, 3)).toFixed(3)}`));
      },
      draw(c, w, h, a) {
        c.clearRect(0, 0, w, h);
        const u = a.s * .5 / 3, ox = a.cx + a.s * .05, oy = a.cy, P = q => [ox + q[0] * u, oy - q[1] * u * .78];
        const g = c.createRadialGradient(ox, oy, 0, ox, oy, u * .9);
        g.addColorStop(0, 'rgba(255,240,120,.9)'); g.addColorStop(.2, 'rgba(255,220,60,.3)'); g.addColorStop(1, 'rgba(255,220,60,0)');
        c.fillStyle = g; c.fillRect(ox - u, oy - u, u * 2, u * 2);
        ball(c, ox, oy, u * .16, [255, 226, 30]);
        const fs = a.m ? 13 : 16;
        for (const p of sys.ps) {
          const T = p.trail, col = `rgb(${p.b.rgb})`;
          for (let i = 8; i < T.length; i += 8) line(c, T.slice(i - 8, i + 1).map(P), col, 2.2, .15 + .85 * i / T.length);
          const q = P([p.x, p.y]); ball(c, q[0], q[1], p.b.r * (a.m ? 1 : 1.6), p.b.rgb);
          c.fillStyle = '#fff'; c.font = `600 ${fs}px "Noto Sans TC"`; c.textAlign = 'left'; c.fillText(p.b.name, q[0] + 13, q[1] - 10);
        }
      }
    };
  };

  S.fourier = () => {
    // 火箭輪廓（右半邊），左右鏡射後重新取樣
    const half = [[0, 1], [.1, .9], [.19, .7], [.25, .45], [.26, .1], [.25, -.28], [.4, -.42], [.58, -.64], [.62, -.95], [.42, -.82], [.24, -.72], [.17, -.72], [.2, -.86], [.1, -.8], [0, -1.02]];
    const poly = half.concat(half.slice(1, -1).reverse().map(p => [-p[0], p[1]]));
    const M = 256, pts = []; let L = 0; const seg = poly.map((p, i) => { const q = poly[(i + 1) % poly.length], l = hypot(q[0] - p[0], q[1] - p[1]); L += l; return l; });
    for (let i = 0, j = 0, base = 0; i < M; i++) {
      const d = i / M * L; while (d > base + seg[j]) base += seg[j++];
      const p = poly[j], q = poly[(j + 1) % poly.length], t = (d - base) / seg[j]; pts.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
    }
    const F = [];
    for (let k = -32; k <= 32; k++) {
      if (!k) continue; let re = 0, im = 0;
      pts.forEach((p, n) => { const f = -TAU * k * n / M; re += p[0] * cos(f) - p[1] * sin(f); im += p[0] * sin(f) + p[1] * cos(f); });
      F.push({ k, A: hypot(re, im) / M, p: atan2(im, re) });
    }
    F.sort((a, b) => b.A - a.A);
    const c0 = pts.reduce((s, p) => [s[0] + p[0] / M, s[1] + p[1] / M], [0, 0]);
    let K = 24, t = 0, N = 400, path = [];
    const at = th => { let x = c0[0], y = c0[1]; for (let i = 0; i < K; i++) { const f = F[i]; x += f.A * cos(f.k * th + f.p); y += f.A * sin(f.k * th + f.p); } return [x, y]; };
    const build = () => { path = []; for (let j = 0; j <= N; j++) path.push(at(j / N * TAU)); };
    build();
    return {
      set(k, v) { K = v; build(); },
      step(dt) { t += dt / 8; if (t > 1.45) t = 0; },
      draw(c, w, h, a) {
        c.clearRect(0, 0, w, h);
        const u = a.s * .46, P = q => [a.cx + q[0] * u, a.cy - q[1] * u], T = min(1, t), th = T * TAU;
        line(c, path.map(P), '#101110', 1.2, .2);
        line(c, path.slice(0, floor(T * N) + 1).map(P), '#00857c', max(4, a.s * .009));
        if (t < 1) {
          let x = c0[0], y = c0[1];
          for (let i = 0; i < K; i++) {
            const f = F[i], q = P([x, y]); x += f.A * cos(f.k * th + f.p); y += f.A * sin(f.k * th + f.p);
            c.strokeStyle = INK; c.globalAlpha = i < 14 ? .4 : .15; c.lineWidth = 1.2; c.beginPath(); c.arc(q[0], q[1], f.A * u, 0, TAU); c.stroke();
            line(c, [q, P([x, y])], INK, 2, .8);
          }
          const q = P([x, y]); ball(c, q[0], q[1], max(6, a.s * .013), [0, 160, 150]);
        }
      }
    };
  };

  S.maze = api => {
    const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    let rows = 9, cols = 11, level = 1, sp = 14, grid, log, moves, phase, t;
    function make() {
      grid = Array.from({ length: rows }, () => Array(cols).fill(1)); log = [[1, 1]];
      const done = grid.map(r => r.slice()), stack = [[1, 1]]; done[1][1] = 0;
      while (stack.length) {
        const [r, c] = stack[stack.length - 1], nb = [];
        for (const d of DIRS) { const nr = r + d[0] * 2, nc = c + d[1] * 2; if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && done[nr][nc] === 1) nb.push([nr, nc, d[0], d[1]]); }
        if (nb.length) {
          const k = nb[floor(Math.random() * nb.length)]; done[r + k[2]][c + k[3]] = 0; done[k[0]][k[1]] = 0;
          log.push([r + k[2], c + k[3]], [k[0], k[1]]); stack.push([k[0], k[1]]);
        } else stack.pop();
      }
      // 深度優先走到終點，走錯的路也記下來
      const seen = grid.map(r => r.map(() => false)), path = [[1, 1]]; moves = [[1, 1]]; seen[1][1] = true;
      while (path.length) {
        const [r, c] = path[path.length - 1]; if (r === rows - 2 && c === cols - 2) break;
        let moved = false;
        for (const d of DIRS) { const nr = r + d[0], nc = c + d[1]; if (done[nr][nc] === 0 && !seen[nr][nc]) { seen[nr][nc] = true; path.push([nr, nc]); moves.push([nr, nc]); moved = true; break; } }
        if (!moved) { path.pop(); if (path.length) moves.push(path[path.length - 1]); }
      }
      phase = 0; t = 0;
    }
    const next = () => { level++; rows = min(rows + 2, 25); cols = min(cols + 2, 35); make(); };
    make();
    return {
      set(k, v) { sp = v; }, act: next,
      step(dt) {
        if (phase === 0) { t += dt * log.length / 1.8; while (log.length && t >= 1) { const q = log.shift(); grid[q[0]][q[1]] = 0; t--; } if (!log.length) { phase = 1; t = 0; } }
        else if (phase === 1) { t += dt * sp; if (t >= moves.length - 1) { t = moves.length - 1; phase = 2; } }
        else { t += dt * .0001; phase += dt; if (phase > 5) next(); }
        api.out(`第 ${level} 關（${rows} × ${cols}）  ${phase === 0 ? '產生迷宮中' : '步數：' + floor(t)}${phase >= 2 ? '，過關' : ''}`);
      },
      draw(c, w, h, a) {
        c.clearRect(0, 0, w, h);
        const q = .8, k = min((a.m ? w * .92 : a.s * 1.14) / cols, a.s * .9 / (rows * q)), H = k * .5, x0 = a.cx - cols * k / 2, y0 = a.cy - rows * k * q / 2 + H / 2;
        c.fillStyle = '#2b2e2b'; c.fillRect(x0, y0, cols * k, rows * k * q);
        c.fillStyle = GREEN; c.fillRect(x0 + (cols - 2) * k, y0 + (rows - 2) * k * q, k, k * q);
        for (let r = 0; r < rows; r++) {
          c.fillStyle = '#8e948d'; for (let i = 0; i < cols; i++) if (grid[r][i] && !(grid[r + 1] && grid[r + 1][i])) c.fillRect(x0 + i * k - .3, y0 + (r + 1) * k * q - H, k + .6, H);
          c.fillStyle = '#f3f5f1'; for (let i = 0; i < cols; i++) if (grid[r][i]) c.fillRect(x0 + i * k - .3, y0 + r * k * q - H - .3, k + .6, k * q + .6);
        }
        if (phase > 0) {
          const P = m => [x0 + (m[1] + .5) * k, y0 + (m[0] + .5) * k * q], i = min(floor(t), moves.length - 1), f = t - i;
          const pts = moves.slice(0, i + 1).map(P), m = moves[i + 1]; let e = pts[pts.length - 1];
          if (m && f > 0) { const z = P(m); e = [lerp(e[0], z[0], f), lerp(e[1], z[1], f)]; pts.push(e); }
          line(c, pts, '#ff2a1f', k * .16); ball(c, e[0], e[1], k * .27, [255, 42, 31]);
        }
      }
    };
  };

  S.sling = api => {
    const SX = 7, SY = 6, g = -10, R = .75, TR = .8, TX = 28, TY = 10.4, GROUND = 0;
    let st = 'idle', t = 0, P, b, T, trail, v, auto = true, hint = '往後拖曳小鳥，放開就發射', geo = { u: 10, x0: 0, gy: 0 };
    const reset = () => { st = 'idle'; t = 0; P = [SX - 6, SY - 4]; b = { x: SX, y: SY, vx: 0, vy: 0, down: false }; T = { x: TX, y: TY, vx: 0, vy: 0, rot: 0, down: false, hit: false }; trail = []; };
    reset();
    const solve = p => {
      const th = atan2(SY - p[1], SX - p[0]), dx = TX - p[0], dy = TY - p[1], den = 2 * cos(th) ** 2 * (dx * tan(th) - dy);
      return { th, v: SX - p[0] > .3 && den > .02 ? sqrt(-g * dx * dx / den) : null };
    };
    const launch = () => {
      const r = solve(P); v = r.v && r.v < 70 ? r.v : null;
      const s = v || 16; b.vx = s * cos(r.th); b.vy = s * sin(r.th); st = 'fly'; t = 0;
      hint = v ? `發射角度 = ${(r.th * 180 / Math.PI).toFixed(1)} 度  速度 = ${v.toFixed(1)}` : '這個角度打不到目標，再往下拉一點';
    };
    return {
      act() { if (st !== 'idle') reset(); st = 'pull'; t = 0; },
      grab(x, y) {
        const q = [geo.x0 + b.x * geo.u, geo.gy - b.y * geo.u];
        if (hypot(x - q[0], y - q[1]) > max(44, geo.u * 3)) return false;
        if (st === 'fly' || st === 'hit') reset();
        st = 'drag'; auto = false; return true;
      },
      move(x, y) {
        let px = (x - geo.x0) / geo.u - SX, py = (geo.gy - y) / geo.u - SY; const l = hypot(px, py), m = min(1, 8.5 / (l || 1));
        P = [SX + px * m, max(R, SY + py * m)]; b.x = P[0]; b.y = P[1];
        const r = solve(P); hint = r.v && r.v < 70 ? `角度 ${(r.th * 180 / Math.PI).toFixed(1)} 度，需要速度 ${r.v.toFixed(1)}` : '這個角度打不到目標';
        api.out(hint);
      },
      release() { if (st === 'drag') launch(); },
      step(dt) {
        t += dt;
        if (st === 'idle') { if (auto && t > 2.4) { st = 'pull'; t = 0; } }
        else if (st === 'pull') { const i = min(1, t); b.x = lerp(SX, P[0], i); b.y = lerp(SY, P[1], i); if (t > 1.5) { b.x = P[0]; b.y = P[1]; launch(); } }
        else if (st === 'fly' || st === 'hit') {
          let left = dt;
          while (left > 0) {
            const h = min(left, .005); left -= h;
            if (!b.down) { b.vy += g * h; b.x += b.vx * h; b.y += b.vy * h; if (st === 'fly') trail.push([b.x, b.y]); if (b.y <= R) { b.y = R; b.down = true; } }
            if (st === 'fly' && hypot(b.x - T.x, b.y - T.y) <= R + TR) { st = 'hit'; T.hit = true; T.vx = b.vx * .6; T.vy = 8; b.vx *= .2; b.vy = 0; t = 0; hint += '，命中'; }
            if (st === 'hit' && !T.down) { T.vy += g * h; T.x += T.vx * h; T.y += T.vy * h; T.rot += h * 5; if (T.y <= TR) { T.y = TR; T.down = true; } }
          }
          if ((st === 'hit' && T.down && b.down || st === 'fly' && b.down) && t > 4.2) reset();
        }
        api.out(hint);
      },
      draw(c, w, h, a) {
        const u = a.m ? w * .95 / 36 : w * .57 / 36, x0 = a.m ? w * .03 : w * .42, gy = a.m ? h * .44 : h * .86; geo = { u, x0, gy };
        const X = x => x0 + x * u, Y = y => gy - y * u; c.clearRect(0, 0, w, h);
        c.fillStyle = '#7fd35c'; c.fillRect(0, gy, w, h - gy); c.fillStyle = '#2e7a1d'; c.fillRect(0, gy, w, max(4, u * .45));
        c.fillStyle = '#6f7671'; c.fillRect(X(TX - .7), Y(TY - TR), u * 1.4, (TY - TR) * u); c.fillStyle = '#4c524e'; c.fillRect(X(TX - .7), Y(TY - TR), u * .4, (TY - TR) * u);
        if (st === 'drag' && solve(P).v) { // 預測軌跡
          const r = solve(P); c.fillStyle = INK; for (let i = 1; i < 40; i++) { const s = i * .07, x = P[0] + r.v * cos(r.th) * s, y = P[1] + r.v * sin(r.th) * s + g * s * s / 2; if (x > TX) break; c.globalAlpha = .55; c.beginPath(); c.arc(X(x), Y(y), 2.4, 0, TAU); c.fill(); } c.globalAlpha = 1;
        }
        line(c, trail.map(q => [X(q[0]), Y(q[1])]), '#fff', max(3, u * .22));
        const held = st === 'idle' || st === 'pull' || st === 'drag', bx = held ? b.x : SX, by = held ? b.y : SY, band = max(3, u * .34);
        line(c, [[X(SX + 1.2), Y(SY + .2)], [X(bx), Y(by)]], '#3a1c10', band);
        line(c, [[X(SX), Y(0)], [X(SX), Y(SY - 2)]], '#7a4420', u * .75);
        line(c, [[X(SX - 1.2), Y(SY + .3)], [X(SX), Y(SY - 2)], [X(SX + 1.2), Y(SY + .3)]], '#7a4420', u * .62);
        const bq = [X(b.x), Y(b.y)], rr = R * u * 1.25; ball(c, bq[0], bq[1], rr, [99, 235, 25]);
        c.fillStyle = '#ff9a1f'; c.beginPath(); c.moveTo(bq[0] + rr * .8, bq[1] - rr * .22); c.lineTo(bq[0] + rr * 1.65, bq[1] + rr * .08); c.lineTo(bq[0] + rr * .8, bq[1] + rr * .4); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(bq[0] + rr * .4, bq[1] - rr * .32, rr * .3, 0, TAU); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(bq[0] + rr * .48, bq[1] - rr * .3, rr * .14, 0, TAU); c.fill();
        line(c, [[X(SX - 1.2), Y(SY + .2)], [X(bx - R * .6), Y(by)]], '#3a1c10', band);
        c.save(); c.translate(X(T.x), Y(T.y)); c.rotate(T.rot); ball(c, 0, 0, TR * u * 1.2, T.hit ? [240, 30, 25] : [250, 250, 245]);
        c.fillStyle = INK; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * TR * u * .42, -TR * u * .2, max(1.5, TR * u * .16), 0, TAU); c.fill(); } c.restore();
      }
    };
  };

  S.tesseract = () => {
    const V = [], E = []; for (let i = 0; i < 16; i++) V.push([0, 1, 2, 3].map(b => i >> b & 1 ? 1 : -1));
    for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) { let d = 0; for (let k = 0; k < 4; k++) if (V[i][k] !== V[j][k]) d++; if (d === 1) E.push([i, j]); }
    let xw = .5, yz = .2, yaw = .5, sp = .5;
    return {
      set(k, v) { sp = v; }, drag(dx) { yaw += dx * .008; },
      step(dt) { xw += dt * sp; yz += dt * sp * .6; yaw += dt * .08; },
      draw(c, w, h, a) {
        c.clearRect(0, 0, w, h); const u = a.s * .205, d = 3;
        const Q = V.map(([x, y, z, W]) => {
          const xr = x * cos(xw) - W * sin(xw), wr = x * sin(xw) + W * cos(xw), yr = y * cos(yz) - z * sin(yz), zr = y * sin(yz) + z * cos(yz), k = d / (d - wr);
          const q = turn([xr * k, yr * k, zr * k], yaw, .35), f = 9 / (9 - q[2]); return [a.cx + q[0] * u * f, a.cy - q[1] * u * f, q[2], k];
        });
        E.map(([i, j]) => [Q[i], Q[j]]).sort((p, q) => p[0][2] + p[1][2] - q[0][2] - q[1][2]).forEach(([p, q]) => {
          const m = (p[3] + q[3]) / 2, z = clamp(((p[2] + q[2]) / 2 + 3) / 6, 0, 1), lw = a.s * .0085 * m;
          const col = `rgb(${lerp(0, 60, z)},${lerp(95, 250, z)},${lerp(105, 250, z)})`;
          line(c, [p, q], '#06171a', lw * 1.9); line(c, [p, q], col, lw);
          line(c, [p, q].map(e => [e[0] - lw * .16, e[1] - lw * .2]), '#eaffff', lw * .2, z * .75);
        });
        Q.forEach(q => ball(c, q[0], q[1], a.s * .0085 * q[3] * .9, [40, 225, 225]));
      }
    };
  };

  S.polygon = api => {
    let n, p, v, trail, sp = 1.2, kick = 0; const r = .05;
    const reset = () => { n = 3; p = [0, .1]; v = [.62, .79]; trail = []; };
    reset();
    const vert = i => { const a = Math.PI / 2 + i / n * TAU; return [cos(a), sin(a)]; };
    const edge = i => { const A = vert(i), B = vert(i + 1), l = hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uy = (B[1] - A[1]) / l; let nx = -uy, ny = ux; if (nx * -(A[0] + B[0]) + ny * -(A[1] + B[1]) < 0) { nx = -nx; ny = -ny; } return { A, nx, ny }; };
    return {
      set(k, x) { sp = x; }, act: reset,
      step(dt) {
        kick = max(0, kick - dt * 3); let left = dt * sp;
        while (left > 0) {
          const h = min(left, .006); left -= h; p[0] += v[0] * h; p[1] += v[1] * h; let hit = false;
          for (let i = 0; i < n; i++) {
            const e = edge(i), d = (p[0] - e.A[0]) * e.nx + (p[1] - e.A[1]) * e.ny, vn = v[0] * e.nx + v[1] * e.ny;
            if (d <= r && vn < 0) { v[0] -= 2 * vn * e.nx; v[1] -= 2 * vn * e.ny; hit = true; break; }
          }
          if (hit) {
            n++; kick = 1; if (n > 60) { reset(); break; }
            for (let i = 0; i < n; i++) { const e = edge(i), d = (p[0] - e.A[0]) * e.nx + (p[1] - e.A[1]) * e.ny; if (d < r) { p[0] += (r - d) * e.nx; p[1] += (r - d) * e.ny; } }
          }
        }
        trail.push([...p]); if (trail.length > 150) trail.shift(); api.out(`Sides: ${n}`);
      },
      draw(c, w, h, a) {
        c.clearRect(0, 0, w, h); const u = a.s * .48, P = q => [a.cx + q[0] * u, a.cy - q[1] * u];
        c.fillStyle = INK; c.globalAlpha = .1; c.font = `900 ${a.s * .46}px "Albert Sans"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, a.cx, a.cy + a.s * .02); c.textBaseline = 'alphabetic'; c.globalAlpha = 1;
        c.strokeStyle = INK; c.lineWidth = a.s * (.014 + kick * .012); c.lineJoin = 'round'; c.beginPath();
        for (let i = 0; i < n; i++) { const q = P(vert(i)); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.closePath(); c.stroke();
        c.fillStyle = INK; trail.forEach((q, i) => { if (i % 4) return; const z = P(q); c.globalAlpha = i / trail.length; c.beginPath(); c.arc(z[0], z[1], a.s * .005, 0, TAU); c.fill(); }); c.globalAlpha = 1;
        const q = P(p); ball(c, q[0], q[1], r * u, [0, 190, 205]);
      }
    };
  };

  /* Velastra 的物理示意：零重力漂流、發射後座力、碰撞 */
  S.drift = api => {
    let W = 0, H = 0, ship, rocks, shots = [], sparks = [], trail = [], shake = 0, flame = 0, auto = true, clock = 0, fl = true, juice = true, n = 0;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const rock = (x, y, r) => ({ x, y, r, vx: rnd(-26, 26), vy: rnd(-26, 26), a: rnd(0, TAU), va: rnd(-.5, .5), pts: Array.from({ length: 11 }, (_, i) => [i / 11 * TAU, rnd(.78, 1.08)]) });
    const wrap = (o, m) => { if (o.x < -m) o.x = W + m; if (o.x > W + m) o.x = -m; if (o.y < -m) o.y = H + m; if (o.y > H + m) o.y = -m; };
    const size = () => clamp(min(W, H) / 700, .55, 1.3);
    const burst = (x, y, k, col) => { if (juice) for (let i = 0; i < k; i++) { const a = rnd(0, TAU), v = rnd(30, 260); sparks.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, l: 1, col }); } };
    const start = () => {
      const k = size(); ship = { x: W * .62, y: H * .5, vx: 18, vy: -8, a: -.5 };
      rocks = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU; return rock(W * .6 + cos(a) * W * .36, H * .5 + sin(a) * H * .4, rnd(20, 54) * k); });
    };
    const fire = (tx, ty) => {
      const l = hypot(tx - ship.x, ty - ship.y) || 1, ux = (tx - ship.x) / l, uy = (ty - ship.y) / l, k = size();
      ship.a = atan2(uy, ux); shots.push({ x: ship.x + ux * 26 * k, y: ship.y + uy * 26 * k, vx: ux * 620 * k, vy: uy * 620 * k, l: 1.4 });
      ship.vx -= ux * 95 * k; ship.vy -= uy * 95 * k; const s = hypot(ship.vx, ship.vy), m = 290 * k; if (s > m) { ship.vx *= m / s; ship.vy *= m / s; }
      flame = 1; if (juice) shake = 7; burst(ship.x + ux * 26 * k, ship.y + uy * 26 * k, 9, '#fff'); n++;
    };
    const nearest = () => rocks.reduce((b, r) => hypot(r.x - ship.x, r.y - ship.y) < hypot(b.x - ship.x, b.y - ship.y) ? r : b);
    return {
      tap(x, y) { if (!ship) return; auto = false; fire(x, y); },
      act(k, b) {
        if (k === 'fire') { if (ship) { auto = false; const r = nearest(); fire(r.x, r.y); } return; }
        if (k === 'float') fl = !fl; else { juice = !juice; if (!juice) { sparks = []; trail = []; shake = 0; } }
        b.setAttribute('aria-pressed', k === 'float' ? fl : juice);
      },
      step(dt) {
        if (!W) return; const k = size();
        clock += dt; if (auto && clock > 2.2) { clock = 0; const r = nearest(); fire(r.x, r.y); }
        if (!fl) { const d = Math.exp(-5 * dt); ship.vx *= d; ship.vy *= d; }
        ship.x += ship.vx * dt; ship.y += ship.vy * dt; const ox = ship.x, oy = ship.y; wrap(ship, 30); if (ox !== ship.x || oy !== ship.y) trail = [];
        if (juice) { trail.push([ship.x, ship.y]); if (trail.length > 70) trail.shift(); }
        flame = max(0, flame - dt * 3); shake = max(0, shake - dt * 24);
        for (const r of rocks) {
          r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.va * dt; wrap(r, r.r);
          const dx = ship.x - r.x, dy = ship.y - r.y, d = hypot(dx, dy) || 1, m = r.r + 17 * k;
          if (d < m) { // 撞到就反彈，和課堂的反射公式一樣
            const nx = dx / d, ny = dy / d, vn = (ship.vx - r.vx) * nx + (ship.vy - r.vy) * ny; ship.x = r.x + nx * m; ship.y = r.y + ny * m;
            if (vn < 0) { ship.vx -= 1.5 * vn * nx; ship.vy -= 1.5 * vn * ny; r.vx += .5 * vn * nx; r.vy += .5 * vn * ny; if (juice) shake = 5; burst(ship.x - nx * 16 * k, ship.y - ny * 16 * k, 8, GREEN); }
          }
        }
        for (const s of shots) {
          s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt;
          const i = rocks.findIndex(r => hypot(r.x - s.x, r.y - s.y) < r.r);
          if (i >= 0) {
            const r = rocks[i]; s.l = 0; rocks.splice(i, 1); burst(s.x, s.y, 26, GREEN); if (juice) shake = 9;
            if (r.r > 26 * k) for (const q of [-1, 1]) { const c = rock(r.x + q * r.r * .4, r.y, r.r * .6); c.vx = r.vx + q * 46 + s.vx * .06; c.vy = r.vy + s.vy * .06; rocks.push(c); }
          }
        }
        shots = shots.filter(s => s.l > 0);
        while (rocks.length < 6) rocks.push(Math.random() < .5 ? rock(-50, rnd(0, H), rnd(34, 56) * k) : rock(rnd(0, W), -50, rnd(34, 56) * k));
        sparks.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt * 1.7; }); sparks = sparks.filter(p => p.l > 0);
        if (n) api.out(`發射 ${n} 次  船速 ${Math.round(hypot(ship.vx, ship.vy))}`);
      },
      draw(c, w, h) {
        if (!W || abs(W - w) > 2 || abs(H - h) > 90) { W = w; H = h; start(); } const k = size();
        c.clearRect(0, 0, w, h); c.save(); if (shake) c.translate(rnd(-shake, shake), rnd(-shake, shake));
        for (const r of rocks) {
          const g = c.createRadialGradient(r.x - r.r * .4, r.y - r.r * .5, r.r * .1, r.x, r.y, r.r * 1.1); g.addColorStop(0, '#d4d6d0'); g.addColorStop(.55, '#7b7e78'); g.addColorStop(1, '#2d2f2c');
          c.fillStyle = g; c.beginPath(); r.pts.forEach(([a, q], i) => { const x = r.x + cos(a + r.a) * r.r * q, y = r.y + sin(a + r.a) * r.r * q; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fill();
        }
        for (let i = 4; i < trail.length; i += 4) line(c, trail.slice(i - 4, i + 1), GREEN, 3 * k, i / trail.length * .8);
        for (const s of shots) line(c, [[s.x - s.vx * .035, s.y - s.vy * .035], [s.x, s.y]], '#fff', 4 * k);
        for (const p of sparks) { c.globalAlpha = p.l; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, 2.6 * k * p.l + .6, 0, TAU); c.fill(); } c.globalAlpha = 1;
        c.translate(ship.x, ship.y); c.rotate(ship.a); c.scale(k * 1.25, k * 1.25);
        if (flame) { c.fillStyle = GREEN; c.beginPath(); c.moveTo(22, -4); c.lineTo(24 + flame * 16, 0); c.lineTo(22, 4); c.fill(); }
        c.fillStyle = '#9da39b'; c.beginPath(); c.moveTo(-4, -8); c.lineTo(-17, -17); c.lineTo(-14, 0); c.lineTo(-17, 17); c.lineTo(-4, 8); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.moveTo(24, 0); c.quadraticCurveTo(8, -12, -14, -8); c.lineTo(-14, 8); c.quadraticCurveTo(8, 12, 24, 0); c.fill();
        c.fillStyle = '#0f2a33'; c.beginPath(); c.ellipse(7, 0, 5.5, 3.6, 0, 0, TAU); c.fill(); c.restore();
      }
    };
  };

  window.SIMS = S;
})();
