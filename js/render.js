/* RENDERER: pixel pitch, crowd, players, ball, timing bar, flames and radar. */
(function () {
  const DP = window.DP, F = DP.FIELD, R = Math.round;
  const T = (s, p) => DP.T(s, p);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const FONT = px => `${px}px "Jersey 10", "Pixelify Sans", monospace`;
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const EDGE = F.W + 26; // space between the pitch and the stands

  class View {
    constructor(cv) {
      this.cv = cv; this.g = cv.getContext('2d'); this.cam = { x: 0, y: 420 }; this.time = 0;
      this.resize();
    }
    setKits(mine, opp) {
      const away = DP.awayKit(mine, opp);
      this.k = { hero: DP.kit(mine), opp: DP.kit(away), gk: DP.kit(null, 1) };
      this.k.heroShow = mine;
      this.build(mine, away);
    }
    resize() {
      const cw = Math.max(300, this.cv.clientWidth || window.innerWidth);
      const ch = Math.max(260, this.cv.clientHeight || window.innerHeight);
      this.s = Math.max(1.2, Math.min(cw / 560, ch / 370));
      this.touch = document.getElementById('play') && document.getElementById('play').classList.contains('touch');
      this.W = Math.ceil(cw / this.s);
      this.H = Math.ceil(ch / this.s);
      this.cv.width = this.W;
      this.cv.height = this.H;
      this.g.imageSmoothingEnabled = false;
    }
    toWorld(cx, cy) {
      const r = this.cv.getBoundingClientRect();
      return { x: (cx - r.left) / r.width * this.W + this.cam.x - this.W / 2, y: (cy - r.top) / r.height * this.H + this.cam.y - this.H / 2 };
    }

    build(mine, opp) {
      // The turf covers the whole pitch and the area behind both goals
      const PW = 2 * EDGE, PH = F.full + 140, c = this.turf = DP.canvas(PW, PH), g = c.getContext('2d'), ox = EDGE, oy = 70;
      this.ox = ox; this.oy = oy;
      let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      g.fillStyle = '#2d8b3d'; g.fillRect(0, 0, PW, PH);
      for (let y = 0; y < PH; y += 40) { g.fillStyle = (y / 40) % 2 ? '#369e46' : '#2b893c'; g.fillRect(0, y, PW, 40); }
      for (let i = 0; i < 22000; i++) {
        const x = rnd() * PW | 0, y = rnd() * PH | 0, b = (y / 40 | 0) % 2;
        g.fillStyle = rnd() < 0.5 ? (b ? '#40ae51' : '#339845') : (b ? '#2d923e' : '#247d35');
        g.fillRect(x, y, 1, rnd() < 0.4 ? 2 : 1);
      }
      for (let i = 0; i < 58; i++) {
        g.fillStyle = '#6d9a43';
        g.fillRect((ox - 44 + rnd() * 88) | 0, (oy + 3 + rnd() * 18) | 0, 3, 1);
        g.fillRect((ox - 44 + rnd() * 88) | 0, (oy + F.full - 21 + rnd() * 18) | 0, 3, 1);
      }

      g.fillStyle = '#eefbe9';
      const L = (x, y, w, h) => g.fillRect(R(ox + x), R(oy + y), w, h);
      L(-F.W, 0, F.W * 2, 2); L(-F.W, F.full, F.W * 2, 2);
      L(-F.W, 0, 2, F.full + 2); L(F.W - 2, 0, 2, F.full + 2);
      L(-F.W, F.half, F.W * 2, 2);

      const topBox = (w, d) => { L(-w, 0, 2, d); L(w - 2, 0, 2, d); L(-w, d, w * 2, 2); };
      const botBox = (w, d) => { L(-w, F.full - d, 2, d); L(w - 2, F.full - d, 2, d); L(-w, F.full - d, w * 2, 2); };
      topBox(F.boxW, F.boxD); topBox(F.sixW, F.sixD); L(-2, F.pen, 4, 3);
      botBox(F.boxW, F.boxD); botBox(F.sixW, F.sixD); L(-2, F.full - F.pen - 2, 4, 3);

      const dot = (cx, cy, r, a, b) => { for (let t = a; t < b; t += 0.01) L(cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.85, 2, 2); };
      dot(0, F.pen + 8, 58, 0.62, Math.PI - 0.62);
      dot(0, F.full - F.pen - 8, 58, Math.PI + 0.62, Math.PI * 2 - 0.62);
      dot(0, F.half, 74, 0, 6.3);
      dot(-F.W, 0, 14, 0, 1.6); dot(F.W - 2, 0, 14, 1.55, 3.15);
      dot(-F.W, F.full, 14, -1.6, 0); dot(F.W - 2, F.full, 14, 3.14, 4.72);

      this.back = DP.crowd(1040, 7, mine.a, mine.t === '#ffffff' ? mine.b : mine.t, 11);
      this.sideL = DP.crowd(270, 52, mine.a, mine.b, 23);
      this.sideR = DP.crowd(270, 52, mine.a, opp.a, 31);
      const ad = this.ads = DP.canvas(640, 14), q = ad.getContext('2d');
      const ADS = [['SOCCERTO', '#b3261e', '#fff3d6'], ['NINE PARTS', '#f3f7fb', '#1c4fa0'], ['GREEN ZONE', '#f2b632', '#3c2208'], ['NO ADS HERE', '#0f7d74', '#eafff9'], [T('CLUTCH TIME'), '#5a35a8', '#ffffff']];
      ADS.forEach(([t, b, f], i) => { q.fillStyle = b; q.fillRect(i * 128, 0, 128, 14); q.fillStyle = f; q.font = FONT(13); q.textAlign = 'center'; q.fillText(t, i * 128 + 64, 11); });
      q.fillStyle = 'rgba(0,0,0,.25)'; q.fillRect(0, 13, 640, 1);
    }

    render(m, o) {
      this.hot = m.fire && m.heroHas;
      if (!this.k || !this.turf) this.setKits(DP.CLUBS[0], DP.CLUBS[1]);
      const g = this.g, W = this.W, H = this.H, dt = o.dt || 0; this.time += dt;
      const b = m.ball, h = m.hero, attract = o.attract;

      // Camera looks ahead towards the goal under attack and never cuts it off
      let fx, fy;
      if (m.is11) {
        fx = h.x * 0.58 + b.x * 0.42;
        const lookAheadY = b.y < 280 ? -38 : b.y > 580 ? 28 : (b.touchTeam === 'my' ? -18 : 14);
        fy = h.y * 0.56 + b.y * 0.44 + lookAheadY;
        const minY = -98 + H / 2, maxY = F.full + 84 - H / 2;
        fy = minY < maxY ? clamp(fy, minY, maxY) : F.full / 2;
      } else {
        fx = h.x * 0.5 + b.x * 0.5;
        fy = Math.min(h.y, b.y + 70) - Math.min(H * 0.25, 80);
        const minY = -94 + H / 2, maxY = 420 - H / 2;
        fy = minY < maxY ? clamp(fy, minY, maxY) : 180;
      }
      const maxCamX = Math.max(0, (F.W + 46) - W / 2);
      fx = clamp(fx, -maxCamX, maxCamX);
      if (attract) { fx = 0; fy = -72 + H / 2; }

      const k = o.snap ? 1 : 1 - Math.exp(-5.2 * dt);
      this.cam.x += (fx - this.cam.x) * k;
      this.cam.y += (fy - this.cam.y) * k;
      const sh = calm ? 0 : m.shake;
      const X = -R(this.cam.x - W / 2) + (sh ? R((Math.random() - 0.5) * sh) : 0);
      const Y = -R(this.cam.y - H / 2) + (sh ? R((Math.random() - 0.5) * sh) : 0);
      this.X = X; this.Y = Y;

      g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
      g.fillStyle = '#0c1d19'; g.fillRect(0, 0, W, H);

      const hype = (m.status === 'end' && m.ok) || (m.banner && m.banner.timer > 0) || attract;
      const beat = calm ? 0 : Math.floor(this.time * (hype ? 8 : 1.6));
      const fr = i => hype || (beat + i) % 5 === 0 ? (beat + i) % 2 : 0;

      const backH = this.back[0].height, backW = this.back[0].width;
      g.drawImage(this.turf, X - this.ox, Y - this.oy);
      for (const top of m.is11 ? [Y - backH - 24, Y + F.full + 40] : [Y - backH - 24]) {
        if (top > H || top < -backH) continue;
        for (let i = 0; i < 30; i++) {
          const sx = (i * 40) % Math.max(40, backW), sw = Math.min(40, backW - sx);
          g.drawImage(this.back[fr(i)], sx, 0, sw, backH, X - 600 + i * 40, top, sw, backH);
        }
        g.fillStyle = 'rgba(8,24,19,.2)'; g.fillRect(X - 600, top, 1200, backH);
      }

      const sH = this.sideL[0].height, sW = this.sideL[0].width, sliceH = Math.min(52, sH);
      for (let i = 0; i < 24; i++) {
        const y = Y - 24 + i * sliceH; if (y > H || y < -sliceH - 10) continue;
        const sy = sH > sliceH ? (i * 29) % (sH - sliceH) : 0;
        g.drawImage(this.sideL[fr(i + 1)], 0, sy, sW, sliceH, X - EDGE - sW, y, sW, sliceH);
        g.drawImage(this.sideR[fr(i + 2)], 0, sy, sW, sliceH, X + EDGE, y, sW, sliceH);
      }
      g.fillStyle = 'rgba(8,24,19,.24)';
      g.fillRect(X - EDGE - 270, Y - 24, 270, F.full + 70); g.fillRect(X + EDGE, Y - 24, 270, F.full + 70);
      for (const a of [-1, 0, 1]) { g.drawImage(this.ads, X - 320 + a * 640, Y - 26); if (m.is11) g.drawImage(this.ads, X - 320 + a * 640, Y + F.full + 34); }
      g.fillStyle = '#d8d2c0'; g.fillRect(X - EDGE, Y - 12, 3, F.full + 48); g.fillRect(X + EDGE - 3, Y - 12, 3, F.full + 48);

      this.goalBack(m, X, Y, 0);
      if (m.is11) this.goalBack(m, X, Y, F.full);
      if (!attract) this.guides(m, o, X, Y);

      const all = m.is11 ? m.allPlayers : [h, ...m.opps, ...m.mates, ...m.wall, m.gk];
      g.fillStyle = 'rgba(6,30,14,.38)';
      for (const a of all) { const w = a.pose === 'dive' || a.pose === 'slide' ? 15 : 8; this.oval(X + a.x, Y + a.y + 1, w, 3); }
      // Ball shadow, smaller when the ball is higher
      if (b.mode !== 'net') {
        const sr = Math.max(2, R(4.5 - b.z * 0.06));
        this.oval(X + b.x, Y + b.y + 1, sr, Math.max(1, sr - 2));
      }

      const list = all.map(a => ({ y: a.y, d: () => this.actor(a, m, o) }));
      list.push({ y: b.mode === 'net' ? b.y - 5 : b.y + 0.5, d: () => this.ball(b, X, Y) });
      list.push({ y: -1, d: () => this.goalFront(X, Y, 0) });
      if (m.is11) list.push({ y: F.full + 4, d: () => this.goalFront(X, Y, F.full) });
      list.sort((p, q) => p.y - q.y).forEach(e => e.d());

      for (const p of m.parts) { g.fillStyle = p.col; g.fillRect(R(X + p.x), R(Y + p.y - p.z), p.s, p.s); }
      if (!attract) this.overlay(m, o, X, Y);
      if (m.flash > 0 && !calm) { g.fillStyle = `rgba(141,255,106,${m.flash * 0.2})`; g.fillRect(0, 0, W, H); }
    }

    oval(x, y, rx, ry) { const g = this.g; x = R(x); y = R(y); for (let j = -ry; j <= ry; j++) { const w = R(rx * Math.sqrt(1 - j * j / ((ry + 0.5) * (ry + 0.5)))); g.fillRect(x - w, y + j, w * 2, 1); } }
    ring(x, y, rx, ry, col, dash) { const g = this.g; g.fillStyle = col; const n = Math.ceil(rx * 4.5); for (let i = 0; i < n; i++) { if (dash && (i / n * 24 + this.time * 3 | 0) % 2) continue; const a = i / n * 6.283; g.fillRect(R(x + Math.cos(a) * rx), R(y + Math.sin(a) * ry), 1, 1); } }

    goalBack(m, X, Y, gy) {
      const g = this.g, w = F.GW, h = F.GH, bulge = m.net > 0 ? Math.sin(m.net * 20) * 3.5 * m.net : 0;
      const topY = gy === 0 ? Y - h - 4 : Y + gy - h;
      // Net: light and see-through, no dark fill
      g.fillStyle = 'rgba(214,236,222,.20)'; g.fillRect(X - w, topY, w * 2, h + 3);
      g.fillStyle = 'rgba(10,50,26,.22)'; g.fillRect(X - w, topY + h - 2, w * 2, 5);
      g.fillStyle = 'rgba(255,255,255,.78)';
      for (let x = -w; x <= w; x += 6) for (let y = 0; y < h + 2; y++) g.fillRect(R(X + x + bulge * 0.5 * Math.sin(y / h * 3.1)), topY + y, 1, 1);
      for (let y = 0; y <= h; y += 6) for (let x = -w; x <= w; x++) g.fillRect(X + x, R(topY + y + bulge * Math.cos(x * 0.05)), 1, 1);
    }
    goalFront(X, Y, gy) {
      const g = this.g, w = F.GW, h = F.GH;
      const topY = gy === 0 ? Y - h : Y + gy - h;
      g.fillStyle = '#151a1c'; g.fillRect(X - w - 3, topY - 3, w * 2 + 6, 5); g.fillRect(X - w - 3, topY, 5, h + 2); g.fillRect(X + w - 2, topY, 5, h + 2);
      g.fillStyle = '#ffffff'; g.fillRect(X - w - 2, topY - 2, w * 2 + 4, 3); g.fillRect(X - w - 2, topY, 3, h + 1); g.fillRect(X + w - 1, topY, 3, h + 1);
      g.fillStyle = '#c3cfd2'; g.fillRect(X - w - 1, topY, w * 2 + 2, 1); g.fillRect(X + w + 1, topY, 1, h + 1);
    }
    ball(b, X, Y) {
      const g = this.g;
      b.trail.forEach((t, i) => {
        const a = i / b.trail.length;
        g.fillStyle = b.rocket ? `rgba(255,${Math.round(90 + a * 140)},40,${a * 0.85})` : b.driven ? `rgba(141,255,106,${a * 0.65})` : `rgba(255,255,255,${a * 0.45})`;
        const sz = b.rocket ? 4 : 2;
        g.fillRect(R(X + t[0]) - 1, R(Y + t[1] - t[2]) - 3, sz, sz);
      });
      const x = R(X + b.x), y = R(Y + b.y - b.z) - 3;
      // Green shot or fire mode: the ball burns
      if ((b.rocket && (b.mode === 'fly' || b.mode === 'net')) || this.hot) for (let i = 0; i < 9; i++) {
        const a = i / 9 * 6.283 + this.time * 9, q2 = 4 + Math.abs(Math.sin(this.time * 17 + i * 1.7)) * 4;
        g.fillStyle = ['#ff5b1f', '#ff9d3b', '#ffe04a'][i % 3]; g.fillRect(R(x + Math.cos(a) * q2) - 1, R(y - 1 + Math.sin(a) * q2 * 0.8) - 1, 3, 3);
      }
      g.fillStyle = '#16121a'; g.fillRect(x - 4, y - 2, 8, 5); g.fillRect(x - 3, y - 3, 6, 7); g.fillRect(x - 2, y - 4, 4, 9);
      g.fillStyle = '#fff'; g.fillRect(x - 3, y - 2, 6, 5); g.fillRect(x - 2, y - 3, 4, 7);
      g.fillStyle = '#3a3542'; const q = Math.floor(b.spin) & 3;
      g.fillRect(x - 1 + (q === 1) - (q === 3), y - 1 + (q === 2), 2, 2);
      g.fillRect(x + (q < 2 ? -3 : 2), y + (q & 1 ? -1 : 1), 1, 1);
      g.fillStyle = '#cfd5da'; g.fillRect(x - 1, y + 3, 3, 1);
    }
    actor(a, m, o) {
      const g = this.g, hero = a === m.hero, mate = a.role === 'mate' || a.team === 'my';
      const pal = a.role === 'gk' ? this.k.gk : (hero || mate ? this.k.hero : this.k.opp);
      const fr = a.pose === 'idle' ? (Math.floor(this.time * 2 + a.look) % 2) * 4 : Math.floor(((a.ph / 6.283) % 1 + 1) % 1 * 8);
      const look = hero ? (o.look || DP.lookOf(0)) : DP.lookOf(a.look);
      const num = a.num || (hero ? 9 : [7, 11, 10, 4, 5, 3, 6, 2, 8][a.look % 9]);
      const s = DP.man({ pose: a.pose, face: a.pose === 'cele' || a.pose === 'sad' ? 'down' : a.pose === 'dive' ? 'down' : a.face, fr, id: pal.id + (hero ? 'h' + look.skin + look.hair + look.cut : a.look), look, pal, num });
      const x = R(this.X + a.x), y = R(this.Y + a.y - a.z), w = s.width, hh = s.height, flip = (a.face === 'side' || a.pose === 'dive') && a.flip < 0;
      g.save(); g.translate(x, y - (a.pose === 'dive' ? hh / 2 + 10 : 44)); if (flip) g.scale(-1, 1); g.drawImage(s, -w / 2 | 0, 0); g.restore();
      if (a.pose === 'stun' && a.stun > 0) for (let i = 0; i < 3; i++) { const t = this.time * 6 + i * 2.1; g.fillStyle = '#ffe04a'; g.fillRect(R(x + Math.cos(t) * 8), R(y - 43 + Math.sin(t) * 2), 2, 2); }
      if (a.wind > 0) { g.fillStyle = '#16121a'; g.fillRect(x - 4, y - 62, 8, 15); g.fillStyle = '#ff5b45'; g.fillRect(x - 3, y - 61, 6, 13); g.fillStyle = '#fff'; g.fillRect(x - 1, y - 59, 2, 6); g.fillRect(x - 1, y - 52, 2, 2); }
      if (a.makingRun && m.heroHas && a !== m.hero) {
        // Marker for a teammate running in behind (through ball, K)
        const ry = y - 52 - R(Math.abs(Math.sin(this.time * 7)) * 3);
        g.font = FONT(13); g.textAlign = 'center';
        g.fillStyle = '#16121a'; g.fillText(T('▲ RUN'), x + 1, ry + 1);
        g.fillStyle = '#7fe3ff'; g.fillText(T('▲ RUN'), x, ry);
      }
      if (a.boss && !o.attract && a.wind <= 0) {
        g.font = FONT(13); g.textAlign = 'center';
        const by = y - 47;
        g.fillStyle = '#16121a'; g.fillText('★ ' + T(a.boss), x + 1, by + 1);
        g.fillStyle = '#ff6f5c'; g.fillText('★ ' + T(a.boss), x, by);
      }
    }

    guides(m, o, X, Y) {
      const g = this.g, h = m.hero, st = m.step, pulse = 1 + Math.sin(this.time * 6) * 0.06;
      if (m.def && m.def.line) { g.fillStyle = 'rgba(255,224,74,.8)'; for (let x = -F.boxW; x < F.boxW; x += 8) g.fillRect(X + x, Y + m.def.line, 5, 2); }
      if (m.status !== 'play') return;

      if (m.is11) {
        const isOffside = h.y < m.offsideY - 2 && h.y < F.half;
        g.fillStyle = isOffside ? 'rgba(255,91,69,.9)' : 'rgba(127,227,255,.35)';
        for (let x = -F.W + 4; x < F.W - 4; x += 10) g.fillRect(X + x, R(Y + m.offsideY), 6, 1);
        if (isOffside) {
          g.font = FONT(14); g.textAlign = 'center';
          g.fillStyle = '#16121a'; g.fillText(T('OFFSIDE'), R(X + h.x) + 1, R(Y + m.offsideY) - 2);
          g.fillStyle = '#ff5b45'; g.fillText(T('OFFSIDE'), R(X + h.x), R(Y + m.offsideY) - 3);
        }

        // Blue ring around the current pass target
        if (m.heroHas && m.bestPassTarget) {
          const tgt = m.bestPassTarget();
          if (tgt) this.ring(X + tgt.x, Y + tgt.y + 1, 12, 5, '#7fe3ff', 1);
        }

        if (m.call) {
          const rCall = 14 + (1.6 - m.call.timer) * 14;
          this.ring(X + h.x, Y + h.y + 1, rCall, rCall * 0.45, m.call.type === 'through' ? '#ffe04a' : '#7fe3ff');
        }
      } else if (st && st.zone) {
        const [x, y, r] = st.zone; g.fillStyle = 'rgba(255,224,74,.26)';
        this.oval(X + x, Y + y, R(r * pulse), R(r * 0.7 * pulse));
        this.ring(X + x, Y + y, r * pulse, r * 0.7 * pulse, '#ffe04a');
      }

      const hCol = m.fire ? (Math.floor(this.time * 10) % 2 ? '#ff6a2b' : '#ffe04a') : '#ffe04a';
      this.ring(X + h.x, Y + h.y + 1, 12, 5, hCol);
      this.ring(X + h.x, Y + h.y + 1, 11, 4, hCol);
      if (m.fire) this.ring(X + h.x, Y + h.y + 1, 15 * pulse, 6.5 * pulse, '#ff5b45');

      const c = m.ball.own; if (c && (c.role === 'opp' || c.team === 'opp')) this.ring(X + c.x, Y + c.y + 1, 13, 6, '#ff5b45');
    }

    arrow(x, y, col) {
      const g = this.g, d = calm ? 0 : R(Math.abs(Math.sin(this.time * 5)) * 4); x = R(x); y = R(y) - d;
      g.fillStyle = '#16121a'; for (let i = 0; i < 7; i++) g.fillRect(x - 7 + i, y - 8 + i, 15 - i * 2, 2);
      g.fillStyle = col; for (let i = 0; i < 5; i++) g.fillRect(x - 5 + i, y - 7 + i, 11 - i * 2, 1);
    }

    drawRadar(m) {
      const g = this.g, rw = 74, rh = 112, rx = this.W - rw - 8, ry = this.touch ? 8 : this.H - rh - 8;
      g.fillStyle = 'rgba(8, 22, 16, 0.88)'; g.fillRect(rx - 3, ry - 3, rw + 6, rh + 6);
      g.fillStyle = '#246b32'; g.fillRect(rx, ry, rw, rh);
      g.fillStyle = 'rgba(238,251,233,0.55)';
      g.fillRect(rx, ry, rw, 1); g.fillRect(rx, ry + rh - 1, rw, 1);
      g.fillRect(rx, ry, 1, rh); g.fillRect(rx + rw - 1, ry, 1, rh);
      g.fillRect(rx, ry + (rh >> 1), rw, 1);
      const bw = R(F.boxW * 2 / (F.W * 2) * rw), bh = R(F.boxD / F.full * rh), bx = rx + ((rw - bw) >> 1);
      g.fillRect(bx, ry + bh, bw, 1); g.fillRect(bx, ry, 1, bh); g.fillRect(bx + bw, ry, 1, bh);
      g.fillRect(bx, ry + rh - bh, bw, 1); g.fillRect(bx, ry + rh - bh, 1, bh); g.fillRect(bx + bw, ry + rh - bh, 1, bh);

      const mx = x => R(rx + (x + F.W) / (F.W * 2) * rw);
      const my = y => R(ry + clamp(y, 0, F.full) / F.full * rh);

      g.fillStyle = 'rgba(127,227,255,0.5)';
      g.fillRect(rx + 1, my(m.offsideY), rw - 2, 1);

      for (const p of m.oppPlayers) { g.fillStyle = '#ff5b45'; g.fillRect(mx(p.x) - 1, my(p.y) - 1, 3, 3); }
      for (const p of m.myPlayers) {
        if (p.isHero) continue;
        g.fillStyle = p.makingRun ? '#ffffff' : '#7fe3ff';
        g.fillRect(mx(p.x) - 1, my(p.y) - 1, 3, 3);
      }
      g.fillStyle = '#16121a'; g.fillRect(mx(m.hero.x) - 2, my(m.hero.y) - 2, 5, 5);
      g.fillStyle = '#ffe04a'; g.fillRect(mx(m.hero.x) - 1, my(m.hero.y) - 1, 3, 3);
      g.fillStyle = '#ffffff'; g.fillRect(mx(m.ball.x) - 1, my(m.ball.y) - 1, 3, 3);
    }

    overlay(m, o, X, Y) {
      const g = this.g, h = m.hero, b = m.ball;
      if (m.status === 'play') {
        this.arrow(X + h.x, Y + h.y - h.z - 48, m.fire ? '#ff6a2b' : '#ffe04a');
        if (m.is11) {
          const bx = X + b.x, by = Y + b.y;
          if (bx < 12 || bx > this.W - 12 || by < 12 || by > this.H - 12) {
            this.arrow(clamp(bx, 16, this.W - 16), clamp(by, 20, this.H - 16), '#ffffff');
          }
        }
        if (m.volley !== null) {
          const z = m.steps[0].zone, v = clamp(m.volley, 0, 1.6), col = v < 0.3 ? '#8dff6a' : '#ffffff';
          this.ring(X + z[0], Y + z[1] - 10, 10 + v * 34, 10 + v * 34, col);
          this.ring(X + z[0], Y + z[1] - 10, 10, 10, '#ffe04a');
        }
        if (m.charge) {
          const c = m.charge;
          this.meter(X + h.x, Y + h.y + 9, c.p, c.z, c.kind === 'shot' ? T('SHOT') : T('DRIBBLE'));
          if (c.kind === 'shot') { const a = m.aimAt(); this.aim(X + a.x, Y - a.z, '#ffe04a'); }
        }
        if (o.meter) this.meter(X + o.meter.x, Y + o.meter.y, o.meter.p, o.meter.z, T('SHOT'));
        if (o.path && o.path.length > 1) {
          const p = o.path, e = p[p.length - 1], shot = e.y < 18 && Math.abs(e.x) < F.GW + 46, good = shot && Math.abs(e.x) < F.GW - 1 && -e.y < F.GH - 1;
          const col = m.fire ? '#ff9d3b' : shot ? (good ? '#8dff6a' : '#ff5b45') : '#7fe3ff';
          for (let i = 1; i < p.length; i++) {
            const L = Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y);
            for (let d = 0; d < L; d += 5) {
              const x = R(X + p[i - 1].x + (p[i].x - p[i - 1].x) * d / L), y = R(Y + p[i - 1].y + (p[i].y - p[i - 1].y) * d / L);
              g.fillStyle = '#16121a'; g.fillRect(x - 2, y - 2, 5, 5);
              g.fillStyle = col; g.fillRect(x - 1, y - 1, 3, 3);
            }
          }
          this.aim(X + e.x, Y + e.y, col);
        }
        if (m.energy < 98 && !m.charge) {
          const x = R(X + h.x) - 13, y = R(Y + h.y) + 6;
          g.fillStyle = '#16121a'; g.fillRect(x - 1, y - 1, 28, 4);
          g.fillStyle = m.energy < 25 ? '#ff5b45' : '#7fe3ff'; g.fillRect(x, y, R(26 * m.energy / 100), 2);
        }
        if (m.is11) this.drawRadar(m);
      }
      g.textAlign = 'center'; g.font = FONT(16);
      for (const f of m.fx) {
        if (this.touch && f.txt.includes('(J)')) f.txt = f.txt.replace(' (J)', '');
        const x = clamp(R(X + f.x), 60, this.W - 60), y = clamp(R(Y + f.y), 16, this.H - 10);
        g.globalAlpha = Math.min(1, f.life * 2); g.fillStyle = '#16121a';
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.fillText(f.txt, x + dx, y + dy);
        g.fillStyle = f.col; g.fillText(f.txt, x, y); g.globalAlpha = 1;
      }
    }
    // Timing bar: release while the white line is in the green
    meter(x, y, p, z, label) {
      const g = this.g, w = 76, hh = 9; x = clamp(R(x) - w / 2, 6, this.W - w - 6); y = clamp(R(y), 20, this.H - 20);
      const inG = p >= z.a && p <= z.b, gx = R(z.a * w), gw = Math.max(2, R((z.b - z.a) * w));
      g.fillStyle = '#16121a'; g.fillRect(x - 2, y - 2, w + 4, hh + 4);
      g.fillStyle = '#3b4a43'; g.fillRect(x, y, w, hh);
      g.fillStyle = '#e9efe9'; g.fillRect(x, y + 2, R(w * p), hh - 4);
      g.fillStyle = inG ? '#c9ff9e' : '#35e04f'; g.fillRect(x + gx, y, gw, hh);
      g.fillStyle = '#ffffff'; g.fillRect(x + clamp(R(w * p), 0, w - 1) - 1, y - 4, 3, hh + 8);
      g.font = FONT(13); g.textAlign = 'left'; g.fillStyle = '#16121a'; g.fillText(label, x + 1, y + hh + 13); g.fillStyle = '#fff'; g.fillText(label, x, y + hh + 12);
    }
    aim(x, y, col) {
      const g = this.g; x = R(x); y = R(y);
      this.ring(x, y, 6, 6, '#16121a'); this.ring(x, y, 5, 5, col);
      g.fillStyle = col; g.fillRect(x - 8, y, 5, 1); g.fillRect(x + 4, y, 5, 1); g.fillRect(x, y - 8, 1, 5); g.fillRect(x, y + 4, 1, 5);
    }
  }
  DP.View = View;
})();
