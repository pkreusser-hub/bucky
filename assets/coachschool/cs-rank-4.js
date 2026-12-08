/* Coach School, rank 4: POSITION COACH (DEFENSE). Data only (lessons, plays, puzzles, Game Day).
   Loads after cs-core.js, cs-lib.js, the puzzle types and the earlier rank files; Node vm loadable
   for the suite.

   Every football statement here comes from docs/coachschool-facts.md, Part A "Rank 4" and the
   sections it points at (1c techniques, 1d fronts, 4 zone landmarks, 5a/5b coverages, 8 gaps and
   techniques, the glossary), unless a line says otherwise. Technique numbers are a convention (8:
   "teach these as in Coach School"), and so are the zone depths (4) and Cover 6's sides (5a note):
   the copy says "in Coach School" or "on many teams" for them. Reading level as ranks 1 and 2: 3-4
   sentences per chalk-talk card, real coaching words, each explained the first time it appears.
   Tags tested here are taught in ranks 1, 2 or 4 only (rank 3 is written in parallel; nothing here
   leans on it).

   Shape as rank 2 (cs-rank-2.js): unit = { id, title, blurb, play, cards, walk, puzzles }. The
   first two puzzles of every set use the unit's own play; the rest are variants. Puzzle types: tap
   (with rank 4's find keys tech, job, zone, deep, edge, stunt), choice (with rank 4's question kinds
   tech, gapping, front, coverage, deep, job, stunt), place (a lineman to his technique, `at:
   'align'`; a cover man to his zone landmark, `at: '<ZONES name>'`), assign rule 'fit' (each
   one-gap lineman to the gap he owns) and predict (where the ball goes against the coverage). After
   rank 1 every set also mixes in two review puzzles from earlier ranks (CS.reviewPicks).

   Chalk: zone chalk on the coverage steps only (the man-coverage and zone-coverage units' cards and
   watched plays), listed one by one in `chalk` below; route chalk only on the two predict puzzles,
   whose answer is a route. No place or count puzzle shows zone chalk: the chalk would be the answer. */
(function (root) {
  'use strict';
  const CS = root.CS, L = CS.lib;

  /* ── plays ── A plain quick pass so every diagram moves after an answer (rank 2's pattern): the QB
     drops, the receivers run simple routes, the line sets to pass-block, one throw. */
  const OL = ['LT', 'LG', 'C', 'RG', 'RT'];
  const ROUTE = { X: 'hitch', Z: 'go', H: 'slant', U: 'flat' };
  function P(id, o) {
    const f = L.FORMATIONS[o.formation];
    const assign = { QB: { drop: 3 } };
    for (const id2 of OL) assign[id2] = { pass: 'set' };
    for (const p of f.players) {
      if (ROUTE[p.id]) assign[p.id] = { route: ROUTE[p.id] };
      if (p.id === 'Y') assign.Y = { route: p.y >= CS.ON_LINE_Y ? 'out' : 'seam' };
      if (p.id === 'RB') assign.RB = p.y >= -1.5 ? { route: 'hitch' } : { block: 'B-gap-L' };
      if (p.id === 'FB') assign.FB = { block: 'A-gap-R' };
    }
    const to = o.to || 'X', thr = CS.num(o.throwT, 1.3), cat = CS.num(o.catchT, 2.0);
    L.PLAYS[id] = {
      id, home: 'def', spot: 30, dist: 10, zones: false, ...o,
      assign: { ...assign, ...(o.assign || {}) },
      ball: [{ t: 0, ev: 'snap' }, { t: thr, ev: 'throw', to }, { t: cat, ev: 'catch' }],
      tags: o.tags || [],
    };
    delete L.PLAYS[id].to; delete L.PLAYS[id].throwT; delete L.PLAYS[id].catchT;
  }
  // A rank-4 copy of a library play (other teams, other spot, its own notes or none): the library
  // play itself is never changed. Concept and stunt stay (predict reads the concept, tap the stunt).
  function V(id, base, o) {
    if (!L.PLAYS[base]) return;
    const v = CS.variantOf(L.PLAYS[base], { routes: false, zones: false, ...o });
    v.id = id;
    delete v.src; delete v.beats; delete v.scheme;
    if (!o.callouts) delete v.callouts;
    v.tags = [];
    L.PLAYS[id] = v;
  }

  // Lesson plays (one per unit, with callouts).
  P('r4-tech', { name: 'Reading techniques', formation: 'singleback', defense: 'c3-43-under', teams: { off: 'NYG', def: 'PHI' }, spot: 33, to: 'Y', throwT: 1.4, catchT: 2.1,
    callouts: [
      { t: -1.0, focus: ['NT', 'C'], text: 'Shaded on the center: a 1 technique.' },
      { t: -0.6, focus: ['DT-L', 'LG'], text: 'On the outside shoulder of the guard: a 3 technique.' },
      { t: -0.2, focus: ['SAM', 'Y'], text: 'On the outside shoulder of the tight end: a 9 technique.' },
    ] });
  P('r4-over', { name: 'The Over front', formation: 'singleback', defense: 'c3-43-over', teams: { off: 'DAL', def: 'WSH' }, spot: 41, to: 'Y', throwT: 1.4, catchT: 2.1,
    callouts: [
      { t: -1.0, focus: 'Y', text: 'The tight end is on the right, so that is the strength.' },
      { t: -0.6, focus: 'DT-R', text: 'The 3 technique is on the strong side: this is the Over.' },
      { t: -0.2, focus: 'DT-L', text: 'The nose is a 1 technique on the weak side.' },
    ] });
  P('r4-34', { name: 'Two-gap 3-4', formation: 'singleback', defense: 'c3-34', teams: { off: 'CLE', def: 'PIT' }, spot: 27, to: 'Y', throwT: 1.4, catchT: 2.1,
    callouts: [
      { t: -1.0, focus: ['NT', 'C'], text: 'Head-up on the center: a 0 technique.' },
      { t: -0.6, focus: ['DE-L', 'DE-R'], text: 'Head-up on the tackles: two 4 techniques.' },
      { t: -0.2, focus: 'dl', text: 'Head-up men play two gaps: each owns the gap on either side of his blocker.' },
    ] });
  // Cover 1: the library's mesh play, other teams, notes about the defense.
  V('r4-c1', 'mesh-vs-c1', { tag: 'r4', name: 'Cover 1', teams: { off: 'ATL', def: 'NO' }, spot: 36, zones: ['FS'],
    callouts: [
      { t: -1.0, focus: ['CB-L', 'CB-R'], text: 'The corners press their receivers: man coverage.' },
      { t: -0.5, focus: 'FS', text: 'One safety deep in the middle, free to help: Cover 1.' },
      { t: 1.2, focus: ['SS', 'H'], text: 'In man he turns and runs with his receiver across the field.' },
    ] });
  // Cover 3: the library's four verticals, other teams, notes about the coverage.
  V('r4-c3', 'four-verts-vs-c3', { tag: 'r4', name: 'Cover 3', teams: { off: 'LAC', def: 'DEN' }, spot: 32, zones: true,
    callouts: [
      { t: -1.0, focus: ['CB-L', 'FS', 'CB-R'], text: 'Three deep defenders, each with a deep third: Cover 3.' },
      { t: -0.5, focus: ['WILL', 'MIKE', 'SS', 'NB'], text: 'Four more underneath.' },
      { t: 2.2, focus: 'FS', text: 'Four verticals against three deep: the middle safety can only take one seam.' },
    ] });
  // Run fits: the library's outside zone (a run to the right, the edge and the force in play), other
  // teams, notes before the snap on who fits where (the engine draws the blocks and the tackle).
  V('r4-fit', 'run-outside-zone', { tag: 'r4', name: 'Run fits', teams: { off: 'TEN', def: 'HOU' }, spot: 38,
    callouts: [
      { t: -1.0, focus: 'line', text: 'Every gap along this line needs a defender.' },
      { t: -0.6, focus: 'DE-R', text: 'The end on the edge has contain: keep the runner from getting outside.' },
      { t: -0.2, focus: ['CB-R', 'SS'], text: 'The force player turns an outside run back inside: in Coach School, usually the corner or the strong safety.' },
    ] });
  // The T-E twist: the library's stunt play, other teams, route chalk off.
  V('r4-te', 'stunt-te-twist', { tag: 'r4', name: 'T-E twist', teams: { off: 'SEA', def: 'SF' }, spot: 44,
    callouts: [
      { t: 0.15, focus: 'DT-L', text: 'The tackle crashes outside first.' },
      { t: 0.6, focus: 'DE-L', text: 'The end loops inside, behind him.' },
      { t: 1.3, focus: ['LT', 'LG'], text: 'The blockers pass them off. Pass one off badly and a rusher comes free.' },
    ] });

  // Variant plays for cards and puzzles.
  P('r4-v-2i', { formation: 'singleback', defense: 'c3-43-over', teams: { off: 'MIN', def: 'GB' }, spot: 35, to: 'Y', align: { 'DT-R': { x: L.TECHNIQUES['2i'].R, y: 1 } } });
  P('r4-v-34', { formation: 'singleback', defense: 'c3-34', teams: { off: 'KC', def: 'BAL' }, hash: 'L', spot: 46, to: 'Y' });
  P('r4-v-34-m', { formation: 'singleback', mirror: true, defense: 'c2-34', teams: { off: 'NE', def: 'PIT' }, hash: 'R', spot: 30, to: 'Y' });
  P('r4-v-under', { formation: 'singleback', defense: 'c3-43-under', teams: { off: 'CAR', def: 'TB' }, spot: 29, to: 'Y' });
  P('r4-v-under-m', { formation: 'singleback', mirror: true, defense: 'c2-43-under', teams: { off: 'DET', def: 'CHI' }, hash: 'L', spot: 52, to: 'Y' });
  P('r4-v-under-i', { formation: 'i-form', defense: 'c3-43-under', teams: { off: 'SF', def: 'SEA' }, hash: 'R', spot: 37, to: 'Y' });
  P('r4-v-over-m', { formation: 'singleback', mirror: true, defense: 'c3-43-over', teams: { off: 'IND', def: 'JAX' }, hash: 'R', spot: 25, to: 'Y' });
  P('r4-v-over-i', { formation: 'i-form', defense: 'c2-43-over', teams: { off: 'BAL', def: 'CIN' }, hash: 'L', spot: 33, to: 'Y' });
  P('r4-v-nickel-m', { formation: 'gun-2x2', mirror: true, defense: 'c3-nickel', teams: { off: 'ARI', def: 'LAR' }, hash: 'L', spot: 40, to: 'H' });
  P('r4-v-c0', { formation: 'gun-2x2', defense: 'c0-nickel', teams: { off: 'BUF', def: 'MIA' }, spot: 43, to: 'H', throwT: 1.0, catchT: 1.6, assign: { RB: { block: 'B-gap-R' } } });
  P('r4-v-c0-m', { formation: 'gun-2x2', mirror: true, defense: 'c0-nickel', teams: { off: 'PIT', def: 'CLE' }, hash: 'R', spot: 58, to: 'H', throwT: 1.0, catchT: 1.6, assign: { RB: { block: 'B-gap-L' } } });
  P('r4-v-2m', { formation: 'gun-2x2', defense: 'c2m-nickel', teams: { off: 'GB', def: 'MIN' }, spot: 36, to: 'X', assign: { RB: { block: 'B-gap-R' } } });
  P('r4-v-2m-m', { formation: 'gun-2x2', mirror: true, defense: 'c2m-nickel', teams: { off: 'HOU', def: 'IND' }, hash: 'L', spot: 47, to: 'X', assign: { RB: { block: 'B-gap-L' } } });
  P('r4-v-c1', { formation: 'gun-2x2', defense: 'c1-nickel', teams: { off: 'TEN', def: 'NE' }, hash: 'R', spot: 31, to: 'H', assign: { RB: { block: 'B-gap-R' } } });
  P('r4-v-c2', { formation: 'gun-2x2', defense: 'c2-nickel', teams: { off: 'JAX', def: 'TEN' }, spot: 39, to: 'H' });
  P('r4-v-c2-m', { formation: 'gun-2x2', mirror: true, defense: 'c2-nickel', teams: { off: 'LV', def: 'KC' }, hash: 'R', spot: 28, to: 'H' });
  P('r4-v-t2', { formation: 'gun-2x2', defense: 't2-nickel', teams: { off: 'CHI', def: 'TB' }, spot: 45, to: 'H' });
  P('r4-v-c4', { formation: 'gun-2x2', defense: 'c4-nickel', teams: { off: 'CIN', def: 'BAL' }, spot: 37, to: 'H' });
  P('r4-v-c4-m', { formation: 'gun-2x2', mirror: true, defense: 'c4-nickel', teams: { off: 'SEA', def: 'ARI' }, hash: 'R', spot: 42, to: 'H' });
  P('r4-v-c6', { formation: 'gun-2x2', defense: 'c6-nickel', teams: { off: 'KC', def: 'LV' }, spot: 34, to: 'H' });
  P('r4-v-fit-34', { formation: 'singleback', mirror: true, defense: 'c3-34', teams: { off: 'LAR', def: 'ARI' }, spot: 36, to: 'Y' });
  P('r4-v-fit-i', { formation: 'i-form', defense: 'c3-43-over', teams: { off: 'GB', def: 'DET' }, hash: 'R', spot: 32, to: 'Y' });
  // Predict: smash to the left vs Cover 2 (the predict type's own fixture, cs-pz-predict.js, as a
  // rank-4 copy with other teams).
  V('r4-v-smash', 'smash-vs-c2', { tag: 'r4', name: 'Smash left vs Cover 2', teams: { off: 'MIA', def: 'BUF' }, spot: 40, routes: ['H', 'X'], assign: { Z: { route: 'go' }, Y: { route: 'flat' } } });
  // Twists.
  V('r4-v-et', 'stunt-et-twist', { tag: 'r4', name: 'E-T twist', teams: { off: 'TB', def: 'CAR' }, spot: 31 });
  V('r4-v-et-m', 'stunt-et-twist', { tag: 'r4m', name: 'E-T twist', mirror: true, teams: { off: 'CHI', def: 'MIN' }, hash: 'R', spot: 39 });
  V('r4-v-te-m', 'stunt-te-twist', { tag: 'r4m', name: 'T-E twist', mirror: true, teams: { off: 'NYG', def: 'SF' }, hash: 'L', spot: 27 });
  // Game Day plays.
  P('r4-g-1', { formation: 'singleback', defense: 'c2-43-under', teams: { off: 'PHI', def: 'WSH' }, hash: 'R', spot: 44, to: 'Y' });
  P('r4-g-2', { formation: 'singleback', mirror: true, defense: 'c3-43-over', teams: { off: 'BUF', def: 'GB' }, spot: 31, to: 'Y' });
  P('r4-g-3', { formation: 'singleback', defense: 'c4-34', teams: { off: 'CIN', def: 'PIT' }, hash: 'L', spot: 38, to: 'Y' });
  P('r4-g-4', { formation: 'gun-2x2', mirror: true, defense: 'c1-nickel', teams: { off: 'DAL', def: 'KC' }, spot: 55, to: 'H', assign: { RB: { block: 'B-gap-L' } } });
  P('r4-g-5', { formation: 'gun-2x2', defense: 't2-nickel', teams: { off: 'GB', def: 'CHI' }, hash: 'R', spot: 26, to: 'H' });
  P('r4-g-6', { formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'NYJ', def: 'BUF' }, hash: 'L', spot: 48, to: 'X' });
  V('r4-g-7', 'stunt-te-twist', { tag: 'r4g', name: 'T-E twist', teams: { off: 'KC', def: 'DEN' }, hash: 'R', spot: 35 });

  /* ── helpers for writing lessons (rank 2's) ── */
  const card = (title, teaches, ...say) => {
    const s = say.map(([focus, text]) => ({ focus: CS.toArr(focus), text }));
    return { title, teaches, say: s, text: s.map((b) => b.text).join(' ') };
  };
  const onPlay = (c, play, extra) => ({ ...c, play, ...(extra || {}) });

  /* ── helpers for writing puzzles ── */
  const tap = (id, play, prompt, find, answer, tags, why, extra) => ({ id, type: 'tap', play, prompt, find, answer, tags, why, ...(extra || {}) });
  const choice = (id, play, prompt, q, options, answer, tags, why, extra) => ({ id, type: 'choice', play, prompt, q, options: options.map(([t, v]) => ({ t, v })), answer, tags, why, ...(extra || {}) });
  // place, a lineman to his technique (`at: 'align'`, read from the front in the library). Shades
  // are half a yard apart (1c), so the tolerance is 0.4 yd: a drop on the next technique over (a 2
  // or a 4i for a 3) is wrong. He starts behind the line over the ball, on nobody's spot.
  const TECH_TOL_WHY = 'Techniques are half a yard apart (fact sheet 1c), so 0.4 yd: close enough to read as his spot, and a drop on the next technique over is wrong.';
  const placeAlign = (id, play, prompt, who, tags, why, extra) => {
    const c = CS.compile(L.PLAYS[play]), p = c.byId[who];
    return { id, type: 'place', play, prompt, move: [who], at: { [who]: 'align' }, from: { [who]: { x: c.ballX, y: 2.7 } }, tol: 0.4, tolWhy: TECH_TOL_WHY,
      answer: { [who]: { x: p.x, y: p.y } }, tags, why, ...(extra || {}) };
  };
  // place, a cover man to his zone landmark (fact sheet 4: "Defenders are coached to landmarks").
  // The tolerance is under half the distance between any two landmarks offered (validate() holds it).
  const ZONE_TOL_WHY = 'Under half the distance between the two nearest landmarks offered, so one drop can never count for two.';
  const placeZone = (id, play, prompt, who, zone, marks, tol, tags, why, extra) => {
    const c = CS.compile(L.PLAYS[play]), z = L.ZONES[zone];
    return { id, type: 'place', play, prompt, move: [who], at: { [who]: zone }, marks, tol, tolWhy: ZONE_TOL_WHY,
      answer: { [who]: { x: z.x + c.dX, y: z.y } }, tags, why, ...(extra || {}) };
  };
  // assign, rule 'fit' (cs-pz-assign.js): each one-gap lineman to the gap his shade puts him in.
  const GAPS8 = ['D-gap-L', 'C-gap-L', 'B-gap-L', 'A-gap-L', 'A-gap-R', 'B-gap-R', 'C-gap-R', 'D-gap-R'];
  const fit = (id, play, prompt, blockers, answer, tags, why) => ({ id, type: 'assign', rule: 'fit', play, blockers, targets: GAPS8, prompt, answer, tags, why });
  const predict = (id, play, prompt, answer, tags, why, extra) => ({ id, type: 'predict', play, prompt, answer, tags, why, ...(extra || {}) });

  const TECH4 = (...ts) => ts.map((t) => [t === 'wide' ? 'Wide' : t, t]);
  const FRONT = [['Over', 'over'], ['Under', 'under']];
  const GAPPING = [['One-gap', 'one'], ['Two-gap', 'two']];
  const COV = { 'cov:0': 'Cover 0', 'cov:1': 'Cover 1', 'cov:2': 'Cover 2', 'cov:tampa2': 'Tampa 2', 'cov:3': 'Cover 3', 'cov:4': 'Cover 4', 'cov:6': 'Cover 6', 'cov:2man': '2-man' };
  const covOpts = (...cs) => cs.map((c) => [COV[c], c]);
  const DEEP = [['0', 0], ['1', 1], ['2', 2], ['3', 3]];
  const DEEP4 = [['1', 1], ['2', 2], ['3', 3], ['4', 4]];
  const JOB = [['Man', 'man'], ['Zone', 'zone'], ['Rush', 'rush']];
  const STUNT = [['T-E twist', 'te-twist'], ['E-T twist', 'et-twist']];
  const DEEPMARKS = ['deep-third-L', 'deep-third-M', 'deep-third-R', 'deep-half-L', 'deep-half-R'];

  const units = [
    /* ── 1. techniques ── */
    {
      id: 'r4-u1', title: 'Techniques', blurb: 'The numbers for where a defensive lineman lines up.', play: 'r4-tech',
      cards: [
        card('Techniques', ['tech:number'],
          ['dl', 'A technique is a number for where a defensive lineman lines up.'],
          [['DT-L', 'LG'], 'It says which blocker he is across from, and which shoulder of that blocker he is on.'],
          ['dl', 'The numbers are a coaching convention, not a rule: teams number them differently, and these are Coach School\'s.']),
        card('Head-up and shade', ['tech:shade'],
          [['NT', 'C'], 'Head-up means right across from the middle of the blocker; a shade is half a yard to one side of it.'],
          ['NT', 'In Coach School an even number is head-up and an odd number is a shade, the common modern system.'],
          ['NT', 'This nose is shaded on the center, so he is a 1 technique.']),
        onPlay(card('Center and guards', ['tech:inside'],
          ['C', 'A 0 technique is head-up on the center, and a 1 is a shade on him.'],
          [['DT-R', 'RG'], 'On a guard, a 2i is on his inside shoulder, a 2 is head-up and a 3 is on his outside shoulder.'],
          ['DT-R', 'This tackle is on the inside shoulder of the right guard: a 2i. The "i" means inside.']), 'r4-v-2i'),
        card('Tackles and tight ends', ['tech:outside'],
          ['RT', 'On a tackle, a 4i is inside, a 4 is head-up and a 5 is on his outside shoulder.'],
          [['SAM', 'Y'], 'On a tight end, Coach School uses 7 inside, 6 head-up and 9 outside, so this Sam is a 9.'],
          ['DE-L', 'Well outside the end of the line is a wide 9, or a wide 5 when there is no tight end, like this end. Some teams swap 6 and 7.']),
      ],
      walk: [
        { prompt: 'Tap the 3 technique: the man on a guard\'s outside shoulder.', look: ['ol'], find: { tech: '3' }, answer: 'DT-L' },
        { prompt: 'Now tap the 9 technique: outside the tight end.', look: ['Y'], find: { tech: '9' }, answer: 'SAM' },
      ],
      puzzles: [
        choice('r4-u1-p1', 'r4-tech', 'What technique is the ringed lineman?', 'tech', TECH4('0', '1', '2i', '3'), 1, ['tech:shade', 'tech:inside'], 'He is shaded on the center, half a yard to one side: a 1.', { of: 'NT', focus: ['NT'] }),
        placeAlign('r4-u1-p2', 'r4-tech', 'Drag the defensive tackle back to his 3 technique: the outside shoulder of the left guard.', 'DT-L', ['tech:inside'], 'A 3 is half a yard outside the middle of the guard, in the B gap.', { zoom: ['LT', 'LG', 'C', 'NT'], trap: { 'DT-L': { x: CS.compile(L.PLAYS['r4-tech']).byId.LG.x, y: 1 } } }),
        choice('r4-u1-p3', 'r4-v-34', 'What technique is the ringed nose tackle?', 'tech', TECH4('0', '1', '2', '3'), 0, ['tech:inside', 'tech:shade'], 'He is head-up on the center: a 0.', { of: 'NT', focus: ['NT'] }),
        tap('r4-u1-p4', 'r4-v-2i', 'Tap the 2i technique.', { tech: '2i' }, 'DT-R', ['tech:inside'], 'He is on the inside shoulder of the right guard: a 2i.'),
        choice('r4-u1-p5', 'r4-v-34', 'What technique is the ringed end?', 'tech', TECH4('4i', '4', '5', '9'), 1, ['tech:outside', 'tech:shade'], 'He is head-up on the tackle: a 4.', { of: 'DE-R', focus: ['DE-R'] }),
        placeAlign('r4-u1-p6', 'r4-v-over-i', 'Drag the right defensive end to his 5 technique: the outside shoulder of the right tackle.', 'DE-R', ['tech:outside'], 'A 5 is half a yard outside the middle of the tackle.', { zoom: ['RG', 'RT', 'Y', 'DT-R'] }),
        choice('r4-u1-p7', 'r4-v-under', 'Does every team number techniques the same way?', 'fact', [['Yes, it is a rule', 'yes'], ['No, it varies by team', 'no']], 1, ['tech:number'], 'It varies: technique numbers are coaching convention, not a rule. Some systems even swap 6 and 7.', { truth: 'no', src: 'facts B 8, Defensive line techniques' }),
        choice('r4-u1-p8', 'r4-v-under', 'What technique is the ringed Sam?', 'tech', TECH4('5', '6', '7', '9'), 3, ['tech:outside'], 'He is on the outside shoulder of the tight end: a 9.', { of: 'SAM', focus: ['SAM'] }),
      ],
    },
    /* ── 2. Over and Under ── */
    {
      id: 'r4-u2', title: 'Over and Under', blurb: 'Two ways to line up a 4-3, and how to tell them apart.', play: 'r4-over',
      cards: [
        card('Over', ['front:over'],
          ['Y', 'Over and Under are two ways to line up a 4-3 front.'],
          ['DT-R', 'In the Over, the 3 technique goes to the strength, the tight end\'s side.'],
          ['DT-L', 'The nose lines up as a 1 technique on the weak side.']),
        onPlay(card('Under', ['front:under'],
          ['NT', 'In the Under, the nose shades the center to the strength.'],
          ['DT-L', 'The 3 technique goes to the weak side.'],
          [['SAM', 'Y'], 'The Sam walks up on the line, outside the tight end.']), 'r4-v-under'),
        card('Spot it', ['front:spot'],
          ['dl', 'To tell them apart, find the 3 technique.'],
          [['DT-R', 'Y'], 'On the tight end\'s side it is an Over; away from it, an Under.'],
          ['dl', 'Why it matters: the front shifts where the defense is strong against the run.']),
      ],
      walk: [
        { prompt: 'Tap the 3 technique.', look: ['dl'], find: { tech: '3' }, answer: 'DT-R' },
        { prompt: 'Now tap the nose, the 1 technique.', look: ['C'], find: { tech: '1' }, answer: 'DT-L' },
      ],
      puzzles: [
        choice('r4-u2-p1', 'r4-over', 'Over or Under?', 'front', FRONT, 0, ['front:spot', 'front:over'], 'The 3 technique is on the tight end\'s side, the strength: the Over.'),
        tap('r4-u2-p2', 'r4-over', 'In this Over, tap the nose: the 1 technique on the weak side.', { tech: '1' }, 'DT-L', ['front:over'], 'In the Over the 1 technique nose goes to the weak side, away from the tight end.'),
        choice('r4-u2-p3', 'r4-v-under-m', 'The tight end is on the left. Over or Under?', 'front', FRONT, 1, ['front:spot', 'front:under'], 'The 3 technique is on the right, away from the tight end: the Under.', { focus: ['Y'] }),
        placeAlign('r4-u2-p4', 'r4-v-under', 'This is an Under. Drag the defensive tackle to his 3 technique.', 'DT-L', ['front:under'], 'In the Under the 3 technique goes to the weak side, away from the tight end: the left guard\'s outside shoulder.', { zoom: ['ol', 'Y'], trap: { 'DT-L': 'DT-L~mirror' } }),
        placeAlign('r4-u2-p5', 'r4-v-under-i', 'This is an Under. Drag the Sam to his spot.', 'SAM', ['front:under', 'tech:outside'], 'In the Under the Sam walks up on the line outside the tight end: a 9 technique.', { zoom: ['RT', 'Y', 'DE-R'], from: { SAM: { x: CS.compile(L.PLAYS['r4-v-under-i']).ballX + 6, y: 4.5 } } }),
        choice('r4-u2-p6', 'r4-v-over-m', 'Over or Under?', 'front', FRONT, 0, ['front:spot'], 'The tight end is on the left, and so is the 3 technique: the Over.'),
        tap('r4-u2-p7', 'r4-v-under-m', 'In this Under, tap the 3 technique.', { tech: '3' }, 'DT-R', ['front:under'], 'In the Under the 3 technique goes to the weak side, away from the tight end.'),
        choice('r4-u2-p8', 'r4-v-over-i', 'Why does a defense pick Over or Under?', 'fact', [['It shifts where the defense is strong against the run', 'run'], ['It decides who covers the deep middle', 'deep'], ['The rules say so on 3rd down', 'rule']], 0, ['front:spot'], 'The front moves the 3 technique, and with him where the defense is strong against the run.', { truth: 'run', src: 'facts A, rank 4, Over vs Under (4-3)' }),
      ],
    },
    /* ── 3. one-gap and two-gap ── */
    {
      id: 'r4-u3', title: 'One gap, two gaps', blurb: 'Attack one gap, or control the blocker and own two.', play: 'r4-34',
      cards: [
        onPlay({ ...card('One-gap', ['gap:one'],
          ['DT-R', 'A one-gap lineman attacks and owns one gap.'],
          [['DT-R', 'RG'], 'It is the gap his shade puts him in: this 3 technique owns the right B gap.'],
          [['DT-L', 'C'], 'The 1 technique next to him owns the left A gap.']), gaps: true }, 'r4-over'),
        card('Two-gap', ['gap:two'],
          [['NT', 'C'], 'A two-gap lineman lines up head-up on his blocker.'],
          ['NT', 'He controls that blocker, is responsible for the gap on either side of him, and then sheds him.'],
          [['DE-L', 'DE-R'], 'Two-gap goes with the traditional 3-4: the nose on the center and the ends on the tackles.']),
        card('Spot it', ['gap:spot'],
          ['dl', 'To spot two-gap, look for head-up alignments.'],
          ['NT', 'After the snap you see a hand-fight with the blocker instead of a charge into a gap.'],
          ['DE-L', 'Many modern 3-4 teams play their ends in a 4i or a 5 and one-gap instead.']),
      ],
      walk: [
        { prompt: 'Tap the lineman head-up on the center.', look: ['C'], find: { tech: '0' }, answer: 'NT' },
        { prompt: 'Now tap the head-up man on the right tackle.', look: ['RT'], find: { tech: '4', side: 'R' }, answer: 'DE-R' },
      ],
      puzzles: [
        choice('r4-u3-p1', 'r4-34', 'One-gap or two-gap: what does the ringed nose tackle play?', 'gapping', GAPPING, 1, ['gap:two', 'gap:spot'], 'He is head-up on the center: a two-gap player, responsible for the A gap on either side.', { of: 'NT', focus: ['NT'] }),
        tap('r4-u3-p2', 'r4-34', 'Tap the two-gap end on the left: head-up on the tackle.', { tech: '4', side: 'L' }, 'DE-L', ['gap:two', 'tech:outside'], 'Head-up on the left tackle, a 4 technique: he owns the gap on either side of him.'),
        fit('r4-u3-p3', 'r4-over', 'One-gap 4-3 Over. Connect each lineman to the gap he owns: tap a lineman, then a gap letter.', ['DE-L', 'DT-L', 'DT-R', 'DE-R'],
          // By hand (1c/1d, 4-3 Over vs singleback, no hash): DE-L 23.17, outside the LT (23.67), no tight
          // end on the left -> left C; DT-L 26.17, the center's left shade -> left A; DT-R 28.67, outside the
          // RG (28.17) -> right B; DE-R 30.17, outside the RT (29.67), inside the tight end (31.17) -> right C.
          { 'DE-L': 'C-gap-L', 'DT-L': 'A-gap-L', 'DT-R': 'B-gap-R', 'DE-R': 'C-gap-R' }, ['gap:one'], 'A one-gap lineman owns the gap his shade puts him in: left C, left A, right B, right C.'),
        choice('r4-u3-p4', 'r4-v-over-i', 'One-gap or two-gap: what does the ringed tackle play?', 'gapping', GAPPING, 0, ['gap:one', 'gap:spot'], 'He is shaded on the guard\'s outside shoulder, a 3: he attacks and owns the B gap.', { of: 'DT-R', focus: ['DT-R'] }),
        fit('r4-u3-p5', 'r4-v-under', 'One-gap 4-3 Under. Connect each lineman to the gap he owns.', ['DE-L', 'DT-L', 'NT', 'DE-R'],
          // By hand (1d Under vs singleback): DE-L 22.67, outside the LT -> left C; DT-L 24.67, outside the
          // LG (25.17) -> left B; NT 27.17, the center's right shade -> right A; DE-R 30.17 -> right C.
          { 'DE-L': 'C-gap-L', 'DT-L': 'B-gap-L', NT: 'A-gap-R', 'DE-R': 'C-gap-R' }, ['gap:one', 'front:under'], 'Each one-gap lineman owns the gap his shade puts him in: left C, left B, right A, right C.'),
        choice('r4-u3-p6', 'r4-v-34-m', 'Two-gap is associated with which defense?', 'fact', [['The traditional 3-4', '34'], ['The nickel 4-2-5', 'nickel'], ['The dime 4-1-6', 'dime']], 0, ['gap:two'], 'Two-gap is associated with traditional 3-4 defenses: a nose on the center, ends on the tackles.', { truth: '34', src: 'facts A, rank 4, One-gap vs two-gap' }),
        fit('r4-u3-p7', 'r4-v-nickel-m', 'One-gap nickel, the tight end flexed out. Connect each lineman to the gap he owns.', ['DE-L', 'DT-L', 'DT-R', 'DE-R'],
          // By hand (1e nickel, mirrored, ball on the left hash: everyone shifts alike): mirrored, the 3
          // technique is outside the LG -> left B, the 1 is on the center's right -> right A, the ends are
          // outside the tackles with no tight end inline -> left C and right C.
          { 'DE-L': 'C-gap-L', 'DT-L': 'B-gap-L', 'DT-R': 'A-gap-R', 'DE-R': 'C-gap-R' }, ['gap:one'], 'Shaded men own the gap they are shaded into: left C, left B, right A, right C.'),
        choice('r4-u3-p8', 'r4-v-34-m', 'How do you spot a two-gap lineman?', 'fact', [['Head-up on his blocker, then a hand-fight', 'headup'], ['Shaded into a gap, then a charge through it', 'shade'], ['Standing up, a yard off the ball', 'stand']], 0, ['gap:spot'], 'Head-up alignments and a hand-fight instead of a charge.', { truth: 'headup', src: 'facts A, rank 4, One-gap vs two-gap' }),
      ],
    },
    /* ── 4. man coverage: Cover 0, Cover 1, 2-man ── */
    {
      id: 'r4-u4', title: 'Man coverage', blurb: 'Man or zone, the deep count, Cover 0, Cover 1 and 2-man.', play: 'r4-c1',
      cards: [
        card('Man or zone', ['cv:manzone'],
          [['CB-L', 'X'], 'In man coverage each cover player has a receiver.'],
          ['db', 'In zone coverage each has an area and covers whoever comes into it.'],
          [['SS', 'H'], 'Spot it: in man, defenders turn and run with receivers across the field; in zone, they drop to spots and watch the quarterback.']),
        { ...card('The deep count', ['cv:deep'],
          ['db', 'A quick read of any coverage is its deep count: how many defenders are responsible for deep zones at the snap.'],
          ['FS', 'Here only the free safety is, so the count is 1.'],
          [['CB-L', 'CB-R'], 'The corners are pressed on their receivers, about a yard away, to jam them.']), zones: ['FS'] },
        onPlay(card('Cover 0', ['cv:0'],
          ['db', 'Cover 0 is all-out man with no deep help, and the most rushers: six, or seven.'],
          ['db', 'Spot it: no deep safety and a defender tight on every receiver.'],
          ['dl', 'Pressure arrives fast, but one missed tackle or one lost route is a long touchdown.']), 'r4-v-c0'),
        { ...card('Cover 1', ['cv:1'],
          [['CB-L', 'CB-R'], 'Cover 1 is man coverage with one deep free safety.'],
          ['FS', 'Spot it: one high safety, with the corners pressed or tight.'],
          ['WILL', 'An extra man can sit in the low middle as a robber, jumping crossers, or come as a fifth rusher.'],
          [['H', 'Y'], 'Crossing routes and rubs are its weak spot.']), zones: ['FS'] },
        onPlay({ ...card('2-man', ['cv:2man'],
          [['FS', 'SS'], '2-man is two deep halves with man coverage underneath.'],
          ['CB-L', 'The corners play trail technique: just behind and under the receiver, trusting the help deep.'],
          ['db', 'Spot it: two high safeties, the corners tight and inside.']), zones: ['FS', 'SS'] }, 'r4-v-2m'),
      ],
      walk: [
        { prompt: 'Tap the one defender with a deep zone.', look: ['db'], find: { deep: true }, answer: 'FS' },
        { prompt: 'Everyone else in coverage plays man but one. Tap the robber, the man in a low middle zone.', look: ['lb'], find: { job: 'zone', deep: false }, answer: 'WILL' },
      ],
      puzzles: [
        choice('r4-u4-p1', 'r4-c1', 'What coverage is this?', 'coverage', covOpts('cov:0', 'cov:1', 'cov:2man', 'cov:3'), 1, ['cv:1'], 'Man coverage with one free safety deep: Cover 1.'),
        choice('r4-u4-p2', 'r4-c1', 'What is the ringed corner\'s job?', 'job', JOB, 0, ['cv:manzone', 'cv:1'], 'He is pressed on his receiver and goes where he goes: man.', { of: 'CB-L', focus: ['CB-L'] }),
        choice('r4-u4-p3', 'r4-v-c0', 'How many deep defenders does this coverage have?', 'deep', DEEP, 0, ['cv:deep', 'cv:0'], 'None: no safety deep, a man on every receiver. Cover 0.'),
        choice('r4-u4-p4', 'r4-v-2m', 'What coverage is this?', 'coverage', covOpts('cov:0', 'cov:1', 'cov:2man', 'cov:4'), 2, ['cv:2man'], 'Two safeties deep, man underneath: 2-man.'),
        tap('r4-u4-p5', 'r4-v-2m-m', 'This is 2-man. Tap the safety with the deep half on the left.', { deep: true, side: 'L' }, 'SS', ['cv:2man', 'cv:deep'], 'Two deep halves, one safety in each: with the formation flipped, the strong safety has the left one.'),
        choice('r4-u4-p6', 'r4-v-c1', 'How many deep defenders does this coverage have?', 'deep', DEEP, 1, ['cv:deep', 'cv:1'], 'Only the free safety: Cover 1.'),
        choice('r4-u4-p7', 'r4-v-c0-m', 'What coverage is this?', 'coverage', covOpts('cov:0', 'cov:1', 'cov:2man', 'cov:3'), 0, ['cv:0'], 'Nobody deep, everyone tight on a receiver or rushing: Cover 0.'),
        choice('r4-u4-p8', 'r4-v-c1', 'Which routes give Cover 1 trouble?', 'fact', [['Crossing routes and rubs', 'cross'], ['A run up the middle', 'run'], ['Deep balls over the top', 'deep']], 0, ['cv:1', 'cv:manzone'], 'Crossers and rubs: a man defender chasing a crosser runs into the traffic.', { truth: 'cross', src: 'facts B 5b, Cover 1 holes' }),
      ],
    },
    /* ── 5. zone coverages: Cover 3, 2, Tampa 2, 4, 6 ── */
    {
      id: 'r4-u5', title: 'Zone coverage', blurb: 'Cover 3, Cover 2, Tampa 2, Cover 4 and Cover 6.', play: 'r4-c3',
      cards: [
        { ...card('Cover 3', ['cv:3'],
          [['CB-L', 'FS', 'CB-R'], 'Cover 3 has three deep defenders, each with a deep third, and four underneath.'],
          ['FS', 'Spot it: one high safety, the corners off and deep, about 7 yards.'],
          ['NB', 'It is strong against deep balls and the run, but four verticals against three deep can beat it.']), zones: true },
        onPlay({ ...card('Cover 2', ['cv:2'],
          [['FS', 'SS'], 'Cover 2 splits the deep field into two halves, one for each safety, with five underneath.'],
          ['CB-L', 'The corners sit shallow, about 5 yards, and own the flats.'],
          ['CB-R', 'Its hole is along the sideline between the corner and the half safety, about 15 to 20 yards deep.']), zones: true }, 'r4-v-c2'),
        onPlay({ ...card('Tampa 2', ['cv:tampa2'],
          ['MIKE', 'Tampa 2 is Cover 2 with the Mike running deep down the middle.'],
          [['FS', 'SS'], 'That closes Cover 2\'s seam between the two safeties.'],
          ['db', 'Before the snap it is hard to tell from Cover 2.']), zones: true }, 'r4-v-t2'),
        onPlay({ ...card('Cover 4', ['cv:4'],
          [['CB-L', 'FS', 'SS', 'CB-R'], 'Cover 4, quarters, has four deep defenders, each with a deep quarter, and only three underneath.'],
          [['FS', 'SS'], 'Its safeties stand shallower, about 10 yards, and read the number 2 receiver.'],
          [['WILL', 'NB'], 'It takes away four verticals, but the flats and underneath are thin.']), zones: true }, 'r4-v-c4'),
        onPlay({ ...card('Cover 6', ['cv:6'],
          [['SS', 'CB-R'], 'Cover 6 plays quarters to one side and Cover 2 to the other.'],
          ['CB-L', 'In Coach School it is quarters to the strength and Cover 2 to the weak side, where the corner squats in the flat.'],
          ['FS', 'That makes three deep defenders.']), zones: true }, 'r4-v-c6'),
      ],
      walk: [
        { prompt: 'Tap the defender with the deep middle third.', look: ['db'], find: { zone: 'deep-third-M' }, answer: 'FS' },
        { prompt: 'Now tap the right curl-flat defender: the curl, then the flat.', look: ['receivers'], find: { zone: 'curl-flat-R' }, answer: 'NB' },
      ],
      puzzles: [
        choice('r4-u5-p1', 'r4-c3', 'How many deep defenders does this coverage have?', 'deep', DEEP4, 2, ['cv:3', 'cv:deep'], 'Two corners and the free safety, a deep third each: three. Cover 3.'),
        placeZone('r4-u5-p2', 'r4-c3', 'Cover 3. Drag the free safety to his landmark.', 'FS', 'deep-third-M', DEEPMARKS, 1.5, ['cv:3'], 'In Cover 3 the free safety takes the deep middle third, not a half.', { trap: { FS: 'deep-half-L' }, zoom: ['db'] }),
        choice('r4-u5-p3', 'r4-v-c2', 'What coverage is this?', 'coverage', covOpts('cov:2', 'cov:3', 'cov:4', 'cov:1'), 0, ['cv:2'], 'Two high safeties, corners shallow at about 5 yards: Cover 2.'),
        placeZone('r4-u5-p4', 'r4-v-t2', 'Tampa 2. Drag the Mike to his landmark.', 'MIKE', 'hole-M', ['hook-M', 'hole-M', 'hook-L', 'hook-R'], 1.5, ['cv:tampa2'], 'In Tampa 2 the Mike runs deep down the middle, to the middle hole, not the middle hook of Cover 2.', { trap: { MIKE: 'hook-M' }, zoom: ['lb', 'FS', 'SS'] }),
        choice('r4-u5-p5', 'r4-v-c4', 'How many deep defenders does this coverage have?', 'deep', DEEP4, 3, ['cv:4', 'cv:deep'], 'Two corners and two safeties, a deep quarter each: four. Cover 4.'),
        predict('r4-u5-p6', 'r4-v-smash', 'Cover 2. The left corner has the flat, and he squats on the hitch. Where does the ball go? Tap the receiver.', 'H', ['cv:2'], 'He cannot also sink under the corner route: the ball goes over him, into the hole between the corner and the half safety.', { at: 'snap', routes: ['H', 'X'] }),
        placeZone('r4-u5-p7', 'r4-v-c2-m', 'Cover 2. Drag the left corner to his landmark.', 'CB-L', 'flat-L', ['flat-L', 'curl-L', 'deep-third-L', 'deep-half-L', 'hook-L'], 1.5, ['cv:2'], 'In Cover 2 the corners sit shallow and own the flats.', { trap: { 'CB-L': 'deep-third-L' }, from: { 'CB-L': { x: CS.compile(L.PLAYS['r4-v-c2-m']).dX + 14, y: 3 } }, zoom: ['CB-L', 'X', 'H', 'FS'] }),
        choice('r4-u5-p8', 'r4-v-c6', 'How many deep defenders does this coverage have?', 'deep', DEEP4, 2, ['cv:6', 'cv:deep'], 'Quarters on one side (two deep), a half on the other (one): three. Cover 6.'),
      ],
    },
    /* ── 6. run fits ── */
    {
      id: 'r4-u6', title: 'Run fits', blurb: 'Gap integrity, force, contain, spill and box.', play: 'r4-fit',
      cards: [
        { ...card('Gap integrity', ['fit:gap'],
          ['line', 'Against the run, every gap must have a defender.'],
          ['dl', 'Coaches call that gap integrity.'],
          [['DT-R', 'RG'], 'A one-gap lineman takes the gap his shade puts him in, so this 3 technique has the right B gap.']), gaps: true },
        card('Force', ['fit:force'],
          ['CB-R', 'The force player turns an outside run back inside.'],
          [['CB-R', 'SS'], 'In Coach School he is usually the corner or the strong safety on that side.'],
          ['db', 'Who has force varies by the call.']),
        card('Contain', ['fit:contain'],
          ['DE-R', 'Contain is keeping the quarterback or the runner from getting outside.'],
          [['DE-L', 'DE-R'], 'It is the edge player\'s job: the outside rusher, an end or an outside linebacker.'],
          ['DE-R', 'Here the edge players are the two ends, the outermost men on the line.']),
        card('Spill or box', ['fit:spill'],
          ['DE-R', 'To spill, a defender takes on a blocker and pushes the ball outside, toward the unblocked force player.'],
          ['CB-R', 'To box, or squeeze, he keeps outside leverage and pushes the ball back inside.'],
          ['lb', 'Teams choose spill or box by their scheme.']),
      ],
      walk: [
        { prompt: 'Tap the edge player on the right: he has contain.', look: ['Y'], find: { edge: 'R' }, answer: 'DE-R' },
        { prompt: 'Now the edge player on the left.', look: ['LT'], find: { edge: 'L' }, answer: 'DE-L' },
      ],
      puzzles: [
        tap('r4-u6-p1', 'r4-fit', 'Tap the contain player on the left.', { edge: 'L' }, 'DE-L', ['fit:contain'], 'The edge player has contain: the end, the outermost man on the line on that side.'),
        choice('r4-u6-p2', 'r4-fit', 'In Coach School, who usually has force?', 'fact', [['The corner or the strong safety', 'cbss'], ['The nose tackle', 'nt'], ['The Mike linebacker', 'mike']], 0, ['fit:force'], 'Usually the corner or the strong safety on that side; it varies by the call.', { truth: 'cbss', src: 'facts A, rank 4, Run fits' }),
        tap('r4-u6-p3', 'r4-v-fit-34', 'A 3-4. Tap the contain player on the left.', { edge: 'L' }, 'OLB-L', ['fit:contain'], 'In a 3-4 the outside linebackers are the edge players: the outermost men on the line.'),
        choice('r4-u6-p4', 'r4-v-fit-i', 'Every gap must have a defender. What is that called?', 'fact', [['Gap integrity', 'integrity'], ['Contain', 'contain'], ['A stunt', 'stunt']], 0, ['fit:gap'], 'Gap integrity: every gap has a defender.', { truth: 'integrity', src: 'facts A, rank 4, Run fits' }),
        fit('r4-u6-p5', 'r4-v-fit-i', 'Gap integrity starts up front. Connect each lineman to the gap he owns.', ['DE-L', 'DT-L', 'DT-R', 'DE-R'],
          // By hand (1d Over vs the I, TE right, ball on the right hash: everyone shifts alike): DE-L 5 ->
          // left C; DT-L 1 -> left A; DT-R 3 -> right B; DE-R 5, inside the tight end -> right C.
          { 'DE-L': 'C-gap-L', 'DT-L': 'A-gap-L', 'DT-R': 'B-gap-R', 'DE-R': 'C-gap-R' }, ['fit:gap', 'gap:one'], 'Each lineman takes the gap his shade puts him in: left C, left A, right B, right C.'),
        choice('r4-u6-p6', 'r4-v-under', 'A defender spills the run. Which way does he push the ball?', 'fact', [['Outside, toward the force player', 'out'], ['Back inside', 'in'], ['Straight back at the quarterback', 'back']], 0, ['fit:spill'], 'Spill: take on the blocker and push the ball outside, toward the unblocked force player.', { truth: 'out', src: 'facts A, rank 4, Run fits' }),
        choice('r4-u6-p7', 'r4-v-under', 'A defender boxes, or squeezes, the run. Which way does he push the ball?', 'fact', [['Outside, toward the sideline', 'out'], ['Back inside', 'in'], ['Straight back at the quarterback', 'back']], 1, ['fit:spill', 'fit:force'], 'Box: keep outside leverage and push the ball back inside.', { truth: 'in', src: 'facts A, rank 4, Run fits' }),
        tap('r4-u6-p8', 'r4-v-over-m', 'Tap the contain player on the right.', { edge: 'R' }, 'DE-R', ['fit:contain'], 'The end on the right is the outermost man on the line there: he keeps the runner from getting outside.'),
      ],
    },
    /* ── 7. stunts and twists ── */
    {
      id: 'r4-u7', title: 'Stunts and twists', blurb: 'Linemen trade gaps after the snap.', play: 'r4-te',
      cards: [
        card('Stunts', ['stunt:what'],
          ['dl', 'In a stunt, also called a twist, defensive linemen exchange gaps after the snap.'],
          ['ol', 'The idea is to confuse the blocking.'],
          [['DT-L', 'DE-L'], 'Two common ones are twists between a tackle and the end beside him.']),
        card('T-E twist', ['stunt:te'],
          ['DT-L', 'In a T-E twist the tackle crashes outside first.'],
          ['DE-L', 'The end loops inside, behind him.'],
          [['DT-L', 'DE-L'], 'T for tackle, E for end: the tackle goes first.']),
        onPlay(card('E-T twist', ['stunt:et'],
          ['DE-L', 'An E-T twist is the reverse: the end goes first, inside.'],
          ['DT-L', 'The tackle loops around behind him to the outside.'],
          [['DE-L', 'DT-L'], 'E for end, T for tackle: the end goes first.']), 'r4-v-et'),
        card('Why it works', ['stunt:why'],
          [['LT', 'LG'], 'Against a twist, the blockers have to pass the rushers off to each other.'],
          ['LT', 'A pass blocker who passes off his man badly leaves a free rusher.'],
          ['QB', 'A free rusher has a straight run at the quarterback.']),
      ],
      walk: [
        { prompt: 'A T-E twist. Tap the man who goes first.', look: ['dl'], find: { stunt: 'first' }, answer: 'DT-L' },
        { prompt: 'Now tap the man who loops behind him.', look: ['dl'], find: { stunt: 'loop' }, answer: 'DE-L' },
      ],
      puzzles: [
        tap('r4-u7-p1', 'r4-te', 'This is a T-E twist. Tap the man who crashes outside first.', { stunt: 'first' }, 'DT-L', ['stunt:te'], 'T-E: the tackle goes first, outside, and the end loops behind him.'),
        choice('r4-u7-p2', 'r4-te', 'You watched this one. The tackle crashed outside and the end looped inside. Which stunt is it?', 'stunt', STUNT, 0, ['stunt:te', 'stunt:what'], 'The tackle went first: a T-E twist.'),
        tap('r4-u7-p3', 'r4-v-et', 'This is an E-T twist. Tap the man who goes first.', { stunt: 'first' }, 'DE-L', ['stunt:et'], 'E-T: the end goes first, inside, and the tackle loops around him.'),
        tap('r4-u7-p4', 'r4-v-et-m', 'An E-T twist on this side. Tap the man who loops.', { stunt: 'loop' }, 'DT-L', ['stunt:et'], 'In an E-T twist the tackle waits and loops around the end to the outside.'),
        choice('r4-u7-p5', 'r4-v-te-m', 'The end will go first, inside, and the tackle loop outside behind him. Which stunt is that?', 'fact', [['T-E twist', 'te'], ['E-T twist', 'et']], 1, ['stunt:et'], 'The end goes first: an E-T twist.', { truth: 'et', src: 'facts A, rank 4, Stunts and twists' }),
        choice('r4-u7-p6', 'r4-v-te-m', 'Why can a twist get a rusher free?', 'fact', [['A blocker who passes off his man badly leaves him free', 'passoff'], ['The rules let one lineman go early', 'early'], ['Twisting men are faster', 'fast']], 0, ['stunt:why'], 'The blockers must pass the twisting men off; pass one off badly and he is free.', { truth: 'passoff', src: 'facts A, rank 4, Stunts and twists' }),
        tap('r4-u7-p7', 'r4-v-te-m', 'This is a T-E twist. Tap the man who loops.', { stunt: 'loop' }, 'DE-L', ['stunt:te'], 'In a T-E twist the end waits, then loops inside behind the tackle.'),
        choice('r4-u7-p8', 'r4-v-et', 'Linemen exchange gaps after the snap. What is that called?', 'fact', [['A stunt', 'stunt'], ['A shift', 'shift'], ['Two-gap', 'twogap']], 0, ['stunt:what'], 'A stunt, or twist: linemen exchange gaps after the snap to confuse the blocking.', { truth: 'stunt', src: 'facts A, rank 4, Stunts and twists' }),
      ],
    },
  ];

  // Game Day: a pool of 16; each exam draws 12 with at least one from every unit (CS.pickGameDay).
  const g = (u, p) => ({ ...p, unit: u });
  const gameDay = [
    g('r4-u1', choice('r4-gd-1', 'r4-g-3', 'What technique is the ringed nose tackle?', 'tech', TECH4('0', '1', '2', '3'), 0, ['tech:inside'], 'Head-up on the center: a 0.', { of: 'NT', focus: ['NT'] })),
    g('r4-u1', tap('r4-gd-2', 'r4-g-1', 'Tap the 9 technique.', { tech: '9' }, 'SAM', ['tech:outside'], 'On the outside shoulder of the tight end: the Sam, a 9.')),
    g('r4-u1', placeAlign('r4-gd-3', 'r4-g-2', 'Drag the defensive tackle to his 3 technique.', 'DT-L', ['tech:inside', 'front:over'], 'In the Over the 3 technique is on the strong side, outside the guard.', { zoom: ['ol', 'Y'], trap: { 'DT-L': 'DT-L~mirror' } })),
    g('r4-u2', choice('r4-gd-4', 'r4-g-1', 'Over or Under?', 'front', FRONT, 1, ['front:spot'], 'The 3 technique is away from the tight end, and the Sam is up on the line: the Under.')),
    g('r4-u2', choice('r4-gd-5', 'r4-g-2', 'Over or Under?', 'front', FRONT, 0, ['front:spot'], 'The 3 technique is on the tight end\'s side: the Over.')),
    g('r4-u3', choice('r4-gd-6', 'r4-g-3', 'One-gap or two-gap: what does the ringed end play?', 'gapping', GAPPING, 1, ['gap:two'], 'Head-up on the tackle: two-gap.', { of: 'DE-L', focus: ['DE-L'] })),
    g('r4-u3', fit('r4-gd-7', 'r4-g-2', 'Connect each one-gap lineman to the gap he owns.', ['DE-L', 'DT-L', 'DT-R', 'DE-R'],
      // By hand (1d Over, mirrored: the tight end on the left): DE-L 5, inside the tight end -> left C;
      // DT-L 3, outside the LG -> left B; DT-R 1, the center's right shade -> right A; DE-R 5, outside the
      // RT with no tight end on the right -> right C.
      { 'DE-L': 'C-gap-L', 'DT-L': 'B-gap-L', 'DT-R': 'A-gap-R', 'DE-R': 'C-gap-R' }, ['gap:one'], 'Each lineman owns the gap his shade puts him in.')),
    g('r4-u4', choice('r4-gd-8', 'r4-g-4', 'What coverage is this?', 'coverage', covOpts('cov:0', 'cov:1', 'cov:2man', 'cov:3'), 1, ['cv:1'], 'Man with one free safety deep: Cover 1.')),
    g('r4-u4', choice('r4-gd-9', 'r4-g-4', 'What is the ringed safety\'s job?', 'job', JOB, 1, ['cv:manzone'], 'He has the deep middle, an area: zone.', { of: 'FS', focus: ['FS'] })),
    g('r4-u4', choice('r4-gd-10', 'r4-v-c0', 'Which coverage has no deep help at all?', 'fact', [['Cover 0', '0'], ['Cover 1', '1'], ['2-man', '2m']], 0, ['cv:0'], 'Cover 0: all-out man, nobody deep.', { truth: '0', src: 'facts B 5b, Cover 0' })),
    g('r4-u5', placeZone('r4-gd-11', 'r4-g-6', 'Cover 3. Drag the free safety to his landmark.', 'FS', 'deep-third-M', DEEPMARKS, 1.5, ['cv:3'], 'The deep middle third.', { trap: { FS: 'deep-half-L' }, zoom: ['db'] })),
    g('r4-u5', tap('r4-gd-12', 'r4-g-5', 'Tampa 2. Tap the man who runs deep down the middle.', { zone: 'hole-M' }, 'MIKE', ['cv:tampa2'], 'The Mike: Tampa 2 is Cover 2 with the Mike running the deep middle.')),
    g('r4-u5', choice('r4-gd-13', 'r4-v-c4-m', 'How many deep defenders does this coverage have?', 'deep', DEEP4, 3, ['cv:4'], 'Four deep quarters: Cover 4.')),
    g('r4-u6', tap('r4-gd-14', 'r4-g-3', 'A 3-4. Tap the contain player on the right.', { edge: 'R' }, 'OLB-R', ['fit:contain'], 'The outside linebacker on the right is the edge player.')),
    g('r4-u6', choice('r4-gd-15', 'r4-g-6', 'Who turns an outside run back inside?', 'fact', [['The force player', 'force'], ['The contain player', 'contain'], ['The nose tackle', 'nose']], 0, ['fit:force'], 'The force player turns an outside run back inside.', { truth: 'force', src: 'facts A, rank 4, Run fits' })),
    g('r4-u7', tap('r4-gd-16', 'r4-g-7', 'This is a T-E twist. Tap the man who goes first.', { stunt: 'first' }, 'DT-L', ['stunt:te'], 'T-E: the tackle crashes outside first.')),
  ];

  // Route and zone chalk, step by step (ranks.mjs: no step asks for chalk it does not list). Zones on
  // the coverage cards and the coverage units' watched plays; routes on the two predict puzzles only.
  const chalk = [
    'r4-u4 card 2', 'r4-u4 card 4', 'r4-u4 card 5', 'r4-c1',
    'r4-u5 card 1', 'r4-u5 card 2', 'r4-u5 card 3', 'r4-u5 card 4', 'r4-u5 card 5', 'r4-c3',
    'r4-u5-p6', 'r4-v-smash',
  ];

  for (const u of units) for (const pz of u.puzzles) pz.unit = u.id;
  CS.RANK_DATA = CS.RANK_DATA || [];
  CS.RANK_DATA[3] = {
    rank: 3, id: 'r4', title: 'Position Coach (Defense)', subtitle: 'Fronts, coverages and fits', promotesTo: 'Offensive Coordinator',
    units, gameDay, chalk,
  };
})(typeof window !== 'undefined' ? window : globalThis);
