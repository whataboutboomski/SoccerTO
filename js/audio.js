/* SOUND EFFECTS AND MUSIC: everything is synthesised with the Web Audio API, there are no audio files. */
(function (root) {
  const DP = root.DP = root.DP || {};

  const AudioEngine = {
    ctx: null,
    muted: false,
    unlocked: false,

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    },

    unlock() {
      if (this.unlocked) return;
      this.unlocked = true;
      this.ensure();
    },

    noiseBuffer(ctx, duration) {
      const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return buf;
    },

    play(name, intensity = 0.7) {
      const ctx = this.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      const vol = Math.max(0.05, Math.min(1, intensity));

      if (name === 'kick' || name === 'pass' || name === 'touch') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const baseFreq = name === 'kick' ? 145 : name === 'pass' ? 115 : 95;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq + vol * 35, now);
        osc.frequency.exponentialRampToValueAtTime(34, now + (name === 'kick' ? 0.13 : 0.08));
        gain.gain.setValueAtTime((name === 'kick' ? 0.34 : 0.18) * vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (name === 'kick' ? 0.14 : 0.09));
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.15);

        // Ball contact (short filtered noise)
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer(ctx, 0.06);
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(name === 'kick' ? 680 : 520, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime((name === 'kick' ? 0.22 : 0.1) * vol, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        src.connect(filt); filt.connect(ng); ng.connect(ctx.destination);
        src.start(now);
        return;
      }

      if (name === 'post') {
        // Post (two harmonic sines)
        [310, 695, 1120].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = i === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + 0.48);
          gain.gain.setValueAtTime((0.26 / (i + 1)) * vol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.5);
        });
        return;
      }

      if (name === 'whistle' || name === 'foul') {
        const dur = name === 'foul' ? 0.42 : 0.28;
        const osc = ctx.createOscillator();
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2820, now);
        lfo.frequency.setValueAtTime(36, now);
        lfoGain.gain.setValueAtTime(115, now);
        lfo.connect(lfoGain); lfoGain.connect(osc.frequency);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.16 * vol, now + 0.02);
        gain.gain.setValueAtTime(0.15 * vol, now + dur - 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now); lfo.start(now);
        osc.stop(now + dur + 0.02); lfo.stop(now + dur + 0.02);
        return;
      }

      if (name === 'goal' || name === 'win') {
        // Crowd, net and a short chord
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer(ctx, 1.45);
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(420, now);
        filt.frequency.linearRampToValueAtTime(980, now + 0.35);
        filt.frequency.linearRampToValueAtTime(520, now + 1.4);
        filt.Q.setValueAtTime(1.2, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.01, now);
        ng.gain.linearRampToValueAtTime(0.26 * vol, now + 0.14);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 1.42);
        src.connect(filt); filt.connect(ng); ng.connect(ctx.destination);
        src.start(now);

        [523.25, 659.25, 783.99].forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, now + idx * 0.055);
          g.gain.setValueAtTime(0.11 * vol, now + idx * 0.055);
          g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.34);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(now + idx * 0.055); osc.stop(now + idx * 0.055 + 0.36);
        });
        return;
      }

      if (name === 'skill') {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer(ctx, 0.18);
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(320, now);
        filt.frequency.exponentialRampToValueAtTime(1450, now + 0.16);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.16 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        src.connect(filt); filt.connect(g); g.connect(ctx.destination);
        src.start(now);
        return;
      }

      if (name === 'save' || name === 'tackle') {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer(ctx, 0.14);
        const filt = ctx.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(name === 'save' ? 900 : 480, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        src.connect(filt); filt.connect(g); g.connect(ctx.destination);
        src.start(now);
        return;
      }

      if (name === 'card') {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(165, now + 0.24);
        g.gain.setValueAtTime(0.13 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(now); osc.stop(now + 0.27);
      }
    }
  };

  /* ---------- Match music: an original short loop played by code. The tempo rises in Clutch Time. ---------- */
  const BASS = [110, 0, 110, 110, 0, 110, 131, 0, 87, 0, 87, 87, 0, 98, 98, 0];
  const LEAD = [440, 0, 523, 0, 659, 0, 523, 587, 0, 0, 440, 0, 392, 0, 494, 0];
  const LEAD2 = [659, 0, 587, 523, 0, 440, 0, 523, 0, 587, 0, 494, 0, 392, 440, 0];
  Object.assign(AudioEngine, {
    music: { on: false, step: 0, next: 0, gain: null },
    // Called every frame, schedules 0.15 s ahead. bpm 0 stops the music.
    tickMusic(bpm, tense) {
      const M = this.music;
      if (!bpm || this.muted) { if (M.gain) M.gain.gain.value = 0; M.on = false; return; }
      const ctx = this.ensure(); if (!ctx || ctx.state !== 'running') return;
      if (!M.gain) { M.gain = ctx.createGain(); M.gain.connect(ctx.destination); }
      if (!M.on) { M.on = true; M.next = ctx.currentTime + 0.05; }
      M.gain.gain.value = tense ? 0.075 : 0.045;
      if (M.next < ctx.currentTime - 0.3) M.next = ctx.currentTime + 0.02;
      while (M.next < ctx.currentTime + 0.15) {
        const i = M.step % 16, bar = Math.floor(M.step / 16) % 4, t = M.next;
        if (BASS[i]) this.note(ctx, BASS[i] * (bar === 3 ? 0.89 : 1), t, 0.16, 'triangle', 0.9);
        if (bar > 0 || tense) { const f = (bar % 2 ? LEAD2 : LEAD)[i]; if (f) this.note(ctx, f, t, 0.11, 'square', tense ? 0.22 : 0.14); }
        if (i % 4 === 2 || tense) this.hat(ctx, t, i % 4 === 2 ? 0.28 : 0.14);
        if (i % 8 === 0 || (tense && i % 4 === 0)) this.note(ctx, 120, t, 0.1, 'sine', 1.3, 45);
        M.step++; M.next += 60 / bpm / 4;
      }
    },
    note(ctx, f, t, d, type, v, to) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(this.music.gain); o.start(t); o.stop(t + d + 0.02);
    },
    hat(ctx, t, v) {
      if (!this.hatBuf) this.hatBuf = this.noiseBuffer(ctx, 0.04);
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = this.hatBuf; f.type = 'highpass'; f.frequency.value = 6000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      s.connect(f); f.connect(g); g.connect(this.music.gain); s.start(t);
    }
  });

  if (typeof window !== 'undefined') {
    const wake = () => AudioEngine.unlock();
    window.addEventListener('pointerdown', wake, { once: true });
    window.addEventListener('keydown', wake, { once: true });
  }

  DP.Audio = AudioEngine;
})(typeof window !== 'undefined' ? window : globalThis);
