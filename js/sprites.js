/* SPRITES: players, crowd and ball. No image files, every pixel is drawn by code. */
(function () {
  const DP = window.DP;
  const W = 30, H = 46, CX = 15, FOOT = 43;

  const SKIN = [['#f0c39a', '#d49a6c'], ['#dca06d', '#b97a48'], ['#a86a3c', '#824c27'], ['#6f4226', '#4e2c18'], ['#f6d3b3', '#dba884']];
  const HAIR = ['#1d1512', '#3a2115', '#7a4a1e', '#d8a640', '#26262c', '#a33b1d'];
  // Looks: skin, hair colour, haircut (0 short, 1 curly, 2 long, 3 shaved, 4 mohawk, 5 headband)
  DP.lookOf = i => ({ skin: (i * 7 + 1) % 5, hair: (i * 5 + 2) % 6, cut: (i * 11 + 3) % 6 });

  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(c => f(c).toString(16).padStart(2, '0')).join(''); };
  DP.shade = shade;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  DP.canvas = canvas;

  const cache = new Map();
  const R = Math.round;

  /* pose: idle run kick slide cele sad guard dive stun head | face: up down side | fr: 0-7 */
  DP.man = function (o) {
    const key = [o.pose, o.face, o.fr, o.id, o.num || ''].join('|');
    if (cache.has(key)) return cache.get(key);
    if (cache.size > 900) cache.clear();
    const c = canvas(W, H), g = c.getContext('2d');
    paint(g, o); outline(g);
    let out = c;
    if (o.pose === 'dive') { // Diving keeper: the upright figure is turned on its side
      out = canvas(H, H); const d = out.getContext('2d'); d.translate(H / 2, H / 2); d.rotate(Math.PI / 2); d.drawImage(c, -W / 2, -H / 2);
    }
    cache.set(key, out);
    return out;
  };

  function paint(g, o) {
    const p = o.pal, px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(R(x), R(y), w, h); };
    const limb = (x1, y1, x2, y2, t, col) => { const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1))); g.fillStyle = col; for (let i = 0; i <= n; i++) g.fillRect(R(x1 + (x2 - x1) * i / n - t / 2), R(y1 + (y2 - y1) * i / n - t / 2), t, t); };
    const look = o.look, [sk, sk2] = p.skin || SKIN[look.skin], hr = p.hair || HAIR[look.hair];
    const a = o.fr / 8 * Math.PI * 2, s = Math.sin(a), co = Math.cos(a), pose = o.pose, side = o.face === 'side', back = o.face === 'up';
    let by = pose === 'run' ? -Math.abs(co) * 1.6 : 0;
    if (pose === 'guard' || pose === 'stun') by = 3;
    if (pose === 'cele') by = -Math.abs(s) * 4;
    if (pose === 'idle') by = o.fr > 3 ? 0.6 : 0;
    const sh = 17 + by, hip = 28 + by; // height of shoulders and hips
    const gl = p.glove || sk;

    const leg = (x, hx, kx, ky, fx, fy, L) => {
      limb(hx, hip + 1, kx, ky, 4, p.shorts); limb(R(lerp(hx, kx, 0.75)), lerp(hip + 1, ky, 0.8), kx, ky, 3, sk);
      limb(kx, ky + 1, fx, fy - 2, 3, L ? p.sockL : p.sockR);
      const b = L ? p.bootL : p.bootR; side ? px(fx - 2, fy - 2, 6, 3, b) : px(fx - 2, fy - 2, 4, back ? 3 : 4, b);
    };
    const lerp = (m, n, t) => m + (n - m) * t;
    const arm = (sx, ex, ey, hx, hy) => { limb(sx, sh + 1, ex, ey, 4, p.sleeve); limb(lerp(sx, ex, 0.8), lerp(sh + 1, ey, 0.8), hx, hy, 3, p.arm || sk); px(hx - 1.5, hy - 1.5, p.glove ? 4 : 3, p.glove ? 4 : 3, gl); };

    if (pose === 'slide') {
      limb(13, 33, 8, 26, 7, p.shirt); limb(14, 35, 20, 37, 5, p.shorts); limb(20, 37, 24, 38, 3, p.sockR); px(24, 35, 5, 4, p.bootR);
      limb(14, 36, 17, 40, 4, p.shorts); limb(17, 40, 12, 41, 3, p.sockL); px(9, 39, 4, 3, p.bootL); limb(7, 26, 2, 33, 3, sk); limb(10, 27, 15, 24, 3, sk);
      head(8, 13, true, false); return;
    }
    if (side) {
      let f1 = [CX, FOOT], k1 = [CX, 35], f2 = [CX - 1, FOOT], k2 = [CX, 35];
      const ft = v => { const x = Math.sin(v) * 8, lift = Math.max(0, Math.cos(v)) * 6; return [[CX + x * 0.55 + (Math.cos(v) > 0 ? 3 : 0), 35 + by - lift * 0.3], [CX + x - (Math.cos(v) > 0 ? 2 : 0), FOOT - lift]]; };
      if (pose === 'run') { [k1, f1] = ft(a); [k2, f2] = ft(a + Math.PI); }
      if (pose === 'kick' || pose === 'head') { k1 = [CX + 5, 33]; f1 = [CX + 10, 35]; k2 = [CX - 1, 35]; f2 = [CX - 3, FOOT]; }
      arm(CX - 1, CX - 2 - s * 4, 24 + by, CX + 1 - s * 7, 28 + by);
      leg(0, CX - 1, k2[0], k2[1], f2[0], f2[1], true);
      px(CX - 4, sh - 2, 8, 12, p.shirt); px(CX - 4, sh - 2, 2, 12, shade(p.shirt, 0.82)); px(CX - 4, hip - 2, 8, 4, p.shorts);
      leg(1, CX, k1[0], k1[1], f1[0], f1[1], false);
      arm(CX, CX + s * 4, 24 + by, CX + 3 + s * 6, 27 + by);
      head(CX + 1, 2 + by, true, false); return;
    }
    // Front and back view
    let lf = FOOT, rf = FOOT, lx = CX - 4, rx = CX + 4, lk = 35, rk = 35, spread = 0;
    if (pose === 'run') { lf -= Math.max(0, s) * 8; rf -= Math.max(0, -s) * 8; lk -= Math.max(0, s) * 3; rk -= Math.max(0, -s) * 3; }
    if (pose === 'guard') spread = 4; if (pose === 'stun') spread = 3;
    if (pose === 'kick') { rx = CX + 8; rf = 34; rk = 32; }
    if (pose === 'head') { lf -= 5; rf -= 8; }
    leg(0, CX - 3, lx + 1 - spread * 0.7, lk + by * 0.5, lx - spread, lf, !back ? false : true);
    leg(1, CX + 2, rx - 1 + spread * 0.7, rk + by * 0.5, rx + spread, rf, !back ? true : false);
    const up = pose === 'cele' || pose === 'dive', wide = pose === 'guard' || pose === 'stun' || pose === 'kick';
    const A = (d, ph) => {
      const sx = CX + d * 6;
      if (pose === 'sad') return arm(sx, CX + d * 9, 13, CX + d * 4, 8);
      if (up) return arm(sx, CX + d * 8, 11 + by, CX + d * (pose === 'dive' ? 5 : 9), 3 + by);
      if (wide) return arm(sx, CX + d * 10, 22 + by, CX + d * 13, (pose === 'guard' ? 24 : 18) + by);
      const k = pose === 'run' ? ph * 5 : 0; arm(sx, CX + d * 8, 23 + by, CX + d * 8, 28 + by - k);
    };
    if (!up) { A(-1, -s); A(1, s); }
    px(CX - 6, sh - 2, 12, 12, p.shirt); px(CX + 3, sh - 1, 3, 11, shade(p.shirt, 0.84)); px(CX - 7, sh - 1, 2, 4, p.sleeve); px(CX + 5, sh - 1, 2, 4, p.sleeve);
    px(CX - 6, hip - 1, 12, 4, p.shorts); px(CX + 3, hip - 1, 3, 4, shade(p.shorts, 0.84));
    if (back && o.num) digits(String(o.num), sh + 1, p.trim); else { px(CX - 2, sh - 2, 4, 2, p.trim); if (!back) px(CX - 6, sh + 4, 12, 1, shade(p.shirt, 1.12)); }
    if (p.band) px(CX - 9, sh + 2, 4, 3, p.band);
    if (up) { A(-1); A(1); }
    head(CX, 2 + by, false, back);

    function digits(n, y, col) {
      const D = { 0: '757', 1: '262', 7: '711', 9: '771' };
      const G = { 1: [2, 6, 2, 2, 7], 0: [7, 5, 5, 5, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7] };
      let x = CX - (n.length * 4 - 1) / 2; g.fillStyle = col;
      for (const ch of n) { G[ch].forEach((row, r) => { for (let b = 0; b < 3; b++) if (row >> (2 - b) & 1) g.fillRect(R(x + b), R(y + r), 1, 1); }); x += 4; }
    }
    function head(x, y, sd, bk) {
      const hx = x - 4; px(x - 2, y + 11, 4, 3, sk2);
      px(hx, y + 2, 9, 10, sk); px(hx + 1, y + 1, 7, 12, sk);
      if (bk) { px(hx, y + 1, 9, 9, hr); px(hx + 1, y, 7, 11, hr); px(hx - 1, y + 5, 1, 3, sk); px(hx + 9, y + 5, 1, 3, sk); }
      else {
        px(hx + 6, y + 8, 3, 4, sk2); const eye = p.eye || '#1b1410';
        if (sd) { px(hx + 6, y + 5, 1, 2, eye); px(hx + 9, y + 6, 1, 2, sk); px(hx + 1, y + 6, 2, 2, sk2); } else { px(hx + 2, y + 5, 1, 2, eye); px(hx + 6, y + 5, 1, 2, eye); px(hx - 1, y + 5, 1, 3, sk); px(hx + 9, y + 5, 1, 3, sk); }
        px(sd ? hx + 5 : hx + 3, y + 10, 3, 1, shade(sk2, 0.8));
        px(hx, y, 9, 3, hr); px(hx + 1, y - 1, 7, 2, hr); px(hx, y + 3, sd ? 3 : 1, sd ? 4 : 2, hr); if (!sd) px(hx + 8, y + 3, 1, 2, hr);
      }
      const c = look.cut;
      if (c === 1) { px(hx - 1, y - 1, 11, 5, hr); px(hx + 1, y - 3, 7, 3, hr); px(hx - 2, y + 1, 2, 5, hr); px(hx + 9, y + 1, 2, bk ? 7 : 4, hr); if (!bk) px(hx + 1, y + 2, 7, 1, shade(hr, 1.5)); }
      if (c === 2) { bk ? px(hx, y + 8, 9, 6, hr) : (px(hx - 1, y + 2, 2, 10, hr), !sd && px(hx + 8, y + 2, 2, 10, hr)); }
      if (c === 3 && !bk) px(hx + 1, y, 7, 2, sk2);
      if (c === 4) { px(hx + 2, y - 3, 5, 4, hr); px(hx + 3, y - 4, 3, 2, shade(hr, 1.4)); }
      if (c === 5) px(hx, y + 3, 9, 1, p.trim === '#ffffff' ? '#ff5b45' : p.trim);
    }
  }
  const OUT = [22, 18, 26];
  function outline(g) {
    const im = g.getImageData(0, 0, W, H), d = im.data, src = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) src[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (src[i]) continue; if ((x && src[i - 1]) || (x < W - 1 && src[i + 1]) || (y && src[i - W]) || (y < H - 1 && src[i + W])) { d[i * 4] = OUT[0]; d[i * 4 + 1] = OUT[1]; d[i * 4 + 2] = OUT[2]; d[i * 4 + 3] = 255; } }
    g.putImageData(im, 0, 0);
  }

  const dist = (a, b) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  DP.kit = (club, gk) => gk
    ? { id: 'gk' + gk, shirt: gk === 1 ? '#f5d90a' : '#ff6fa8', sleeve: gk === 1 ? '#d9bd00' : '#e0528c', shorts: '#23202b', trim: '#23202b', sockL: '#23202b', sockR: '#23202b', bootL: '#f4f4f4', bootR: '#f4f4f4', glove: '#ffffff' }
    : { id: club.id + (club.alt || ''), shirt: club.a, sleeve: shade(club.a, 0.86), shorts: club.b, trim: club.t, sockL: club.a, sockR: club.a, bootL: '#1e1b24', bootR: '#1e1b24' };
  // If the kits clash, the opponents wear their away kit
  DP.awayKit = (mine, opp) => dist(mine.a, opp.a) > 120 ? opp : { ...opp, a: dist(mine.a, '#ffffff') > 160 ? '#f5f5f2' : '#2b2733', b: '#2b2733', t: opp.a === '#f3f7fb' ? opp.b : opp.a, alt: 'x' };

  /* Portrait for cards and menus */
  DP.portrait = function (id, kit) {
    const k = kit || { id: 'p' + id % 4, ...DP.kit(DP.CLUBS[id % 8]) }, m = DP.man({ pose: 'idle', face: 'down', fr: 0, id: 'por' + id + k.id, look: DP.lookOf(id), pal: k });
    const c = canvas(24, 24); c.getContext('2d').drawImage(m, 3, 0, 24, 24, 0, 1, 24, 24); return c.toDataURL();
  };

  /* Nine-part figure: empty parts are grey, filled parts take the card colour */
  DP.figure = function (slots, look, kit) {
    const G = '#b9c6bf', t = k => slots[k] ? DP.TIERS[slots[k].tier].col : null, L = t('heading');
    const pal = {
      id: 'fig' + DP.KEYS.map(k => slots[k] ? slots[k].tier[0] : '-').join(''), shirt: t('vision') || G, sleeve: t('physical') || '#aab8b0', arm: t('dribbling') ? shade(t('dribbling'), 1.15) : '#c9d4ce',
      shorts: t('agility') || '#9eaca4', sockL: t('pace') || '#aebbb4', sockR: t('pace') || '#aebbb4', bootR: t('shooting') || '#8b9991', bootL: t('weakFoot') || '#8b9991',
      trim: '#ffffff', band: t('mentality') || '#94a29a', skin: L ? undefined : ['#cdd8d2', '#b1beb7'], hair: L || '#94a29a', eye: L ? '#1b1410' : '#b1beb7'
    };
    return DP.man({ pose: 'idle', face: 'down', fr: 0, id: pal.id + look.cut + look.skin, look, pal });
  };

  /* Crowd block: two frames (sitting, jumping) */
  DP.crowd = function (w, rows, colA, colB, seed) {
    let r = seed || 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, f = [canvas(w, rows * 13 + 8), canvas(w, rows * 13 + 8)];
    const g = f.map(c => c.getContext('2d'));
    for (let y = 0; y < rows; y++) {
      g.forEach(q => { q.fillStyle = y % 2 ? '#16302a' : '#122822'; q.fillRect(0, y * 13 + 8, w, 13); q.fillStyle = '#0c1d19'; q.fillRect(0, y * 13 + 19, w, 2); });
      for (let x = (y % 2) * 4; x < w; x += 9) {
        if (rnd() < 0.07) continue;
        const sk = SKIN[rnd() * 5 | 0][0], hr = HAIR[rnd() * 6 | 0], q = rnd(), sh = q < 0.62 ? colA : q < 0.84 ? colB : ['#e8e6df', '#3b4a58', '#c9b48a'][rnd() * 3 | 0], j = 1 + (rnd() * 4 | 0), arms = rnd() < 0.5, scarf = rnd() < 0.18, by = y * 13 + 10;
        g.forEach((c2, k) => {
          const yy = by - (k ? j : 0);
          c2.fillStyle = sh; c2.fillRect(x, yy + 5, 6, 5); c2.fillStyle = shade(sh, 0.75); c2.fillRect(x + 4, yy + 5, 2, 5);
          c2.fillStyle = sk; c2.fillRect(x + 1, yy, 4, 5); c2.fillStyle = hr; c2.fillRect(x + 1, yy - 1, 4, 2);
          if (k && arms) { c2.fillStyle = sk; c2.fillRect(x - 1, yy + 1, 1, 4); c2.fillRect(x + 6, yy + 1, 1, 4); }
          if (scarf) { c2.fillStyle = colB; c2.fillRect(x - 1, yy + (k ? -3 : 4), 8, 2); c2.fillStyle = colA; c2.fillRect(x + 1, yy + (k ? -3 : 4), 2, 2); }
        });
      }
    }
    return f;
  };
})();
