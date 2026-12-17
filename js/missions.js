/* TASKS: three required tasks per match, live instructions from the coach, streaks and position discipline. */
(function (root) {
  const DP = root.DP = root.DP || {};
  const T = (s, p) => DP.T(s, p);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------- Live instructions ---------- */
  const DIRECTIVES = {
    one_two: {
      id: 'one_two', kind: 'att', get title() { return DP.T('One-two'); },
      get desc() { return DP.T('Pass to a teammate and get it back within 6 s'); },
      target: 1, time: 42, pts: 170, rating: 0.45, roles: ['CAM', 'ST']
    },
    tiki_taka: {
      id: 'tiki_taka', kind: 'att', get title() { return DP.T('Passing triangle'); },
      get desc() { return DP.T('Complete 3 passes to teammates'); },
      target: 3, time: 44, pts: 150, rating: 0.38, roles: ['CM', 'CAM']
    },
    switch_play: {
      id: 'switch_play', kind: 'att', get title() { return DP.T('Switch play'); },
      get desc() { return DP.T('Send 1 long pass to the other wing'); },
      target: 1, time: 45, pts: 175, rating: 0.42, roles: ['CM', 'WNG']
    },
    counter_run: {
      id: 'counter_run', kind: 'att', get title() { return DP.T('Fast break'); },
      get desc() { return DP.T('Carry the ball far into their half'); },
      target: 1, time: 42, pts: 165, rating: 0.40, roles: ['WNG', 'ST']
    },
    box_entry: {
      id: 'box_entry', kind: 'att', get title() { return DP.T('Box raid'); },
      get desc() { return DP.T('Receive the ball in their box while onside'); },
      target: 1, time: 40, pts: 155, rating: 0.36, roles: ['ST', 'WNG']
    },
    cutback_pass: {
      id: 'cutback_pass', kind: 'att', get title() { return DP.T('Killer pass'); },
      get desc() { return DP.T('Find a teammate in the box with 1 pass'); },
      target: 1, time: 44, pts: 185, rating: 0.48, roles: ['WNG', 'CAM']
    },
    shot_target: {
      id: 'shot_target', kind: 'att', get title() { return DP.T('Test the keeper'); },
      get desc() { return DP.T('Get 1 shot on target'); },
      target: 1, time: 42, pts: 165, rating: 0.42, roles: ['ST', 'CAM']
    },
    beat_def: {
      id: 'beat_def', kind: 'att', get title() { return DP.T('Take him on'); },
      get desc() { return DP.T('Beat 1 defender with a well-timed dribble (E)'); },
      target: 1, time: 40, pts: 170, rating: 0.42, roles: ['WNG', 'ST']
    },
    gegenpress: {
      id: 'gegenpress', kind: 'def', get title() { return DP.T('Counter-press'); },
      get desc() { return DP.T('Win the ball or make an interception once'); },
      target: 1, time: 46, pts: 180, rating: 0.46, roles: ['CM', 'CAM']
    },
    hold_tempo: {
      id: 'hold_tempo', kind: 'att', get title() { return DP.T('Control the tempo'); },
      get desc() { return DP.T('Complete 3 passes in a row without losing it'); },
      target: 3, time: 44, pts: 165, rating: 0.40, roles: ['CM']
    }
  };

  /* ---------- Required tasks by position ---------- */
  const CONTRACT_TEMPLATES = {
    ST: [
      { id: 'c_goal',  get title() { return DP.T('Score a goal'); },                       n: 1, get: m => m.g, pts: 240 },
      { id: 'c_shots', get title() { return DP.T('Shots on target'); },             n: 2, get: m => m.stats.myOnTarget, pts: 180 },
      { id: 'c_box',   get title() { return DP.T('Touches in the box'); },   n: 3, get: m => m.stats.heroBox, pts: 180 }
    ],
    CAM: [
      { id: 'c_con',   get title() { return DP.T('Goal or assist'); },              n: 1, get: m => m.g + m.a, pts: 240 },
      { id: 'c_pass',  get title() { return DP.T('Completed passes'); },                 n: 7, get: m => m.stats.heroPassesOk, pts: 180 },
      { id: 'c_key',   get title() { return DP.T('Passes into the box'); },            n: 2, get: m => m.stats.heroKey, pts: 200 }
    ],
    WNG: [
      { id: 'c_drib',  get title() { return DP.T('Men beaten'); },                     n: 3, get: m => m.stats.heroDribbles, pts: 200 },
      { id: 'c_key',   get title() { return DP.T('Passes or crosses into the box'); }, n: 2, get: m => m.stats.heroKey, pts: 200 },
      { id: 'c_con',   get title() { return DP.T('Goal or assist'); },              n: 1, get: m => m.g + m.a, pts: 240 }
    ],
    CM: [
      { id: 'c_pass',  get title() { return DP.T('Completed passes'); },                 n: 9, get: m => m.stats.heroPassesOk, pts: 200 },
      { id: 'c_tack',  get title() { return DP.T('Tackles or interceptions'); },    n: 2, get: m => m.stats.heroTackles, pts: 200 },
      { id: 'c_sw',    get title() { return DP.T('Long switch of play'); },    n: 1, get: m => m.stats.heroSwitch, pts: 180 }
    ]
  };
  DP.TASKS = CONTRACT_TEMPLATES;

  /* ---------- Where each position should be ---------- */
  function idealBand(m) {
    const F = DP.FIELD, b = m.ball;
    const myBall = b.touchTeam === 'my';
    const ballBandY = clamp(b.y, 120, F.full - 120);

    if (m.pos === 'ST') {
      return {
        minY: myBall ? Math.max(70, m.offsideY - 12) : 220,
        maxY: myBall ? Math.min(F.half + 90, ballBandY + 120) : F.half + 150,
        minX: -230, maxX: 230,
        lowMsg: T('Coach: you dropped too deep, join the attack!'),
        highMsg: T('Coach: don\'t wait offside, hold the line!')
      };
    }
    if (m.pos === 'CAM') {
      return {
        minY: myBall ? 130 : 280,
        maxY: myBall ? F.half + 180 : F.full - 210,
        minX: -240, maxX: 240,
        lowMsg: T('Coach: leave the centre-backs, move up into the ten space!'),
        highMsg: T('Coach: help the midfield, the space between the lines is empty!')
      };
    }
    if (m.pos === 'WNG') {
      return {
        minY: myBall ? 90 : 250,
        maxY: myBall ? F.half + 190 : F.full - 180,
        minX: -90, maxX: F.W, // mostly right wing, cutting inside is fine
        lowMsg: T('Coach: you are too deep, push up the wing!'),
        highMsg: T('Coach: help your side in defence!'),
        sideMsg: T('Coach: don\'t leave your wing, go wide right!')
      };
    }
    // CM
    return {
      minY: myBall ? 190 : 300,
      maxY: myBall ? F.full - 180 : F.full - 130,
      minX: -250, maxX: 250,
      lowMsg: T('Coach: don\'t get stuck in the box, run the midfield!'),
      highMsg: T('Coach: you are too far up, the centre is empty!')
    };
  }

  const Missions = {
    init(m) {
      const tpl = CONTRACT_TEMPLATES[m.pos] || CONTRACT_TEMPLATES.ST;
      m.contracts = tpl.map(c => ({ ...c, done: false }));
      m.mission = null;
      m.missionCd = 5.5;
      m.missionsDone = 0;
      m.missionStreak = 0;
      m.maxStreak = 0;
      m.recentMissions = [];
      m.clutchHalf1 = false;
      m.clutchHalf2 = false;

      // Trackers for one-twos, fast breaks and passing streaks
      m.track = {
        wallPassTarget: null,
        wallPassTimer: 0,
        carryStartY: null,
        cleanPassChain: 0
      };

      // Position discipline: now and then the coach sends a reminder
      m.posDiscipline = 1.0;
      m.outOfPosTime = 0;
      m.coachAlertCd = 9.0;
      m.coachAlert = null; // { txt, dirX, dirY, timer }
      m.goodPosTimer = 0;
    },

    streakMult(streak) {
      if (streak >= 4) return 2.0;
      if (streak === 3) return 1.6;
      if (streak === 2) return 1.3;
      return 1.0;
    },

    /* ---------- Choose the next instruction ---------- */
    pickNext(m) {
      // Key moment: minute 36-43 in the first half or 74-86 in the second
      const isClutch1 = m.half === 1 && !m.clutchHalf1 && m.minute >= 36 && m.minute <= 43;
      const isClutch2 = m.half === 2 && !m.clutchHalf2 && m.minute >= 74 && m.minute <= 86;
      const isClutch = isClutch1 || isClutch2;
      if (isClutch1) m.clutchHalf1 = true;
      if (isClutch2) m.clutchHalf2 = true;

      const trailing = m.gf < m.ga;
      const leadingLate = m.gf > m.ga && m.minute >= 66;

      // Fits the position and was not one of the last two
      let pool = Object.values(DIRECTIVES).filter(d => d.roles.includes(m.pos) && !m.recentMissions.includes(d.id));
      if (!pool.length) pool = Object.values(DIRECTIVES).filter(d => d.roles.includes(m.pos));

      // Weight by match situation
      const weighted = [];
      for (const d of pool) {
        let w = 2;
        if (trailing && (d.id === 'shot_target' || d.id === 'box_entry' || d.id === 'cutback_pass' || d.id === 'counter_run')) w += 4;
        if (leadingLate && (d.id === 'hold_tempo' || d.id === 'gegenpress' || d.id === 'tiki_taka')) w += 4;
        if (isClutch && (d.id === 'shot_target' || d.id === 'cutback_pass' || d.id === 'one_two' || d.id === 'gegenpress')) w += 4;
        if (m.ball.touchTeam === 'opp' && d.id === 'gegenpress') w += 2;
        for (let i = 0; i < w; i++) weighted.push(d);
      }

      const chosen = weighted[Math.floor(m.rng() * weighted.length)] || DIRECTIVES.tiki_taka;
      m.recentMissions.push(chosen.id);
      if (m.recentMissions.length > 2) m.recentMissions.shift();

      const streakPrefix = m.missionStreak >= 2 ? T('Streak {n}:', { n: m.missionStreak }) + ' ' : '';
      const clutchPrefix = isClutch ? T('KEY MOMENT:') + ' ' : '';

      m.mission = {
        id: chosen.id,
        kind: chosen.kind,
        clutch: isClutch,
        title: clutchPrefix + streakPrefix + chosen.title,
        rawTitle: chosen.title,
        desc: chosen.desc,
        target: chosen.target,
        cur: 0,
        timeLeft: isClutch ? chosen.time + 6 : chosen.time,
        maxTime: isClutch ? chosen.time + 6 : chosen.time,
        pts: chosen.pts * (isClutch ? 2 : 1),
        rating: chosen.rating * (isClutch ? 1.4 : 1)
      };

      if (isClutch) {
        m.showBanner(T('KEY MOMENT TASK! (2x)'), `${chosen.title}: ${chosen.desc}`, '#ffe04a');
      }
      m.announce(T('Coach\'s task: {t}. {d}', { t: chosen.title, d: chosen.desc }));
      m.track.cleanPassChain = 0;
    },

    /* ---------- Progress and rewards ---------- */
    progress(m, id, amount = 1) {
      if (!m.mission || m.mission.id !== id) return;
      m.mission.cur = Math.min(m.mission.target, m.mission.cur + amount);
      if (m.mission.cur < m.mission.target) return;

      const done = m.mission;
      m.mission = null;
      m.missionCd = 6.5;
      m.missionsDone++;
      m.missionStreak++;
      if (m.missionStreak > m.maxStreak) m.maxStreak = m.missionStreak;

      const mult = this.streakMult(m.missionStreak);
      const rewardPts = Math.round((done.pts * mult) / 5) * 5;

      // Rewards: energy, trust, momentum, points and rating
      m.trust = clamp(m.trust + 0.11, 0.2, 1);
      m.energy = clamp(m.energy + 18, 0, 100);
      m.pushMomentum(done.clutch ? 0.26 : 0.16);
      m.add(rewardPts, done.clutch ? T('KEY MOMENT!') : T('Task ✓ (x{n})', { n: DP.n1(mult) }));
      m.rate(done.rating, done.rawTitle + ' ✓');

      if (DP.Audio) DP.Audio.play('win', 0.45);

      // Bonus for three in a row
      if (m.missionStreak === 3) {
        m.add(220, T('COACH\'S FAVOURITE!'));
        m.showBanner(T('3 TASKS IN A ROW!'), T('Coach\'s favourite, +220 points. The team plays for you!'), '#8dff6a');
        m.announce(T('Three perfect tasks in a row! The coach is delighted!'));
      } else if (done.clutch) {
        m.showBanner(T('KEY MOMENT DONE!'), T('+{n} points. The crowd is on its feet!', { n: rewardPts }), '#ffe04a');
      } else {
        m.announce(T('Task done: {t}. Streak: {s} (+{n} points)', { t: done.rawTitle, s: m.missionStreak, n: rewardPts }));
      }
    },

    /* ---------- Match event hooks ---------- */
    onHeroPassSent(m, targetMate, dx, dy) {
      if (targetMate) {
        m.track.wallPassTarget = targetMate;
        m.track.wallPassTimer = 6.0;
      }
      // Switch of play: a pass that travels far sideways
      if (Math.abs(dx) >= 185) {
        m.track.pendingSwitch = true;
      } else {
        m.track.pendingSwitch = false;
      }
    },

    onHeroPassCompleted(m, receiver) {
      const F = DP.FIELD;
      m.stats.heroPassesOk++;
      m.track.cleanPassChain++;
      this.progress(m, 'tiki_taka', 1);
      if (m.mission && m.mission.id === 'hold_tempo') {
        this.progress(m, 'hold_tempo', 1);
      }
      if (m.track.pendingSwitch) {
        m.track.pendingSwitch = false;
        m.stats.heroSwitch++;
        this.progress(m, 'switch_play', 1);
        m.say(T('Play switched!'), receiver.x, receiver.y - 12, '#7fe3ff');
      }
      if (receiver.y < F.boxD + 44 && Math.abs(receiver.x) < F.boxW + 12) {
        m.stats.heroKey++;
        this.progress(m, 'cutback_pass', 1);
      }
    },

    onHeroReceivedBall(m, fromPlayer) {
      const F = DP.FIELD;
      // One-two
      if (fromPlayer && m.track.wallPassTarget === fromPlayer && m.track.wallPassTimer > 0) {
        m.track.wallPassTarget = null;
        m.track.wallPassTimer = 0;
        this.progress(m, 'one_two', 1);
        m.add(55, T('One-two!'));
        m.rate(0.14);
      }
      // Onside entry into the box
      if (m.hero.y < F.boxD + 8 && Math.abs(m.hero.x) < F.boxW) {
        m.stats.heroBox++;
        this.progress(m, 'box_entry', 1);
      }
      // Start point of a fast break
      m.track.carryStartY = m.hero.y;
    },

    onHeroTurnover(m) {
      m.track.cleanPassChain = 0;
      m.track.carryStartY = null;
      if (m.mission && m.mission.id === 'hold_tempo' && m.mission.cur > 0) {
        m.mission.cur = 0;
        m.say(T('Streak broken!'), m.hero.x, m.hero.y - 10, '#ff8d7e');
      }
    },

    /* ---------- Position discipline ---------- */
    updateDiscipline(m, dt) {
      if (m.coachAlert) {
        m.coachAlert.timer -= dt;
        if (m.coachAlert.timer <= 0) m.coachAlert = null;
      }
      if (m.coachAlertCd > 0) m.coachAlertCd -= dt;

      // No reminders on the ball or at restarts
      if (m.heroHas || m.stoppage > 0 || (m.kickoffState && m.kickoffState.active)) {
        m.outOfPosTime = Math.max(0, m.outOfPosTime - dt * 2);
        return;
      }

      const h = m.hero;
      const band = idealBand(m);
      let msg = null;
      if (h.y > band.maxY + 45) msg = band.lowMsg;
      else if (h.y < band.minY - 45) msg = band.highMsg;
      else if (band.sideMsg && (h.x < band.minX - 55 || h.x > band.maxX + 55)) msg = band.sideMsg;

      if (msg) {
        m.outOfPosTime += dt;
        m.goodPosTimer = 0;
        m.posDiscipline = clamp(m.posDiscipline - dt * 0.08, 0, 1);

        // Remind after 4.8 s out of position
        if (m.outOfPosTime >= 4.8 && m.coachAlertCd <= 0) {
          m.coachAlertCd = 16.5;
          m.coachAlert = { txt: msg, timer: 3.4 };
          m.say(T('Back to your position!'), h.x, h.y - 14, '#ffe04a');
          m.announce(msg);
          if (m.outOfPosTime >= 9.5) m.rate(-0.08);
        }
      } else {
        if (m.outOfPosTime >= 4.8) {
          // Back in position
          m.say(T('Position ✓'), h.x, h.y - 12, '#8dff6a');
          m.rate(0.06);
        }
        m.outOfPosTime = 0;
        m.coachAlert = null;
        m.posDiscipline = clamp(m.posDiscipline + dt * 0.14, 0, 1);
        m.goodPosTimer += dt;
        if (m.goodPosTimer >= 12.0) {
          m.goodPosTimer = 0;
          m.rate(0.05);
        }
      }
    },

    /* ---------- Every frame ---------- */
    update(m, dt) {
      if (m.track.wallPassTimer > 0) {
        m.track.wallPassTimer -= dt;
        if (m.track.wallPassTimer <= 0) m.track.wallPassTarget = null;
      }

      // Fast break check
      if (m.heroHas && m.track.carryStartY !== null) {
        const gained = m.track.carryStartY - m.hero.y;
        if (gained >= 145 && m.hero.y < DP.FIELD.half - 40) {
          m.track.carryStartY = null;
          this.progress(m, 'counter_run', 1);
        }
      }

      // Required tasks
      for (const c of m.contracts) {
        if (!c.done && c.get(m) >= c.n) {
          c.done = true;
          m.add(c.pts, T('Required task'));
          m.rate(0.32);
          const left = 2 - m.contracts.filter(x => x.done).length;
          m.showBanner(T('REQUIRED TASK DONE'), left > 0 ? T('{t}. {n} more needed', { t: c.title, n: left }) : T('{t}. You did your job', { t: c.title }), '#7fe3ff');
          m.announce(T('Required task done: {t}.', { t: c.title }));
        }
      }

      // Position discipline
      this.updateDiscipline(m, dt);

      if (m.stoppage > 0 || (m.kickoffState && m.kickoffState.active)) return;

      // Live instruction timer
      if (!m.mission) {
        m.missionCd -= dt;
        if (m.missionCd <= 0) this.pickNext(m);
        return;
      }

      const myBall = m.ball.touchTeam === 'my';
      // The clock of an attacking task runs slower while the other team has the ball, and the other way round
      const tickRate = (m.mission.kind === 'att' && !myBall) || (m.mission.kind === 'def' && myBall) ? 0.45 : 1.0;
      m.mission.timeLeft -= dt * tickRate;

      if (m.mission.timeLeft <= 0) {
        const failTitle = m.mission.rawTitle;
        const hadStreak = m.missionStreak >= 2;
        m.mission = null;
        m.missionCd = 6.5;
        m.missionStreak = 0;
        m.strikes++;
        m.trust = clamp(m.trust - 0.1, 0.2, 1);
        m.add(-45, T('Task missed'));
        m.rate(-0.22, hadStreak ? T('Streak broken!') : T('Task missed'));
        m.announce(T('Time ran out: {t}. A new instruction is coming.', { t: failTitle }));
        // Four warnings and a poor rating: substituted
        if (m.strikes >= m.maxStrikes && m.rating < 6.2) {
          m.subbedOut = true;
          m.rating = Math.min(m.rating, 4.9);
          m.finishMatch11(T('The coach substituted you for missing task after task.'));
        }
      }
    }
  };

  DP.Missions = Missions;
})(typeof window !== 'undefined' ? window : globalThis);
