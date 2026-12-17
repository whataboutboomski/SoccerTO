/* APP: pages, player builder, career, challenges, saving. */
(function () {
  const DP = window.DP, Snd = DP.Snd, app = document.getElementById('app'), modal = document.getElementById('modal');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = Math.random, pick = a => a[Math.floor(rnd() * a.length)];
  const T = (s, p) => DP.T(s, p);
  const club = id => DP.CLUBS.find(c => c.id === id), num = n => n.toLocaleString(DP.lang), n1 = v => DP.n1(v);
  const overall = c => DP.posOvr(c.vals, c.pos), league = id => DP.LEAGUES.find(l => l.id === id), crest = x => `<i style="background:${x.a};border-color:${x.b}"></i>`;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Saving ---------- */
  const KEY = 'soccerto1-' + DP.EDITION, OLD = 'dokuzparca2-' + (DP.EDITION === 'friends' ? 'arkadas' : 'acik'), fresh = { build: null, career: null, levels: {}, hall: [], st: { builds: 0, best: 0, legends: 0 }, pity: 0, mute: false };
  let D = { ...fresh }; try { D = { ...fresh, ...JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD) || '{}') }; } catch (e) { /* no save yet: start fresh */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* storage may be blocked */ } };

  const mb = document.getElementById('mute'), showMute = () => { Snd.mute = D.mute; mb.textContent = D.mute ? T('Sound off') : T('Sound on'); mb.setAttribute('aria-pressed', D.mute); };
  mb.onclick = () => { D.mute = !D.mute; save(); showMute(); Snd.click(); }; showMute();

  function ask(html, wire) { const b = modal.firstElementChild; b.innerHTML = html; modal.hidden = false; wire && wire(b); const f = b.querySelector('button'); f && f.focus({ preventScroll: true }); }
  const shut = () => { modal.hidden = true; };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden && modal.dataset.x !== 'no') shut(); });

  /* ---------- Home ---------- */
  let demo = null;
  const LINKS = [['player', 'Build a player'], ['career', 'Career'], ['challenges', 'Challenges'], ['hall', 'Hall of fame'], ['about', 'About']];
  const footer = () => `<footer><div class="in"><b>SoccerTO</b><p>${T('Free, no ads, no account.')} ${T('Legal notes are on the About page.')}</p><nav>${LINKS.map(([h, t]) => `<a href="#${h}">${T(t)}</a>`).join('')}</nav></div></footer>`;
  function home() {
    const c = D.career;
    const zbar = v => { const z = DP.METER.zone('shot', v); return `<li><b>${v}</b><div class="zb"><i style="left:${z.a * 100}%;width:${(z.b - z.a) * 100}%"></i></div></li>`; };
    app.innerHTML = `
    <section class="poster"><canvas id="demo" aria-label="${T('Pixel stadium with a player attacking the goal')}"></canvas></section>
    <section class="band"><div class="in two"><div><h1>${T('Build a legend out of nine parts')}</h1><p>${T('Spin the wheel and take one skill from each player. Then play 11 v 11, release the bar in the green and score.')}</p></div>
      <div class="cta">${c ? `<a class="go ink" href="#career">${T('Continue career')}</a><a class="alt ink" href="#player">${T('Build a new player')}</a>` : `<a class="go ink" href="#player">${T('Build your player')}</a><a class="alt ink" href="#challenges">${T('Try the challenges first')}</a>`}</div></div></section>
    <section class="in how"><h2>${T('How to play')}</h2><div class="three">
      <article><img alt="" src="${DP.figure({ heading: { tier: 'gold' }, vision: { tier: 'red' }, shooting: { tier: 'purple' }, pace: { tier: 'silver' } }, { skin: 1, hair: 1, cut: 1 }).toDataURL()}"><h3>${T('Collect the parts')}</h3><p>${T('Nine spins, nine parts. Take the shot from one, the pace from another. The target is {n} overall.', { n: DP.TARGET })}</p></article>
      <article><img alt="" src="${DP.man({ pose: 'kick', face: 'side', fr: 0, id: 'h2', look: { skin: 0, hair: 2, cut: 2 }, pal: DP.kit(DP.CLUBS[1]) }).toDataURL()}"><h3>${T('Release in the green')}</h3><p>${T('A bar fills when you shoot or dribble. Let go when the line is in the green. Or draw the ball into the goal with your finger.')}</p></article>
      <article><img alt="" src="${DP.man({ pose: 'cele', face: 'down', fr: 2, id: 'h3', look: { skin: 2, hair: 0, cut: 4 }, pal: DP.kit(DP.CLUBS[0]) }).toDataURL()}"><h3>${T('Go to Europe')}</h3><p>${T('Start in the Turkish league, play well and get offers from five other European leagues. The top two play in the cup.')}</p></article></div></section>
    <section class="dark"><div class="in grn"><div><h2>${T('The green zone depends on the number from the wheel')}</h2><p>${T('With 99 shooting the green is wide, with 60 it is pin-thin. Dribbling and agility count for dribbles. The other parts work in the match too: pace for running, physical for duels, playmaking for passes.')}</p></div><ul class="zs">${[60, 75, 88, 99].map(zbar).join('')}</ul></div></section>
    <section class="in how"><h2>${T('Good to know before a match')}</h2><dl class="kn"><div><dt>${T('Three greens in a row')}</dt><dd>${T('You catch fire. All your stats go up by 15 for 15 seconds.')}</dd></div><div><dt>${T('Required tasks')}</dt><dd>${T('Every position has three tasks, complete at least two. Otherwise you get no training points, and after two such matches in a row you are dropped.')}</dd></div><div><dt>${T('Offside for everyone')}</dt><dd>${T('The flag goes up for you, your teammates and the opponents by the same rule. The line on the pitch shows how far you can go.')}</dd></div><div><dt>Clutch Time</dt><dd>${T('If the gap is one goal or less in the last 30 seconds, the tempo rises and they press harder.')}</dd></div></dl></section>
    ${footer()}`;
    const cv = document.getElementById('demo'), v = new DP.View(cv), kits = [pick(DP.CLUBS), null]; kits[1] = pick(DP.CLUBS.filter(x => x !== kits[0])); v.setKits(kits[0], kits[1]);
    const mk = () => new DP.Match({ type: 'solo', lvl: 0, mir: rnd() < 0.5 ? 1 : -1, stats: Object.fromEntries(DP.KEYS.map(k => [k, 95])) }); let m = mk(); m.hero.y = 170; let last = performance.now();
    demo = { resize: () => v.resize() }; const me = demo;
    (function f(now) {
      if (demo !== me) return; requestAnimationFrame(f); const dt = Math.min(0.05, Math.max(0, (now || last) - last) / 1000); last = now || last; if (DP.Play.m || scrollY > 700) return;
      if (!calm) { m.input.my = -0.7; m.input.mx = Math.sin(m.t * 3) * 0.5; if (m.heroHas && m.hero.y < 104) { const b = m.ball, s = m.gk.x > 0 ? -1 : 1, c = s * 26, p = []; for (let i = 0; i <= 12; i++) { const t = i / 12; p.push({ x: b.x + (s * 24 - b.x) * t + c * Math.sin(Math.PI * t), y: b.y + (-14 - b.y) * t }); } m.draw(p, DP.METER.grade(0.74, m.shotZone())); } m.update(dt * 0.6); if ((m.status === 'end' && m.endT > 2.4) || m.t > 12) { m = mk(); m.hero.y = 175; } }
      v.render(m, { dt, attract: true, snap: true });
    })(last);
  }

  /* ---------- Player builder ---------- */
  let B = null, spinning = false, look = DP.lookOf(Math.floor(rnd() * 30));
  const card = (p, i, cls) => `<button type="button" class="pc t-${p.tier} ${cls || ''}" data-i="${i}" tabindex="-1"><span class="o">${p.ovr}</span><span class="tn">${DP.TIERS[p.tier].name}</span><span class="sh">${p.name.split(" ").map(w => w[0]).join("").slice(0, 3)}</span><b>${p.name}</b><small>${DP.SLOTS[p.sig[0]].name} ${p.stats[p.sig[0]]}</small></button>`;
  function builder() {
    if (!B) { B = new DP.Builder(D.pity); B.spin(); B.idle = true; }
    app.innerHTML = `<section class="reel" id="reel"><div class="track" id="track"></div><i class="pin"></i></section><section class="in build"><div class="fig" id="fig"></div><div class="ctl" id="ctl"></div></section>`;
    track(); drawB();
    document.getElementById('track').onclick = e => { const c = e.target.closest('.pc'); if (c && B.stealing && B.steal(+c.dataset.i)) { Snd.reveal(B.card.tier); track(true); drawB(); } };
  }
  const CW = 132;
  function track(smooth) { const t = document.getElementById('track'); if (!t) return; t.innerHTML = B.strip.map((p, i) => card(p, i, B.card && i === B.win ? 'win' : B.stealing && Math.abs(i - B.win) === 1 ? 'can' : B.card ? 'off' : '')).join(''); t.style.transition = smooth ? 'transform .35s' : 'none'; t.style.transform = `translateX(${-(B.idle ? 4 : B.win) * CW - CW / 2}px)`; }
  function spin() {
    if (spinning || B.card || B.done) return; B.idle = false; if (!B.spin()) return; spinning = true; track(); drawB(); const t = document.getElementById('track'), t0 = performance.now(), dur = calm ? 300 : 2700; let tick = -1;
    const land = () => { spinning = false; B.land(); Snd.reveal(B.card.tier); track(); drawB(); };
    (function f(now) { if (!t.isConnected) { spinning = false; B.land(); return; } const q = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(1 - q, 3.4), x = e * 28; t.style.transform = `translateX(${-x * CW - CW / 2}px)`; if (Math.floor(x + 0.5) !== tick) { tick = Math.floor(x + 0.5); Snd.tick(e); } q < 1 ? requestAnimationFrame(f) : land(); })(t0);
  }
  function drawB() {
    const f = document.getElementById('fig'), c = document.getElementById('ctl'); if (!f) return; const can = B.card && !spinning;
    const slot = k => { const s = DP.SLOTS[k], v = B.slots[k], up = can && B.card.up[k], val = v ? v.v : can ? B.card.stats[k] : ''; return `<button type="button" class="slot ${v ? 'full t-' + v.tier : can ? 'can' : ''}" data-k="${k}" ${v || !can ? 'disabled' : ''}><span><b>${s.name}</b><small>${v ? v.from : s.use}</small></span><em class="${!v && val >= 88 ? 'hi' : ''}">${val}${!v && can && B.card.sig.includes(k) ? '<u></u>' : ''}${up ? `<sup>+${up}</sup>` : ''}</em></button>`; };
    const side = d => DP.KEYS.filter(k => DP.SLOTS[k].side === d).map(slot).join('');
    f.innerHTML = `<div class="col">${side('l')}</div><div class="man"><img alt="${T('Your player\'s nine parts')}" src="${DP.figure(B.slots, look).toDataURL()}"><p>${T('{n} / 9 parts', { n: B.filled })}</p></div><div class="col">${side('r')}</div>`;
    f.querySelectorAll('.slot').forEach(b => { b.onclick = () => { const r = B.place(b.dataset.k); if (!r) return; Snd.place(r.v); track(); if (B.done) done(); drawB(); } });
    if (B.done) return offer(c);
    const need = B.filled ? B.need : null, left = 9 - B.filled;
    c.innerHTML = `<div class="ov"><div><span>${T('Overall')}</span><b>${B.ovr ?? '–'}</b></div><div><span>${T('Target')}</span><b>${DP.TARGET}</b></div></div>
      <p class="say">${spinning ? T('The wheel is spinning') : B.stealing ? T('Tap one of the two cards next to it.') : can ? T('{n} ({p}). Pick one part.', { n: `<b>${B.card.name}</b>`, p: B.card.pos }) : B.filled ? (!B.canReach ? T('The target is out of reach with this player, but the career is still open. Parts left: {n}.', { n: left }) : left === 1 ? T('Last part. You need at least {n} for a legend.', { n: need }) : T('Parts left: {a}. You need {n} on average.', { a: left, n: need })) : T('You have nine spins. Take one skill from each card.')}</p>
      <button type="button" class="go ${can ? 'gone' : ''}" id="spin" ${can || spinning ? 'disabled' : ''}>${T('Spin the wheel')}</button>
      <div class="pw"><button type="button" data-p="reroll" ${can && B.power.reroll ? '' : 'disabled'}><b>${T('Spin again')}</b><small>${T('{n} left', { n: B.power.reroll })}</small></button><button type="button" data-p="boost" ${can && B.power.boost ? '' : 'disabled'}><b>${T('Boost')}</b><small>${T('{n} left', { n: B.power.boost })}</small></button><button type="button" data-p="steal" class="${B.stealing ? 'on' : ''}" ${can && B.power.steal ? '' : 'disabled'}><b>${T('Take the neighbour')}</b><small>${T('{n} left', { n: B.power.steal })}</small></button></div>
      <p class="dim">${[T('Players built: {n}', { n: D.st.builds }), D.st.best && T('best: {n}', { n: D.st.best }), D.st.legends && T('legends: {n}', { n: D.st.legends })].filter(Boolean).join(', ')}</p>`;
    c.querySelector('#spin').onclick = spin;
    c.querySelectorAll('[data-p]').forEach(b => { b.onclick = () => { const p = b.dataset.p; Snd.click(); if (p === 'reroll' && B.reroll()) return spin(); if (p === 'boost' && B.boost()) Snd.place(90); if (p === 'steal') B.stealing = !B.stealing; track(); drawB(); } });
  }
  function done() { D.st.builds++; D.st.best = Math.max(D.st.best, B.ovr); const win = B.ovr >= DP.TARGET; if (win) { D.st.legends++; D.pity = 0; Snd.ev('win'); } else D.pity++; D.build = { vals: B.values(), caps: B.caps(), ovr: B.ovr, look }; save(); }
  const badges = v => DP.KEYS.filter(k => v[k] >= 90).map(k => `<li title="${DP.BADGES[k].desc}"><b>${DP.BADGES[k].name}</b>${DP.SLOTS[k].name} ${v[k]}</li>`).join('');
  function offer(c) {
    const o = B.ovr, win = o >= DP.TARGET, miss = DP.TARGET - o, vals = B.values(), P4 = Object.values(DP.POSITIONS);
    const clubs = DP.CLUBS.filter(x => x.lg === 'tr').sort((a, b) => Math.abs(a.ovr - (o - 12)) - Math.abs(b.ovr - (o - 12))).slice(0, 3).sort((a, b) => b.ovr - a.ovr);
    let sel = clubs[1].id, ps = P4.map(p => p.id).sort((a, b) => DP.posOvr(vals, b) - DP.posOvr(vals, a))[0]; const bd = badges(vals);
    c.innerHTML = `<div class="ov ${win ? 'win' : ''}"><div><span>${T('Overall')}</span><b>${o}</b></div><div><span>${T('Target')}</span><b>${DP.TARGET}</b></div></div><h2>${win ? T('A legend is born') : miss <= 3 ? T('So close') : T('Your player is ready')}</h2><p class="say">${win ? T('You beat the wheel.') : T('Points short of the target: {n}. You can train your parts in the career.', { n: miss })}</p>
      ${bd ? `<p class="lb">${T('Badges unlocked')}</p><ul class="bdg">${bd}</ul>` : ''}
      <p class="lb">${T('Your position')}</p><div class="ps">${P4.map(p => `<button type="button" data-p4="${p.id}" class="${p.id === ps ? 'on' : ''}"><b>${p.name}</b><em>${DP.posOvr(vals, p.id)}</em></button>`).join('')}</div><p class="dim" id="ph"></p>
      <label>${T('Name')}<input id="nm" maxlength="18" value="" placeholder="${T('Player name')}" autocomplete="off"></label>
      <button type="button" class="alt" id="lk">${T('Change the look')}</button><p class="lb">${T('{n} offers', { n: league('tr').name })}</p><div class="cl">${clubs.map(x => `<button type="button" data-c="${x.id}" class="${x.id === sel ? 'on' : ''}">${crest(x)}<b>${x.name}</b><small>${T('Strength {n}', { n: x.ovr })}</small></button>`).join('')}</div>
      ${D.career ? `<p class="why">${T('When the new career starts, {n} retires and moves to the hall of fame.', { n: esc(D.career.name) })}</p>` : ''}<button type="button" class="go" id="st">${T('Start the career')}</button><button type="button" class="alt" id="ag">${T('Build a new player')}</button>`;
    const hint = () => { c.querySelector('#ph').textContent = `${DP.POSITIONS[ps].roleHint} ${T('Your tasks: {t}', { t: DP.TASKS[ps].map(t => t.title).join(', ') })}.`; }; hint();
    const group = (attr, set) => c.querySelectorAll(`[${attr}]`).forEach(b => { b.onclick = () => { set(b); c.querySelectorAll(`[${attr}]`).forEach(x => x.classList.toggle('on', x === b)); Snd.click(); }; });
    group('data-c', b => { sel = b.dataset.c; }); group('data-p4', b => { ps = b.dataset.p4; hint(); });
    c.querySelector('#lk').onclick = () => { look = DP.lookOf(Math.floor(rnd() * 400)); D.build.look = look; document.querySelector('.man img').src = DP.man({ pose: 'cele', face: 'down', fr: 0, id: 'lk' + JSON.stringify(look) + sel, look, pal: DP.kit(club(sel)) }).toDataURL(); };
    c.querySelector('#ag').onclick = () => { B = null; builder(); scrollTo(0, 0); };
    c.querySelector('#st').onclick = () => { if (D.career) toHall(D.career); startCareer(c.querySelector('#nm').value.trim() || T('Number Nine'), sel, ps); B = null; location.hash = 'career'; };
  }

  /* ---------- Career ---------- */
  const ROUNDS = ['Quarter-final', 'Semi-final', 'Final'], round = r => T(ROUNDS[r]);
  // Awards are stored as keys and translated when shown
  const award = k => k === 'cup' ? DP.NAMES.cup : k.startsWith('league:') ? T('{l} title', { l: league(k.slice(7)).name }) : T(k);
  function startCareer(name, cid, ps) { D.career = { name, look, pos: ps, vals: { ...D.build.vals }, caps: { ...D.build.caps }, start: DP.posOvr(D.build.vals, ps), club: cid, age: 18, season: 1, sp: 2, miss: 0, bench: false, eu: false, tot: { m: 0, g: 0, a: 0, pts: 0 }, cups: [] }; newSeason(); save(); }
  function newSeason() {
    const c = D.career, my = club(c.club), lg = DP.CLUBS.filter(x => x.lg === my.lg); c.week = 0; c.s = { m: 0, g: 0, a: 0, r: 0 }; c.res = []; c.table = {};
    lg.forEach(x => { c.table[x.id] = { p: 0, w: 0, d: 0, l: 0, gd: 0 }; });
    c.fix = lg.filter(x => x.id !== c.club).sort((a, b) => a.ovr - b.ovr + (rnd() - 0.5) * 9).map(x => ({ o: x.id, r: -1 }));
    // A top-two finish gives a cup run next season: one round after matchdays 2, 4 and 6
    if (c.eu) { const used = [c.club]; [[78, 85], [83, 89], [86, 99]].forEach(([a, b], i) => { const o = pick(DP.CLUBS.filter(x => x.lg !== my.lg && x.ovr >= a && x.ovr <= b && !used.includes(x.id))); used.push(o.id); c.fix.splice(2 + i * 3, 0, { o: o.id, r: i }); }); }
  }
  const pos = c => Object.entries(c.table).map(([id, t]) => ({ id, ...t, pt: t.w * 3 + t.d })).sort((a, b) => b.pt - a.pt || b.gd - a.gd || club(b.id).ovr - club(a.id).ovr);
  // Difficulty follows club strength: 71 gives 0.18, 83 gives 0.6, 91 gives 0.9
  const hardness = opp => clamp((opp.ovr - 66) / 28, 0.15, 0.95), cost = v => v >= 95 ? 3 : v >= 90 ? 2 : 1;
  const fixName = (c, f) => f.r >= 0 ? `${DP.NAMES.cup}, ${round(f.r)}` : T('Matchday {n}', { n: c.fix.slice(0, c.week + 1).filter(x => x.r < 0).length });
  function career() {
    const c = D.career; if (!c) { app.innerHTML = `<section class="in empty"><img alt="" src="${DP.figure({}, look).toDataURL()}"><h1>${T('You need a player first')}</h1><p>${T('The career starts with the player you build. It takes nine spins.')}</p><a class="go" href="#player">${T('Build your player')}</a></section>`; return; }
    // After the last match the season summary opens on top, so keep showing the last fixture
    const f = c.fix[Math.min(c.week, c.fix.length - 1)], my = club(c.club), opp = club(f.o), t = pos(c), ovr = overall(c), place = t.findIndex(x => x.id === c.club) + 1, h = hardness(opp), P4 = DP.POSITIONS[c.pos], op = t.findIndex(x => x.id === opp.id) + 1;
    const can = k => c.sp >= cost(c.vals[k]) && c.vals[k] < c.caps[k], bd = badges(c.vals);
    app.innerHTML = `<section class="vs" style="--a:${my.a};--b:${opp.a}"><div class="in"><div class="sd"><img alt="" src="${DP.man({ pose: 'idle', face: 'down', fr: 0, id: 'vs' + JSON.stringify(c.look) + my.id, look: c.look, pal: DP.kit(my), num: 9 }).toDataURL()}"><div><b>${my.name}</b><span>${T('Position {p}, strength {n}', { p: place, n: my.ovr })}</span></div></div>
      <div class="mid"><h1>${T('Season {n}', { n: c.season })}</h1><p class="rnd ${f.r >= 0 ? 'eu' : ''}">${f.r >= 0 ? '' : league(my.lg).name + ', '}${fixName(c, f)}</p><p>${T('Opponent: {n}. Difficulty: {d}', { n: opp.name, d: h < 0.35 ? T('easy') : h < 0.6 ? T('balanced') : h < 0.8 ? T('hard') : T('very hard') })}</p>${c.bench ? `<p class="why">${T('You missed your tasks two matches in a row, so the coach left you out of this one.')}</p><button type="button" class="go" id="bn">${T('Watch from the stands')}</button>` : `<button type="button" class="go" id="pl">${T('Play the match')}</button><button type="button" class="alt" id="sm">${T('Simulate')}</button>`}</div>
      <div class="sd r"><div><b>${opp.name}</b><span>${op ? T('Position {p}, strength {n}', { p: op, n: opp.ovr }) : T('{l}, strength {n}', { l: league(opp.lg).name, n: opp.ovr })}</span></div><img alt="" src="${DP.man({ pose: 'idle', face: 'down', fr: 0, id: 'vo' + opp.id, look: DP.lookOf(opp.ovr), pal: DP.kit(opp), num: 5 }).toDataURL()}"></div></div></section>
    <section class="in hub"><div class="pl"><header><img alt="" src="${DP.portraitOf({ club: my, look: c.look })}"><div><h2>${esc(c.name)}</h2><p>${T('{p}, age {a}. Started the career at {n}', { p: P4.name, a: c.age, n: c.start })}</p></div><b class="ob">${ovr}</b></header>
      <p class="lb">${T('Your match tasks, at least two are required')}</p><ul class="need">${DP.TASKS[c.pos].map(x => `<li>${x.title}<b>${x.n}</b></li>`).join('')}</ul>${c.miss ? `<p class="why">${T('You missed your tasks last match. Once more and you are dropped.')}</p>` : ''}
      <p class="sp ${c.sp ? 'has' : ''}">${c.sp ? T('Training points: {n}. Tap the part you want to raise.', { n: c.sp }) : T('Training points come from matches where you complete your tasks.')}</p>
      <div class="sts">${DP.KEYS.map(k => `<button type="button" data-k="${k}" ${can(k) ? '' : 'disabled'}><span>${DP.SLOTS[k].name}</span><i><u style="width:${clamp((c.vals[k] - 40) / 70 * 100, 2, 100)}%"></u><s style="left:${clamp((c.caps[k] - 40) / 70 * 100, 2, 100)}%"></s></i><small>${can(k) ? T('costs {n}', { n: cost(c.vals[k]) }) : c.vals[k] >= c.caps[k] ? T('maxed') : ''}</small><b>${c.vals[k]}</b></button>`).join('')}</div>${bd ? `<ul class="bdg">${bd}</ul>` : ''}</div>
      <div><h2>${league(my.lg).name}</h2><table><thead><tr><th></th><th>${T('Club')}</th>${['P#', 'W#', 'D#', 'L#', 'GD#', 'Pts#'].map(x => `<th>${T(x)}</th>`).join('')}</tr></thead><tbody>${t.map((x, i) => `<tr class="${x.id === c.club ? 'mine' : ''}"><td>${i + 1}</td><td>${crest(club(x.id))}${club(x.id).name}</td><td>${x.p}</td><td>${x.w}</td><td>${x.d}</td><td>${x.l}</td><td>${x.gd}</td><td><b>${x.pt}</b></td></tr>`).join('')}</tbody></table>
      <p class="dim">${c.eu ? (c.fix.some((x, i) => x.r >= 0 && i >= c.week) ? T('Your road in the {c} is open.', { c: DP.NAMES.cup }) : c.out ? T('{c} is over for this season.', { c: DP.NAMES.cup }) : '') : T('Finish in the top two to play in the {c} next season.', { c: DP.NAMES.cup })}</p>
      <dl class="tot"><div><dd>${c.tot.m}</dd><dt>${T('matches')}</dt></div><div><dd>${c.tot.g}</dd><dt>${T('goals')}</dt></div><div><dd>${c.tot.a}</dd><dt>${T('assists')}</dt></div><div><dd>${c.s.m ? n1(c.s.r / c.s.m) : '–'}</dd><dt>${T('rating')}</dt></div><div><dd>${c.cups.length}</dd><dt>${T('awards')}</dt></div></dl>
      ${c.res.length ? `<p class="dim">${T('This season: {n}', { n: c.res.map(r => `${club(r[0]).name} ${r[1]}-${r[2]}`).join(', ') })}</p>` : ''}<button type="button" class="txt" id="rt">${T('Retire')}</button></div></section>`;
    app.querySelectorAll('.sts button').forEach(b => { b.onclick = () => { const k = b.dataset.k; if (!can(k)) return; c.sp -= cost(c.vals[k]); c.vals[k]++; Snd.place(90); save(); career(); const n = app.querySelector(`[data-k="${k}"]`); n && n.focus({ preventScroll: true }); }; });
    const on = (id, fn) => { const e = app.querySelector(id); if (e) e.onclick = fn; }; on('#pl', playMatch); on('#sm', () => finishMatch(sim(), true)); on('#bn', () => finishMatch(sim(true), true));
    on('#rt', () => ask(`<h2>${T('Retire this player?')}</h2><p>${T('{n} ends the career and moves to the hall of fame. This cannot be undone.', { n: esc(c.name) })}</p><button type="button" class="alt" data-n>${T('Cancel')}</button><button type="button" class="go" data-y>${T('Retire')}</button>`, b => { b.querySelector('[data-n]').onclick = shut; b.querySelector('[data-y]').onclick = () => { shut(); toHall(c); D.career = null; save(); location.hash = 'hall'; }; }));
  }

  function playMatch() {
    const c = D.career, f = c.fix[c.week], opp = club(f.o), my = club(c.club), label = f.r >= 0 ? round(f.r) : fixName(c, f);
    DP.Play.start({
      eleven: true, pos: c.pos, lvl: hardness(opp), clubLvl: hardness(my), stats: c.vals, look: c.look, name: c.name, club: my, opp,
      score: m => `<span>${crest(my)}${my.name}</span><b>${m.gf}</b><em>${label}</em><b>${m.ga}</b><span class="r">${opp.name}${crest(opp)}</span>`,
      tag: T('Against {n}, {l}', { n: opp.name, l: f.r >= 0 ? fixName(c, f) : `${league(my.lg).name}, ${label}` }), quitText: T('Leave the match, simulate the rest'),
      onQuit: m => { const M = read(m), rest = sim(false, (90 - m.minute) / 90); ['gf', 'ga', 'g', 'a'].forEach(k => { M[k] += rest[k]; }); M.sh = null; finishMatch(M); },
      onEnd: m => finishMatch(read(m))
    });
  }
  const read = m => ({ gf: m.gf, ga: m.ga, g: m.g, a: m.a, rate: m.rating, pts: m.pts, sub: m.subbedOut, why: m.why, green: m.greenTotal, poss: m.getPossessionPct(), sh: [m.stats.myShots, m.stats.oppShots], tasks: m.contracts.map(t => [t.title, t.done, Math.min(t.n, t.get(m)), t.n]) });
  // Simulated matches: expected goals come from the strength of both teams
  const poisson = L => { let k = 0, p = Math.exp(-L), s = p; const u = rnd(); while (u > s && k < 8) { k++; p *= L / k; s += p; } return k; }, goals = (a, b, t = 1) => [poisson(clamp(1.4 + (a - b) * 0.09, 0.3, 3.6) * t), poisson(clamp(1.4 + (b - a) * 0.09, 0.3, 3.6) * t)];
  const SHARE = { ST: [0.5, 0.14], CAM: [0.28, 0.34], WNG: [0.33, 0.3], CM: [0.16, 0.28] };
  function sim(bench, part = 1) {
    const c = D.career, my = club(c.club), opp = club(c.fix[c.week].o), o = overall(c), [gf, ga] = goals(my.ovr + (bench ? -3 : clamp((o - 82) * 0.35, -4, 6)), opp.ovr, part), M = { gf, ga, g: 0, a: 0, rate: 6, pts: 0, sim: true, bench, tasks: [] };
    if (bench) return M; const S = SHARE[c.pos]; for (let i = 0; i < gf; i++) { const u = rnd(); if (u < S[0]) M.g++; else if (u < S[0] + S[1]) M.a++; }
    const p = clamp(0.62 + (o - 82) * 0.015 - hardness(opp) * 0.12, 0.3, 0.88); M.tasks = DP.TASKS[c.pos].map(t => [t.title, rnd() < p, null, t.n]);
    M.rate = clamp(5.9 + M.g * 0.9 + M.a * 0.6 + M.tasks.filter(t => t[1]).length * 0.3 + rnd() * 0.6 - ga * 0.1, 4, 10); M.pts = Math.round((M.g * 250 + M.a * 200 + 300 + rnd() * 300) / 10) * 10; return M;
  }
  function result(t, a, b, x, y) { const A = t[a], B2 = t[b]; A.p++; B2.p++; A.gd += x - y; B2.gd += y - x; x > y ? (A.w++, B2.l++) : x < y ? (B2.w++, A.l++) : (A.d++, B2.d++); }
  function finishMatch(M, quiet) {
    DP.Play.stop(); const c = D.career, f = c.fix[c.week], opp = club(f.o), cup = f.r >= 0; let pen = '', through = M.gf > M.ga;
    if (cup && M.gf === M.ga) { through = rnd() < clamp(0.5 + (c.vals.mentality - 80) * 0.01, 0.35, 0.75); pen = through ? T('You went through on penalties.') : T('You went out on penalties.'); }
    if (cup) { if (!through) { c.out = true; c.fix = c.fix.filter((x, i) => i <= c.week || x.r < 0); } else if (f.r === 2) c.cups.push([c.season, 'cup']); }
    else { result(c.table, c.club, opp.id, M.gf, M.ga); const rest = Object.keys(c.table).filter(x => x !== c.club && x !== opp.id).sort(() => rnd() - 0.5); for (let i = 0; i + 1 < rest.length; i += 2) result(c.table, rest[i], rest[i + 1], ...goals(club(rest[i]).ovr, club(rest[i + 1]).ovr)); }
    // Required tasks: two done gives training points, otherwise a warning, then one match out
    const did = M.tasks.filter(t => t[1]).length, ok = did >= 2; let sp = 0, note = '';
    if (M.bench) { c.bench = false; note = T('You did not play this one. You are back in the squad for the next match.'); }
    else {
      if (ok) { sp = 1 + (through ? 1 : 0) + (M.rate >= 8 ? 1 : 0) + (did === 3 ? 1 : 0); c.miss = 0; } else if (++c.miss >= 2) { c.miss = 0; c.bench = true; note = T('Second match in a row without your tasks. You are dropped for the next one.'); } else note = T('No training points, you did not complete two required tasks. Once more and you are dropped.');
      c.sp += sp; c.tot.m++; c.tot.g += M.g; c.tot.a += M.a; c.tot.pts += Math.max(0, M.pts); c.s.m++; c.s.g += M.g; c.s.a += M.a; c.s.r += M.rate;
    }
    c.res.push([opp.id, M.gf, M.ga]); c.week++; save();
    const head = cup ? (through ? (f.r === 2 ? T('The cup is yours') : T('You go through')) : T('You are out')) : M.gf > M.ga ? T('You won') : M.gf < M.ga ? T('You lost') : T('Draw'); if (!quiet) Snd.whistle(); modal.dataset.x = 'no';
    ask(`<p class="tag">${T('Full time against {n}', { n: opp.name })}</p><h2>${head}</h2><p class="fs">${M.gf} - ${M.ga}</p>${pen ? `<p>${pen}</p>` : ''}${M.sub ? `<p class="why">${M.why}</p>` : ''}
      ${M.tasks.length ? `<ul class="need">${M.tasks.map(t => `<li class="${t[1] ? 'ok' : 'no'}">${t[0]}<b>${t[2] == null ? (t[1] ? T('Done') : T('Missed')) : `${t[2]}/${t[3]}`}</b></li>`).join('')}</ul>` : ''}
      ${M.bench ? '' : `<ul class="led"><li><span>${T('Rating')}</span><b>${n1(M.rate)}</b></li><li><span>${T('Goals, assists')}</span><b>${M.g}, ${M.a}</b></li>${M.sh ? `<li><span>${T('Shots, possession')}</span><b>${M.sh[0]} - ${M.sh[1]}, ${T('{n}%', { n: M.poss })}</b></li><li><span>${T('Green shots and dribbles')}</span><b>${M.green}</b></li>` : ''}<li><span>${T('Training points')}</span><b>+${sp}</b></li></ul>`}${note ? `<p class="why">${note}</p>` : ''}<button type="button" class="go">${T('Continue')}</button>`, b => { b.querySelector('.go').onclick = () => { modal.dataset.x = ''; shut(); c.week >= c.fix.length ? seasonEnd() : career(); scrollTo(0, 0); }; });
  }
  function offers(c, r, won) {
    const my = club(c.club), rep = overall(c) + (r - 7) * 3 + won.length * 1.5 - 6, out = [], far = DP.CLUBS.filter(x => x.lg !== my.lg && x.ovr <= rep && x.ovr >= my.ovr - 5).map(x => [x, x.ovr + rnd() * 5]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    for (const x of far) if (out.length < 3 && !out.some(y => y.lg === x.lg)) out.push(x);
    const near = DP.CLUBS.filter(x => x.lg === my.lg && x.id !== my.id && x.ovr > my.ovr && x.ovr <= rep + 2).sort((a, b) => b.ovr - a.ovr)[0]; if (near) out.splice(2, 1, near); return out;
  }
  function seasonEnd() {
    const c = D.career, my = club(c.club), t = pos(c), p = t.findIndex(x => x.id === c.club) + 1, r = c.s.m ? c.s.r / c.s.m : 6, old = c.age >= 33;
    if (!c.end) { // keep the same result and offers if the page is reloaded
      const won = []; if (p === 1) won.push('league:' + my.lg); if (c.s.g >= 13) won.push('Top scorer'); if (c.s.a >= 8) won.push('Most assists'); if (r >= 8.6) won.push('Player of the year');
      const cupWon = c.cups.some(x => x[0] === c.season && x[1] === 'cup'); won.forEach(w => c.cups.push([c.season, w])); const all = [...won, ...(cupWon ? ['cup'] : [])];
      if (all.length) DP.KEYS.forEach(k => { c.caps[k] = Math.max(c.caps[k], Math.min(99, c.caps[k] + 1)); });
      if (c.age >= 30) ['pace', 'agility'].forEach(k => { c.vals[k] = Math.max(50, c.vals[k] - 2); });
      c.end = { all, off: old ? [] : offers(c, r, all).map(x => x.id) }; save();
    }
    const { all, off } = c.end; modal.dataset.x = 'no';
    ask(`<p class="tag">${T('Season {n} is over, {l}', { n: c.season, l: league(my.lg).name })}</p><h2>${T('You finished in position {n}', { n: p })}</h2><ul class="led"><li><span>${T('Matches, goals, assists')}</span><b>${c.s.m}, ${c.s.g}, ${c.s.a}</b></li><li><span>${T('Average rating')}</span><b>${n1(r)}</b></li>${all.map(w => `<li class="cup"><span>${award(w)}</span><b>${T('Won')}</b></li>`).join('')}</ul>${all.length ? `<p class="dim">${T('You won an award, so every training cap went up by 1.')}</p>` : ''}${old ? `<p>${T('{n} turns 34. Time to hang up the boots.', { n: esc(c.name) })}</p><button type="button" class="go" data-r>${T('Close the career')}</button>` : `${c.age >= 30 ? `<p class="dim">${T('Age is catching up: pace and agility drop by 2.')}</p>` : ''}<p class="lb">${off.length ? T('Offers are in, where next?') : T('No offers this season.')}</p><div class="cl">${[c.club, ...off].map((id, i) => { const x = club(id); return `<button type="button" data-c="${id}">${crest(x)}<b>${x.name}</b><small>${i ? T('{l}, strength {n}', { l: league(x.lg).name, n: x.ovr }) : T('Stay, strength {n}', { n: x.ovr })}</small></button>`; }).join('')}</div>`}`, b => {
      b.querySelectorAll('[data-c]').forEach(x => { x.onclick = () => { const id = x.dataset.c; c.eu = id === c.club ? p <= 2 : club(id).ovr >= 84; c.club = id; c.age++; c.season++; c.out = false; c.end = null; newSeason(); save(); modal.dataset.x = ''; shut(); career(); scrollTo(0, 0); }; });
      const q = b.querySelector('[data-r]'); if (q) q.onclick = () => { modal.dataset.x = ''; shut(); toHall(c); D.career = null; save(); location.hash = 'hall'; };
    });
  }

  /* ---------- Hall of fame ---------- */
  const legacy = c => c.tot.g * 3 + c.tot.a * 2 + c.cups.length * 30 + Math.round(c.tot.pts / 500), title = s => s >= 900 ? T('Greatest of all time') : s >= 550 ? T('National legend') : s >= 280 ? T('League star') : s >= 100 ? T('Club servant') : T('Local hero');
  function toHall(c) { D.hall.push({ name: c.name, look: c.look, club: c.club, ovr: overall(c), m: c.tot.m, g: c.tot.g, a: c.tot.a, cups: c.cups.length, s: legacy(c) }); D.hall.sort((a, b) => b.s - a.s); D.hall = D.hall.slice(0, 20); }
  function hall() { app.innerHTML = `<section class="in pg"><h1>${T('Hall of fame')}</h1>${D.hall.length ? `<ol class="hall">${D.hall.map((h, i) => `<li><em>${i + 1}</em><img alt="" src="${DP.portraitOf({ club: club(h.club), look: h.look })}"><div><b>${esc(h.name)}</b><span>${title(h.s)}</span></div><p>${T('{m} matches, {g} goals, {a} assists, {c} awards', { m: h.m, g: h.g, a: h.a, c: h.cups })}</p><strong>${num(h.s)}</strong></li>`).join('')}</ol><p class="dim">${T('Legacy points: goal 3, assist 2, award 30, and 1 for every 500 match points.')}</p>` : `<p>${T('It is empty here. Finish a career and your player moves in.')}</p><a class="go" href="#career">${T('Go to career')}</a>`}</section>`; }

  /* ---------- Challenges ---------- */
  function levels() {
    const src = D.career || D.build, tot = Object.values(D.levels).reduce((a, b) => a + b, 0), open = DP.LEVELS.findIndex(l => !D.levels[l.n]), max = open < 0 ? DP.LEVELS.length : open + 1;
    app.innerHTML = `<section class="in pg"><h1>${T('Challenges')}</h1><p>${T('{n} / 60 stars.', { n: tot })} ${src ? T('Playing with {n} (overall {o}).', { n: D.career ? esc(D.career.name) : T('the last player you built'), o: D.career ? overall(D.career) : D.build.ovr }) : T('No player yet, so you use a ready-made one rated 80.')}</p><div class="lv">${DP.LEVELS.map(l => { const s = D.levels[l.n] || 0, lock = l.n > max; return `<button type="button" data-n="${l.n}" class="${lock ? 'lock' : s ? 'won' : 'next'}" ${lock ? 'disabled' : ''}><em>${l.n}</em><b>${l.name}</b><small>${DP.SCENES[l.type].name}</small><span class="stars" aria-label="${T('{n} stars', { n: s })}">${[1, 2, 3].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</span></button>`; }).join('')}</div></section>`;
    app.querySelectorAll('.lv button').forEach(b => { b.onclick = () => playLevel(+b.dataset.n); });
  }
  function playLevel(n) {
    const l = DP.LEVELS[n - 1], c = D.career, my = club(c ? c.club : 'tr5'), opp = DP.CLUBS.filter(x => x.id !== my.id)[(n * 5) % 47]; Snd.click();
    DP.Play.start({ type: l.type, lvl: l.lvl, mir: l.mir, stats: c ? c.vals : D.build ? D.build.vals : Object.fromEntries(DP.KEYS.map(k => [k, 80])), look: c ? c.look : D.build ? D.build.look : { skin: 1, hair: 0, cut: 0 }, name: c ? c.name : T('Number Nine'), club: my, opp, retry: true, nextText: n < 20 ? T('Next challenge') : T('Challenge list'), quitText: T('Challenge list'), tag: T('Challenge {n} / 20', { n }), score: () => `<span class="lvn">${T('Challenge {n}', { n })}</span><b>${l.name}</b>`,
      onResult: m => { if (m.stars > (D.levels[n] || 0)) { D.levels[n] = m.stars; save(); } }, onQuit: () => { DP.Play.stop(); levels(); }, onEnd: m => { if (m.ok && n < 20) playLevel(n + 1); else { DP.Play.stop(); levels(); } } });
  }

  /* ---------- About ---------- */
  function about() {
    const row = (h, t) => `<div><h3>${T(h)}</h3><p>${T(t)}</p></div>`, friends = DP.EDITION === 'friends';
    app.innerHTML = `<section class="in pg abt"><h1>${T('About SoccerTO')}</h1><p class="big">${T('SoccerTO is a free football game that runs in the browser. You build one footballer out of nine parts and take him from a first match to the top of Europe.')}</p>
      <h2>${T('Who made it')}</h2><p>${T('SoccerTO was made by two computer engineering students with the help of artificial intelligence tools such as Claude and Gemini.')}</p>
      <h2>${T('Legal notes')}</h2><div class="lgl">${row('Names', friends ? 'This is the private edition for friends. It contains the names of real players, clubs, leagues and cups. Ratings are our own guesses. Use the public edition for anything you share openly.' : 'All clubs, leagues and cups in this game are invented. Player names are invented too, and some are playful puns. Any likeness to a real person or organisation is not a statement about them.')}
      ${row('No affiliation', 'SoccerTO is an independent student project. It is not connected with, endorsed by or sponsored by any player, club, league, federation, broadcaster, game publisher or AI company.')}
      ${row('Trademarks', 'All names and trademarks belong to their owners. The game uses no real logos, crests or photos.')}
      ${row('Artwork, sound and fonts', 'All drawings, sounds and music are generated by the game\'s own code. The Jersey and Barlow fonts are used under the SIL Open Font License.')}
      ${row('Privacy', 'The game asks for no account, sets no cookies and has no ads or trackers. Your progress, language and sound choice are stored only in this browser. The site that hosts the game may keep its own server logs.')}
      ${row('The game as it is', 'SoccerTO is offered free of charge and as is, with no guarantee that it is free of errors. It involves no real money, bets or prizes.')}</div></section>${footer()}`;
  }

  /* ---------- Language ---------- */
  const ls = document.getElementById('lang');
  ls.innerHTML = DP.LANGS.map(([id, n]) => `<option value="${id}">${n}</option>`).join(''); ls.value = DP.lang;
  function statics() { // fixed texts in index.html
    document.documentElement.lang = DP.lang; showMute();
    document.querySelectorAll('[data-i]').forEach(e => { e.textContent = T(e.dataset.i); });
    document.querySelectorAll('[data-l]').forEach(e => { e.setAttribute('aria-label', T(e.dataset.l)); });
  }
  ls.onchange = () => { DP.setLang(ls.value); statics(); if (spinning) return; const y = scrollY; route(); scrollTo(0, y); };

  /* ---------- Routing ---------- */
  const R = { home, player: builder, career, challenges: levels, hall, about };
  function route() { const h = location.hash.slice(1), k = R[h] ? h : 'home'; demo = null; if (DP.Play.m) DP.Play.stop(); modal.dataset.x = ''; shut(); document.querySelectorAll('.nav a').forEach(a => a.getAttribute('href') === '#' + k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); R[k](); scrollTo(0, 0); if (k === 'career' && D.career && D.career.week >= D.career.fix.length) seasonEnd(); }
  addEventListener('hashchange', route); addEventListener('resize', () => { if (demo) demo.resize(); });
  // Start when the pixel font is ready (wait 1.2 s at most)
  Promise.race([document.fonts ? document.fonts.load('16px "Jersey 10"', 'AıİŞşĞğ').catch(() => {}) : 0, new Promise(r => setTimeout(r, 1200))]).then(() => { statics(); route(); });
})();
