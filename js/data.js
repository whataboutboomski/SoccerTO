/* DATA: parts, positions, badges, ratings, leagues, challenge ladder. Names live in names.js. */
(function (root) {
  const DP = root.DP = root.DP || {};

  DP.TARGET = 95;

  // Order of the rating values below
  DP.KEYS = ['heading', 'physical', 'vision', 'dribbling', 'weakFoot', 'shooting', 'agility', 'pace', 'mentality'];

  // The nine parts: name, what it does in a match, side of the figure it is listed on
  DP.SLOTS = {
    heading:   { get name() { return DP.T('Heading'); },       get use() { return DP.T('Crosses and volleys'); }, side: 'l' },
    dribbling: { get name() { return DP.T('Dribbling'); },   get use() { return DP.T('Chance of beating a man'); }, side: 'l' },
    shooting:  { get name() { return DP.T('Shooting'); },        get use() { return DP.T('Shot accuracy and speed'); }, side: 'l' },
    agility:   { get name() { return DP.T('Agility'); },   get use() { return DP.T('Turns and acceleration'); }, side: 'l' },
    physical:  { get name() { return DP.T('Physical'); },      get use() { return DP.T('Staying up in tackles'); }, side: 'r' },
    vision:    { get name() { return DP.T('Playmaking'); }, get use() { return DP.T('Passing, slow motion when drawing'); }, side: 'r' },
    weakFoot:  { get name() { return DP.T('Weak foot'); }, get use() { return DP.T('Shots from the left side'); }, side: 'r' },
    mentality: { get name() { return DP.T('Mentality'); },     get use() { return DP.T('Calm in late minutes and penalties'); }, side: 'r' },
    pace:      { get name() { return DP.T('Pace'); },        get use() { return DP.T('Running speed and stamina'); }, side: 'r' }
  };

  // Four positions and how much each part counts for them
  DP.POSITIONS = {
    ST: {
      id: 'ST', get name() { return DP.T('Striker'); }, slot: 'st',
      get roleHint() { return DP.T('Wait on the offside line, wear the centre-backs down and finish in the box.'); },
      weights: { shooting: 1.55, heading: 1.35, pace: 1.25, physical: 1.2, agility: 1.0, dribbling: 0.95, weakFoot: 1.0, mentality: 1.05, vision: 0.65 }
    },
    CAM: {
      id: 'CAM', get name() { return DP.T('Number ten'); }, slot: 'cam',
      get roleHint() { return DP.T('Find the gap between midfield and defence and hand out the key passes.'); },
      weights: { vision: 1.55, dribbling: 1.35, weakFoot: 1.2, mentality: 1.2, shooting: 1.15, agility: 1.1, pace: 0.95, physical: 0.8, heading: 0.7 }
    },
    WNG: {
      id: 'WNG', get name() { return DP.T('Winger'); }, slot: 'rw',
      get roleHint() { return DP.T('Use the right touchline, beat the full-back, then cross or cut inside and shoot.'); },
      weights: { pace: 1.55, dribbling: 1.4, agility: 1.3, shooting: 1.15, weakFoot: 1.05, vision: 1.0, mentality: 0.95, physical: 0.85, heading: 0.75 }
    },
    CM: {
      id: 'CM', get name() { return DP.T('Central midfielder'); }, slot: 'rcm',
      get roleHint() { return DP.T('Build passing triangles, cut passing lanes and set the tempo.'); },
      weights: { vision: 1.45, mentality: 1.35, physical: 1.25, agility: 1.15, dribbling: 1.1, pace: 1.05, weakFoot: 1.0, shooting: 0.95, heading: 0.7 }
    }
  };

  DP.posOvr = function (vals, posId) {
    const pos = DP.POSITIONS[posId];
    if (!pos) return Math.round(DP.KEYS.reduce((a, k) => a + (vals[k] || 75), 0) / 9);
    let num = 0, den = 0;
    DP.KEYS.forEach(k => {
      const w = pos.weights[k] || 1;
      num += (vals[k] || 75) * w;
      den += w;
    });
    return Math.round(num / den);
  };

  // Badges unlocked at 90 and above
  DP.BADGES = {
    shooting:  { get name() { return DP.T('Sharpshooter'); }, get desc() { return DP.T('Rockets burn the keeper\'s gloves and hard shots stay on target.'); } },
    dribbling: { get name() { return DP.T('Ankle breaker'); },    get desc() { return DP.T('Dribbles leave defenders on the ground and the ball sticks at full speed.'); } },
    vision:    { get name() { return DP.T('Maestro'); },        get desc() { return DP.T('Passes split the defence and the full curve preview opens.'); } },
    physical:  { get name() { return DP.T('Tank'); },           get desc() { return DP.T('Wins shoulder to shoulder duels and keeps going.'); } },
    pace:      { get name() { return DP.T('Storm'); },        get desc() { return DP.T('Explosive sprint and stamina that drains slowly.'); } },
    agility:   { get name() { return DP.T('Cat'); },           get desc() { return DP.T('Clean first touch and sharp turns even at a sprint.'); } },
    heading:   { get name() { return DP.T('Ruler of the air'); },    get desc() { return DP.T('Crosses and volleys go to corners the keeper cannot reach.'); } },
    weakFoot:  { get name() { return DP.T('Two-footed'); },      get desc() { return DP.T('No loss of accuracy from the left side.'); } },
    mentality: { get name() { return DP.T('Ice man'); },       get desc() { return DP.T('Teammates answer your call for the ball even under pressure.'); } }
  };

  DP.TIERS = {
    bronze: { get name() { return DP.T('Bronze'); }, col: '#a9683c' },
    silver: { get name() { return DP.T('Silver'); }, col: '#7d8c9b' },
    gold:   { get name() { return DP.T('Gold'); }, col: '#c9930a' },
    red:    { get name() { return DP.T('Elite'); },  col: '#cf2f35' },
    purple: { get name() { return DP.T('Legend'); }, col: '#7a43d1' }
  };

  // [position, tier, nine values, signature skills (may go above 100)]
  DP.PLAYERS = [
    ['Striker', 'purple', [97, 88, 86, 90, 92, 98, 89, 87, 97], { shooting: 108, heading: 104 }],
    ['Forward', 'purple', [86, 84, 95, 97, 94, 96, 95, 89, 96], { dribbling: 106, agility: 102 }],
    ['Attacking midfielder', 'purple', [76, 78, 99, 96, 85, 95, 92, 81, 91], { vision: 107, dribbling: 102 }],
    ['Goalkeeper', 'purple', [85, 93, 84, 74, 82, 76, 96, 88, 98], { agility: 105, mentality: 103 }],
    ['Defensive midfielder', 'purple', [80, 87, 96, 91, 90, 89, 86, 80, 96], { vision: 104, mentality: 101 }],
    ['Defensive midfielder', 'red', [74, 82, 96, 90, 91, 93, 85, 79, 94], { shooting: 106, vision: 103 }],
    ['Attacking midfielder', 'red', [70, 74, 95, 95, 86, 91, 94, 84, 91], { vision: 105, dribbling: 101 }],
    ['Left winger', 'red', [78, 82, 87, 93, 89, 88, 93, 91, 88], { dribbling: 104, agility: 100 }],
    ['Left-back', 'red', [76, 86, 86, 91, 88, 81, 93, 94, 91], { pace: 102, dribbling: 98 }],
    ['Right winger', 'gold', [83, 91, 77, 83, 79, 82, 84, 92, 85], { pace: 99, physical: 98 }],
    ['Midfielder', 'gold', [71, 79, 89, 85, 86, 86, 83, 78, 85], { vision: 96, shooting: 92 }],
    ['Left winger', 'gold', [70, 74, 83, 87, 81, 85, 90, 90, 83], { agility: 96, pace: 95 }],
    ['Centre-back', 'gold', [89, 91, 71, 70, 72, 68, 74, 81, 88], { heading: 97, physical: 96 }],
    ['Centre-back', 'gold', [87, 89, 73, 72, 74, 67, 75, 80, 85], { physical: 95, heading: 92 }],
    ['Right winger', 'gold', [72, 76, 88, 86, 78, 87, 84, 77, 84], { shooting: 95, vision: 93 }],
    ['Right winger', 'gold', [68, 73, 83, 88, 79, 82, 91, 88, 81], { agility: 96, dribbling: 93 }],
    ['Defensive midfielder', 'gold', [79, 87, 81, 80, 78, 76, 81, 82, 86], { physical: 94, mentality: 91 }],
    ['Centre-back', 'gold', [88, 88, 78, 74, 75, 74, 73, 76, 86], { heading: 95, physical: 92 }],
    ['Goalkeeper', 'gold', [80, 85, 77, 68, 75, 66, 88, 81, 86], { agility: 97, mentality: 92 }],
    ['Goalkeeper', 'silver', [79, 83, 76, 66, 74, 65, 84, 76, 86], { mentality: 93, agility: 90 }],
    ['Right-back', 'silver', [76, 81, 75, 76, 74, 71, 78, 82, 80], { pace: 88 }],
    ['Right-back', 'silver', [75, 80, 74, 78, 77, 73, 80, 84, 78], { pace: 90 }],
    ['Defensive midfielder', 'silver', [80, 81, 79, 75, 78, 74, 73, 72, 83], { mentality: 89 }],
    ['Defensive midfielder', 'silver', [77, 84, 77, 76, 75, 73, 76, 76, 81], { physical: 90 }],
    ['Striker', 'silver', [76, 82, 75, 82, 79, 82, 83, 82, 77], { shooting: 89 }],
    ['Attacking midfielder', 'silver', [73, 74, 82, 83, 80, 81, 83, 79, 77], { dribbling: 89 }],
    ['Centre-back', 'silver', [83, 84, 70, 70, 71, 66, 73, 78, 78], { heading: 89 }],
    ['Attacking midfielder', 'silver', [75, 76, 82, 80, 74, 82, 77, 73, 78], { shooting: 90 }],
    ['Striker', 'silver', [82, 82, 74, 76, 77, 81, 76, 76, 80], { heading: 89 }],
    ['Right winger', 'silver', [66, 70, 78, 83, 72, 82, 84, 83, 75], { shooting: 90 }],
    ['Left-back', 'silver', [73, 78, 73, 76, 72, 69, 79, 83, 77], { pace: 89 }],
    ['Defensive midfielder', 'silver', [82, 84, 75, 73, 74, 71, 70, 69, 80], { physical: 90 }],
    ['Goalkeeper', 'silver', [77, 81, 73, 65, 72, 63, 83, 76, 78], { agility: 89 }],
    ['Right winger', 'silver', [71, 75, 76, 81, 76, 78, 83, 85, 76], { pace: 91 }],
    ['Left-back', 'silver', [68, 72, 75, 79, 73, 70, 83, 84, 76], { pace: 90 }],
    ['Midfielder', 'silver', [73, 81, 74, 75, 73, 69, 76, 79, 78], { physical: 87 }],
    ['Centre-back', 'bronze', [78, 79, 61, 60, 62, 58, 62, 66, 68], { physical: 85 }],
    ['Striker', 'bronze', [76, 77, 64, 68, 68, 72, 69, 73, 69], { shooting: 80 }],
    ['Midfielder', 'bronze', [62, 66, 73, 75, 70, 69, 76, 74, 68], { dribbling: 81 }],
    ['Centre-back', 'bronze', [75, 76, 66, 65, 65, 60, 67, 71, 71], { physical: 82 }],
    ['Right winger', 'bronze', [59, 63, 70, 77, 66, 71, 81, 84, 68], { pace: 90 }],
    ['Defensive midfielder', 'bronze', [68, 72, 72, 70, 70, 67, 70, 69, 72], { vision: 79 }],
    ['Striker', 'bronze', [77, 76, 63, 64, 67, 72, 63, 65, 73], { heading: 84 }],
    ['Striker', 'bronze', [67, 69, 70, 75, 69, 70, 74, 73, 66], { dribbling: 81 }],
    ['Striker', 'bronze', [78, 77, 64, 64, 68, 73, 61, 62, 72], { heading: 85 }],
    ['Right-back', 'bronze', [67, 72, 68, 69, 68, 64, 71, 75, 71], { pace: 81 }],
    ['Centre-back', 'bronze', [74, 75, 65, 64, 64, 59, 66, 70, 69], { heading: 80 }],
    ['Goalkeeper', 'bronze', [70, 73, 66, 60, 66, 58, 74, 68, 71], { agility: 81 }]
  ].map((p, i) => {
    const stats = {};
    DP.KEYS.forEach((k, j) => { stats[k] = p[2][j]; });
    Object.assign(stats, p[3]);
    return { id: i + 1, name: DP.NAMES.players[i], get pos() { return DP.T(p[0]); }, tier: p[1], stats, sig: Object.keys(p[3]), ovr: Math.round(DP.KEYS.reduce((a, k) => a + stats[k], 0) / 9) };
  });

  // Clubs: [league, id, strength, shirt, shorts, trim]
  DP.LEAGUES = ['tr', 'en', 'es', 'de', 'it', 'fr'].map(id => ({ id, name: DP.NAMES.leagues[id] }));
  DP.CLUBS = [
    ['tr', 'tr1', 83, '#f2a516', '#a3162a', '#a3162a'],
    ['tr', 'tr2', 83, '#16275c', '#ffffff', '#ffd91a'],
    ['tr', 'tr3', 80, '#f4f4f2', '#17171a', '#17171a'],
    ['tr', 'tr4', 79, '#7a1530', '#3aa0da', '#9fd8ff'],
    ['tr', 'tr5', 75, '#d8202c', '#ffffff', '#ffffff'],
    ['tr', 'tr6', 74, '#e8c41a', '#c3202b', '#c3202b'],
    ['tr', 'tr7', 72, '#14161d', '#1fae5a', '#58e08a'],
    ['tr', 'tr8', 71, '#ff7a1a', '#14713c', '#14532b'],
    ['en', 'en1', 90, '#74b9ea', '#ffffff', '#14305c'],
    ['en', 'en2', 89, '#d81e2c', '#ffffff', '#ffffff'],
    ['en', 'en3', 88, '#b0121f', '#b0121f', '#ffd9a0'],
    ['en', 'en4', 86, '#1c3fae', '#1c3fae', '#ffffff'],
    ['en', 'en5', 84, '#6b1733', '#e9f1f7', '#9ccaec'],
    ['en', 'en6', 84, '#20222a', '#e8e8ea', '#ffffff'],
    ['en', 'en7', 83, '#c61524', '#f5f5f5', '#ffffff'],
    ['en', 'en8', 82, '#f5f6fa', '#18224a', '#18224a'],
    ['es', 'es1', 91, '#8a1538', '#1c2f7c', '#ffcf3a'],
    ['es', 'es2', 91, '#f8f8fb', '#f8f8fb', '#6a55b8'],
    ['es', 'es3', 87, '#cf2533', '#23386f', '#ffffff'],
    ['es', 'es4', 82, '#e0313d', '#16161a', '#ffffff'],
    ['es', 'es5', 82, '#e9f7ec', '#157a45', '#157a45'],
    ['es', 'es6', 81, '#ffe02e', '#ffe02e', '#1d3f8a'],
    ['es', 'es7', 80, '#2d6fd0', '#ffffff', '#ffffff'],
    ['es', 'es8', 79, '#f6f3f3', '#f6f3f3', '#c21f2d'],
    ['de', 'de1', 91, '#d3102c', '#d3102c', '#ffffff'],
    ['de', 'de2', 86, '#ffd900', '#17171a', '#17171a'],
    ['de', 'de3', 85, '#1c1c20', '#d8232f', '#ff6a5e'],
    ['de', 'de4', 83, '#f3f5f8', '#d41f3d', '#d41f3d'],
    ['de', 'de5', 81, '#fbfbfb', '#fbfbfb', '#d8202c'],
    ['de', 'de6', 80, '#2a2a30', '#2a2a30', '#ff5a5a'],
    ['de', 'de7', 80, '#b91c28', '#1b1b1f', '#ffffff'],
    ['de', 'de8', 76, '#eaf7f1', '#0f7a50', '#0f7a50'],
    ['it', 'it1', 89, '#1a4fa8', '#15161b', '#ffffff'],
    ['it', 'it2', 86, '#c4161f', '#f4f4f4', '#ffffff'],
    ['it', 'it3', 86, '#2ba0e3', '#ffffff', '#ffffff'],
    ['it', 'it4', 85, '#f2f2f2', '#17171a', '#17171a'],
    ['it', 'it5', 84, '#8f1d2c', '#8f1d2c', '#ffb52e'],
    ['it', 'it6', 83, '#9fd4f3', '#ffffff', '#153a63'],
    ['it', 'it7', 83, '#1e4fa0', '#111318', '#ffffff'],
    ['it', 'it8', 81, '#2356c4', '#2356c4', '#ffffff'],
    ['fr', 'fr1', 91, '#17264f', '#17264f', '#ff5a6a'],
    ['fr', 'fr2', 83, '#f6f9fc', '#f6f9fc', '#2a9bd8'],
    ['fr', 'fr3', 82, '#e6353f', '#ffffff', '#ffffff'],
    ['fr', 'fr4', 81, '#f4f5f8', '#1d3c8f', '#d92332'],
    ['fr', 'fr5', 80, '#d62a3a', '#1c2446', '#ffffff'],
    ['fr', 'fr6', 79, '#ffcf1f', '#c81c2c', '#c81c2c'],
    ['fr', 'fr7', 78, '#c91f2e', '#141416', '#ffffff'],
    ['fr', 'fr8', 78, '#23232a', '#d9262f', '#ff5f5f']
  ].map(c => ({
    id: c[1], lg: c[0], name: DP.NAMES.clubs[c[1]], ovr: c[2],
    ...(DP.NAMES.kits ? { a: DP.NAMES.kits[c[1]][0], b: DP.NAMES.kits[c[1]][1], t: DP.NAMES.kits[c[1]][2] } : { a: c[3], b: c[4], t: c[5] }),
    // Big clubs have one or two star players
    boss: c[2] >= 85 ? { gk: 'Giant keeper', def: 'Captain' } : c[2] >= 80 ? { def: 'Captain' } : null
  }));

  // Challenge ladder: [scene, difficulty 0-1, mirror, name]
  DP.LEVELS = [
    ['solo', 0.00, 1, 'First test'],        ['pen', 0.05, 1, 'Penalty spot'],
    ['dribble', 0.08, 1, 'Beat one man'],  ['onetwo', 0.12, 1, 'Give and go'],
    ['assist', 0.15, 1, 'Generous ten'], ['volley', 0.18, 1, 'Out of the air'],
    ['free', 0.22, 1, 'Over the wall'], ['wing', 0.26, 1, 'Right touchline'],
    ['steal', 0.30, 1, 'Pickpocket'],     ['long', 0.34, 1, 'From distance'],
    ['dribble', 0.40, -1, 'Tight space'],   ['onetwo', 0.45, -1, 'Wall pass'],
    ['free', 0.50, -1, 'Other corner'],       ['solo', 0.55, -1, 'Out of breath'],
    ['wing', 0.60, -1, 'Left touchline'],       ['volley', 0.65, -1, 'Flying ball'],
    ['assist', 0.70, -1, 'Final pass'],       ['steal', 0.76, -1, 'Press high'],
    ['long', 0.84, -1, 'Thirty metres'],      ['dribble', 0.95, 1, 'Night of the final']
  ].map((l, i) => ({ n: i + 1, type: l[0], lvl: l[1], mir: l[2], get name() { return DP.T(l[3]); } }));
})(typeof window !== 'undefined' ? window : globalThis);
