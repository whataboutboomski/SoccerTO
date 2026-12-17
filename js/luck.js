/* LUCK ENGINE: weights of the wheel. All settings are in LUCK, change the odds there. */
(function (root) {
  const DP = root.DP = root.DP || {};

  const LUCK = DP.LUCK = {
    // Base weight of each card tier
    base: { bronze: 8, silver: 20, gold: 34, red: 34, purple: 24 },
    // The wheel tightens when a build is going well
    hot: { minFilled: 3, ovr: 88, mul: { bronze: 1.5, silver: 1.35, gold: 0.8, red: 0.55, purple: 0.45 }, lowBonus: 1.45 },
    // Last part: the card that reaches the target is rare. crash = share of low results, the rest are near misses
    squeeze: { chance: 0.97, crash: 0.25 },
    // Repeated misses slowly improve the odds
    pity: { after: 5, step: 0.08, max: 0.8 }
  };

  const sum = a => a.reduce((x, y) => x + y, 0);

  class Builder {
    constructor(pity, rng) {
      this.pity = pity || 0;
      this.rng = rng || Math.random;
      this.slots = {};
      this.used = new Set();
      this.card = null;
      this.strip = [];
      this.win = 28;
      this.power = { reroll: 1, boost: 1, steal: 1 };
      this.stealing = false;
    }
    get filled() { return Object.keys(this.slots).length; }
    get empty() { return DP.KEYS.filter(k => !this.slots[k]); }
    get done() { return this.filled === 9; }
    get ovr() {
      const v = Object.values(this.slots).map(s => s.v);
      return v.length ? Math.round(sum(v) / v.length) : null;
    }
    // Average the empty parts still need for the target
    get need() {
      const left = 9 - this.filled;
      if (!left) return null;
      return Math.ceil((DP.TARGET * 9 - 4 - sum(Object.values(this.slots).map(s => s.v))) / left);
    }
    // Can the target still be reached with the best cards left
    get canReach() {
      if (this.done) return this.ovr >= DP.TARGET;
      const pool = this.card ? [...this.pool(), this.card] : this.pool(), best = sum(this.empty.map(k => Math.max(...pool.map(p => p.stats[k]))));
      return sum(Object.values(this.slots).map(s => s.v)) + best + (this.power.boost ? 11 : 0) >= DP.TARGET * 9 - 4;
    }
    pool() { return DP.PLAYERS.filter(p => !this.used.has(p.id)); }

    weighted(list, weightOf) {
      const w = list.map(weightOf);
      let r = this.rng() * sum(w);
      for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; }
      return list[list.length - 1];
    }

    pick() {
      const pool = this.pool(), empty = this.empty, L = LUCK;

      if (empty.length === 1) {
        const k = empty[0], need = this.need;
        const mercy = Math.min(L.pity.max, Math.max(0, this.pity - L.pity.after) * L.pity.step);
        if (this.rng() < L.squeeze.chance * (1 - mercy)) {
          // Count an unused boost as well
          const under = pool.filter(p => p.stats[k] < need - (this.power.boost ? 8 : 0)).sort((a, b) => a.stats[k] - b.stats[k]);
          if (under.length) {
            const third = Math.max(1, Math.ceil(under.length / 3));
            const part = this.rng() < L.squeeze.crash ? under.slice(0, third) : under.slice(-third);
            return part[Math.floor(this.rng() * part.length)];
          }
        }
      }

      const hot = this.filled >= L.hot.minFilled && this.ovr >= L.hot.ovr;
      return this.weighted(pool, p => {
        let w = L.base[p.tier];
        if (hot) {
          w *= L.hot.mul[p.tier];
          if (sum(empty.map(k => p.stats[k])) / empty.length < 76) w *= L.hot.lowBonus;
        }
        return w;
      });
    }

    spin() {
      if (this.card || this.done) return null;
      const winner = this.pick(), pool = this.pool();
      this.win = 28;
      this.strip = [];
      let last = 0;
      for (let i = 0; i < 35; i++) {
        let p = winner;
        if (i !== 28) {
          const c = pool.filter(x => x.id !== last && x.id !== winner.id);
          p = c[Math.floor(this.rng() * c.length)];
        }
        last = p.id;
        this.strip.push({ ...p, stats: { ...p.stats }, up: {} });
      }
      return this.strip;
    }
    land() { this.card = this.strip[this.win]; this.used.add(this.card.id); return this.card; }

    reroll() {
      if (!this.card || !this.power.reroll) return false;
      this.power.reroll--; this.card = null; this.stealing = false;
      return true;
    }
    boost() {
      const c = this.card;
      if (!c || !this.power.boost) return false;
      this.power.boost--;
      // At least one empty part is always boosted
      const keys = [...this.empty].sort(() => this.rng() - 0.5).slice(0, 4);
      keys.forEach(k => {
        const v = Math.min(110, c.stats[k] + 6 + Math.floor(this.rng() * 6));
        c.up[k] = v - c.stats[k]; c.stats[k] = v;
      });
      c.ovr = Math.round(sum(Object.values(c.stats)) / 9);
      return true;
    }
    steal(i) {
      if (!this.card || !this.power.steal || Math.abs(i - this.win) !== 1) return false;
      this.power.steal--; this.stealing = false;
      this.win = i;
      this.land();
      return true;
    }
    place(k) {
      if (!this.card || this.slots[k]) return null;
      const v = this.card.stats[k];
      // Growth cap: at most +8 in the career
      this.slots[k] = { v, cap: Math.max(v, Math.min(99, v + 8)), from: this.card.name, tier: this.card.tier };
      this.card = null; this.stealing = false;
      return this.slots[k];
    }
    caps() { const o = {}; DP.KEYS.forEach(k => { o[k] = this.slots[k].cap; }); return o; }
    values() { const o = {}; DP.KEYS.forEach(k => { o[k] = this.slots[k].v; }); return o; }
  }
  DP.Builder = Builder;
})(typeof window !== 'undefined' ? window : globalThis);
