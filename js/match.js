/* MATCH ENGINE: single-scene challenges (Match) and full 11 v 11 matches (Match11). No DOM access, runs in Node too. */
(function (root) {
  const DP = root.DP = root.DP || {};
  const T = (s, p) => DP.T(s, p);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const hyp = Math.hypot;
  const n01 = v => Math.pow(clamp((v - 55) / 44, 0, 1), 1.35);
  const sfx = (name, v) => { if (DP.Audio) DP.Audio.play(name, v); };

  // Pitch 680 x 1040, goal 84 x 32
  const F = DP.FIELD = { W: 340, GW: 42, GH: 32, boxW: 168, boxD: 138, sixW: 74, sixD: 48, pen: 96, half: 520, full: 1040 };

  const PTS = DP.PTS = {
    goal: 250, corner: 100, assist: 250, beat: 55, pass: 30, steal: 105, step: 40, target: 25, curve: 45, done: 50, perSec: 4,
    lost: -50, out: -40, saved: -15, time: -80, blocked: -25, tackle: -25
  };

  /* ---------- Challenge scenes ---------- */
  const S = DP.SCENES = {
    solo: {
      get name() { return DP.T('One on one'); }, get hint() { return DP.T('The way is clear. Face the keeper and find the corner.'); }, time: 15, stars: [480, 640],
      hero: [0, 210], ball: 'hero', opps: [[55, 198], [-64, 140]], mates: [],
      steps: [{ id: 'zone', get txt() { return DP.T('Run into the box'); }, key: 'move', zone: [0, 110, 36] }, { id: 'goal', get txt() { return DP.T('Hit the corner'); }, key: 'shoot' }]
    },
    dribble: {
      get name() { return DP.T('Beat a man'); }, get hint() { return DP.T('Run at the defender and dribble when the warning sign shows.'); }, time: 20, stars: [500, 680],
      hero: [-25, 215], ball: 'hero', opps: [[-14, 146], [46, 108]], mates: [],
      steps: [{ id: 'beat', get txt() { return DP.T('Beat one man'); }, key: 'skill' }, { id: 'goal', get txt() { return DP.T('Score a goal'); }, key: 'shoot' }]
    },
    onetwo: {
      get name() { return DP.T('Give and go'); }, get hint() { return DP.T('Pass, run to the yellow zone, and the ball comes back.'); }, time: 20, stars: [700, 900],
      hero: [-50, 208], ball: 'hero', opps: [[-18, 148], [48, 114]], mates: [{ at: [42, 165], wall: 1 }],
      steps: [{ id: 'pass', get txt() { return DP.T('Pass'); }, key: 'pass' }, { id: 'zone', get txt() { return DP.T('Run into space'); }, key: 'move', zone: [-42, 104, 36] }, { id: 'goal', get txt() { return DP.T('Score a goal'); }, key: 'shoot' }]
    },
    assist: {
      get name() { return DP.T('Final pass'); }, get hint() { return DP.T('You are not the scorer. Feed the runner and let him finish.'); }, time: 17, stars: [470, 560], assist: 1,
      hero: [70, 195], ball: 'hero', opps: [[40, 138], [-58, 92]], mates: [{ at: [-34, 158], run: [2, 54], delay: 0.8, fin: 1 }],
      steps: [{ id: 'pass', get txt() { return DP.T('Pass to the runner'); }, key: 'pass' }, { id: 'goal', get txt() { return DP.T('Let him finish'); }, key: null }]
    },
    wing: {
      get name() { return DP.T('Cross from the wing'); }, get hint() { return DP.T('Reach the byline, then cross to your teammate in the box.'); }, time: 20, stars: [560, 690], assist: 1,
      hero: [165, 208], ball: 'hero', opps: [[135, 134], [-28, 80]], mates: [{ at: [10, 168], run: [6, 48], delay: 0.9, fin: 1 }, { at: [-70, 178], run: [-48, 62], delay: 1.3, fin: 1 }],
      steps: [{ id: 'zone', get txt() { return DP.T('Reach the byline'); }, key: 'move', zone: [165, 80, 34] }, { id: 'pass', get txt() { return DP.T('Cross it'); }, key: 'pass' }, { id: 'goal', get txt() { return DP.T('Headed goal'); }, key: null }]
    },
    free: {
      get name() { return DP.T('Free kick'); }, get hint() { return DP.T('Go over or around the wall and find the corner.'); }, time: 18, stars: [480, 560], set: 1,
      hero: [30, 148], ball: 'hero', opps: [], wall: [[5, 98], [14, 98], [23, 98], [32, 98]], mates: [],
      steps: [{ id: 'goal', get txt() { return DP.T('Clear the wall, find the corner'); }, key: 'shoot' }]
    },
    pen: {
      get name() { return DP.T('Penalty'); }, get hint() { return DP.T('Pick a corner. The keeper is trying to read you too.'); }, time: 14, stars: [450, 520], set: 1,
      hero: [0, 88], ball: 'hero', opps: [], mates: [],
      steps: [{ id: 'goal', get txt() { return DP.T('Score the penalty'); }, key: 'shoot' }]
    },
    long: {
      get name() { return DP.T('Long shot'); }, get hint() { return DP.T('Shoot before you enter the box. One gap is enough.'); }, time: 17, stars: [600, 790], line: 122,
      hero: [12, 220], ball: 'hero', opps: [[-26, 152], [44, 140]], mates: [],
      steps: [{ id: 'goal', get txt() { return DP.T('Score from outside the box'); }, key: 'shoot' }]
    },
    steal: {
      get name() { return DP.T('Win the ball'); }, get hint() { return DP.T('They have the ball. Get close, take it, then go for goal.'); }, time: 24, stars: [600, 760],
      hero: [0, 215], ball: 'opp', opps: [[-30, 150], [66, 104]], mates: [],
      steps: [{ id: 'steal', get txt() { return DP.T('Get close and win the ball'); }, key: 'skill' }, { id: 'goal', get txt() { return DP.T('Score a goal'); }, key: 'shoot' }]
    },
    volley: {
      get name() { return DP.T('Volley'); }, get hint() { return DP.T('Wait in the yellow zone. Strike when the ring closes.'); }, time: 14, stars: [500, 580],
      hero: [-30, 138], ball: 'cross', opps: [[46, 74], [-58, 62]], mates: [{ at: [170, 88], crosser: 1 }],
      steps: [{ id: 'zone', get txt() { return DP.T('Get into the yellow zone'); }, key: 'move', zone: [0, 68, 28] }, { id: 'goal', get txt() { return DP.T('Strike as the ring closes'); }, key: 'shoot' }]
    }
  };

  /* ---------- 1. Challenge engine ---------- */
  class Match {
    constructor(o) {
      this.rng = o.rng || Math.random;
      this.initMeter(o.stats); this.lvl = clamp(o.lvl, 0, 1.1); this.type = o.type; this.mir = o.mir || 1; this.clutch = !!o.clutch;
      this.boss = o.boss || null;
      this.ev = o.on || (() => {});
      const d = this.def = S[o.type], m = this.mir;
      this.t = 0; this.left = d.time; this.status = 'play'; this.pts = 0; this.combo = 1;
      this.input = { mx: 0, my: 0, sprint: false };
      this.charge = null; this.endT = 0; this.fx = []; this.parts = []; this.shake = 0; this.net = 0;
      this.locked = !!d.set; this.energy = 100; this.skillCd = 0; this.inv = 0; this.log = [];
      this.focusMax = 0.65 + 1.2 * n01(this.st.vision);
      this.focus = this.focusMax;

      const mk = (x, y, role, i) => ({ x, y, hx: x, hy: y, vx: 0, vy: 0, z: 0, face: role === 'opp' || role === 'gk' ? 'down' : 'up', flip: 1, pose: 'idle', ph: this.rng() * 6, role, stun: 0, wind: 0, lunge: 0, cd: 0.6, look: i, timer: 0, boss: null });
      this.hero = mk(d.hero[0] * m, d.hero[1], 'hero', 0);
      this.opps = d.opps.map((p, i) => mk(p[0] * m, p[1], 'opp', i + 3));
      if (this.lvl > 0.45 && !d.set && !d.assist && d.opps.length < 3 && o.type !== 'volley') this.opps.push(mk(-14 * m, 76, 'opp', 7));
      if (this.boss && this.boss.def && this.opps.length) this.opps[0].boss = this.boss.def;

      this.wall = (d.wall || []).map((p, i) => Object.assign(mk(p[0] * m, p[1], 'wall', i + 10), { pose: 'guard', face: 'down' }));
      this.mates = d.mates.map((c, i) => Object.assign(mk(c.at[0] * m, c.at[1], 'mate', i + 20), { c, run: c.run ? [c.run[0] * m, c.run[1]] : null }));
      this.gk = mk(0, 10, 'gk', 30); this.gk.pose = 'guard';
      if (this.boss && this.boss.gk) this.gk.boss = this.boss.gk;

      this.ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mode: 'held', own: null, spin: 0, trail: [] };
      if (d.ball === 'hero') this.ball.own = this.hero;
      if (d.ball === 'opp') this.ball.own = this.opps[0];
      if (d.ball === 'cross') { this.ball.own = this.mates[0]; this.crossIn = 1.5; }
      this.steps = d.steps.map(s => ({ ...s, zone: s.zone ? [s.zone[0] * m, s.zone[1], s.zone[2]] : null, ok: false }));
      this.holdBall();
    }

    hasBadge(k) { return (this.st[k] || 0) >= 90; }
    add(n, label, x, y) {
      let v = n;
      if (n > 0) {
        v = Math.round(n * this.combo / 5) * 5;
        this.combo = Math.min(2, +(this.combo + 0.2).toFixed(2));
      } else {
        this.combo = 1;
      }
      this.pts += v;
      this.log.push([label, v]);
      this.fx.push({ x: x ?? this.hero.x, y: (y ?? this.hero.y) - 44, txt: label + ' ' + (v > 0 ? '+' : '') + v, col: v > 0 ? '#ffe04a' : '#ff8d7e', life: 1.5 });
      this.ev(n > 0 ? 'plus' : 'minus', v);
    }
    say(txt, x, y, col) { this.fx.push({ x, y: y - 44, txt, col: col || '#ffffff', life: 1.1 }); }
    get step() { return this.steps.find(s => !s.ok) || null; }
    mark(id) {
      const i = this.steps.findIndex(s => s.id === id);
      if (i < 0 || this.steps[i].ok) return;
      for (let j = 0; j < i; j++) this.steps[j].ok = true;
      this.steps[i].ok = true;
      if (id === 'zone') this.add(PTS.step, T('Step done'));
      this.ev('step');
    }
    end(ok, msg, why) {
      if (this.status === 'end') return;
      this.status = 'end'; this.ok = ok; this.msg = msg; this.why = why; this.endT = 0; this.charge = null;
      if (ok) {
        this.steps.forEach(s => { s.ok = true; });
        const bonus = Math.round(this.left * PTS.perSec / 5) * 5;
        this.pts += PTS.done + bonus; this.log.push([T('Challenge done'), PTS.done]); if (bonus) this.log.push([T('Time left'), bonus]);
        sfx('goal', 0.8);
      } else sfx('whistle', 0.6);
      const th = this.def.stars;
      this.stars = ok ? 1 + (this.pts >= th[0]) + (this.pts >= th[1]) : 0;
      this.ev(ok ? 'win' : 'fail');
    }
    get heroHas() { return this.ball.mode === 'held' && this.ball.own === this.hero; }
    get volley() { const b = this.ball; return b.mode === 'fly' && b.kind === 'cross' ? b.T - b.t : null; }

    // Green zone for shots: the weak foot counts on the left, mentality on penalties and late in the game
    shotZone() {
      const s = this.st, weak = this.ball.x < -16 && !this.hasBadge('weakFoot');
      let v = weak ? s.weakFoot * 0.65 + s.shooting * 0.35 : s.shooting;
      if (this.clutch || this.type === 'pen') v = v * 0.6 + s.mentality * 0.4;
      return DP.METER.zone('shot', v, 1.15 - 0.3 * this.lvl);
    }
    skillZone() {
      const s = this.st, near = this.opps.some(o => o.wind > 0 && hyp(o.x - this.hero.x, o.y - this.hero.y) < 60);
      return DP.METER.zone('skill', (s.dribbling * 2 + s.agility) / 3, near ? 1.3 : 1);
    }
    shootDown() {
      if (this.status !== 'play') return;
      if (this.volley !== null) return this.strike();
      if (this.heroHas) this.charge = { p: 0, kind: 'shot', z: this.shotZone() };
      else this.steal();
    }
    shootUp() {
      const c = this.charge; if (!c || c.kind !== 'shot') return; this.charge = null;
      if (!this.heroHas || this.status !== 'play') return;
      const g = DP.METER.grade(c.p, c.z), a = this.aimAt(); this.shoot(a.x, a.z, g, null);
    }
    skillDown() {
      if (this.status !== 'play' || this.locked) return;
      if (this.volley !== null) return this.strike();
      if (!this.heroHas) return this.steal();
      if (this.skillCd > 0 || this.charge) return;
      if (this.energy < 14) return this.say(T('Out of breath!'), this.hero.x, this.hero.y, '#ff8d7e');
      this.charge = { p: 0, kind: 'skill', z: this.skillZone() };
    }
    skillUp() {
      const c = this.charge; if (!c || c.kind !== 'skill') return; this.charge = null;
      if (this.heroHas && this.status === 'play') this.skill(DP.METER.grade(c.p, c.z));
    }
    aimAt() {
      const i = this.input, s = i.mx < -0.3 ? -1 : i.mx > 0.3 ? 1 : 0;
      const side = s || (this.gk.x > 0.5 ? -1 : this.gk.x < -0.5 ? 1 : (this.hero.x > 0 ? -1 : 1));
      return { x: side * (F.GW - 9), z: i.my < -0.3 ? 21 : 11 };
    }
    draw(pts, g) {
      if (this.status !== 'play' || !this.heroHas || pts.length < 2) return false;
      const b = this.ball, e = pts[pts.length - 1];
      if (hyp(e.x - b.x, e.y - b.y) < 16) return false;
      const raw = this.resample(pts, e);
      if (e.y < 8 && Math.abs(e.x) < F.GW + 45) this.shoot(e.x, Math.max(2, -e.y), g || DP.METER.grade(0.45, this.shotZone()), raw);
      else this.passTo(e.x, e.y, raw);
      return true;
    }
    resample(pts, e) {
      const b = this.ball, N = 12, dx = e.x - b.x, dy = e.y - b.y, L = hyp(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const len = [0];
      for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + hyp(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      const tot = len[len.length - 1] || 1; let o = [], j = 0;
      for (let i = 0; i <= N; i++) {
        const d = tot * i / N; while (j < len.length - 2 && len[j + 1] < d) j++;
        const f = clamp((d - len[j]) / ((len[j + 1] - len[j]) || 1), 0, 1);
        const x = lerp(pts[j].x, pts[j + 1].x, f), y = lerp(pts[j].y, pts[j + 1].y, f), t = i / N;
        o.push(clamp((x - b.x - dx * t) * nx + (y - b.y - dy * t) * ny, -70, 70));
      }
      for (let k = 0; k < 3; k++) o = o.map((v, i) => i === 0 || i === N ? 0 : (o[i - 1] + v * 2 + o[i + 1]) / 4);
      return o;
    }
    fly(o) {
      const b = this.ball;
      Object.assign(b, { mode: 'fly', own: null, x0: b.x, y0: b.y, z0: Math.max(2, b.z), t: 0, seen: new Set(), off: null, hump: 0, from: null, rocket: false, sure: false, gkSeen: false }, o);
      const L = hyp(b.tx - b.x0, b.ty - b.y0); b.T = Math.max(0.12, L / b.spd); b.curve = b.off ? Math.max(...b.off.map(Math.abs)) : 0;
    }
    flyPos(t) {
      const b = this.ball, L = hyp(b.tx - b.x0, b.ty - b.y0) || 1; let x = lerp(b.x0, b.tx, t), y = lerp(b.y0, b.ty, t);
      if (b.off) { const f = clamp(t, 0, 1) * 12, i = Math.min(11, Math.floor(f)), o = lerp(b.off[i], b.off[i + 1], f - i); x += -(b.ty - b.y0) / L * o; y += (b.tx - b.x0) / L * o; }
      return { x, y, z: Math.max(0, lerp(b.z0, b.tz, t) + b.hump * Math.sin(Math.PI * clamp(t, 0, 1))) };
    }
    gauss() { return (this.rng() + this.rng() + this.rng() - 1.5) / 1.5; }
    shoot(tx, tz, g, off, quiet) {
      const b = this.ball, h = this.hero, s = this.st, d = hyp(tx - b.x, b.y), skill = n01(b.x < -16 && !this.hasBadge('weakFoot') ? s.weakFoot * 0.65 + s.shooting * 0.35 : s.shooting);
      let x, z, sure = false;
      if (g.green) {
        sure = this.rng() < clamp(0.95 - Math.max(0, d - 170) / 400, 0.5, 0.95);
        x = clamp(tx + this.gauss() * 2, -F.GW + 6, F.GW - 6); z = clamp(tz + this.gauss() * 2, 3, F.GH - 5);
      } else {
        const err = (5 + (1 - skill) * 9) * (0.55 + d / 260) * (1.35 - 0.55 * g.q);
        x = tx + this.gauss() * err; z = Math.max(1, tz + this.gauss() * err * 0.5 + g.late * 55);
      }
      if (!quiet) this.meterResult(g);
      h.pose = 'kick'; h.timer = 0.3; h.face = 'up';
      this.fly({ kind: 'shot', tx: x, ty: 0, tz: z, off, rocket: g.green, sure, hump: this.wall.length && this.locked ? 27 : 3 + d * 0.03, spd: (215 + 85 * skill) * (g.green ? 1.15 : 0.8 + 0.25 * g.q), from: h, dist: d });
      b.T = Math.max(0.14, d / b.spd);
      this.locked = false;
      this.gk.react = 0.2 - this.lvl * 0.06 + b.curve * 0.002;
      this.wall.forEach(w => { w.vz = 46; });
      sfx('kick', 0.85);
      this.ev('kick', g.q);
    }
    bestMate(ax, ay) {
      let best = null, bs = -1e9; const b = this.ball;
      for (const m of this.mates) {
        if (m.c.crosser) continue;
        const dx = m.x - b.x, dy = m.y - b.y, L = hyp(dx, dy) || 1;
        const s = (dx / L * ax + dy / L * ay) * 90 - L * 0.12;
        if (s > bs) { bs = s; best = m; }
      }
      return best;
    }
    pass() {
      if (this.status !== 'play' || !this.heroHas) return;
      const i = this.input, q = hyp(i.mx, i.my), m = this.bestMate(q ? i.mx / q : 0, q ? i.my / q : -1);
      if (!m) return this.say(T('Nobody to pass to'), this.hero.x, this.hero.y);
      const L = hyp(m.x - this.ball.x, m.y - this.ball.y), tm = L / 190;
      this.passTo(m.x + m.vx * tm, m.y + m.vy * tm, null, m);
    }
    passTo(x, y, off, mate) {
      const b = this.ball, h = this.hero, v = n01(this.st.vision), L = hyp(x - b.x, y - b.y);
      if (!mate) {
        const tm = L / 190;
        for (const m of this.mates) { if (m.c.crosser) continue; const px = m.x + m.vx * tm, py = m.y + m.vy * tm; if (hyp(px - x, py - y) < 26 + v * 26) { mate = m; x = px; y = py; break; } }
      }
      const err = (1 - v) * 14 * (0.4 + L / 250), box = this.type === 'wing' || L > 120;
      h.pose = 'kick'; h.timer = 0.25;
      this.fly({ kind: 'pass', tx: x + this.gauss() * err, ty: Math.max(6, y + this.gauss() * err), tz: box ? 12 : 1, hump: box ? 26 : 2, off, spd: box ? 165 : 200, from: h, to: mate });
      sfx('pass', 0.65);
      this.ev('pass');
    }
    // Without the ball the same key tackles
    steal() {
      const h = this.hero, c = this.ball.own, s = this.st;
      if (c && c.role === 'opp' && hyp(c.x - h.x, c.y - h.y) < 30 && this.skillCd <= 0) {
        this.skillCd = 0.6;
        if (this.rng() < 0.5 + n01(s.physical) * 0.36 - this.lvl * 0.14) {
          c.stun = 1.3; this.take(h);
          this.steps.some(q => q.id === 'steal' && !q.ok) && this.add(PTS.steal, T('Ball won'));
          this.mark('steal'); sfx('tackle', 0.7); this.ev('tackle');
        } else { this.say(T('Close'), h.x, h.y); this.ev('miss'); }
      }
    }
    skill(g) {
      const h = this.hero, s = this.st, i = this.input;
      this.energy -= 14; this.skillCd = g.green ? 0.7 : 1.1; this.inv = g.green ? 0.42 : 0.2; h.dash = g.green ? 0.22 : 0.15; sfx('skill', 0.7); this.ev('skill');
      let side = i.mx ? Math.sign(i.mx) : 0, near = null, nd = g.green ? 62 : 48;
      for (const o of this.opps) { const d = hyp(o.x - h.x, o.y - h.y); if (o.stun <= 0 && d < nd) { nd = d; near = o; } }
      if (!side) side = near ? (near.x >= h.x ? -1 : 1) : (h.x > 0 ? -1 : 1);
      h.dx = side * 0.85; h.dy = i.my > 0.3 ? 0.4 : -0.65;
      if (near || g.green) this.meterResult(g);
      if (near && (g.green || this.rng() < (0.22 + n01(s.dribbling) * 0.45 - this.lvl * 0.14) * (0.5 + 0.7 * g.q))) this.beat(near);
    }
    beat(o) {
      o.stun = 1.25; o.wind = o.lunge = 0; o.pose = 'stun';
      this.add(PTS.beat, T('Man beaten'), o.x, o.y);
      this.mark('beat'); this.dust(o.x, o.y, 8);
    }
    strike() {
      const h = this.hero, b = this.ball, dt = Math.abs(this.volley), d = hyp(h.x - b.tx, h.y - b.ty);
      if (d > 34) return this.say(T('Get into the yellow zone'), h.x, h.y, '#ff8d7e');
      if (dt > 0.44 - this.lvl * 0.1) return this.say(T('Too early, wait'), h.x, h.y, '#ff8d7e');
      this.mark('zone');
      const q = 1 - dt / 0.44, a = this.aimAt();
      b.x = h.x; b.y = h.y - 4; b.z = 14;
      const win = 0.07 + 0.12 * n01(this.st.heading), g = { green: dt < win, q, late: 0, early: 0 };
      this.shoot(a.x, 6 + q * 12, g, null);
      h.pose = 'head'; h.timer = 0.4;
    }
    take(p) { const b = this.ball; b.mode = 'held'; b.own = p; b.vx = b.vy = b.vz = 0; b.z = 0; b.kind = null; this.holdBall(); }
    holdBall() {
      const b = this.ball, p = b.own; if (!p) return;
      const L = hyp(p.vx, p.vy), dx = L > 8 ? p.vx / L : 0, dy = L > 8 ? p.vy / L : (p.face === 'down' ? 1 : -1);
      b.x = p.x + dx * 7 + (dy < -0.5 ? 3 : 0); b.y = p.y + dy * 5 + 1;
      b.z = L > 20 ? Math.abs(Math.sin(p.ph * 0.5)) * 1.6 : 0; b.spin += L * 0.002;
    }
    loose(vx, vy, vz) { const b = this.ball; b.mode = 'loose'; b.own = null; b.vx = vx; b.vy = vy; b.vz = vz || 0; b.kind = null; b.age = 0; }
    dust(x, y, n, col) { for (let i = 0; i < n; i++) this.parts.push({ x, y, z: 1, vx: (this.rng() - 0.5) * 60, vy: (this.rng() - 0.5) * 30, vz: 20 + this.rng() * 40, life: 0.5, col: col || '#cfe8b4', s: 1 }); }

    update(dt) {
      this.t += dt;
      for (const f of this.fx) { f.y -= 16 * dt; f.life -= dt; } this.fx = this.fx.filter(f => f.life > 0);
      for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 130 * dt; p.life -= dt; } this.parts = this.parts.filter(p => p.life > 0);
      this.shake = Math.max(0, this.shake - dt * 14); this.net = Math.max(0, this.net - dt);
      if (this.status === 'end') { this.endT += dt; this.after(dt); return; }
      this.left -= dt;
      this.tickMeter(dt);
      this.heroMove(dt); this.oppAI(dt); this.mateAI(dt); this.gkAI(dt); this.ballMove(dt);
      const z = this.step && this.step.id === 'zone' ? this.step.zone : null;
      if (z && hyp(this.hero.x - z[0], this.hero.y - z[1]) < z[2] && (this.heroHas || this.type === 'onetwo' || this.type === 'volley')) this.mark('zone');
      if (this.left <= 0 && this.status === 'play' && this.ball.mode !== 'fly') { this.add(PTS.time, T('Time up')); this.end(false, T('Time up'), T('Decide sooner.')); }
    }
    after(dt) {
      const h = this.hero; h.vx = h.vy = 0; h.ph += dt * 9; h.pose = this.ok ? 'cele' : 'sad'; h.face = 'down';
      for (const m of this.mates) { m.pose = this.ok ? 'cele' : 'idle'; m.ph += dt * 9; m.face = 'down'; }
      for (const o of this.opps) { o.pose = this.ok ? 'sad' : 'idle'; o.vx = o.vy = 0; }
      const b = this.ball; if (b.mode === 'net') b.z = Math.max(0, b.z - 60 * dt); else if (b.mode === 'loose') this.rollBall(dt);
    }
    step2(p, wx, wy, spd, acc, dt) {
      const L = hyp(wx, wy), k = 1 - Math.exp(-acc * dt);
      p.vx = lerp(p.vx, L ? wx / L * spd : 0, k); p.vy = lerp(p.vy, L ? wy / L * spd : 0, k);
      p.x = clamp(p.x + p.vx * dt, -F.W - 6, F.W + 6); p.y = clamp(p.y + p.vy * dt, 4, F.half + 40);
      const v = hyp(p.vx, p.vy); p.ph += v * dt * 0.16;
      if (p.timer > 0) { p.timer -= dt; return; }
      p.pose = v > 12 ? 'run' : 'idle';
      if (v > 12) { if (Math.abs(p.vx) > Math.abs(p.vy) * 1.15) { p.face = 'side'; p.flip = p.vx < 0 ? -1 : 1; } else p.face = p.vy < 0 ? 'up' : 'down'; }
    }
    heroMove(dt) {
      const h = this.hero, i = this.input, s = this.st;
      this.skillCd -= dt; this.inv -= dt;
      if (this.locked) { h.pose = h.timer > 0 ? 'kick' : 'idle'; h.timer -= dt; h.face = 'up'; return this.holdIf(); }
      const mv = hyp(i.mx, i.my) > 0.1, run = i.sprint && mv && this.energy > 1;
      this.energy = clamp(this.energy + (run ? -22 : 14) * dt, 0, 100);
      if (h.dash > 0) { h.dash -= dt; this.step2(h, h.dx, h.dy, 165, 50, dt); h.pose = 'run'; return this.holdIf(); }
      let spd = (68 + 28 * n01(s.pace)) * (run ? 1.25 : 1) * (this.heroHas ? 0.86 : 1) * (this.charge ? 0.4 : 1);
      this.step2(h, i.mx, i.my, spd, 9.5, dt); this.holdIf();
    }
    holdIf() { if (this.ball.mode === 'held') this.holdBall(); }
    oppAI(dt) {
      const b = this.ball, h = this.hero, hero = this.heroHas;
      let press = null, pd = 1e9;
      for (const o of this.opps) if (o.stun <= 0 && b.own !== o) { const d = hyp(o.x - b.x, o.y - b.y); if (d < pd) { pd = d; press = o; } }
      const base = 54 + 24 * this.lvl;
      for (const o of this.opps) {
        o.cd -= dt;
        if (o.stun > 0) { o.stun -= dt; o.vx *= 0.86; o.vy *= 0.86; o.x += o.vx * dt; o.y += o.vy * dt; o.pose = 'stun'; o.ph += dt * 6; continue; }
        if (b.own === o) {
          this.step2(o, Math.sign(o.x - h.x) || 1, 0, 44, 4, dt);
          if (this.type !== 'steal' || this.lostOnce) { this.add(PTS.lost, T('Ball lost')); this.end(false, T('You lost the ball'), T('Dribble when the warning sign shows, or pass.')); }
          continue;
        }
        if (o.lunge > 0) {
          o.lunge -= dt; o.x += o.vx * dt; o.y += o.vy * dt; o.pose = 'slide'; o.timer = 0.05;
          if (hero && hyp(o.x - b.x, o.y - b.y) < 12) {
            if (this.inv > 0) this.beat(o);
            else { this.add(PTS.tackle, T('Tackled')); this.lostOnce = true; this.loose(o.vx * 0.5, o.vy * 0.5 + 20, 20); o.stun = 0.9; o.lunge = 0; }
          } else if (o.lunge <= 0) o.stun = 0.8;
          continue;
        }
        if (o.wind > 0) {
          o.wind -= dt; o.vx *= 0.8; o.vy *= 0.8; o.pose = 'guard'; o.timer = 0.05;
          if (o.wind <= 0) { const dx = b.x - o.x, dy = b.y - o.y, L = hyp(dx, dy) || 1; o.vx = dx / L * 180; o.vy = dy / L * 180; o.lunge = 0.23; }
          continue;
        }
        const dHero = hyp(o.x - b.x, o.y - b.y);
        if (o === press && b.mode === 'loose' && (b.age || 0) > 0.9) { this.step2(o, b.x - o.x, b.y - o.y, base, 5, dt); continue; }
        if (o === press && hero && dHero < 170) {
          if (dHero < 27 && o.cd <= 0) { o.wind = 0.68 - 0.2 * this.lvl; o.cd = 1.8; this.ev('warn'); continue; }
          this.step2(o, b.x - o.x, b.y - 12 - o.y, base, 6.0, dt);
        } else {
          const tx = o.hx + clamp(b.x - o.hx, -40, 40) * 0.35, ty = o.hy + clamp(b.y - o.hy - 60, -30, 30) * 0.2;
          this.step2(o, tx - o.x, ty - o.y, base * 0.7, 4.5, dt);
        }
      }
    }
    mateAI(dt) {
      const b = this.ball, h = this.hero;
      for (const m of this.mates) {
        if (b.own === m && !m.c.crosser) {
          m.hold = (m.hold || 0) + dt; this.step2(m, 0, 0, 0, 8, dt); m.face = 'up';
          if (m.c.fin && m.y < 120) { if (m.hold > 0.12) this.mateShot(m); }
          else if (m.hold > 0.45) {
            m.hold = 0; m.pose = 'kick'; m.timer = 0.25; const tm = hyp(h.x - m.x, h.y - m.y) / 200;
            this.fly({ kind: 'back', tx: h.x + h.vx * tm, ty: h.y + h.vy * tm, tz: 1, hump: 3, spd: 200, from: m, to: h });
          }
          continue;
        }
        if (m.c.crosser) { m.face = 'side'; m.flip = -this.mir; if (b.own === m) { this.crossIn -= dt; if (this.crossIn <= 0) { const z = this.steps[0].zone; m.pose = 'kick'; m.timer = 0.3; this.fly({ kind: 'cross', tx: z[0], ty: z[1], tz: 15, hump: 40, spd: hyp(m.x - z[0], m.y - z[1]) / 1.7, from: m }); } } continue; }
        if (b.mode === 'fly' && b.to === m && b.t > 0.1) { this.step2(m, b.tx - m.x, b.ty - m.y, 100, 9, dt); continue; }
        if (m.run && this.t > m.c.delay) this.step2(m, m.run[0] - m.x, m.run[1] - m.y, 66, 5, dt);
        else this.step2(m, 0, 0, 0, 4, dt);
      }
    }
    mateShot(m) {
      m.hold = 0; m.pose = 'kick'; m.timer = 0.35;
      const side = this.gk.x > 0 ? -1 : 1;
      const good = this.rng() < 0.94 - 0.2 * this.lvl;
      this.fly({ kind: 'shot', tx: good ? side * (F.GW - 8) : this.gk.x + side * 6, ty: 0, tz: 10, hump: 2, spd: 235, from: m, sure: good });
      this.gk.react = 0.18; sfx('kick', 0.8);
    }
    gkAI(dt) {
      const g = this.gk, b = this.ball; g.ph += dt * 5;
      if (b.mode === 'fly' && b.kind === 'shot') {
        g.react -= dt;
        if (g.react <= 0) {
          const dx = b.tx - g.x, sp = b.sure ? 30 : 92 + 55 * this.lvl;
          if (Math.abs(dx) > 5) { g.pose = 'dive'; g.flip = dx < 0 ? -1 : 1; g.z = Math.min(13, g.z + 65 * dt); }
          g.x += clamp(dx, -sp * dt, sp * dt);
        }
        return;
      }
      g.z = Math.max(0, g.z - 50 * dt); if (g.z <= 0 && g.pose === 'dive') g.pose = 'guard';
      const tx = clamp(b.x * 0.24, -22, 22), ty = 12; const k = 1 - Math.exp(-3.5 * dt);
      g.x = lerp(g.x, tx, k); g.y = lerp(g.y, ty, k);
    }
    ballMove(dt) {
      const b = this.ball; b.trail.push([b.x, b.y, b.z]); if (b.trail.length > 12 || b.mode === 'held') b.trail.shift();
      if (b.mode === 'loose') return this.rollBall(dt, true);
      if (b.mode !== 'fly') return;
      b.t += dt; b.spin += dt * 14; const p = this.flyPos(b.t / b.T); b.x = p.x; b.y = p.y; b.z = p.z;
      if (b.t > 0.05) {
        for (const w of this.wall) if (Math.abs(b.y - w.y) < 6 && Math.abs(b.x - w.x) < 8 && b.z < 21 + w.z) { this.add(PTS.blocked, T('Hit the wall')); this.loose(b.x * 0.2, 70, 30); this.end(false, T('Stopped by the wall'), T('Draw to the top corner or bend it.')); return; }
      }
      if (b.kind !== 'shot' || !b.sure) { const foe = b.kind === 'back' ? null : this.opps.find(o => !b.seen.has(o) && o.stun <= 0 && b.z < 17 && b.t > 0.05 && hyp(o.x - b.x, o.y - b.y) < 9); if (foe) { b.seen.add(foe); if (this.rng() < 0.4 + 0.3 * this.lvl) { if (b.kind === 'shot') { this.add(PTS.blocked, T('Blocked')); this.loose((this.rng() - 0.5) * 120, 70, 40); } else { this.add(PTS.lost, T('Interception')); this.take(foe); this.end(false, T('The defence read your pass'), T('If a defender is in the lane, move wide or lift it over.')); } return; } } }
      if (b.kind === 'shot') return this.shotCheck();
      if (b.t >= b.T) this.arrive();
    }
    shotCheck() {
      const b = this.ball, g = this.gk;
      if (!b.gkSeen && b.y <= g.y + 3) {
        b.gkSeen = true;
        const dx = Math.abs(b.x - g.x), reach = g.pose === 'dive' ? 11 + 1.8 * this.lvl : 9;
        if (!b.sure && dx < reach && b.z < 27) {
          sfx('save', 0.7);
          if (this.rng() < 0.4) { this.loose((b.x < g.x ? -1 : 1) * (40 + this.rng() * 50), 60 + this.rng() * 40, 40); b.y = g.y + 6; this.say(T('Parried, loose ball'), g.x, g.y + 20); return; }
          this.take(g); this.add(PTS.saved, T('Save')); this.end(false, T('The keeper saved it'), T('Release in the green and pick a corner.')); return;
        }
      }
      if (b.t < b.T) return;
      b.gkSeen = false; const ax = Math.abs(b.tx), mine = b.from === this.hero;
      if (ax < F.GW && b.tz < F.GH) {
        b.mode = 'net'; b.y = -6; b.x = b.tx; this.net = 1; this.shake = 4;
        if (mine) this.add(PTS.goal, T('Goal'), 0, 140); else this.add(PTS.assist, T('Assist'), 0, 140);
        return this.end(true, mine ? T('Goal') : T('Assist'), '');
      }
      this.add(PTS.out, T('Out')); this.loose(0, -20, 0); this.end(false, T('Off target'), T('A release in the green sends it to the corner.'));
    }
    arrive() {
      const b = this.ball, r = b.to; let best = null, bd = 24;
      for (const p of [this.hero, ...this.mates]) { if (p === b.from && b.kind === 'pass') continue; const d = hyp(p.x - b.x, p.y - b.y) - (p === r ? 8 : 0); if (d < bd) { bd = d; best = p; } }
      if (best && b.kind !== 'cross') { this.take(best); if (best !== this.hero) { this.add(PTS.pass, T('Pass completed'), best.x, best.y); this.mark('pass'); best.hold = 0; } }
      else this.loose((b.tx - b.x0) / b.T * 0.35, (b.ty - b.y0) / b.T * 0.35, 18);
    }
    rollBall(dt, live) {
      const b = this.ball; b.age = (b.age || 0) + dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 150 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = b.vz < -30 ? -b.vz * 0.45 : 0; }
      const f = Math.exp(-1.5 * dt); b.vx *= f; b.vy *= f; b.spin += hyp(b.vx, b.vy) * dt * 0.1;
      if (!live) return;
      if (Math.abs(b.x) > F.W + 4 || b.y < -3) { this.add(PTS.out, T('Out')); return this.end(false, T('Ball out of play'), T('Mind the line.')); }
      if (b.z > 14) return;
      const h = this.hero; if (hyp(h.x - b.x, h.y - b.y) < 15 && b.age > 0.12) { this.take(h); return; }
      if (b.age > 1.1) for (const o of this.opps) if (o.stun <= 0 && hyp(o.x - b.x, o.y - b.y) < 9) { this.lostOnce = true; this.take(o); return; }
      if (b.age > 1.3 && hyp(this.gk.x - b.x, this.gk.y - b.y) < 15) { this.take(this.gk); this.add(PTS.lost, T('Ball lost')); return this.end(false, T('The keeper has it'), T('Get to the rebound first.')); }
      if (b.age > 0.3) for (const m of this.mates) if (!m.c.crosser && hyp(m.x - b.x, m.y - b.y) < 13) { this.take(m); m.hold = 0; return; }
    }
  }
  DP.METER.mixin(Match.prototype);
  DP.Match = Match;

  /* ---------- 2. 11 v 11 engine ---------- */
  const FORM_MY_DEFAULT = [
    { role: 'gk',  ax: 0,    ay: 1020 },
    { role: 'lb',  ax: -234, ay: 822 },
    { role: 'lcb', ax: -88,  ay: 862 },
    { role: 'rcb', ax: 92,   ay: 846 },
    { role: 'rb',  ax: 236,  ay: 814 },
    { role: 'lcm', ax: -116, ay: 636 },
    { role: 'rcm', ax: 112,  ay: 612 },
    { role: 'lw',  ax: -242, ay: 422 },
    { role: 'cam', ax: 8,    ay: 468 },
    { role: 'rw',  ax: 240,  ay: 410 },
    { role: 'st',  ax: -6,   ay: 296 }
  ];
  const FORM_OPP_DEFAULT = [
    { role: 'gk',  ax: 0,    ay: 20,  ai: 'gk' },
    { role: 'lb',  ax: 230,  ay: 214, ai: 'jockey' },
    { role: 'lcb', ax: 86,   ay: 180, ai: 'stopper' },
    { role: 'rcb', ax: -88,  ay: 164, ai: 'cover' },
    { role: 'rb',  ax: -228, ay: 206, ai: 'jockey' },
    { role: 'lcm', ax: 116,  ay: 402, ai: 'lane' },
    { role: 'cdm', ax: -4,   ay: 348, ai: 'stopper' },
    { role: 'rcm', ax: -118, ay: 388, ai: 'jockey' },
    { role: 'lw',  ax: 240,  ay: 608, ai: 'press' },
    { role: 'st',  ax: 6,    ay: 644, ai: 'press' },
    { role: 'rw',  ax: -238, ay: 598, ai: 'press' }
  ];

  class Match11 {
    constructor(o) {
      this.is11 = true;
      this.rng = o.rng || Math.random;
      this.initMeter(o.stats);
      this.clubLvl = clamp(o.clubLvl ?? 0.5, 0, 1);
      this.pos = o.pos || 'ST';
      this.posDef = DP.POSITIONS[this.pos] || DP.POSITIONS.ST;
      this.lvl0 = clamp(o.lvl + (this.pos === 'WNG' ? 0.17 : 0), 0.1, 1.15); // there is more space on the wing, so opponents are a little sharper
      this.boss = o.boss || null;
      this.ev = o.on || (() => {});

      this.t = 0;
      this.minute = 0;
      this.half = 1;
      this.halftimeDone = false;
      this.halftimePause = false;
      this.tacticBuff = null;
      this.formation = '4-3-3';
      this.status = 'play';
      this.gf = 0; this.ga = 0; this.g = 0; this.a = 0;
      this.pts = 0;
      this.combo = 1;
      this.comboDecayT = 0;
      this.skillSpam = 0;

      this.rating = 6.3;
      this.trust = 0.68;
      this.strikes = 0;
      this.maxStrikes = 4;
      this.subbedOut = false;

      this.momentum = 0;
      this.stats = {
        myPoss: 1, oppPoss: 1,
        myShots: 0, oppShots: 0,
        myOnTarget: 0, oppOnTarget: 0, myOffsides: 0, oppOffsides: 0,
        myPasses: 0, myPassesOk: 0,
        heroPassesOk: 0,
        oppPasses: 0, oppPassesOk: 0,
        myXG: 0, oppXG: 0,
        myFouls: 0, oppFouls: 0,
        heroDribbles: 0, heroTackles: 0, heroBox: 0, heroKey: 0, heroSwitch: 0
      };

      this.oppStyle = ['balanced', 'high_press', 'low_block'][Math.floor(this.rng() * 3)];
      this.styleTimer = 22 + this.rng() * 14;

      this.comm = T('You are on the centre spot, pass (J) to kick off.');
      this.banner = null;

      // kept for compatibility, not drawn
      this.tacZone = { x: -9999, y: -9999, rx: 0, ry: 0, hint: '' };

      this.input = { mx: 0, my: 0, sprint: false };
      this.charge = null; this.endT = 0; this.fx = []; this.parts = []; this.shake = 0; this.net = 0;
      this.energy = 100; this.skillCd = 0; this.inv = 0; this.log = [];
      this.focusMax = 0.65 + 1.05 * n01(this.st.vision);
      this.focus = this.focusMax;

      this.call = null;
      this.offsideY = 240; this.offsideMy = F.full - 240; this.setPiece = 0;
      this.stoppage = 0;
      this.restartImmunity = 0;
      this.contactCd = 0;
      this.kickoffState = { active: false, team: 'my', autoTimer: 0, warnCd: 0 };

      const heroSlot = this.posDef.slot;
      this.myPlayers = FORM_MY_DEFAULT.map((f, i) => {
        const isHero = f.role === heroSlot;
        return {
          team: 'my', role: f.role, isHero, ai: 'mate',
          ax: f.ax, ay: f.ay, x: f.ax, y: f.ay, vx: 0, vy: 0, z: 0,
          face: 'up', flip: 1, pose: 'idle', ph: this.rng() * 6,
          stun: 0, wind: 0, lunge: 0, cd: 0.4, timer: 0, look: isHero ? 0 : i + 1,
          num: isHero ? 9 : [1, 3, 4, 5, 2, 8, 6, 11, 10, 7, 9][i],
          boss: null, hold: 0, lastPassFrom: null, makingRun: false, cards: 0, intent: ''
        };
      });
      this.hero = this.myPlayers.find(p => p.isHero);
      this.myGk = this.myPlayers[0];

      this.oppPlayers = FORM_OPP_DEFAULT.map((f, i) => ({
        team: 'opp', role: f.role, isHero: false, ai: f.ai,
        ax: f.ax, ay: f.ay, x: f.ax, y: f.ay, vx: 0, vy: 0, z: 0,
        face: 'down', flip: 1, pose: 'idle', ph: this.rng() * 6,
        stun: 0, wind: 0, lunge: 0, cd: 0.4, timer: 0, look: i + 15,
        num: [1, 3, 4, 5, 2, 8, 6, 10, 11, 9, 7][i],
        boss: f.role === 'gk' && this.boss && this.boss.gk ? this.boss.gk : (f.role === 'lcb' && this.boss && this.boss.def ? this.boss.def : null),
        hold: 0, lastPassFrom: null, makingRun: false, cards: 0, intent: ''
      }));
      this.gk = this.oppPlayers[0];
      this.allPlayers = [...this.myPlayers, ...this.oppPlayers];

      if (DP.AI) DP.AI.initProfiles(this);
      if (DP.Missions) DP.Missions.init(this);

      this.ball = { x: 0, y: F.half, z: 0, vx: 0, vy: 0, vz: 0, mode: 'held', own: null, spin: 0, trail: [], offSet: null, touchTeam: 'my' };
      this.kickoff('my', true);
      this.updateOffsideLine();
    }

    hasBadge(k) { return (this.st[k] || 0) >= 90; }
    get heroHas() { return this.ball.mode === 'held' && this.ball.own === this.hero; }
    get volley() { return null; }
    // Opponents are milder in the first half and sharper in Clutch Time
    // From a three-goal lead on they tighten up step by step, so a match does not turn into a goal rush
    get lead() { return Math.max(0, this.gf - this.ga - 2); }
    get lvl() { return clamp(this.lvl0 * (this.half === 1 ? 0.75 : 0.95) + (this.clutchOn ? 0.1 : 0) + Math.min(0.75, 0.2 * this.lead), 0.05, 1.45); }
    set lvl(v) { this.lvl0 = v; }
    get step() { return null; }
    get def() { return { name: `${this.posDef.name}, 11 v 11`, hint: this.posDef.roleHint, stars: [950, 1750] }; }
    inTacZone() { return (this.posDiscipline ?? 1) >= 0.5; }

    setFormation(name) {
      if (!DP.AI || !DP.FORMATIONS[name]) return;
      this.formation = name;
      DP.AI.applyFormation(this, 'my', name);
      this.announce(T('Formation changed: {n}', { n: name }));
    }

    pushMomentum(delta) { this.momentum = clamp(this.momentum + delta, -1, 1); }

    recordShot(team, xg) {
      if (team === 'my') { this.stats.myShots++; this.stats.myXG += xg; this.pushMomentum(0.11); }
      else { this.stats.oppShots++; this.stats.oppXG += xg; this.pushMomentum(-0.11); }
    }

    getPossessionPct() {
      const tot = this.stats.myPoss + this.stats.oppPoss;
      return tot > 0 ? Math.round((this.stats.myPoss / tot) * 100) : 50;
    }

    announce(txt) { this.comm = txt; }
    showBanner(title, sub, col) { this.banner = { title, sub, col: col || '#ffe04a', timer: 2.2 }; }

    rate(delta, reason) {
      // The higher the rating, the slower it grows. A 10 is rare
      if (delta > 0) delta *= clamp((10 - this.rating) / 8.5, 0.05, 1);
      this.rating = clamp(+(this.rating + delta).toFixed(3), 3.0, 10.0);
      if (reason && Math.abs(delta) >= 0.14) {
        this.say(`${reason} (${delta > 0 ? '+' : ''}${DP.n1(delta)})`, this.hero.x, this.hero.y - 30, delta > 0 ? '#8dff6a' : '#ff8d7e');
      }
    }

    /* ---------- Combo and points ---------- */
    add(n, label, x, y) {
      let v = n;
      if (n > 0) {
        v = Math.round(n * Math.min(2, this.combo) / 5) * 5;
        this.comboDecayT = 0;
        this.combo = Math.min(2, +(this.combo + 0.18).toFixed(2));
      } else {
        this.combo = 1;
        this.comboDecayT = 0;
      }
      this.pts += v;
      this.log.push([label, v]);
      this.fx.push({ x: x ?? this.hero.x, y: (y ?? this.hero.y) - 44, txt: label + ' ' + (v > 0 ? '+' : '') + v, col: v > 0 ? '#ffe04a' : '#ff8d7e', life: 1.35 });
      this.ev(n > 0 ? 'plus' : 'minus', v);
    }

    onHeroLostBall(label, ratingDelta) {
      this.add(PTS.tackle, label);
      this.rate(ratingDelta);
      if (DP.Missions) DP.Missions.onHeroTurnover(this);
    }

    say(txt, x, y, col) { this.fx.push({ x, y: y - 44, txt, col: col || '#ffffff', life: 1.2 }); }
    dust(x, y, n, col) { for (let i = 0; i < n; i++) this.parts.push({ x, y, z: 1, vx: (this.rng() - 0.5) * 65, vy: (this.rng() - 0.5) * 35, vz: 22 + this.rng() * 44, life: 0.5, col: col || '#cfe8b4', s: 1 }); }

    /* ---------- Fouls, cards, free kicks and penalties ---------- */
    callFoul(fouler, victim, severe) {
      sfx('foul', 0.85);
      if (fouler.team === 'my') this.stats.myFouls++; else this.stats.oppFouls++;

      const inOppBox = victim.team === 'my' && victim.y < F.boxD && Math.abs(victim.x) < F.boxW;
      const inMyBox = victim.team === 'opp' && victim.y > F.full - F.boxD && Math.abs(victim.x) < F.boxW;

      let cardMsg = '';
      if (severe || inOppBox || inMyBox || this.rng() < 0.35) {
        fouler.cards = (fouler.cards || 0) + 1;
        sfx('card', 0.7);
        cardMsg = '. ' + (fouler.cards >= 2 ? T('RED CARD!') : T('YELLOW CARD!'));
        this.say(fouler.cards >= 2 ? T('RED CARD!') : T('YELLOW CARD!'), fouler.x, fouler.y - 16, fouler.cards >= 2 ? '#ff3b30' : '#ffe04a');
      }

      if (inOppBox) {
        this.stoppage = 1.0; this.restartImmunity = 1.8;
        this.hero.x = 0; this.hero.y = F.pen + 10; this.hero.vx = this.hero.vy = 0;
        this.oppPlayers.forEach(o => { if (o.role !== 'gk' && o.y < F.boxD + 26) o.y = F.boxD + 34; });
        this.gk.x = 0; this.gk.y = 14;
        this.take(this.hero);
        this.showBanner(T('WE HAVE A PENALTY!'), T('Foul in the box') + cardMsg, '#ffe04a');
        this.announce(T('PENALTY! You are on the ball, pick a corner and finish!'));
        if (victim === this.hero) this.rate(0.35, T('Won a penalty'));
        return;
      }

      if (inMyBox) {
        this.stoppage = 0.85; this.restartImmunity = 1.4;
        const st = this.oppPlayers.find(o => o.role === 'st') || this.oppPlayers[9];
        st.x = 0; st.y = F.full - F.pen - 10; st.vx = st.vy = 0; st.hold = 0.2;
        this.myPlayers.forEach(p => { if (p.role !== 'gk' && p.y > F.full - F.boxD - 26) p.y = F.full - F.boxD - 34; });
        this.myGk.x = 0; this.myGk.y = F.full - 14;
        this.take(st);
        this.showBanner(T('PENALTY TO THEM!'), T('Foul in our box') + cardMsg, '#ff5b45');
        this.announce(T('Oh no, the referee points to the spot. We trust our keeper!'));
        return;
      }

      this.stoppage = 0.7; this.restartImmunity = 1.4;
      const taker = victim.team === 'my' ? this.hero : victim;
      taker.x = clamp(victim.x, -F.W + 26, F.W - 26);
      taker.y = clamp(victim.y, 48, F.full - 48);
      taker.vx = taker.vy = 0;
      const foes = victim.team === 'my' ? this.oppPlayers : this.myPlayers;
      foes.forEach(f => {
        if (f.role !== 'gk' && hyp(f.x - taker.x, f.y - taker.y) < 72) {
          f.y = clamp(f.y + (victim.team === 'my' ? -66 : 66), 36, F.full - 36);
        }
      });
      this.take(taker);
      this.say(T('FOUL!'), taker.x, taker.y - 12, '#ffe04a');
      this.announce((victim.team === 'my' ? T('We win a free kick') : T('Free kick to the opponents')) + cardMsg);
    }

    /* ---------- Kick-off ---------- */
    kickoff(team, initial) {
      this.stoppage = initial ? 0.9 : 1.35;
      this.restartImmunity = 0.35;
      this.kickoffState = { active: true, team, autoTimer: 3.6, warnCd: 0 };

      // Both teams line up in their own half
      this.myPlayers.forEach(p => {
        p.x = p.ax;
        if (p.role === 'gk') p.y = F.full - 20;
        else if (p.role === 'lcb' || p.role === 'rcb') p.y = F.half + 265 + (p.role === 'lcb' ? 8 : -8);
        else if (p.role === 'lb' || p.role === 'rb') p.y = F.half + 220;
        else if (p.role === 'lcm' || p.role === 'rcm') p.y = F.half + 115;
        else if (p.role === 'cam') p.y = F.half + 64;
        else if (p.role === 'lw' || p.role === 'rw') p.y = F.half + 24;
        else p.y = F.half + 74;
        p.vx = p.vy = 0; p.stun = p.wind = p.lunge = p.hold = 0; p.cd = 0.6;
        p.face = 'up';
      });

      this.oppPlayers.forEach(p => {
        p.x = p.ax;
        if (p.role === 'gk') p.y = 20;
        else if (p.role === 'lcb' || p.role === 'rcb') p.y = F.half - 265 + (p.role === 'lcb' ? -8 : 8);
        else if (p.role === 'lb' || p.role === 'rb') p.y = F.half - 220;
        else if (p.role === 'cdm') p.y = F.half - 135;
        else if (p.role === 'lcm' || p.role === 'rcm') p.y = F.half - 115;
        else if (p.role === 'lw' || p.role === 'rw') p.y = F.half - 68;
        else p.y = F.half - 66;
        p.vx = p.vy = 0; p.stun = p.wind = p.lunge = p.hold = 0; p.cd = 0.6;
        p.face = 'down';
      });

      if (team === 'my') {
        // One player on the spot and one support player behind
        const kicker = (this.pos === 'ST' || this.pos === 'CAM') ? this.hero : (this.myPlayers.find(p => p.role === 'st') || this.hero);
        kicker.x = 0; kicker.y = F.half + 4;
        const partner = this.myPlayers.find(p => p !== kicker && (p.role === 'cam' || p.role === 'rcm' || p.role === 'lcm')) || this.myPlayers[5];
        if (partner) { partner.x = -54; partner.y = F.half + 56; }
        if (kicker !== this.hero) { this.hero.x = 68; this.hero.y = F.half + 32; }
        this.take(kicker);
        this.ball.x = 0; this.ball.y = F.half;
        if (kicker === this.hero) {
          this.showBanner(T('OUR KICK-OFF'), T('Pass (J) to start the match'), '#7fe3ff');
          this.announce(T('You are on the centre spot, pass (J) to kick off.'));
        } else {
          this.announce(T('Kick-off coming, find some space.'));
        }
      } else {
        const kicker = this.oppPlayers.find(p => p.role === 'st') || this.oppPlayers[9];
        kicker.x = 0; kicker.y = F.half - 4;
        const partner = this.oppPlayers.find(p => p.role === 'cdm' || p.role === 'lcm');
        if (partner) { partner.x = 48; partner.y = F.half - 64; }
        this.take(kicker);
        this.ball.x = 0; this.ball.y = F.half;
      }
      if (!initial) sfx('whistle', 0.6);
    }

    completeHeroKickoffPass() {
      if (!this.kickoffState || !this.kickoffState.active || !this.heroHas) return false;
      const partner = this.myPlayers
        .filter(m => m !== this.hero && m.role !== 'gk')
        .sort((a, c) => hyp(a.x - this.hero.x, a.y - this.hero.y) - hyp(c.x - this.hero.x, c.y - this.hero.y))[0];
      this.kickoffState.active = false;
      sfx('whistle', 0.5);
      if (partner) {
        this.passTo(this.hero, partner.x, partner.y, null, partner);
        this.announce(T('The match is under way!'));
      }
      return true;
    }

    goalKick(team) {
      this.setPiece = 1.6;
      this.stoppage = 0.5; this.restartImmunity = 1.0;
      const gk = team === 'my' ? this.myGk : this.gk;
      gk.x = 0; gk.y = team === 'my' ? F.full - 38 : 38;
      gk.vx = gk.vy = 0; gk.hold = 0.25;
      const foes = team === 'my' ? this.oppPlayers : this.myPlayers;
      foes.forEach(p => {
        if (team === 'opp' && p.y < F.boxD + 50) p.y = F.boxD + 56;
        if (team === 'my' && p.y > F.full - F.boxD - 50) p.y = F.full - F.boxD - 56;
      });
      this.take(gk);
      this.announce(team === 'my' ? T('Our keeper restarts with a goal kick.') : T('Goal kick to the opponents.'));
    }

    cornerKick(team, side) {
      this.setPiece = 1.6;
      this.stoppage = 0.55; this.restartImmunity = 1.0;
      const cx = side * (F.W - 16), cy = team === 'my' ? 18 : F.full - 18;
      const list = team === 'my' ? this.myPlayers : this.oppPlayers;
      const taker = list.find(p => p.role === (side > 0 ? 'rw' : 'lw') && !p.isHero) || list.find(p => p.role !== 'gk' && !p.isHero) || list[5];
      taker.x = cx; taker.y = cy; taker.vx = taker.vy = 0; taker.hold = 0.2;
      this.take(taker);
      this.announce(team === 'my' ? T('Corner for us! Get into the box!') : T('Danger! Corner to the opponents!'));
    }

    throwIn(team, x, y) {
      this.setPiece = 1.4;
      this.stoppage = 0.45; this.restartImmunity = 0.9;
      const tx = clamp(x, -F.W + 16, F.W - 16);
      const ty = clamp(y, 64, F.full - 64);
      const list = team === 'my' ? this.myPlayers : this.oppPlayers;
      const taker = list.filter(p => p.role !== 'gk' && !p.isHero).sort((a, c) => hyp(a.x - tx, a.y - ty) - hyp(c.x - tx, c.y - ty))[0] || list[5];
      taker.x = tx; taker.y = ty; taker.vx = taker.vy = 0; taker.hold = 0.2;
      this.take(taker);
    }

    applyHalftimeTactic(id) {
      this.tacticBuff = id;
      this.halftimePause = false;
      this.half = 2;
      this.energy = Math.min(100, this.energy + 42);
      if (id === 'press') this.setFormation('4-3-3');
      else if (id === 'counter') this.setFormation('4-2-3-1');
      this.kickoff('opp', true);
      const names = { press: T('Second half: high press (4-3-3)!'), counter: T('Second half: counter-attack (4-2-3-1)!'), star: T('Second half: every ball to you!') };
      this.announce(names[id] || T('The second half has started!'));
    }

    /* ---------- Player controls ---------- */
    bestPassTarget() {
      const b = this.ball, h = this.hero, i = this.input, q = hyp(i.mx, i.my);
      const ax = q ? i.mx / q : 0, ay = q ? i.my / q : -1;
      let best = null, bs = -1e9;
      for (const m of this.myPlayers) {
        if (m === h || m.role === 'gk') continue;
        const dx = m.x - b.x, dy = m.y - b.y, L = hyp(dx, dy) || 1;
        if (L > 440 || this.isOffside(m)) continue;
        const align = dx / L * ax + dy / L * ay;
        if (q > 0.2 && align < -0.15) continue;
        const s = align * 135 - L * 0.09 + (m.makingRun ? 32 : 0) + (m.intent === 'support' || m.intent === 'pocket' ? 14 : 0);
        if (s > bs) { bs = s; best = m; }
      }
      return best;
    }

    shotPressure() {
      let v = 0; const h = this.hero;
      for (const o of this.oppPlayers) { if (o.role === 'gk' || o.stun > 0) continue; const d = hyp(o.x - h.x, o.y - h.y); if (d < 40 && o.y < h.y + 12) v += (40 - d) / 40; }
      return Math.min(1.4, v);
    }
    // Green zone: shooting widens it, pressure and sprinting narrow it, mentality softens pressure
    shotZone() {
      const s = this.st, weak = this.ball.x < -28 && !this.hasBadge('weakFoot'), v = weak ? s.weakFoot * 0.65 + s.shooting * 0.35 : s.shooting;
      const pr = this.shotPressure() * (0.42 - 0.2 * n01(s.mentality)), run = this.input.sprint && hyp(this.hero.vx, this.hero.vy) > 65 ? 0.14 : 0;
      return DP.METER.zone('shot', v, clamp(1 - pr - run, 0.4, 1) * (1.1 - 0.42 * this.lvl));
    }
    skillZone() {
      const s = this.st, h = this.hero, read = this.oppPlayers.some(o => o.wind > 0 && hyp(o.x - h.x, o.y - h.y) < 64);
      return DP.METER.zone('skill', (s.dribbling * 2 + s.agility) / 3, (read ? 1.3 : 1) * (1 - 0.14 * this.skillSpam) * (1.08 - 0.34 * this.lvl));
    }
    shootDown() {
      if (this.status !== 'play') return;
      if (this.kickoffState.active) { if (this.heroHas && this.stoppage <= 0) this.completeHeroKickoffPass(); return; }
      if (this.heroHas) this.charge = { p: 0, kind: 'shot', z: this.shotZone() };
      else this.steal();
    }
    shootUp() {
      const c = this.charge; if (!c || c.kind !== 'shot') return; this.charge = null;
      if (!this.heroHas || this.status !== 'play') return;
      const a = this.aimAt(); this.shoot(a.x, a.z, DP.METER.grade(c.p, c.z), null);
    }
    skillDown() {
      if (this.status !== 'play' || this.kickoffState.active) return;
      if (!this.heroHas) return this.steal();
      if (this.skillCd > 0 || this.charge) return;
      if (this.energy < 16) return this.say(T('Out of breath!'), this.hero.x, this.hero.y, '#ff8d7e');
      this.charge = { p: 0, kind: 'skill', z: this.skillZone() };
    }
    skillUp() {
      const c = this.charge; if (!c || c.kind !== 'skill') return; this.charge = null;
      if (this.heroHas && this.status === 'play') this.skill(DP.METER.grade(c.p, c.z));
    }
    aimAt() {
      const i = this.input, s = i.mx < -0.25 ? -1 : i.mx > 0.25 ? 1 : 0, side = s || (this.gk.x >= 0 ? -1 : 1);
      return { x: side * (F.GW - 9), z: i.my < -0.3 ? 21 : 11 };
    }
    draw(pts, g) {
      if (this.status !== 'play' || !this.heroHas || pts.length < 2) return false;
      if (this.kickoffState.active) {
        if (this.stoppage > 0) return false;
        const e = pts[pts.length - 1];
        if (e.y < F.half - 10) {
          this.say(T('Kick-off: pass back or sideways!'), this.hero.x, this.hero.y, '#ffe04a');
          return false;
        }
        this.kickoffState.active = false;
        sfx('whistle', 0.45);
      }
      const b = this.ball, e = pts[pts.length - 1];
      if (hyp(e.x - b.x, e.y - b.y) < 16) return false;
      const raw = this.resample(pts, e);
      if (e.y < 18 && Math.abs(e.x) < F.GW + 46) {
        this.shoot(e.x, Math.max(2, -e.y), g || DP.METER.grade(0.45, this.shotZone()), raw);
      } else {
        this.passTo(this.hero, e.x, e.y, raw);
      }
      return true;
    }
    resample(pts, e) {
      const b = this.ball, N = 12, dx = e.x - b.x, dy = e.y - b.y, L = hyp(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const len = [0];
      for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + hyp(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
      const tot = len[len.length - 1] || 1; let o = [], j = 0;
      for (let i = 0; i <= N; i++) {
        const d = tot * i / N; while (j < len.length - 2 && len[j + 1] < d) j++;
        const f = clamp((d - len[j]) / ((len[j + 1] - len[j]) || 1), 0, 1);
        const x = lerp(pts[j].x, pts[j + 1].x, f), y = lerp(pts[j].y, pts[j + 1].y, f), t = i / N;
        o.push(clamp((x - b.x - dx * t) * nx + (y - b.y - dy * t) * ny, -74, 74));
      }
      for (let k = 0; k < 3; k++) o = o.map((v, i) => i === 0 || i === N ? 0 : (o[i - 1] + v * 2 + o[i + 1]) / 4);
      return o;
    }
    fly(o) {
      const b = this.ball;
      Object.assign(b, { mode: 'fly', own: null, x0: b.x, y0: b.y, z0: Math.max(2, b.z), t: 0, seen: new Set(), off: null, hump: 0, from: null, rocket: false, offSet: null, gkSeen: false, sure: false, save: false }, o);
      const L = hyp(b.tx - b.x0, b.ty - b.y0); b.T = Math.max(0.11, L / b.spd); b.curve = b.off ? Math.max(...b.off.map(Math.abs)) : 0;
    }
    flyPos(t) {
      const b = this.ball, L = hyp(b.tx - b.x0, b.ty - b.y0) || 1; let x = lerp(b.x0, b.tx, t), y = lerp(b.y0, b.ty, t);
      if (b.off) { const f = clamp(t, 0, 1) * 12, i = Math.min(11, Math.floor(f)), o = lerp(b.off[i], b.off[i + 1], f - i); x += -(b.ty - b.y0) / L * o; y += (b.tx - b.x0) / L * o; }
      return { x, y, z: Math.max(0, lerp(b.z0, b.tz, t) + b.hump * Math.sin(Math.PI * clamp(t, 0, 1))) };
    }
    gauss() { return (this.rng() + this.rng() + this.rng() - 1.5) / 1.5; }

    /* ---------- Shot: a green release goes to the corner on fire, a miss drifts with skill and timing ---------- */
    shoot(tx, tz, g, off) {
      const b = this.ball, h = this.hero, s = this.st, d = hyp(tx - b.x, b.y), weak = b.x < -28 && !this.hasBadge('weakFoot');
      const skill = n01(weak ? s.weakFoot * 0.65 + s.shooting * 0.35 : s.shooting), pressure = this.shotPressure();
      if (weak && off) { const wf = 0.45 + 0.55 * n01(s.weakFoot); off = off.map(v => v * wf); }
      let x, z, sure = false;
      if (g.green) {
        // 93% up to 150 units, then it drops quickly
        sure = this.rng() < clamp(0.93 - Math.max(0, d - 150) / 260 - pressure * 0.04 - (this.gk.boss ? 0.05 : 0), 0.04, 0.93);
        x = clamp(tx + this.gauss() * 2.5, -F.GW + 8, F.GW - 8); z = clamp(tz + this.gauss() * 2.5, 4, F.GH - 7);
      } else {
        const err = (5.5 + (1 - skill) * 11 + pressure * (7 - 3 * n01(s.mentality))) * (0.55 + d / 290) * (1.4 - 0.55 * g.q);
        x = tx + this.gauss() * err; z = Math.max(1.5, tz + this.gauss() * err * 0.5 + g.late * 60);
      }
      this.meterResult(g);
      h.pose = 'kick'; h.timer = 0.3; h.face = 'up';
      const xg = clamp((1 - d / 290) * 0.55 - pressure * 0.12 + (g.green ? 0.2 : 0), 0.02, 0.9);
      this.fly({ kind: 'shot', targetGoal: 'opp', tx: x, ty: 0, tz: z, off, rocket: g.green || this.fire, sure, hump: 3 + d * 0.025, spd: (238 + 92 * skill) * (g.green ? 1.14 : 0.8 + 0.24 * g.q), from: h, touchTeam: 'my', xg });
      b.spd *= (1 - Math.min(0.14, b.curve / 280)); b.T = Math.max(0.12, d / b.spd);
      const wrongFoot = Math.abs(this.gk.vx) > 12 && Math.sign(x - this.gk.x) !== Math.sign(this.gk.vx) ? 0.07 : 0;
      this.gk.react = Math.max(0.06, 0.18 - this.lvl * 0.05 + b.curve * 0.002 + wrongFoot + (d < 120 ? 0.04 : 0) - (this.gk.boss ? 0.03 : 0));
      this.gk.guess = this.gauss() * 4.5 * (1.1 - this.lvl);
      this.recordShot('my', xg);
      if (d < 320 && Math.abs(x) < F.GW + 3 && z < F.GH + 2) {
        this.stats.myOnTarget++; this.rate(0.12);
        if (DP.Missions) DP.Missions.progress(this, 'shot_target', 1);
        this.announce(g.green ? T('Perfect strike, the ball is on fire!') : pressure > 0.7 ? T('A hard shot under pressure!') : T('Dangerous shot on goal!'));
      }
      sfx('kick', g.green ? 1 : 0.8);
      this.ev('kick', g.q);
    }

    pass(through) {
      if (this.status !== 'play') return;
      if (this.kickoffState.active) {
        if (this.heroHas && this.stoppage <= 0) this.completeHeroKickoffPass();
        return;
      }
      const b = this.ball, h = this.hero;
      if (this.heroHas) {
        const best = this.bestPassTarget();
        if (!best) return this.say(T('No passing lane'), h.x, h.y);
        const lead = through ? 72 : 16;
        const tm = hyp(best.x - b.x, best.y - b.y) / 245;
        this.passTo(h, best.x + best.vx * tm, best.y + best.vy * tm - lead, null, best);
        if (through) this.announce(T('Through ball behind the defence!'));
      } else if (b.mode === 'held' && b.own && b.own.team === 'my') {
        this.call = { type: through ? 'through' : 'feet', timer: 1.6 };
        const nearOpp = this.oppPlayers.some(o => hyp(o.x - h.x, o.y - h.y) < 28);
        if (nearOpp) {
          this.trust = Math.max(0.2, this.trust - 0.05);
          this.say(T('You are marked!'), h.x, h.y, '#ffe04a');
        } else {
          this.trust = Math.min(1, this.trust + 0.03);
          this.say(through ? T('Through ball!') : T('Pass to me!'), h.x, h.y, '#7fe3ff');
        }
        this.ev('pass');
      }
    }

    passTo(from, x, y, off, mate) {
      const b = this.ball, isHero = from === this.hero;
      const v = isHero ? Math.min(1, n01(this.st.vision)) : from.team === 'my' ? 0.74 + 0.16 * this.clubLvl : 0.70 + 0.2 * this.lvl;
      const L = hyp(x - b.x, y - b.y);
      if (!mate) {
        const mates = from.team === 'my' ? this.myPlayers : this.oppPlayers;
        const tm = L / 240;
        for (const m of mates) {
          if (m === from) continue;
          if (hyp(m.x + m.vx * tm - x, m.y + m.vy * tm - y) < 40 + v * 26) { mate = m; break; }
        }
      }
      const err = (1 - v) * 13 * (0.34 + L / 380);
      const tx = clamp(x + this.gauss() * err, -F.W + 12, F.W - 12);
      const ty = clamp(y + this.gauss() * err, 14, F.full - 14);
      from.pose = 'kick'; from.timer = 0.24;
      const offSet = this.offsideSet(from); // everyone who is offside at the moment of the pass
      this.fly({
        kind: 'pass', tx, ty, tz: L > 225 ? 22 : 1, hump: L > 225 ? 30 : 2, off,
        spd: L > 225 ? 250 : (isHero && this.hasBadge('vision') ? 265 : 242),
        from, to: mate, touchTeam: from.team, offSet
      });
      if (from.team === 'my') this.stats.myPasses++; else this.stats.oppPasses++;
      if (isHero && DP.Missions) DP.Missions.onHeroPassSent(this, mate, tx - from.x, ty - from.y);
      sfx('pass', isHero ? 0.68 : 0.42);
      if (isHero) this.ev('pass');
    }

    steal() {
      const h = this.hero, c = this.ball.own, s = this.st;
      if (!c || c.team !== 'opp' || this.restartImmunity > 0 || hyp(c.x - h.x, c.y - h.y) >= 34 || this.skillCd > 0) return;
      this.skillCd = 0.7;
      if (this.rng() < 0.42 + n01(s.physical) * 0.38 - this.lvl * 0.16 - (c.boss ? 0.12 : 0)) {
        c.stun = this.hasBadge('physical') ? 1.45 : 1.05;
        this.take(h); this.stats.heroTackles++; this.pushMomentum(0.14); this.add(PTS.steal, T('Ball won')); this.rate(0.32, T('Tackle'));
        if (DP.Missions) DP.Missions.progress(this, 'gegenpress', 1);
        this.announce(T('Great tackle, clean on the ball!')); sfx('tackle', 0.78); this.ev('tackle');
      } else { this.skillCd = 1.15; h.vx *= 0.25; h.vy *= 0.25; this.say(T('Missed!'), h.x, h.y, '#ff8d7e'); this.ev('miss'); } // a missed tackle costs a step
    }
    /* ---------- Dribble: green always beats the man, bad timing can lose the ball ---------- */
    skill(g) {
      const h = this.hero, s = this.st, i = this.input;
      this.energy -= g.green ? 14 : 20; this.skillCd = g.green ? 0.8 : 1.4; this.inv = g.green ? 0.45 : 0.2; h.dash = g.green ? 0.24 : 0.15;
      sfx('skill', 0.7); this.ev('skill');
      let side = i.mx ? Math.sign(i.mx) : 0, near = null, nd = g.green ? 66 : 54;
      for (const o of this.oppPlayers) { if (o.role === 'gk' && !g.green) continue; const d = hyp(o.x - h.x, o.y - h.y); if (o.stun <= 0 && d < nd) { nd = d; near = o; } }
      if (!side) side = near ? (near.x >= h.x ? -1 : 1) : (h.x > 0 ? -1 : 1);
      h.dx = side * 0.9; h.dy = i.my > 0.3 ? 0.35 : -0.55;
      this.skillSpam = Math.min(3, this.skillSpam + (near ? 0.5 : 1));
      if (!near) return; // A dribble with nobody near does not count for the green streak
      this.meterResult(g);
      if (g.green) return this.beat(near);
      const prob = clamp((0.24 + n01(s.dribbling) * 0.4 + n01(s.agility) * 0.08 - this.lvl * 0.18 - (near.boss ? 0.1 : 0)) * (0.45 + 0.75 * g.q), 0.05, 0.7);
      if (this.rng() < prob) return this.beat(near);
      if (nd < 30 && this.rng() < 0.42 * (1 - g.q) + 0.06 - 0.14 * n01(s.physical)) { this.onHeroLostBall(T('Dribble failed'), -0.15); this.take(near); sfx('tackle', 0.6); }
      else this.say(T('You missed the green'), h.x, h.y, '#ffe04a');
    }

    beat(o) {
      const ankle = this.hasBadge('dribbling');
      o.stun = ankle ? 1.35 : 1.05; // defenders recover quickly
      o.wind = o.lunge = 0; o.pose = 'stun';
      this.stats.heroDribbles++;
      this.pushMomentum(0.09);
      this.add(PTS.beat, ankle ? T('Ankle breaker!') : T('Man beaten'), o.x, o.y);
      this.rate(0.22);
      if (DP.Missions) DP.Missions.progress(this, 'beat_def', 1);
      this.announce(T('Slick move! The defender is out of the game!'));
      this.dust(o.x, o.y, ankle ? 10 : 6, this.fire ? '#ff6a2b' : null);
    }

    take(p, fromPlayer) {
      const b = this.ball;
      b.mode = 'held'; b.own = p; b.vx = b.vy = b.vz = 0; b.z = 0; b.kind = null; b.touchTeam = p.team; b.offSet = null;
      p.hold = 0;
      if (p === this.hero) {
        this.call = null;
        if (DP.Missions) DP.Missions.onHeroReceivedBall(this, fromPlayer);
      }
      this.holdBall();
    }
    holdBall() {
      const b = this.ball, p = b.own; if (!p) return;
      const L = hyp(p.vx, p.vy), dx = L > 8 ? p.vx / L : 0, dy = L > 8 ? p.vy / L : (p.face === 'down' ? 1 : -1);
      let reach = 8;
      if (p === this.hero && this.input.sprint && !this.hasBadge('dribbling')) reach += (1 - n01(this.st.dribbling)) * 6.5;
      b.x = p.x + dx * reach + (dy < -0.5 ? 3 : 0);
      b.y = p.y + dy * (reach - 2) + 1;
      b.z = L > 20 ? Math.abs(Math.sin(p.ph * 0.5)) * 1.6 : 0;
      b.spin += L * 0.002;
    }
    loose(vx, vy, vz) { const b = this.ball; b.mode = 'loose'; b.own = null; b.vx = vx; b.vy = vy; b.vz = vz || 0; b.kind = null; b.age = 0; }

    updateOffsideLine() {
      const b = this.ball;
      const defs = this.oppPlayers.map(o => o.y).sort((a, c) => a - c);
      const secondLast = defs[1] ?? 180;
      this.offsideY = Math.min(F.half, secondLast, b.y);
      const mine = this.myPlayers.map(o => o.y).sort((a, c) => c - a);
      this.offsideMy = Math.max(F.half, mine[1] ?? F.full - 180, b.y); // the line opponents must not cross
    }
    // One rule for both teams: beyond the second-last defender, the ball and the halfway line means offside
    isOffside(p, tol = 5) {
      return p.role !== 'gk' && (p.team === 'my' ? p.y < this.offsideY - tol && p.y < F.half : p.y > this.offsideMy + tol && p.y > F.half);
    }
    offsideSet(from) {
      if (this.setPiece > 0) return null; // no offside from corners, throw-ins and goal kicks
      this.updateOffsideLine();
      const s = (from.team === 'my' ? this.myPlayers : this.oppPlayers).filter(p => p !== from && this.isOffside(p));
      return s.length ? new Set(s) : null;
    }
    callOffside(p) {
      const my = p.team === 'my', foes = my ? this.oppPlayers : this.myPlayers;
      if (p === this.hero) { this.add(PTS.lost, T('Offside!')); this.rate(-0.3, T('OFFSIDE!')); this.announce(T('The flag is up! Watch the offside line.')); }
      else { this.say(T('OFFSIDE'), p.x, p.y, my ? '#ff5b45' : '#7fe3ff'); this.announce(my ? T('Your teammate was offside, their ball.') : T('They were offside, our ball!')); }
      this.stats[my ? 'myOffsides' : 'oppOffsides']++;
      sfx('whistle', 0.65);
      const taker = foes.filter(o => o.role !== 'gk' && !o.isHero).sort((a, c) => hyp(a.x - p.x, a.y - p.y) - hyp(c.x - p.x, c.y - p.y))[0];
      taker.x = p.x; taker.y = p.y; taker.vx = taker.vy = 0; taker.stun = taker.wind = taker.lunge = 0; taker.hold = 0.1;
      this.ball.offSet = null; this.stoppage = 0.5; this.restartImmunity = 1;
      this.take(taker);
    }

    updateOppStyle(dt) {
      this.styleTimer -= dt;
      if (this.styleTimer > 0) return;
      this.styleTimer = 22 + this.rng() * 14;
      let next = 'balanced';
      if (this.minute > 52 && this.ga < this.gf) next = 'high_press';
      else if (this.minute > 58 && this.ga > this.gf) next = 'low_block';
      else next = ['balanced', 'high_press', 'low_block'][Math.floor(this.rng() * 3)];
      if (next !== this.oppStyle) {
        this.oppStyle = next;
        const msg = next === 'high_press' ? T('They press high and play the offside trap!') :
                    next === 'low_block'  ? T('They sit deep. Time for triangles and switches of play.') :
                                            T('They are back to a balanced shape.');
        this.announce(msg);
      }
    }

    /* ---------- Time step ---------- */
    update(dt) {
      this.t += dt;
      if (this.banner) { this.banner.timer -= dt; if (this.banner.timer <= 0) this.banner = null; }

      // Combo decay and dribble cooldown
      if (this.skillSpam > 0) this.skillSpam = Math.max(0, this.skillSpam - dt * 0.22);
      if (this.combo > 1) {
        this.comboDecayT += dt;
        if (this.comboDecayT > 12) { this.combo = Math.max(1, +(this.combo - dt * 0.15).toFixed(2)); }
      }

      for (const f of this.fx) { f.y -= 16 * dt; f.life -= dt; } this.fx = this.fx.filter(f => f.life > 0);
      for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= 130 * dt; p.life -= dt; } this.parts = this.parts.filter(p => p.life > 0);
      this.shake = Math.max(0, this.shake - dt * 14); this.net = Math.max(0, this.net - dt);
      this.momentum *= Math.exp(-0.08 * dt);

      if (this.status === 'end') { this.endT += dt; this.after(dt); return; }
      if (this.halftimePause) return;
      if (this.goalT > 0) { // Goal celebration: the ball stays in the net, then kick-off
        this.goalT -= dt; const b = this.ball; b.z = Math.max(0, b.z - 46 * dt);
        for (const p of this.allPlayers) { p.vx = p.vy = 0; p.ph += dt * 9; p.pose = p.team === this.goalBy ? 'cele' : 'sad'; p.face = 'down'; }
        if (this.goalT <= 0) this.kickoff(this.goalBy === 'my' ? 'opp' : 'my', false);
        return;
      }

      if (this.call) { this.call.timer -= dt; if (this.call.timer <= 0) this.call = null; }
      if (this.stoppage > 0) this.stoppage -= dt;
      if (this.restartImmunity > 0) this.restartImmunity -= dt;
      if (this.contactCd > 0) this.contactCd -= dt;

      // If the player waits 3.6 s at kick-off, pass automatically
      if (this.kickoffState.active && this.stoppage <= 0 && this.kickoffState.team === 'my' && this.heroHas) {
        this.kickoffState.autoTimer -= dt;
        if (this.kickoffState.warnCd > 0) this.kickoffState.warnCd -= dt;
        if (this.kickoffState.autoTimer <= 0) {
          this.completeHeroKickoffPass();
        }
      }

      if (this.stoppage <= 0 && !this.kickoffState.active) {
        this.minute += dt * 0.43;
        if (this.ball.touchTeam === 'my') this.stats.myPoss += dt; else this.stats.oppPoss += dt;
      }

      if (this.minute >= 45 && !this.halftimeDone) {
        this.minute = 45; this.halftimeDone = true; this.halftimePause = true; this.charge = null;
        sfx('whistle', 0.85);
        this.ev('whistle'); return;
      }
      // Last 30 seconds and at most one goal between the teams: Clutch Time
      const cl = this.half === 2 && this.minute >= 90 - 30 * 0.43 && Math.abs(this.gf - this.ga) <= 1;
      if (cl !== !!this.clutchOn) { this.clutchOn = cl; this.ev('clutch', cl ? 1 : 0); if (cl) { this.showBanner(T('CLUTCH TIME'), T('Last 30 seconds, all to play for'), '#ff5b45'); this.announce(T('Clutch Time! The tempo is up and they press every ball!')); } }
      if (this.minute >= 60 && !this.subbedOut && this.rating < 4.0) {
        this.subbedOut = true;
        this.finishMatch11(T('The coach took you off because of a very low rating.'));
        return;
      }
      if (this.minute >= 90 && this.ball.mode !== 'fly') {
        this.minute = 90; this.finishMatch11(''); return;
      }

      this.tickMeter(dt);

      this.heroMove(dt);
      this.setPiece = Math.max(0, this.setPiece - dt);
      this.updateOffsideLine();
      this.updateOppStyle(dt);
      if (DP.Missions) DP.Missions.update(this, dt);
      if (this.status === 'end') return;
      if (DP.AI) DP.AI.updateAll(this, dt);
      this.holdIf();
      this.ballMove(dt);
    }

    finishMatch11(why) {
      if (this.status === 'end') return;
      this.status = 'end'; this.endT = 0; this.charge = null;
      sfx('whistle', 0.9);
      const contractsDone = (this.contracts || []).filter(c => c.done).length;
      this.tasksOk = contractsDone >= 2; this.contractsDone = contractsDone; this.clutchOn = false; this.ev('clutch', 0);
      if (this.rating >= 8.4 && !this.subbedOut) { this.pts += 220; this.log.push([T('Man of the match!'), 220]); }
      if (this.maxStreak >= 3) { this.pts += 150; this.log.push([T('Task streak (x{n})', { n: this.maxStreak }), 150]); }
      this.ok = !this.subbedOut && this.gf > this.ga;
      this.msg = this.subbedOut ? T('Substituted') : `${this.gf} - ${this.ga}`;
      this.why = why || '';
      this.stars = this.subbedOut ? 0 : (this.rating >= 8.4 || contractsDone === 3 ? 3 : this.rating >= 7.2 ? 2 : 1);
      this.ev(this.ok ? 'win' : 'fail');
    }

    after(dt) {
      for (const p of this.allPlayers) {
        p.vx = p.vy = 0; p.ph += dt * 7;
        p.pose = p.team === 'my' ? (this.ok ? 'cele' : 'idle') : (this.ga > this.gf ? 'cele' : 'idle');
      }
      if (this.ball.mode === 'loose') this.rollBall(dt, false);
    }

    step2(p, wx, wy, spd, acc, dt) {
      const L = hyp(wx, wy), k = 1 - Math.exp(-acc * dt);
      p.vx = lerp(p.vx, L ? wx / L * spd : 0, k); p.vy = lerp(p.vy, L ? wy / L * spd : 0, k);
      p.x = clamp(p.x + p.vx * dt, -F.W - 4, F.W + 4); p.y = clamp(p.y + p.vy * dt, 6, F.full - 6);
      const v = hyp(p.vx, p.vy); p.ph += v * dt * 0.16;
      if (p.timer > 0) { p.timer -= dt; return; }
      p.pose = v > 12 ? 'run' : 'idle';
      if (v > 12) {
        if (Math.abs(p.vx) > Math.abs(p.vy) * 1.15) { p.face = 'side'; p.flip = p.vx < 0 ? -1 : 1; }
        else p.face = p.vy < 0 ? 'up' : 'down';
      }
    }

    heroMove(dt) {
      const h = this.hero, i = this.input, s = this.st;
      this.skillCd -= dt; this.inv -= dt;

      // Nobody crosses the halfway line before the first pass
      if (this.kickoffState.active) {
        if (this.stoppage > 0 || (this.kickoffState.team === 'my' && this.heroHas)) {
          this.step2(h, 0, 0, 0, 12, dt);
          h.face = 'up';
          if (this.stoppage <= 0 && this.heroHas && (i.my < -0.25 || i.sprint) && this.kickoffState.warnCd <= 0) {
            this.kickoffState.warnCd = 1.2;
            this.say(T('Pass (J) to kick off'), h.x, h.y - 12, '#ffe04a');
          }
          return this.holdIf();
        }
      }

      if (this.stoppage > 0.25) { this.step2(h, 0, 0, 0, 10, dt); return this.holdIf(); }

      const mv = hyp(i.mx, i.my) > 0.1, run = i.sprint && mv && this.energy > 1;
      const baseDrain = this.heroHas ? (36 - 10 * n01(s.pace)) : (24 - 8 * n01(s.pace));
      const drain = baseDrain * (this.hasBadge('pace') ? 0.72 : 1) * (this.fire ? 0.65 : 1);
      this.energy = clamp(this.energy + (run ? -drain : 14 + 6 * n01(s.pace)) * dt, 0, 100);

      if (h.dash > 0) { h.dash -= dt; this.step2(h, h.dx, h.dy, 162, 48, dt); h.pose = 'run'; return this.holdIf(); }

      // Running with the ball is slower than running without it
      let spd = (74 + 24 * n01(s.pace)) * (this.fire ? 1.06 : 1);
      if (run) spd *= this.hasBadge('pace') ? 1.28 : 1.24;
      if (this.heroHas) spd *= this.hasBadge('dribbling') ? 0.87 : (0.80 + 0.06 * n01(s.dribbling));
      if (this.charge) spd *= this.charge.kind === 'skill' ? 0.8 : 0.45;

      // Turning is heavier at a full sprint with the ball
      const baseAcc = this.hasBadge('agility') ? 12.5 : (6.2 + 6.0 * n01(s.agility));
      const acc = (run && this.heroHas) ? baseAcc * 0.74 : baseAcc;
      this.step2(h, i.mx, i.my, spd, acc, dt);
      this.holdIf();
    }
    holdIf() { if (this.ball.mode === 'held') this.holdBall(); }

    /* ---------- Ball physics, blocks, posts and goals ---------- */
    ballMove(dt) {
      const b = this.ball;
      b.trail.push([b.x, b.y, b.z]);
      if (b.trail.length > 13 || b.mode === 'held') b.trail.shift();
      if (b.mode === 'loose') return this.rollBall(dt, true);
      if (b.mode !== 'fly') return;

      b.t += dt; b.spin += dt * 14;
      const p = this.flyPos(b.t / b.T); b.x = p.x; b.y = p.y; b.z = p.z;

      if (b.t > 0.05) {
        const foes = b.touchTeam === 'my' ? this.oppPlayers : this.myPlayers;
        for (const o of foes) {
          if (b.sure || o.role === 'gk' || b.seen.has(o) || o.stun > 0 || b.z > 19) continue;
          if (hyp(o.x - b.x, o.y - b.y) < 11.5) {
            b.seen.add(o);
            if (b.kind === 'shot') {
              if (this.rng() < 0.54 + 0.2 * this.lvl) {
                if (b.from === this.hero) { this.add(PTS.blocked, T('Blocked by the defence!')); this.announce(T('The shot came off a defender!')); }
                b.touchTeam = o.team;
                this.loose((this.rng() - 0.5) * 140, (o.team === 'opp' ? 1 : -1) * (85 + this.rng() * 50), 30);
                sfx('tackle', 0.65); this.ev('tackle');
                return;
              }
            } else if (b.kind === 'pass') {
              if (this.rng() < (o.isHero ? 0.85 : 0.48 + 0.24 * this.lvl)) {
                if (o.isHero) {
                  this.stats.heroTackles++;
                  this.pushMomentum(0.14);
                  this.add(PTS.steal, T('Interception!'));
                  this.rate(0.32, T('Interception'));
                  if (DP.Missions) DP.Missions.progress(this, 'gegenpress', 1);
                  this.announce(T('Superb interception! We can break!'));
                } else if (b.from === this.hero) {
                  this.onHeroLostBall(T('Pass cut out'), -0.15);
                }
                sfx('touch', 0.55);
                this.take(o);
                return;
              }
            }
          }
        }
      }

      if (b.kind === 'shot') return this.shotCheck11();
      if (b.t >= b.T) this.arrive11();
    }

    shotCheck11() {
      const b = this.ball;
      const toOpp = b.targetGoal === 'opp';
      const g = toOpp ? this.gk : this.myGk;
      const pastLine = toOpp ? b.y <= g.y + 4 : b.y >= g.y - 4;

      if (!b.gkSeen && pastLine) {
        b.gkSeen = true;
        const dx = Math.abs(b.x - g.x);
        const baseReach = toOpp ? ((g.pose === 'dive' ? 12 + 1.8 * this.lvl : 9.2) + (g.boss ? 2.0 : 0)) : (g.pose === 'dive' ? 13.5 : 10.5);
        const reach = baseReach;
        if (!b.sure && (b.save || dx < reach) && b.z < 28) {
          const mine = b.from === this.hero;
          const parryChance = b.rocket ? 0.58 : 0.40;
          sfx('save', 0.8);
          if (this.rng() < parryChance) {
            b.touchTeam = g.team;
            this.loose((b.x < g.x ? -1 : 1) * 68, toOpp ? 84 : -84, 32);
            b.y = toOpp ? g.y + 8 : g.y - 8;
            if (mine) { this.add(PTS.target, T('Tipped away!')); this.announce(T('The keeper gets fingertips to it! Rebound!')); }
            this.ev('save');
          } else {
            this.take(g);
            if (mine) { this.add(PTS.saved, g.boss ? T('{n} saved it!', { n: T(g.boss) }) : T('Save')); this.announce(T('The keeper holds the shot.')); }
            this.ev('save');
          }
          return;
        }
      }

      if (b.t < b.T) return;
      b.gkSeen = false;
      const ax = Math.abs(b.tx);

      const hitPost = (Math.abs(ax - F.GW) < 3.6 && b.tz <= F.GH + 2) || (ax < F.GW && Math.abs(b.tz - F.GH) < 3.2);
      if (hitPost) {
        this.shake = 5.5;
        sfx('post', 0.95);
        this.dust(b.tx, toOpp ? 2 : F.full - 2, 10, '#ffffff');
        this.say(T('POST!'), b.tx, toOpp ? 18 : F.full - 18, '#ffe04a');
        this.announce(T('OFF THE POST! The stadium holds its breath!'));
        this.loose((b.tx < 0 ? 1 : -1) * (65 + this.rng() * 45), toOpp ? (95 + this.rng() * 35) : -(95 + this.rng() * 35), 36);
        b.y = toOpp ? 6 : F.full - 6;
        this.ev('save');
        return;
      }

      if (ax < F.GW - 1 && b.tz < F.GH - 1) {
        this.net = 1.2; this.shake = 5.5;
        sfx('goal', toOpp ? 0.95 : 0.55);
        this.ev('win');
        this.dust(b.tx, toOpp ? 0 : F.full, 18, toOpp ? '#ffe04a' : '#ff5b45');
        if (toOpp) {
          this.gf++;
          this.pushMomentum(0.38);
          const sc = { s: `${this.gf} - ${this.ga}`, m: Math.floor(this.minute) };
          if (b.from === this.hero) {
            this.g++;
            this.add(PTS.goal, T('GOAL!'), 0, 120);
            this.rate(1.1, T('GOAL!'));
            this.showBanner(T('GOOOOAL! ({s})', sc), T('{m}\' What a finish!', sc), '#8dff6a');
            this.announce(T('GOOOOAL! You hit the net in minute {m}!', sc));
          } else if (b.from && b.from.lastPassFrom === this.hero) {
            this.a++;
            this.add(PTS.assist, T('ASSIST!'), 0, 120);
            this.rate(0.9, T('ASSIST!'));
            this.showBanner(T('GOAL & ASSIST! ({s})', sc), T('{m}\' The goal came from your pass!', sc), '#7fe3ff');
            this.announce(T('GOOOAL! Your teammate buries your lovely pass!'));
          } else {
            this.showBanner(T('TEAM GOAL! ({s})', sc), T('{m}\' Great team play!', sc), '#8dff6a');
            this.announce(T('GOOOAL! We make it {s}!', sc));
          }
          this.celebrate('my');
        } else {
          this.ga++;
          this.stats.oppOnTarget++;
          this.pushMomentum(-0.38);
          const sc = { s: `${this.gf} - ${this.ga}`, m: Math.floor(this.minute) };
          this.showBanner(T('THEY SCORE ({s})', sc), T('{m}\' Let\'s answer right away!', sc), '#ff5b45');
          this.announce(T('They score in minute {m}. Our kick-off.', sc));
          this.celebrate('opp');
        }
        return;
      }

      if (b.from === this.hero) { this.add(PTS.out, T('Out')); this.rate(-0.12); this.announce(T('Just wide!')); }
      this.goalKick(toOpp ? 'opp' : 'my');
    }

    celebrate(team) {
      const b = this.ball; this.goalT = 1.7; this.goalBy = team; this.charge = null;
      b.mode = 'net'; b.own = null; b.vx = b.vy = b.vz = 0; b.x = b.tx; b.y = team === 'my' ? -3 : F.full - 2; b.z = b.tz; b.trail = [];
      this.allPlayers.forEach(p => { p.stun = p.wind = p.lunge = p.timer = 0; });
    }

    arrive11() {
      const b = this.ball, r = b.to;
      let best = null, bd = 32;
      for (const p of this.allPlayers) {
        if (p === b.from) continue;
        const d = hyp(p.x - b.x, p.y - b.y) - (p === r ? 12 : 0);
        if (d < bd) { bd = d; best = p; }
      }
      if (best) {
        if (b.offSet && b.offSet.has(best)) { this.callOffside(best); return; }
        if (b.from && b.from.team === best.team) {
          if (best.team === 'my') { this.stats.myPassesOk++; this.pushMomentum(0.03); }
          else { this.stats.oppPassesOk++; this.pushMomentum(-0.03); }
        }
        if (b.from === this.hero && best.team === 'my') {
          best.lastPassFrom = this.hero;
          this.add(PTS.pass, T('Good pass'), best.x, best.y);
          this.rate(0.1);
          if (DP.Missions) DP.Missions.onHeroPassCompleted(this, best);
        }
        sfx('touch', 0.35);
        this.take(best, b.from);
        this.ev('touch');
      } else {
        this.loose((b.tx - b.x0) / b.T * 0.35, (b.ty - b.y0) / b.T * 0.35, 14);
      }
    }

    rollBall(dt, live) {
      const b = this.ball;
      b.age = (b.age || 0) + dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 150 * dt; b.z += b.vz * dt;
      if (b.z < 0) { b.z = 0; b.vz = b.vz < -30 ? -b.vz * 0.45 : 0; }
      const f = Math.exp(-1.35 * dt); b.vx *= f; b.vy *= f; b.spin += hyp(b.vx, b.vy) * dt * 0.1;
      if (!live) return;

      if (b.y < 0) { if (b.touchTeam === 'my') this.goalKick('opp'); else this.cornerKick('my', b.x < 0 ? -1 : 1); return; }
      if (b.y > F.full) { if (b.touchTeam === 'opp') this.goalKick('my'); else this.cornerKick('opp', b.x < 0 ? -1 : 1); return; }
      if (Math.abs(b.x) > F.W) { this.throwIn(b.touchTeam === 'my' ? 'opp' : 'my', b.x, b.y); return; }

      if (b.z > 14 || b.age < 0.14) return;
      for (const p of this.allPlayers) {
        if (p.stun <= 0 && hyp(p.x - b.x, p.y - b.y) < 14) { if (b.offSet && b.offSet.has(p)) this.callOffside(p); else this.take(p); return; }
      }
    }
  }
  DP.METER.mixin(Match11.prototype);
  DP.Match11 = Match11;
})(typeof window !== 'undefined' ? window : globalThis);
