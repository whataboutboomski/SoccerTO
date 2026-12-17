/* MATCH AI. Pitch 680 x 1040, role-based movement with and without the ball,
   a shared defensive line, offside awareness and a goalkeeper. */
(function (root) {
  const DP = root.DP = root.DP || {};
  const T = (s, p) => DP.T(s, p);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const hyp = Math.hypot;
  const CREEP = { my: 0.5, opp: 0.22 }, MISJUDGE = { my: 0.8, opp: 0.22 }; // how often AI players stray offside: about one per team and match

  /* ---------- Formations (half width 340, length 1040) ---------- */
  const FORMATIONS = DP.FORMATIONS = {
    '4-3-3': [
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
    ],
    '4-2-3-1': [
      { role: 'gk',  ax: 0,    ay: 1020 },
      { role: 'lb',  ax: -238, ay: 834 },
      { role: 'lcb', ax: -84,  ay: 868 },
      { role: 'rcb', ax: 88,   ay: 856 },
      { role: 'rb',  ax: 238,  ay: 826 },
      { role: 'lcm', ax: -90,  ay: 692 },
      { role: 'rcm', ax: 94,   ay: 676 },
      { role: 'lw',  ax: -234, ay: 472 },
      { role: 'cam', ax: 0,    ay: 452 },
      { role: 'rw',  ax: 234,  ay: 462 },
      { role: 'st',  ax: 0,    ay: 282 }
    ],
    '3-5-2': [
      { role: 'gk',  ax: 0,    ay: 1020 },
      { role: 'lb',  ax: -258, ay: 628 },
      { role: 'lcb', ax: -136, ay: 848 },
      { role: 'rcb', ax: 136,  ay: 842 },
      { role: 'rb',  ax: 258,  ay: 618 },
      { role: 'lcm', ax: -96,  ay: 658 },
      { role: 'rcm', ax: 100,  ay: 640 },
      { role: 'lw',  ax: -82,  ay: 316 },
      { role: 'cam', ax: 0,    ay: 858 },
      { role: 'rw',  ax: 84,   ay: 302 },
      { role: 'st',  ax: 0,    ay: 462 }
    ],
    '4-4-2': [
      { role: 'gk',  ax: 0,    ay: 1020 },
      { role: 'lb',  ax: -234, ay: 842 },
      { role: 'lcb', ax: -86,  ay: 866 },
      { role: 'rcb', ax: 90,   ay: 852 },
      { role: 'rb',  ax: 234,  ay: 834 },
      { role: 'lcm', ax: -92,  ay: 626 },
      { role: 'rcm', ax: 94,   ay: 608 },
      { role: 'lw',  ax: -250, ay: 552 },
      { role: 'cam', ax: -70,  ay: 318 },
      { role: 'rw',  ax: 250,  ay: 540 },
      { role: 'st',  ax: 72,   ay: 302 }
    ]
  };

  /* ---------- Geometry helpers ---------- */
  function segDist(px, py, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay;
    const len2 = vx * vx + vy * vy || 1;
    const t = clamp(((px - ax) * vx + (py - ay) * vy) / len2, 0, 1);
    return { dist: hyp(px - (ax + vx * t), py - (ay + vy * t)), t };
  }

  function laneRisk(ax, ay, bx, by, foes) {
    const L = hyp(bx - ax, by - ay);
    if (L < 14) return 0;
    let risk = 0;
    for (let i = 0; i < foes.length; i++) {
      const f = foes[i];
      if (f.stun > 0) continue;
      const s = segDist(f.x + f.vx * 0.22, f.y + f.vy * 0.22, ax, ay, bx, by);
      if (s.t > 0.08 && s.t < 0.94) {
        const corridor = 16 + s.t * 15;
        if (s.dist < corridor) risk += (1 - s.dist / corridor) * 1.2;
      }
    }
    return risk;
  }

  function spaceAt(x, y, foes) {
    let minD = 999;
    for (let i = 0; i < foes.length; i++) {
      const f = foes[i];
      if (f.role === 'gk') continue;
      const d = hyp(f.x - x, f.y - y);
      if (d < minD) minD = d;
    }
    return minD;
  }

  function findOpenPocket(cx, cy, radiusX, radiusY, foes, mates, self, F) {
    let bestX = clamp(cx, -F.W + 22, F.W - 22);
    let bestY = clamp(cy, 42, F.full - 42);
    let bestScore = -1e9;
    const offsets = [
      [0, 0], [-0.75, -0.45], [0.75, -0.45],
      [-0.9, 0.25], [0.9, 0.25], [-0.45, 0.8], [0.45, 0.8]
    ];
    for (let i = 0; i < offsets.length; i++) {
      const x = clamp(cx + offsets[i][0] * radiusX, -F.W + 22, F.W - 22);
      const y = clamp(cy + offsets[i][1] * radiusY, 42, F.full - 42);
      const oppSpace = Math.min(150, spaceAt(x, y, foes));
      let matePenalty = 0;
      for (let j = 0; j < mates.length; j++) {
        const mt = mates[j];
        if (mt === self || mt.role === 'gk') continue;
        const dm = hyp(mt.x - x, mt.y - y);
        if (dm < 66) matePenalty += (66 - dm) * 1.9;
      }
      const score = oppSpace * 1.35 - matePenalty - hyp(x - self.x, y - self.y) * 0.13;
      if (score > bestScore) { bestScore = score; bestX = x; bestY = y; }
    }
    return { x: bestX, y: bestY };
  }

  function separationForce(p, mates, all) {
    let sx = 0, sy = 0;
    for (let i = 0; i < mates.length; i++) {
      const o = mates[i];
      if (o === p || o.role === 'gk') continue;
      const dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy);
      if (d > 0.1 && d < 54) {
        const push = Math.pow((54 - d) / 54, 1.45) * 38;
        sx += (dx / d) * push; sy += (dy / d) * push;
      }
      if (d < 140 && Math.abs(dy) < 13) sy += (p.look % 2 === 0 ? -1 : 1) * 11;
    }
    for (let i = 0; i < all.length; i++) {
      const o = all[i];
      if (o === p || o.team === p.team) continue;
      const dx = p.x - o.x, dy = p.y - o.y, d = hyp(dx, dy);
      if (d > 0.1 && d < 18) {
        const push = (18 - d) * 1.05;
        sx += (dx / d) * push; sy += (dy / d) * push;
      }
    }
    return { x: sx, y: sy };
  }

  function estimateShotXG(p, goalY, foes, F) {
    const dx = Math.abs(p.x), dy = Math.abs(goalY - p.y), dist = hyp(dx, dy);
    if (dist > 280) return 0.01;
    const angle = Math.atan2(F.GW * 2, Math.max(20, dy)) * (1 - clamp(dx / 270, 0, 0.78));
    let xg = clamp((1 - dist / 285) * 0.52 + angle * 0.24, 0.02, 0.78);
    xg *= clamp(1 - laneRisk(p.x, p.y, 0, goalY, foes) * 0.34, 0.24, 1);
    return xg;
  }

  function createProfile(role, team, rng, lvl) {
    const r = () => rng();
    const isAtt = role === 'st' || role === 'lw' || role === 'rw' || role === 'cam';
    const isMid = role === 'lcm' || role === 'rcm' || role === 'cdm';
    return {
      flair: clamp((isAtt ? 0.58 : isMid ? 0.42 : 0.22) + (r() - 0.5) * 0.36, 0.1, 0.95),
      vision: clamp((isMid || role === 'cam' ? 0.65 : 0.48) + (r() - 0.5) * 0.30 + lvl * 0.12, 0.2, 0.96),
      aggression: clamp((role === 'cdm' || role === 'lcb' ? 0.72 : 0.50) + (r() - 0.5) * 0.32, 0.2, 0.96),
      patience: 0.26 + r() * 0.44,
      riskAppetite: clamp(0.35 + r() * 0.45, 0.15, 0.88),
      wanderPhase: r() * Math.PI * 2,
      wanderSpeed: 0.45 + r() * 0.65,
      depthBias: (r() - 0.5) * 32,
      widthBias: (r() - 0.5) * 28,
      runTimer: 0,
      runCooldown: 1.8 + r() * 3.8,
      runMode: 'normal'
    };
  }

  const AI = {
    initProfiles(m) {
      for (const p of m.allPlayers) {
        p.prof = createProfile(p.role, p.team, m.rng, m.lvl);
        p.intent = '';
      }
    },

    applyFormation(m, team, name) {
      const tpl = FORMATIONS[name];
      if (!tpl) return;
      const list = team === 'my' ? m.myPlayers : m.oppPlayers;
      const F = DP.FIELD;
      list.forEach((p, i) => {
        const slot = tpl[i];
        if (!slot) return;
        p.ax = team === 'my' ? slot.ax : -slot.ax;
        p.ay = team === 'my' ? slot.ay : (F.full - slot.ay);
      });
    },

    /* ---------- Goalkeeper ---------- */
    updateGoalkeeper(m, p, dt) {
      const F = DP.FIELD, b = m.ball;
      const isOppGk = p.team === 'opp';
      const goalY = isOppGk ? 0 : F.full;
      const dir = isOppGk ? 1 : -1;

      p.z = Math.max(0, p.z - 55 * dt);
      if (p.z <= 0 && p.pose === 'dive') p.pose = 'guard';

      if (b.mode === 'fly' && b.kind === 'shot' && ((isOppGk && b.targetGoal === 'opp') || (!isOppGk && b.targetGoal === 'my'))) {
        p.react -= dt;
        if (p.react <= 0) {
          // Dive to where the ball crosses the keeper's own line, not the goal line
          const cut = clamp((b.y0 - p.y) / ((b.y0 - b.ty) || 1), 0, 1), aimX = b.x0 + (b.tx - b.x0) * cut + (p.guess || 0) * 0.28;
          const dx = aimX - p.x;
          const sp = b.sure ? 34 : isOppGk ? (54 + 46 * m.lvl + (p.boss ? 9 : 0)) : 78 + 22 * m.clubLvl;
          if (Math.abs(dx) > 4.5) {
            p.pose = 'dive';
            p.flip = dx < 0 ? -1 : 1;
            p.z = Math.min(13, p.z + 70 * dt);
          }
          p.x += clamp(dx, -sp * dt, sp * dt);
        }
        return;
      }

      if (b.own === p) {
        p.hold += dt;
        m.step2(p, 0, 0, 0, 8, dt);
        p.face = isOppGk ? 'down' : 'up';
        if (p.hold > 0.68) this.decideWithBall(m, p);
        return;
      }

      const distBallGoal = Math.abs(b.y - goalY);
      const attackingUs = (isOppGk && b.touchTeam === 'my') || (!isOppGk && b.touchTeam === 'opp');
      const sweep = attackingUs && distBallGoal < 200 ? clamp((200 - distBallGoal) / 200, 0, 1) * 36 : 5;
      const gy = goalY + dir * (16 + sweep);
      const gx = clamp(b.x * (distBallGoal < 170 ? 0.36 : 0.22), -24, 24);
      m.step2(p, gx - p.x, gy - p.y, isOppGk ? 68 : 58, 6.8, dt);
      p.pose = 'guard';
      p.face = isOppGk ? 'down' : 'up';

      if (isOppGk && m.heroHas && m.inv <= 0 && hyp(p.x - b.x, p.y - b.y) < 15) {
        m.take(p);
        m.add(DP.PTS.saved, T('The keeper closed you down'));
        m.rate(-0.14);
        if (DP.Audio) DP.Audio.play('save', 0.75);
      }
    },

    /* ---------- Off the ball: attack ---------- */
    computeAttackingOffBall(m, p, carrier, mates, foes, dt) {
      const F = DP.FIELD, b = m.ball, prof = p.prof;
      const isMy = p.team === 'my';
      const dir = isMy ? -1 : 1;
      const oppGoalY = isMy ? 0 : F.full;
      const distToOppGoal = Math.abs(b.y - oppGoalY);
      const finalThird = distToOppGoal < 325;
      const buildUp = distToOppGoal > 620;
      const carrierX = carrier ? carrier.x : b.x;
      const carrierY = carrier ? carrier.y : b.y;
      const dCarrier = hyp(p.x - carrierX, p.y - carrierY);

      prof.runTimer -= dt;
      prof.runCooldown -= dt;
      if (prof.runTimer <= 0 && prof.runCooldown <= 0) {
        prof.runTimer = 2.6 + m.rng() * 3.0;
        prof.creep = m.rng() < CREEP[p.team] ? 10 + m.rng() * 12 : 0; // timing error: this run starts slightly beyond the line
        prof.runCooldown = 2.0 + m.rng() * 3.0;
        const roll = m.rng();
        if (p.role === 'st') prof.runMode = roll < 0.44 ? 'channel' : roll < 0.74 ? 'drop' : 'backpost';
        else if (p.role === 'lw' || p.role === 'rw') prof.runMode = roll < 0.42 ? 'channel' : roll < 0.75 ? 'wide' : 'cutback';
        else if (p.role === 'cam') prof.runMode = roll < 0.5 ? 'pocket' : roll < 0.8 ? 'drop' : 'late_run';
        else if (p.role === 'lb' || p.role === 'rb') prof.runMode = roll < 0.55 ? 'overlap' : 'underlap';
        else prof.runMode = roll < 0.55 ? 'support' : 'late_run';
      }

      let tx = p.ax + b.x * 0.24 + prof.widthBias;
      let ty = p.ay + (b.y - F.half) * 0.48 + prof.depthBias;
      let wantSpd = 78;
      p.makingRun = false;
      p.intent = '';

      if (p.role === 'lcb' || p.role === 'rcb') {
        const safeLine = isMy
          ? clamp(b.y + 185 + (p.role === 'lcb' ? 12 : -10), F.half - 36, F.full - 115)
          : clamp(b.y - 185 + (p.role === 'lcb' ? -12 : 10), 115, F.half + 36);
        tx = p.ax * (buildUp ? 1.2 : 0.88) + b.x * 0.25;
        ty = safeLine;
        p.intent = 'sigorta';
        wantSpd = 72;
      } else if (p.role === 'lb' || p.role === 'rb') {
        const mySide = p.ax < 0 ? -1 : 1;
        const ballOnMySide = Math.sign(carrierX) === mySide && Math.abs(carrierX) > 45;
        const carrierIsWide = Math.abs(carrierX) > 190;

        if (ballOnMySide && distToOppGoal < 580) {
          if (carrierIsWide || prof.runMode === 'underlap') {
            tx = mySide * 136;
            ty = carrierY + dir * (prof.runMode === 'underlap' ? 72 : -46);
            p.intent = 'iç koridor';
          } else {
            tx = mySide * (F.W - 26);
            ty = carrierY + dir * 92;
            p.makingRun = isMy && m.heroHas && dCarrier < 290;
            p.intent = 'bindirme';
            wantSpd = 94;
          }
        } else {
          tx = mySide * (finalThird ? 175 : 210);
          ty = clamp(carrierY - dir * 112, 145, F.full - 145);
          p.intent = 'denge';
        }
      } else if (p.role === 'lcm' || p.role === 'rcm' || p.role === 'cdm') {
        const isPivot = p.role === 'cdm' || (p.role === 'rcm' && prof.runMode === 'support');
        if (isPivot) {
          const angleSide = carrierX > 25 ? -1 : carrierX < -25 ? 1 : (p.ax < 0 ? -1 : 1);
          tx = clamp(carrierX + angleSide * 105, -F.W + 40, F.W - 40);
          ty = clamp(carrierY - dir * 86, 115, F.full - 115);
          p.intent = 'destek';
          wantSpd = 80;
        } else if (finalThird && prof.runMode === 'late_run') {
          tx = clamp(-carrierX * 0.45 + p.ax * 0.4, -150, 150);
          ty = oppGoalY - dir * 155;
          p.intent = 'yay destek';
          wantSpd = 86;
        } else {
          const side = p.ax < 0 ? -1 : 1;
          const anchorX = clamp(carrierX * 0.45 + side * 124, -F.W + 38, F.W - 38);
          const anchorY = clamp(carrierY + dir * 58, 130, F.full - 130);
          const pocket = findOpenPocket(anchorX, anchorY, 54, 46, foes, mates, p, F);
          tx = pocket.x; ty = pocket.y;
          p.intent = 'üçgen';
          wantSpd = 84;
        }
      } else if (p.role === 'cam') {
        if (finalThird && Math.abs(carrierX) > 155) {
          tx = clamp(-Math.sign(carrierX) * 34, -90, 90);
          ty = oppGoalY - dir * 112;
          p.intent = 'cutback';
          wantSpd = 88;
        } else if (prof.runMode === 'drop' && dCarrier < 230) {
          tx = clamp(carrierX + (carrierX > 0 ? -86 : 86), -185, 185);
          ty = clamp(carrierY + dir * 52, 135, F.full - 135);
          p.intent = 'pas iste';
          wantSpd = 86;
        } else {
          const baseX = clamp(-carrierX * 0.35 + Math.sin(m.t * 0.7 + prof.wanderPhase) * 52, -165, 165);
          const baseY = clamp(carrierY + dir * 110, 130, F.full - 130);
          const pocket = findOpenPocket(baseX, baseY, 64, 42, foes, mates, p, F);
          tx = pocket.x; ty = pocket.y;
          p.intent = 'cep';
          wantSpd = 85;
        }
      } else if (p.role === 'lw' || p.role === 'rw') {
        const mySide = p.role === 'lw' ? -1 : 1;
        const ballOnMySide = Math.sign(carrierX) === mySide && Math.abs(carrierX) > 40;

        if (!ballOnMySide && finalThird) {
          tx = mySide * 88;
          ty = oppGoalY - dir * 82;
          p.makingRun = isMy && m.heroHas;
          p.intent = 'arka direk';
          wantSpd = 95;
        } else if (prof.runMode === 'channel' && distToOppGoal < 520) {
          tx = mySide * 132;
          ty = isMy ? Math.max(m.offsideY + 14, carrierY - 130) : Math.min(m.offsideMy - 14, carrierY + 130);
          p.makingRun = isMy && m.heroHas && dCarrier < 340;
          p.intent = 'kanal koşusu';
          wantSpd = 96;
        } else if (ballOnMySide && dCarrier < 115) {
          tx = mySide * (F.W - 26);
          ty = carrierY + dir * 78;
          p.intent = 'genişlik';
          wantSpd = 86;
        } else {
          tx = mySide * (F.W - 40 - (prof.runMode === 'cutback' ? 62 : 0));
          ty = clamp(carrierY + dir * 82, 112, F.full - 112);
          p.intent = 'kanat';
          wantSpd = 85;
        }
      } else if (p.role === 'st') {
        if (finalThird && Math.abs(carrierX) > 155) {
          tx = Math.sign(carrierX) * 52;
          ty = oppGoalY - dir * 68;
          p.makingRun = isMy && m.heroHas;
          p.intent = 'yakın direk';
          wantSpd = 96;
        } else if (prof.runMode === 'drop' && !finalThird) {
          const pocket = findOpenPocket(carrierX * 0.5, carrierY + dir * 94, 62, 40, foes, mates, p, F);
          tx = pocket.x; ty = pocket.y;
          p.intent = 'duvar';
          wantSpd = 86;
        } else {
          const bestLaneX = clamp(-carrierX * 0.4 + Math.sin(m.t * 0.9 + prof.wanderPhase) * 82, -155, 155);
          const lineY = isMy ? Math.max(m.offsideY + 12, 68) : Math.min(m.offsideMy - 12, F.full - 68);
          const pocket = findOpenPocket(bestLaneX, lineY, 54, 26, foes, mates, p, F);
          tx = pocket.x; ty = pocket.y;
          p.makingRun = isMy && m.heroHas && distToOppGoal < 560;
          p.intent = 'savunma arkası';
          wantSpd = 96;
        }
      }

      tx += Math.sin(m.t * prof.wanderSpeed + prof.wanderPhase) * 16;
      ty += Math.cos(m.t * prof.wanderSpeed * 0.8 + prof.wanderPhase) * 12;
      // Both teams watch the offside line. creep > 0 means the run started too early
      const hold = 10 + Math.abs(Math.sin(m.t * 2 + p.look)) * 7 - (prof.creep ? prof.creep + 10 : 0);
      if (isMy && ty < m.offsideY + hold && ty < F.half) ty = m.offsideY + hold;
      if (!isMy && ty > m.offsideMy - hold && ty > F.half) ty = m.offsideMy - hold;
      if (m.isOffside(p, 0) && !prof.creep) wantSpd = Math.max(wantSpd, 92); // run back onside

      const sep = separationForce(p, mates, m.allPlayers);
      tx = clamp(tx + sep.x, -F.W + 18, F.W - 18);
      ty = clamp(ty + sep.y, 34, F.full - 34);
      return { tx, ty, spd: wantSpd };
    },

    /* ---------- Defensive line ----------
       Height of the line, measured from the team's own goal. It steps up and drops with the ball
       and stays 46 to 160 units behind it, so no gap opens between midfield and defence. */
    defLine(m, team, foes) {
      const F = DP.FIELD, b = m.ball, opp = team === 'opp';
      const far = y => opp ? y : F.full - y; // distance from own goal
      const bd = far(b.y + (b.own ? b.own.vy * 0.3 : 0));
      const gap = clamp(38 + bd * 0.15, 46, 160);
      const style = opp ? (m.oppStyle === 'high_press' ? 34 : m.oppStyle === 'low_block' ? -40 : 0) : (m.tacticBuff === 'press' ? 30 : m.tacticBuff === 'counter' ? -44 : 0);
      let line = clamp(bd - gap + (bd > 300 ? style : 0), 52, F.half - 4);
      // Pick up an onside runner just behind the line, but do not chase one who is offside
      for (const f of foes) {
        if (f.role === 'gk' || f === b.own || m.isOffside(f, 4)) continue;
        const d = far(f.y); if (d < line && d > line - 70) line = Math.max(52, d - 4);
      }
      return line;
    },

    /* ---------- Off the ball: defence ---------- */
    computeDefendingOffBall(m, p, chasers, mates, foes, styleShift) {
      const F = DP.FIELD, b = m.ball, prof = p.prof;
      const isOpp = p.team === 'opp';
      const ownGoalY = isOpp ? 0 : F.full;
      const dirToOwnGoal = isOpp ? -1 : 1;
      const carrier = b.own;
      const carrierVx = carrier ? carrier.vx : 0;
      const carrierVy = carrier ? carrier.vy : 0;

      // Defenders can keep pace with the player and get a boost when beaten
      const isFastPos = p.role === 'lb' || p.role === 'rb' || p.role === 'lw' || p.role === 'rw';
      const beatenBehind = isOpp ? (b.y < p.y - 8) : (b.y > p.y + 8);
      const baseSpd = isOpp
        ? (88 + 30 * m.lvl) * (p.boss ? 1.07 : 1) * (isFastPos ? 1.05 : 1) * (beatenBehind ? 1.09 : 1)
        : (90 + 12 * m.clubLvl) * (m.tacticBuff === 'press' ? 1.08 : 1);

      const dBall = hyp(b.x - p.x, b.y - p.y);
      const isChaser1 = p === chasers[0];
      const isChaser2 = p === chasers[1];
      const ballInDangerZone = Math.abs(b.y - ownGoalY) < 380;
      const ballOnSideline = Math.abs(b.x) > F.W - 88;

      // Where the ball carrier will be in 0.28 s
      const predX = clamp(b.x + carrierVx * 0.28, -F.W + 16, F.W - 16);
      const predY = clamp(b.y + carrierVy * 0.28, 28, F.full - 28);

      // 1. First defender: stay goal side and tackle
      if (isChaser1 && dBall < 320) {
        // Get between the ball and the goal
        const goalSideX = lerp(predX, 0, ballInDangerZone ? 0.16 : 0.1);
        const goalSideY = clamp(predY + dirToOwnGoal * (beatenBehind ? 28 : 16), 28, F.full - 28);

        // Very close and coming straight at us: start a tackle
        if (b.mode === 'held' && m.restartImmunity <= 0 && dBall < 30 && p.cd <= 0 && !beatenBehind) {
          p.wind = isOpp ? 0.6 - 0.18 * m.lvl : 0.38;
          p.cd = (isOpp ? 1.9 - 0.5 * m.lvl : 1.25) + m.rng() * 0.35;
          if (isOpp && b.own === m.hero) m.ev('warn');
          return null;
        }
        return { tx: goalSideX, ty: goalSideY, spd: baseSpd * 1.03, jockey: dBall < 55 && !beatenBehind };
      }

      // 2. Second defender: double up near the box, cover in midfield
      if (isChaser2 && dBall < 270) {
        if (ballInDangerZone || ballOnSideline) {
          // Close the inside lane and the shooting angle
          const pinchX = lerp(predX, 0, 0.34) - Math.sign(predX || 1) * 18;
          const pinchY = clamp(predY + dirToOwnGoal * 34, 42, F.full - 42);
          return { tx: pinchX, ty: pinchY, spd: baseSpd * 0.98 };
        }
        // Tight cover right behind the first defender
        const covX = lerp(predX, 0, 0.3);
        const covY = clamp(predY + dirToOwnGoal * 58, 52, F.full - 52);
        return { tx: covX, ty: covY, spd: baseSpd * 0.94 };
      }

      // 3. Centre-backs: hold the shared line and watch the nearest runner
      if (p.ai === 'cover' || p.role === 'rcb' || p.role === 'lcb') {
        const line = this.defLine(m, p.team, foes);
        const threat = foes
          .filter(f => f.role !== 'gk' && f !== b.own && Math.abs(f.x) < 190)
          .sort((a, c) => Math.abs(a.y - ownGoalY) - Math.abs(c.y - ownGoalY))[0];
        const refX = threat ? lerp(predX, threat.x, 0.42) : lerp(predX, 0, 0.5);
        const sideOffset = (p.role === 'lcb' ? -1 : 1) * (isOpp ? -1 : 1) * 38;
        const ty = isOpp ? line : F.full - line, late = Math.abs(p.y - ty) > 70;
        return { tx: clamp(refX + sideOffset * 0.8, -158, 158), ty, spd: baseSpd * (late ? 1.02 : 0.96) };
      }

      // 4. Midfielder who cuts the passing lane
      if ((p.ai === 'lane' || p.role === 'lcm' || p.role === 'cdm') && dBall < 320) {
        const dangerous = isOpp && m.heroHas
          ? m.bestPassTarget()
          : foes.filter(f => f !== b.own && f.role !== 'gk').sort((a, c) => hyp(a.x - p.x, a.y - p.y) - hyp(c.x - p.x, c.y - p.y))[0];
        if (dangerous) {
          return { tx: lerp(b.x, dangerous.x, 0.52), ty: lerp(b.y, dangerous.y, 0.52), spd: baseSpd * 0.92 };
        }
      }

      // 5. Zonal shift
      const shiftX = b.x * 0.4;
      let shiftY = (b.y - F.half) * 0.56 + (isOpp ? styleShift : 0);
      if (!isOpp && m.tacticBuff === 'counter') shiftY += 78;
      const trapPush = isOpp && m.oppStyle === 'high_press' && (p.role === 'lcb' || p.role === 'rcb' || p.role === 'lb' || p.role === 'rb') ? 48 : 0;

      let compactX = p.ax * 0.84 + shiftX;
      if ((p.role === 'lb' || p.role === 'rb') && Math.sign(p.ax) !== Math.sign(b.x) && Math.abs(b.x) > 105) {
        compactX = lerp(compactX, 0, 0.34);
      }

      // Full-backs stay level with the centre-backs
      if (p.role === 'lb' || p.role === 'rb') {
        const line = this.defLine(m, p.team, foes) + 10, wide = Math.sign(p.ax) === Math.sign(b.x) ? 0.95 : 0.7;
        const ty = isOpp ? line : F.full - line;
        return { tx: clamp(p.ax * wide + b.x * 0.16, -F.W + 18, F.W - 18), ty, spd: baseSpd * (Math.abs(p.y - ty) > 70 ? 1 : 0.92) };
      }

      const sep = separationForce(p, mates, m.allPlayers);
      return {
        tx: clamp(compactX + prof.widthBias * 0.45 + sep.x, -F.W + 18, F.W - 18),
        ty: clamp(p.ay + shiftY + trapPush + prof.depthBias * 0.45 + sep.y, 46, F.full - 46),
        spd: baseSpd * 0.88
      };
    },

    /* ---------- Decisions on the ball ---------- */
    decideWithBall(m, p) {
      const F = DP.FIELD, prof = p.prof;
      const isMy = p.team === 'my';
      const dir = isMy ? -1 : 1;
      const goalY = isMy ? 0 : F.full;
      const mates = isMy ? m.myPlayers : m.oppPlayers;
      const foes = isMy ? m.oppPlayers : m.myPlayers;
      const dGoal = hyp(p.x, goalY - p.y);
      const nearestFoe = Math.min(...foes.map(f => hyp(f.x - p.x, f.y - p.y)));
      p.hold = 0;

      // An AI kick-off always starts with a safe short pass
      if (m.kickoffState && m.kickoffState.active && m.kickoffState.team === p.team) {
        const partner = mates
          .filter(mt => mt !== p && mt.role !== 'gk')
          .sort((a, c) => hyp(a.x - p.x, a.y - p.y) - hyp(c.x - p.x, c.y - p.y))[0];
        if (partner) {
          m.kickoffState.active = false;
          m.passTo(p, partner.x, partner.y, null, partner);
          if (DP.Audio) DP.Audio.play('whistle', 0.45);
          return;
        }
      }

      // Goalkeeper, or danger in the own box
      const inOwnBoxDanger = isMy ? (p.y > F.full - 160) : (p.y < 160);
      if (p.role === 'gk' || (inOwnBoxDanger && nearestFoe < 48)) {
        const candidates = mates
          .filter(mt => mt !== p && mt.role !== 'gk')
          .map(mt => {
            const d = hyp(mt.x - p.x, mt.y - p.y);
            const rsk = laneRisk(p.x, p.y, mt.x, mt.y, foes);
            const spc = spaceAt(mt.x, mt.y, foes);
            return { mt, score: spc * 1.15 - rsk * 100 + (p.role === 'gk' ? d * 0.1 : (isMy ? p.y - mt.y : mt.y - p.y) * 0.35) };
          })
          .sort((a, c) => c.score - a.score);
        if (candidates[0]) {
          const t = candidates[0].mt;
          m.passTo(p, t.x + t.vx * 0.25, t.y + t.vy * 0.25, null, t);
          return;
        }
      }

      // The player called for the ball (J/K)
      if (isMy && m.call && p.role !== 'gk') {
        const h = m.hero, dHero = hyp(h.x - p.x, h.y - p.y);
        const rsk = laneRisk(p.x, p.y, h.x, h.y, foes);
        const streakBonus = m.missionStreak >= 3 ? 0.18 : 0;
        const acceptProb = clamp(0.45 + m.trust * 0.42 + streakBonus + (m.tacticBuff === 'star' ? 0.25 : 0) - rsk * 0.25, 0.2, 0.96);
        if (dHero < 430 && m.rng() < acceptProb) {
          const lead = m.call.type === 'through' ? 76 : 16;
          m.call = null;
          m.passTo(p, h.x + h.vx * 0.34, h.y + h.vy * 0.34 - lead, null, h);
          return;
        }
      }

      // Shooting
      if (p.role !== 'gk' && dGoal < 245) {
        const xg = estimateShotXG(p, goalY, foes, F);
        const threshold = clamp(0.24 - prof.riskAppetite * 0.1 + (isMy ? 0 : -0.02), 0.11, 0.26);
        if (xg > threshold || dGoal < 120) {
          const targetG = isMy ? m.gk : m.myGk;
          const side = targetG.x > 0 ? -1 : 1;
          // Chance quality (xG) and team strength decide: goal, at the keeper, or wide
          const pGoal = clamp(xg * (isMy ? 0.5 + 0.3 * m.clubLvl : 0.36 + 1.75 * m.lvl), 0.03, isMy ? 0.6 : 0.7), roll = m.rng();
          const sure = roll < pGoal, onGk = !sure && roll < pGoal + (1 - pGoal) * 0.6;
          const aimX = sure ? side * (F.GW - 10) : onGk ? targetG.x + (m.rng() - 0.5) * 16 : side * (F.GW + 5 + m.rng() * 26);
          p.pose = 'kick'; p.timer = 0.28;
          const spd = isMy ? (255 + m.rng() * 30) : (250 + 46 * m.lvl + m.rng() * 24);
          m.fly({
            kind: 'shot', targetGoal: isMy ? 'opp' : 'my',
            sure, save: onGk, tx: aimX, ty: goalY, tz: 4 + m.rng() * 17,
            hump: 3, spd, from: p, touchTeam: p.team, xg
          });
          targetG.react = isMy ? 0.15 : 0.12;
          targetG.guess = m.gauss() * 5.0;
          m.recordShot(p.team, xg);
          if (!isMy) m.announce(T('Watch out! They shoot hard!'));
          if (DP.Audio) DP.Audio.play('kick', 0.78);
          return;
        }
      }

      // Carry the ball into open space
      const aheadSpace = spaceAt(p.x + p.vx * 0.35, p.y + dir * 64, foes);
      if (nearestFoe > 36 && aheadSpace > 62 && dGoal > 130 && m.rng() < (0.35 + prof.flair * 0.42)) {
        p.hold = -0.22;
        return;
      }

      // Cross or cutback from the byline
      const onByline = (isMy && p.y < 145 && Math.abs(p.x) > 185) || (!isMy && p.y > F.full - 145 && Math.abs(p.x) > 185);
      if (onByline) {
        const boxMates = mates
          .filter(mt => mt !== p && mt.role !== 'gk' && Math.abs(mt.y - goalY) < 185 && Math.abs(mt.x) < 160)
          .sort((a, c) => spaceAt(c.x, c.y, foes) - spaceAt(a.x, a.y, foes));
        if (boxMates[0]) {
          const t = boxMates[0];
          m.passTo(p, t.x + t.vx * 0.25, t.y + t.vy * 0.25, null, t);
          return;
        }
      }

      // Choose the best pass
      let best = null, bestScore = -1e9, bestLead = 0;
      for (const mt of mates) {
        if (mt === p || mt.role === 'gk') continue;
        const d = hyp(mt.x - p.x, mt.y - p.y);
        if (d < 38 || d > 440) continue;
        if (m.isOffside(mt, 2) && m.rng() > MISJUDGE[p.team]) continue; // the passer usually sees it, sometimes not

        const lead = mt.makingRun ? 52 : 14;
        const aimX = mt.x + mt.vx * 0.28;
        const aimY = clamp(mt.y + mt.vy * 0.28 + dir * lead, 24, F.full - 24);
        const rsk = laneRisk(p.x, p.y, aimX, aimY, foes);
        const spc = Math.min(130, spaceAt(aimX, aimY, foes));
        const prog = isMy ? (p.y - mt.y) : (mt.y - p.y);
        const switchBonus = Math.abs(mt.x - p.x) > 220 && spc > 75 ? 40 : 0;

        let sc = prog * 0.62 + spc * 0.95 - rsk * (108 - prof.riskAppetite * 34) - d * 0.07 + switchBonus + (m.rng() - 0.5) * 30;
        if (mt.makingRun) sc += 32;
        if (mt === m.hero) {
          // Prefer a player who is waiting for a one-two
          if (m.track && m.track.wallPassTarget === p && m.track.wallPassTimer > 0 && rsk < 0.7) sc += 75;
          if (m.tacticBuff === 'star' || m.missionStreak >= 3) sc += 44;
          if (m.trust < 0.45) sc -= 34;
          else sc += 14;
        }
        if (nearestFoe < 38 && rsk < 0.22) sc += 45;

        if (sc > bestScore) { bestScore = sc; best = mt; bestLead = lead; }
      }

      if (best && (bestScore > 16 || nearestFoe < 44)) {
        const tx = best.x + best.vx * 0.28;
        const ty = clamp(best.y + best.vy * 0.28 + dir * bestLead, 24, F.full - 24);
        m.passTo(p, tx, ty, null, best);
      }
    },

    /* ---------- Update of the 21 AI players, every frame ---------- */
    updateAll(m, dt) {
      const F = DP.FIELD, b = m.ball, h = m.hero;
      const styleShift = m.oppStyle === 'high_press' ? 102 : m.oppStyle === 'low_block' ? -82 : 0;
      const momentumBoost = clamp(m.momentum * 0.05, -0.05, 0.05);

      const sortedByDist = list => list
        .filter(p => !p.isHero && p.role !== 'gk' && p.stun <= 0 && b.own !== p)
        .sort((a, c) => hyp(a.x - b.x, a.y - b.y) - hyp(c.x - b.x, c.y - b.y));

      const myChasers = sortedByDist(m.myPlayers);
      const oppChasers = sortedByDist(m.oppPlayers);
      const carrier = b.own;
      const inKickoff = !!(m.kickoffState && m.kickoffState.active);

      for (const p of m.allPlayers) {
        if (p.isHero) continue;
        p.cd -= dt;
        p.makingRun = false;

        if (p.stun > 0) {
          p.stun -= dt; p.vx *= 0.86; p.vy *= 0.86;
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.pose = 'stun'; p.ph += dt * 6;
          continue;
        }

        if (p.role === 'gk') {
          this.updateGoalkeeper(m, p, dt);
          continue;
        }

        // Everybody holds position at restarts
        if (m.stoppage > 0 || (inKickoff && b.own !== p)) {
          m.step2(p, 0, 0, 0, 8, dt);
          p.face = p.team === 'my' ? 'up' : 'down';
          continue;
        }

        // An AI player has the ball
        if (b.own === p) {
          p.hold += dt;
          if (inKickoff) {
            m.step2(p, 0, 0, 0, 10, dt);
            if (p.hold > 0.42) this.decideWithBall(m, p);
            continue;
          }
          const isMy = p.team === 'my';
          const dir = isMy ? -1 : 1;
          const foes = isMy ? m.oppPlayers : m.myPlayers;
          const spd = (isMy ? 82 * (1 + momentumBoost) : (75 + 24 * m.lvl) * (1 - momentumBoost)) * (p.boss ? 1.07 : 1);

          let evadeX = 0;
          for (const f of foes) {
            const df = hyp(f.x - p.x, f.y - p.y);
            if (df < 54 && ((isMy && f.y < p.y + 8) || (!isMy && f.y > p.y - 8))) {
              evadeX += (p.x >= f.x ? 1 : -1) * (54 - df) / 54;
            }
          }
          const sidePull = Math.abs(p.x) > 240 ? -Math.sign(p.x) * 0.65 : 0;
          const wx = clamp(evadeX * 0.9 + sidePull + Math.sin(m.t * 1.4 + p.look) * 0.18, -1, 1);
          m.step2(p, wx, dir, spd, 6.2, dt);

          const wait = p.prof ? p.prof.patience : 0.42;
          if (p.hold > wait) this.decideWithBall(m, p);
          continue;
        }

        // Sliding tackle
        if (p.lunge > 0) {
          p.lunge -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
          p.pose = 'slide'; p.timer = 0.05;
          if (b.mode === 'held' && b.own && b.own.team !== p.team && m.restartImmunity <= 0 && hyp(p.x - b.x, p.y - b.y) < 14.5) {
            const victim = b.own;
            if (victim === h && (m.inv > 0 || (m.hasBadge('physical') && m.rng() < 0.25))) {
              p.stun = 0.95; p.lunge = 0;
              if (m.inv > 0) m.beat(p);
            } else {
              const fromBehind = (p.team === 'opp' && p.y < victim.y - 6 && victim.vy < -15) || (p.team === 'my' && p.y > victim.y + 6 && victim.vy > 15);
              if (m.rng() < (fromBehind ? 0.30 : 0.09)) {
                p.lunge = 0; p.stun = 0.9;
                m.callFoul(p, victim, fromBehind);
                continue;
              }
              if (victim === h) { m.onHeroLostBall(T('You lost the ball'), -0.2); }
              m.take(p); p.lunge = 0;
              if (DP.Audio) DP.Audio.play('tackle', 0.7);
            }
          } else if (p.lunge <= 0) {
            p.stun = 0.65;
          }
          continue;
        }

        if (p.wind > 0) {
          p.wind -= dt; p.vx *= 0.82; p.vy *= 0.82; p.pose = 'guard'; p.timer = 0.05;
          if (p.wind <= 0) {
            const dx = (b.x + (carrier ? carrier.vx * 0.12 : 0)) - p.x;
            const dy = (b.y + (carrier ? carrier.vy * 0.12 : 0)) - p.y;
            const L = hyp(dx, dy) || 1;
            p.vx = dx / L * 202; p.vy = dy / L * 202;
            p.lunge = 0.22; p.face = 'side'; p.flip = dx < 0 ? -1 : 1;
          }
          continue;
        }

        // Shoulder and foot contact: no running straight through a defender
        if (m.heroHas && p.team === 'opp' && m.inv <= 0 && m.restartImmunity <= 0 && hyp(p.x - h.x, p.y - h.y) < 16) {
          // Being blocked costs speed
          h.vx *= 0.56; h.vy *= 0.56;
          if (m.contactCd <= 0) {
            m.contactCd = 0.22;
            const nPhys = Math.pow(clamp((m.st.physical - 55) / 44, 0, 1), 1.35);
            const inFront = p.y <= h.y + 8;
            const fireMod = m.fire ? -0.10 : 0; // On fire gives a small bonus only
            const stealProb = clamp((inFront ? 0.58 : 0.40) - 0.24 * nPhys + 0.30 * m.lvl + (p.boss ? 0.12 : 0) + fireMod, 0.25, 0.86);
            if (m.rng() < stealProb) {
              m.onHeroLostBall(T('The defence cut it out!'), -0.18);
              m.take(p);
              if (DP.Audio) DP.Audio.play('tackle', 0.68);
              continue;
            }
          }
        }

        const isMy = p.team === 'my';
        const weHaveBall = b.touchTeam === p.team;
        const mates = isMy ? m.myPlayers : m.oppPlayers;
        const foes = isMy ? m.oppPlayers : m.myPlayers;

        if ((b.mode === 'fly' && b.to === p) || (b.mode === 'loose' && (p === (isMy ? myChasers[0] : oppChasers[0])))) {
          const tx = b.mode === 'fly' ? b.tx : b.x;
          const ty = b.mode === 'fly' ? b.ty : b.y;
          m.step2(p, tx - p.x, ty - p.y, 102, 9.2, dt);
          continue;
        }

        const move = weHaveBall
          ? this.computeAttackingOffBall(m, p, carrier, mates, foes, dt)
          : this.computeDefendingOffBall(m, p, isMy ? myChasers : oppChasers, mates, foes, styleShift);

        if (!move) continue;
        const dist = hyp(move.tx - p.x, move.ty - p.y);
        if (dist > 8) {
          m.step2(p, move.tx - p.x, move.ty - p.y, move.spd, move.jockey ? 8.5 : 6.2, dt);
          if (move.jockey) p.face = isMy ? 'up' : 'down';
        } else {
          m.step2(p, 0, 0, 0, 7.0, dt);
          const dxB = b.x - p.x, dyB = b.y - p.y;
          if (Math.abs(dxB) > Math.abs(dyB) * 1.2) { p.face = 'side'; p.flip = dxB < 0 ? -1 : 1; }
          else p.face = dyB < 0 ? 'up' : 'down';
        }
      }
    }
  };

  DP.AI = AI;
})(typeof window !== 'undefined' ? window : globalThis);
