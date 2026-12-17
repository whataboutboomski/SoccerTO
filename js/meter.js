/* TIMING BAR: the green zone for shots and dribbles. Its width depends directly on the number from the wheel. */
(function (root) {
  const DP = root.DP = root.DP || {};
  const T = (s, p) => DP.T(s, p);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  const M = DP.METER = {
    shot:  { rate: 1.25, center: 0.74, min: 0.028, max: 0.125 },
    skill: { rate: 1.9, center: 0.64, min: 0.050, max: 0.190 },
    fireNeed: 3, fireTime: 15, fireBoost: 15
  };

  // pin-thin at 55, wide at 97 and above
  M.zone = (kind, stat, shrink) => {
    const c = M[kind], n = clamp((stat - 55) / 42, 0, 1.25), w = (c.min + (c.max - c.min) * Math.pow(n, 1.15)) * (shrink || 1);
    return { a: c.center - w / 2, b: c.center + w / 2 };
  };
  // q: closeness to the green (1 = centre), late: how late the release was
  M.grade = (p, z) => {
    const green = p >= z.a && p <= z.b, mid = (z.a + z.b) / 2;
    const off = green ? 0 : p < z.a ? z.a - p : p - z.b;
    return { green, q: green ? 1 : clamp(1 - off / 0.42, 0, 0.95), late: p > z.b ? p - z.b : 0, early: p < z.a ? z.a - p : 0, p, mid };
  };

  // Shared by both match classes: green streak and ON FIRE
  M.mixin = proto => {
    Object.defineProperty(proto, 'st', { get() { return this.fire ? this.hotStats : this.base; } });
    Object.assign(proto, {
      initMeter(stats) {
        this.base = stats; this.hotStats = {};
        DP.KEYS.forEach(k => { this.hotStats[k] = (stats[k] || 70) + M.fireBoost; });
        this.greens = 0; this.greenTotal = 0; this.fire = false; this.fireTimer = 0; this.zoom = 0; this.flash = 0;
      },
      tickMeter(dt) {
        if (this.charge) {
          this.charge.p = Math.min(1, this.charge.p + dt * M[this.charge.kind].rate);
          if (this.charge.p >= 1) this.charge.kind === 'skill' ? this.skillUp() : this.shootUp();
        }
        this.zoom = Math.max(0, this.zoom - dt * 1.3); this.flash = Math.max(0, this.flash - dt * 2);
        if (!this.fire) return;
        this.fireTimer -= dt;
        if (this.rng() < dt * 34) this.parts.push({ x: this.hero.x + (this.rng() - 0.5) * 14, y: this.hero.y + (this.rng() - 0.5) * 6, z: 1, vx: (this.rng() - 0.5) * 16, vy: -5, vz: 30 + this.rng() * 34, life: 0.45, col: this.rng() < 0.5 ? '#ff6a2b' : '#ffe04a', s: 2 });
        if (this.fireTimer <= 0) { this.fire = false; this.say(T('Flame out'), this.hero.x, this.hero.y - 14, '#ffe04a'); this.ev('fire', 0); }
      },
      // Called after every release
      meterResult(g) {
        if (!g.green) { if (this.greens) this.ev('green', 0); this.greens = 0; return; }
        this.greens++; this.greenTotal++; this.zoom = 1; this.flash = 1;
        this.say(T('GREEN!'), this.hero.x, this.hero.y - 10, '#8dff6a');
        this.dust(this.hero.x, this.hero.y, 10, '#8dff6a');
        this.ev('green', this.greens);
        if (this.greens >= M.fireNeed && !this.fire) {
          this.greens = 0; this.fire = true; this.fireTimer = M.fireTime; this.shake = 4;
          this.dust(this.hero.x, this.hero.y, 22, '#ff6a2b');
          this.say(T('ON FIRE!'), this.hero.x, this.hero.y - 28, '#ff9d3b');
          if (this.showBanner) this.showBanner(T('ON FIRE'), T('All stats +15 for 15 seconds'), '#ff9d3b');
          this.ev('fire', 1);
        }
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
