/* MATCH SCREEN: shared loop for 11 v 11 matches and challenges.
   Keyboard, touch, drawing, timing bar, score strip, half-time, Clutch Time. */
(function () {
  const DP = window.DP, $ = id => document.getElementById(id), Snd = DP.Snd;
  const TEMPO = 0.8, CLUTCH_TEMPO = 1.1, BPM = 104, CLUTCH_BPM = 144;
  const P = DP.Play = { m: null, view: null };
  let cfg = null, mode = 'off', path = null, pid = null, keys = {}, last = 0, shown = {}, touch = { x: 0, y: 0 }, tSprint = false, fast = false, startedAt = 0, bar = null, done = false;
  const coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches, calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const T = (s, p) => DP.T(s, p);
  const KEYS = () => [['WASD', T('run'), 'move'], [T('Space'), T('hold, release in the green: shoot'), 'shoot'], ['E', T('hold, release in the green: dribble. Tackle when they have it'), 'skill'], ['J', T('pass'), 'pass'], ['K', T('through ball'), 'through', 1], ['Shift', T('sprint'), 'run'], ['T', T('fast forward'), 'ff', 1], ['Esc', T('pause'), 'esc']];
  const SOUNDS = new Set(['warn', 'step', 'green', 'fire', 'clutch', 'win', 'fail', 'miss']); // DP.Audio plays the other effects
  const keyless = t => coarse ? String(t || '').replace(/ ?\((?:J\/K|J|K|E|Space|Shift)\)/g, '') : t || ''; // hide key names on touch screens
  const n1 = v => DP.n1(v);

  /* cfg: { eleven, pos, clubLvl, type, lvl, mir, stats, look, name, club, opp, score(m), onEnd(m), onQuit(), retry } */
  P.start = function (c) {
    cfg = c; const el = $('play'); el.hidden = false; document.body.classList.add('playing');
    el.classList.toggle('touch', coarse); el.classList.toggle('eleven', !!c.eleven); el.classList.remove('clutch', 'fire');
    if (!P.view) P.view = new DP.View($('cv'));
    P.view.resize(); P.view.setKits(c.club, c.opp);
    $('keys').innerHTML = KEYS().filter(k => !k[3] || c.eleven).map(k => `<span data-k="${k[2]}"><kbd>${k[0]}</kbd>${k[1]}</span>`).join('');
    newScene(); if (!last) { last = performance.now(); requestAnimationFrame(loop); }
  };
  DP.portraitOf = c => { const k = DP.kit(c.club), s = DP.man({ pose: 'idle', face: 'down', fr: 0, id: 'me' + k.id + JSON.stringify(c.look), look: c.look, pal: k }), o = DP.canvas(24, 24); o.getContext('2d').drawImage(s, 3, 0, 24, 24, 0, 1, 24, 24); return o.toDataURL(); };

  function newScene() {
    const on = (e, v) => { if (SOUNDS.has(e)) Snd.ev(e, v); };
    const m = P.m = cfg.eleven ? new DP.Match11({ stats: cfg.stats, pos: cfg.pos, lvl: cfg.lvl, clubLvl: cfg.clubLvl, boss: cfg.opp.boss, on })
      : new DP.Match({ type: cfg.type, lvl: cfg.lvl, mir: cfg.mir, stats: cfg.stats, on });
    path = null; bar = null; keys = {}; tSprint = fast = done = false; touch = { x: 0, y: 0 }; shown = {}; mode = 'intro';
    document.querySelectorAll('.btns .on').forEach(b => b.classList.remove('on'));
    P.view.render(m, { dt: 0, snap: true, look: cfg.look });
    $('pName').textContent = cfg.eleven ? T('Required tasks') : m.def.name;
    $('pSteps').innerHTML = cfg.eleven ? m.contracts.map(c => `<li>${c.title} <b></b></li>`).join('') : m.steps.map(s => `<li>${s.txt}</li>`).join('');
    $('pLbl').textContent = cfg.eleven ? T('rating') : T('points'); $('pSide').hidden = !cfg.eleven; $('pComm').hidden = !cfg.eleven; $('pBanner').hidden = true;
    hud(true);
    const how = coarse
      ? T('Run with the stick at the bottom left. Hold Shoot or Dribble and let go when the line is in the green. Or draw the ball into the goal with your finger.')
      : T('Space shoots, E dribbles: hold, then let go when the line is in the green. You can also draw the ball into the goal with the mouse.');
    const intro = cfg.eleven
      ? `<h2>${T('Your position: {p}', { p: m.posDef.name })}</h2><p class="big">${m.posDef.roleHint}</p><p class="lb">${T('At least two of the three tasks are required')}</p><ul class="need">${m.contracts.map(c => `<li>${c.title}<b>${c.n}</b></li>`).join('')}</ul><p class="dim">${T('Miss them and you get no training points. Miss them two matches in a row and the coach drops you.')}</p>`
      : `<h2>${m.def.name}</h2><p class="big">${m.def.hint}</p>`;
    over(`<p class="tag">${cfg.tag || ''}</p>${intro}<p class="how2"><i></i>${how}</p><button class="go" data-o="go" type="button">${T('Start')}</button>`);
    Snd.crowd(0.35);
  }
  function over(html, cls) { const o = $('over'); o.hidden = !html; o.innerHTML = html ? `<div class="card ${cls || ''}">${html}</div>` : ''; const b = o.querySelector('.go'); if (b) b.focus({ preventScroll: true }); }
  function begin() { mode = 'live'; over(''); startedAt = performance.now(); Snd.whistle(); if (document.activeElement) document.activeElement.blur(); }
  function pause() {
    if (mode !== 'live') return; mode = 'pause'; keys = {}; path = null; fast = false; P.m.charge = null;
    over(`<h2>${T('Paused')}</h2><p class="big">${cfg.eleven ? P.m.posDef.roleHint : P.m.def.hint}</p><button class="go" data-o="resume" type="button">${T('Resume')}</button>${cfg.retry ? `<button class="alt" data-o="again" type="button">${T('Restart')}</button>` : ''}<button class="alt" data-o="quit" type="button">${cfg.quitText || T('Quit')}</button>`);
  }
  const resume = () => { mode = 'live'; over(''); };
  P.stop = function () { mode = 'off'; P.m = null; $('play').hidden = true; $('play').classList.remove('clutch', 'fire'); $('cv').style.transform = ''; document.body.classList.remove('playing'); over(''); Snd.crowd(0); DP.Audio.tickMusic(0); };

  /* ---------- Half-time ---------- */
  const TACTICS = () => [['press', T('Press high'), T('The team presses in their half and wins the ball back fast.')], ['counter', T('Counter-attack'), T('The team sits deep and there is space behind them when you win it.')], ['star', T('Play to me'), T('Teammates look for you first when they pass.')]];
  function halftime() {
    mode = 'half'; keys = {}; path = null; const m = P.m, s = m.stats;
    over(`<p class="tag">${T('Half-time')}</p><p class="fs">${m.gf} - ${m.ga}</p><ul class="led"><li><span>${T('Possession')}</span><b>${T('{n}%', { n: m.getPossessionPct() })}</b></li><li><span>${T('Shots')}</span><b>${s.myShots} - ${s.oppShots}</b></li><li><span>${T('Required task')}</span><b>${m.contracts.filter(c => c.done).length} / 3</b></li></ul><p class="lb">${T('How do we play the second half?')}</p><div class="tac">${TACTICS().map((t, i) => `<button type="button" data-o="tac" data-t2="${t[0]}"><b>${i + 1}. ${t[1]}</b><small>${t[2]}</small></button>`).join('')}</div><button class="txt" data-o="quit" type="button">${cfg.quitText || T('Quit')}</button>`);
    const b = $('over').querySelector('.tac button'); b && b.focus({ preventScroll: true });
  }
  function tactic(id) { if (mode !== 'half') return; P.m.applyHalftimeTactic(id); resume(); Snd.whistle(); if (document.activeElement) document.activeElement.blur(); }

  function finish() {
    if (done) return; done = true; mode = 'done'; const m = P.m; if (cfg.eleven) { cfg.onEnd(m); return; }
    const sum = {}; m.log.forEach(([l, v]) => { sum[l] = (sum[l] || 0) + v; });
    const star = `<div class="stars" aria-label="${T('{n} stars', { n: m.stars })}">${[1, 2, 3].map(i => `<i class="${i <= m.stars ? 'on' : ''}"></i>`).join('')}</div>`;
    const next = m.ok ? `<p class="dim">${m.stars < 2 ? T('Two stars: {n} points', { n: m.def.stars[0] }) : m.stars < 3 ? T('Three stars: {n} points', { n: m.def.stars[1] }) : T('All three stars are yours')}</p>` : '';
    over(`<p class="tag">${m.def.name}</p><h2 class="${m.ok ? 'yes' : 'no'}">${m.msg}</h2>${star}<p class="sum"><b>${m.pts > 0 ? '+' : ''}${m.pts}</b> ${T('points')}</p><ul class="led">${Object.entries(sum).map(([l, v]) => `<li><span>${l}</span><b class="${v < 0 ? 'neg' : ''}">${v > 0 ? '+' : ''}${v}</b></li>`).join('')}</ul>${next}${!m.ok && m.why ? `<p class="why">${m.why}</p>` : ''}<button class="go" data-o="${m.ok ? 'next' : 'again'}" type="button">${m.ok ? cfg.nextText || T('Continue') : T('Try again')}</button><button class="alt" data-o="${m.ok ? 'again' : 'next'}" type="button">${m.ok ? T('Play again') : T('Challenge list')}</button>`);
    if (cfg.onResult) cfg.onResult(m);
  }
  $('over').addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b) return; const a = b.dataset.o; Snd.click(); if (a === 'go') begin(); else if (a === 'resume') resume(); else if (a === 'again') newScene(); else if (a === 'quit') cfg.onQuit(P.m); else if (a === 'next') cfg.onEnd(P.m); else if (a === 'tac') tactic(b.dataset.t2); });
  $('pPause').onclick = () => mode === 'pause' ? resume() : pause();

  /* ---------- Score strip ---------- */
  function hud(force) {
    const m = P.m, el = $('play'), set = (k, v, f) => { if (force || shown[k] !== v) { shown[k] = v; f(v); } };
    const pts = cfg.eleven ? n1(m.rating) : m.pts, val = cfg.eleven ? m.rating : m.pts;
    set('p', pts, v => { const e = $('pPts'); e.textContent = v; e.parentNode.classList.remove('up', 'down'); if (!force) { void e.offsetWidth; e.parentNode.classList.add(val >= (shown.pp || 0) ? 'up' : 'down'); } shown.pp = val; });
    set('x', m.combo, v => { $('pCombo').textContent = v > 1.05 ? '×' + n1(v) : ''; });
    set('g', m.fire ? 'f' + Math.ceil(m.fireTimer) : m.greens, () => { $('pGreen').innerHTML = m.fire ? `<b>${T('Fire {n}', { n: Math.ceil(m.fireTimer) })}</b>` : [0, 1, 2].map(i => `<i class="${i < m.greens ? 'on' : ''}"></i>`).join(''); el.classList.toggle('fire', m.fire); });
    let want = '';
    if (cfg.eleven) {
      set('sc', m.gf + '-' + m.ga + '-' + Math.floor(m.minute), () => { $('pScore').innerHTML = cfg.score(m); });
      set('c', Math.floor(m.minute), v => { $('pClock').textContent = v + "'"; });
      m.contracts.forEach((c, i) => set('t' + i, c.done ? 'x' : Math.min(c.n, c.get(m)), v => { const li = $('pSteps').children[i]; li.className = c.done ? 'ok' : ''; li.lastElementChild.textContent = c.done ? `${c.n}/${c.n}` : `${v}/${c.n}`; }));
      const ms = m.mission; set('m', ms ? ms.id + Math.floor(ms.cur) : 'none', () => { $('pSide').innerHTML = ms ? `<b>${ms.title}</b><span>${keyless(ms.desc)} (${Math.floor(ms.cur)}/${ms.target})</span><u><i></i></u>` : `<b>${T('Coach\'s instruction')}</b><span>${T('The next one is coming.')}${m.strikes ? ' ' + T('Warnings {a}/{b}', { a: m.strikes, b: m.maxStrikes }) : ''}</span>`; });
      if (ms) { const f = $('pSide').querySelector('u i'); if (f) f.style.width = Math.max(0, ms.timeLeft / ms.maxTime * 100) + '%'; $('pSide').classList.toggle('urgent', ms.timeLeft < 8); } else $('pSide').classList.remove('urgent');
      $('pSide').classList.toggle('idle', !ms);
      set('cm', m.comm, v => { $('pComm').textContent = keyless(v); });
      set('bn', m.banner ? m.banner.title + m.banner.sub : '', v => { const b = $('pBanner'); b.hidden = !v; if (v) { b.style.setProperty('--c', m.banner.col); b.classList.toggle('mini', !(m.goalT > 0)); // do not cover the pitch during play
        b.innerHTML = `<b>${m.banner.title}</b><span>${keyless(m.banner.sub)}</span>`; } });
      set('cl', !!m.clutchOn, v => el.classList.toggle('clutch', v));
      want = m.kickoffState.active && m.heroHas ? 'pass' : m.heroHas ? (m.hero.y < 190 ? 'shoot' : '') : m.ball.own && m.ball.own.team === 'opp' && Math.hypot(m.hero.x - m.ball.x, m.hero.y - m.ball.y) < 34 ? 'skill' : '';
    } else {
      if (force) $('pScore').innerHTML = cfg.score(m);
      set('c', Math.max(0, Math.ceil(m.left)), v => { $('pClock').textContent = v; $('pClock').classList.toggle('low', v <= 5); });
      const now = m.steps.findIndex(s => !s.ok); set('s', now + '/' + m.status, () => [...$('pSteps').children].forEach((li, i) => { li.className = m.steps[i].ok ? 'ok' : i === now ? 'now' : ''; }));
      const st = m.steps[now]; want = !st || m.ball.mode === 'fly' && m.volley === null ? '' : !m.heroHas && st.id === 'goal' && m.type !== 'volley' ? 'move' : st.key;
    }
    set('k', want, v => [...$('keys').children].forEach(k => k.classList.toggle('hot', k.dataset.k === v)));
    if (coarse) set('tk', want, v => document.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('hot', b.dataset.t === v)));
  }

  /* ---------- Loop ---------- */
  const inGoal = e => e.y < 10 && Math.abs(e.x) < DP.FIELD.GW + 45;
  function loop(now) {
    requestAnimationFrame(loop); const raw = Math.min(0.05, (now - last) / 1000); last = now; const m = P.m; if (!m || mode === 'off') return;
    DP.Audio.muted = Snd.mute; DP.Audio.tickMusic(mode === 'live' ? (m.clutchOn ? CLUTCH_BPM : BPM) : 0, m.clutchOn);
    if (mode === 'live') {
      const k = c => keys[c] ? 1 : 0; let mx = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), my = k('KeyS') + k('ArrowDown') - k('KeyW') - k('ArrowUp'); if (touch.x || touch.y) { mx = touch.x; my = touch.y; }
      m.input.mx = Math.max(-1, Math.min(1, mx)); m.input.my = Math.max(-1, Math.min(1, my)); m.input.sprint = !!(keys.ShiftLeft || keys.ShiftRight || tSprint);
      if (path && !m.heroHas) { path = null; pid = null; bar = null; }
      // While drawing, the bar starts once the path reaches the goal: lift the finger in the green
      if (path) { const e = path[path.length - 1]; if (inGoal(e)) { if (!bar) bar = { t: 0, z: m.shotZone() }; bar.t += raw * 0.95; const q = bar.t % 2; bar.p = q > 1 ? 2 - q : q; } else bar = null; }
      // Time slows down while drawing, longer and slower with better playmaking
      let slow = 1;
      if (path && m.focus > 0.02) { slow = cfg.eleven ? 0.24 : 0.2 - 0.12 * Math.max(0, Math.min(1.15, (m.st.vision - 55) / 44)); if (cfg.eleven && !m.fire) m.focus = Math.max(0, m.focus - raw * 0.6); }
      else { if (!path) m.focus = Math.min(m.focusMax, m.focus + raw * 0.45); if (m.charge) slow = 0.62; else if (m.volley !== null) slow = 0.85; }
      const near = m.heroHas || Math.hypot(m.hero.x - m.ball.x, m.hero.y - m.ball.y) < 135;
      const ff = cfg.eleven && fast && !near && !m.clutchOn ? 3 : 1;
      // The bar always fills in real time, so slow motion is compensated
      if (m.charge) m.charge.p = Math.min(0.999, m.charge.p + raw * DP.METER[m.charge.kind].rate * (1 - TEMPO * slow));
      let left = raw * TEMPO * (m.clutchOn ? CLUTCH_TEMPO : 1) * slow * ff; while (left > 0 && !m.halftimePause) { const d = Math.min(1 / 60, left); m.update(d); left -= d; }
      hud();
      if (m.halftimePause) halftime(); else if (m.status === 'end' && m.endT > (cfg.eleven ? 1.6 : m.ok ? 1.9 : 1.1)) finish();
    } else if (mode === 'done') m.update(raw * TEMPO);
    P.view.render(m, { dt: mode === 'pause' || mode === 'half' ? 0 : raw, path, look: cfg.look, meter: bar && path ? { x: m.hero.x, y: m.hero.y + 9, p: bar.p, z: bar.z } : null });
    const z = calm ? 0 : m.zoom; $('cv').style.transform = z > 0.01 ? `scale(${(1 + 0.05 * Math.sin(Math.min(1, z * 1.4) * Math.PI / 2)).toFixed(4)})` : '';
  }

  /* ---------- Keyboard ---------- */
  const USED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyJ', 'KeyQ', 'KeyK', 'KeyC', 'KeyE', 'KeyF', 'KeyT', 'ShiftLeft', 'ShiftRight']);
  const pass = through => { const m = P.m; cfg.eleven ? m.pass(through) : m.pass(); };
  const ours = () => cfg.eleven && !P.m.heroHas && P.m.ball.own && P.m.ball.own.team === 'my';
  const act = { // shared by keys and buttons
    shoot: d => d ? P.m.shootDown() : P.m.shootUp(), skill: d => d ? P.m.skillDown() : P.m.skillUp(),
    pass: d => d && pass(false), through: d => d && pass(true), ff: d => { fast = d; }
  };
  const MAP = { Space: 'shoot', KeyE: 'skill', KeyF: 'skill', KeyJ: 'pass', KeyQ: 'pass', KeyK: 'through', KeyC: 'through', KeyT: 'ff' };
  addEventListener('keydown', e => {
    if (mode === 'off' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); if (mode === 'live') pause(); else if (mode === 'pause') resume(); return; }
    if (mode === 'half') { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code); if (i >= 0) tactic(TACTICS()[i][0]); return; }
    if (mode !== 'live') return; // Cards focus their button, so Space and Enter already work
    if (USED.has(e.code)) e.preventDefault(); if (e.repeat || keys[e.code]) return; keys[e.code] = true; if (MAP[e.code]) act[MAP[e.code]](true);
  });
  addEventListener('keyup', e => { if (!keys[e.code]) return; keys[e.code] = false; if (mode === 'live' && MAP[e.code]) act[MAP[e.code]](false); });
  addEventListener('blur', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); DP.Audio.tickMusic(0); } });
  addEventListener('resize', () => { if (P.view && mode !== 'off') P.view.resize(); });

  /* ---------- Drawing ---------- */
  const cv = $('cv');
  cv.addEventListener('pointerdown', e => {
    if (mode !== 'live' || performance.now() - startedAt < 120) return; e.preventDefault(); const m = P.m; if (m.volley !== null) return m.shootDown();
    if (!m.heroHas) { if (cfg.eleven) ours() ? m.pass(false) : m.steal(); return; }
    pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) { /* ignore */ } bar = null; path = [{ x: m.ball.x, y: m.ball.y }];
  });
  cv.addEventListener('pointermove', e => { if (!path || e.pointerId !== pid) return; const p = P.view.toWorld(e.clientX, e.clientY), l = path[path.length - 1]; if (Math.hypot(p.x - l.x, p.y - l.y) > 3) path.push(p); if (path.length > 160) path.splice(1, 1); });
  const up = e => {
    if (!path || e.pointerId !== pid) return; const p = path, b = bar; path = null; pid = null; bar = null;
    if (mode === 'live' && e.type === 'pointerup') P.m.draw(p, b ? DP.METER.grade(b.p, b.z) : undefined);
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  /* ---------- Touch ---------- */
  const st = $('stick'), kn = st.firstElementChild; let sid = null;
  const mv = e => { const r = st.getBoundingClientRect(), q = r.width / 2; let x = (e.clientX - r.left - q) / q, y = (e.clientY - r.top - q) / q; const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } touch = L < 0.18 ? { x: 0, y: 0 } : { x, y }; kn.style.transform = `translate(${x * q * 0.55}px,${y * q * 0.55}px)`; };
  st.addEventListener('pointerdown', e => { e.preventDefault(); sid = e.pointerId; st.setPointerCapture(sid); mv(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); });
  const so = e => { if (e.pointerId === sid) { sid = null; touch = { x: 0, y: 0 }; kn.style.transform = ''; } }; st.addEventListener('pointerup', so); st.addEventListener('pointercancel', so);
  document.querySelectorAll('[data-t]').forEach(b => {
    const t = b.dataset.t;
    b.addEventListener('pointerdown', e => { e.preventDefault(); if (mode !== 'live') return; try { b.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } if (t === 'sprint') { tSprint = !tSprint; b.classList.toggle('on', tSprint); } else act[t](true); });
    const r = () => { if (t !== 'sprint' && mode === 'live') act[t](false); else if (t === 'ff') fast = false; }; b.addEventListener('pointerup', r); b.addEventListener('pointercancel', r);
  });
})();
