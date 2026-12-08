/* Coach School, rank 2: QUALITY CONTROL COACH, groupings and formations. Data only (lessons, plays,
   puzzles, Game Day). Loads after cs-core.js, cs-lib.js, the puzzle types and cs-rank-1.js; Node vm
   loadable for the suite.

   Every football statement here comes from docs/coachschool-facts.md, Part A "Rank 2" and the
   sections it points at (1b formations, 1d/1e fronts and packages, 2 personnel, 8 gaps and holes),
   unless a line says otherwise. Where the sheet marks a Coach School convention (letters, hole
   numbers, back digits, the dime as a 4-1-6, the bunch's point man on the line, the gun back 2 yd
   to the side) the copy says "in Coach School" or "on many teams". Reading level as rank 1: 3-4
   sentences per chalk-talk card, real coaching words, each explained the first time it appears.

   Shape as rank 1 (cs-rank-1.js): unit = { id, title, blurb, play, cards, walk, puzzles }. The first
   two puzzles of every set use the unit's own play; the rest are variants. Puzzle types used: tap,
   choice (with rank 2's question kinds: personnel, persWr, persAnswer, backfield, set, recNum,
   defense, hole, holeNum, backDigit), place (drag a man to his alignment) and assign (rule 'fit':
   each defensive lineman to the gap he is shaded into). After rank 1 every set also mixes in two
   review puzzles from earlier ranks (CS.reviewPicks, cs-core.js); this file does not list them.

   Route and zone chalk: off everywhere. Rank 2 is groupings and alignments; no step is about a
   route or a zone. The gaps card asks for the gap letters (`gaps: true`), which are neither. */
(function (root) {
  'use strict';
  const CS = root.CS, L = CS.lib;

  /* ── plays ── A plain quick pass so every diagram moves after an answer (rank 1's pattern):
     the QB drops, the receivers run simple routes, the line sets to pass-block, one throw. */
  const OL = ['LT', 'LG', 'C', 'RG', 'RT'];
  const ROUTE = { X: 'hitch', Z: 'go', H: 'slant', U: 'flat' };
  function P(id, o) {
    const f = L.FORMATIONS[o.formation];
    const assign = { QB: { drop: 3 } };
    for (const id2 of OL) assign[id2] = { pass: 'set' };
    for (const p of f.players) {
      if (ROUTE[p.id]) assign[p.id] = { route: ROUTE[p.id] };
      if (p.id === 'Y') assign.Y = { route: p.y >= CS.ON_LINE_Y ? 'out' : 'seam' };
      // The back: blocks from the backfield; as a slot in the empty set he runs a hitch.
      if (p.id === 'RB') assign.RB = p.y >= -1.5 ? { route: 'hitch' } : { block: 'B-gap-L' };
      if (p.id === 'FB') assign.FB = { block: 'A-gap-R' };
    }
    const to = o.to || 'X', thr = CS.num(o.throwT, 1.3), cat = CS.num(o.catchT, 2.0);
    L.PLAYS[id] = {
      id, home: 'off', spot: 30, dist: 10, zones: false, ...o,
      assign: { ...assign, ...(o.assign || {}) },
      ball: [{ t: 0, ev: 'snap' }, { t: thr, ev: 'throw', to }, { t: cat, ev: 'catch' }],
      tags: o.tags || [],
    };
    delete L.PLAYS[id].to; delete L.PLAYS[id].throwT; delete L.PLAYS[id].catchT;
  }

  // Lesson plays (one per unit, with callouts).
  P('r2-pers', { name: '21 personnel', formation: 'i-form', defense: 'c3-43-over', teams: { off: 'SF', def: 'LAR' }, spot: 34, to: 'Y', throwT: 1.5, catchT: 2.2,
    callouts: [
      { t: -1.0, focus: ['FB', 'RB'], text: 'Two backs, the fullback and the tailback: the first digit is 2.' },
      { t: -0.6, focus: 'Y', text: 'One tight end: the second digit is 1. This is 21 personnel.' },
      { t: -0.2, focus: ['X', 'Z'], text: '5 minus 2 minus 1 leaves two wide receivers.' },
    ] });
  P('r2-form', { name: 'The pistol', formation: 'pistol', defense: 'c2-43-over', teams: { off: 'BAL', def: 'CLE' }, home: 'def', spot: 41, to: 'H', throwT: 1.2, catchT: 1.9,
    callouts: [
      { t: -1.0, focus: 'QB', text: 'The quarterback stands about 4 yards back: the pistol.' },
      { t: -0.5, focus: 'RB', text: 'The back stands right behind him, not beside him.' },
    ] });
  P('r2-trips', { name: 'Trips right', formation: 'gun-trips-rt', defense: 'c3-nickel', teams: { off: 'CIN', def: 'PIT' }, hash: 'L', spot: 46, to: 'H', throwT: 1.1, catchT: 1.8,
    callouts: [
      { t: -1.0, focus: ['Z', 'H', 'Y'], text: 'Three receivers on the right: trips.' },
      { t: -0.6, focus: 'X', text: 'One on the left, so this is 3x1.' },
      { t: -0.2, focus: 'Y', text: 'Count from the outside in: Z is #1, H is #2, Y is #3.' },
    ] });
  P('r2-motion', { name: 'Who may move', formation: 'singleback', defense: 'c3-43-over', teams: { off: 'LAC', def: 'KC' }, spot: 28, to: 'Z', throwT: 1.4, catchT: 2.3,
    callouts: [
      { t: -1.0, focus: 'X', text: 'X is on the line, so he may not go in motion.' },
      { t: -0.6, focus: 'Z', text: 'Z is a yard off the line, so he may.' },
      { t: -0.2, focus: 'H', text: 'So may H, but only one man can be in motion at the snap.' },
    ] });
  P('r2-def', { name: 'Nickel', formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'MIA', def: 'BAL' }, home: 'def', hash: 'R', spot: 38, to: 'H', throwT: 1.1, catchT: 1.8,
    callouts: [
      { t: -1.0, focus: ['X', 'Z', 'H'], text: 'One back, one tight end, three wide receivers: 11 personnel.' },
      { t: -0.6, focus: 'NB', text: 'So the defense brings in a fifth defensive back, the nickel back.' },
      { t: -0.2, focus: ['MIKE', 'WILL'], text: 'Four linemen, two linebackers, five DBs: a 4-2-5.' },
    ] });
  P('r2-gaps', { name: 'Gaps and holes', formation: 'singleback', defense: 'c3-43-over', teams: { off: 'GB', def: 'DET' }, spot: 31, to: 'Y', throwT: 1.4, catchT: 2.1,
    callouts: [
      { t: -1.0, focus: ['C', 'RG'], text: 'Center to right guard: the right A gap, the 2 hole.' },
      { t: -0.6, focus: ['RG', 'RT'], text: 'Guard to tackle: the right B gap, the 4 hole.' },
      { t: -0.2, focus: ['RT', 'Y'], text: 'Tackle to tight end: the right C gap, the 6 hole.' },
    ] });
  // The huddle call, played: the library's power run (L.PLAYS['run-power'], "26 Power" from the I),
  // other teams, and callouts about the call instead of the blocking (power's blocking is rank 3).
  if (L.PLAYS['run-power']) {
    const v = CS.variantOf(L.PLAYS['run-power'], { tag: 'r2', name: 'I right, 26 Power, on two', teams: { off: 'DAL', def: 'KC' }, spot: 44,
      callouts: [
        { t: -1.0, focus: 'RB', text: '26: the 2 says the tailback carries the ball.' },
        { t: -0.5, focus: ['RT', 'Y'], text: 'The 6 says where: the 6 hole, the right C gap.' },
        { t: 1.2, focus: 'RB', text: 'Power is the play. He runs to the 6 hole.' },
      ] });
    v.id = 'r2-call';
    delete v.scheme; delete v.src;
    v.tags = [];
    L.PLAYS['r2-call'] = v;
  }

  // Variant plays for puzzles: other formations, other teams, the other hash.
  P('r2-v-ace', { formation: 'ace', defense: 'c3-43-over', teams: { off: 'NE', def: 'BUF' }, hash: 'L', spot: 33, to: 'Y' });
  P('r2-v-gun', { formation: 'gun-2x2', defense: 'c2-nickel', teams: { off: 'SEA', def: 'ARI' }, hash: 'L', spot: 52, to: 'H' });
  P('r2-v-gun-m', { formation: 'gun-2x2', mirror: true, defense: 'c4-nickel', teams: { off: 'MIN', def: 'CHI' }, spot: 27, to: 'H' });
  P('r2-v-empty', { formation: 'gun-empty', defense: 'c3-dime', teams: { off: 'TB', def: 'CAR' }, hash: 'R', spot: 61, to: 'H' });
  P('r2-v-empty-m', { formation: 'gun-empty', mirror: true, defense: 'c4-dime', teams: { off: 'JAX', def: 'TEN' }, spot: 40, to: 'H' });
  P('r2-v-iform', { formation: 'i-form', defense: 'c3-34', teams: { off: 'WSH', def: 'NYG' }, hash: 'L', spot: 36, to: 'Y' });
  P('r2-v-iform-m', { formation: 'i-form', mirror: true, defense: 'c2-43-over', teams: { off: 'IND', def: 'HOU' }, hash: 'R', spot: 25, to: 'Y' });
  P('r2-v-single-m', { formation: 'singleback', mirror: true, defense: 'c4-43-over', teams: { off: 'DEN', def: 'LV' }, spot: 48, to: 'X' });
  P('r2-v-pistol', { formation: 'pistol', defense: 'c3-43-under', teams: { off: 'ARI', def: 'SEA' }, hash: 'R', spot: 55, to: 'H' });
  P('r2-v-trips', { formation: 'gun-trips-rt', defense: 'c2-nickel', teams: { off: 'DET', def: 'MIN' }, spot: 30, to: 'Y' });
  P('r2-v-trips-m', { formation: 'gun-trips-rt', mirror: true, defense: 'c3-nickel', teams: { off: 'BUF', def: 'PIT' }, hash: 'R', spot: 44, to: 'H' });
  P('r2-v-bunch', { formation: 'gun-bunch-rt', defense: 'c3-nickel', teams: { off: 'KC', def: 'LV' }, hash: 'L', spot: 37, to: 'H' });
  P('r2-v-34', { formation: 'singleback', defense: 'c3-34', teams: { off: 'NYJ', def: 'PIT' }, hash: 'R', spot: 39, to: 'Y' });
  P('r2-v-under', { formation: 'singleback', defense: 'c2-43-under', teams: { off: 'CHI', def: 'GB' }, hash: 'L', spot: 42, to: 'Y' });
  P('r2-v-nickel-m', { formation: 'gun-2x2', mirror: true, defense: 'c3-nickel', teams: { off: 'CLE', def: 'BAL' }, hash: 'L', spot: 35, to: 'H' });
  P('r2-v-dime', { formation: 'gun-2x2', defense: 'c3-dime', teams: { off: 'HOU', def: 'GB' }, spot: 58, to: 'H' });
  P('r2-v-over', { formation: 'singleback', defense: 'c3-43-over', teams: { off: 'CAR', def: 'ATL' }, hash: 'R', spot: 29, to: 'Y' });
  // Game Day plays.
  P('r2-g-1', { formation: 'ace', defense: 'c3-34', teams: { off: 'LAR', def: 'SF' }, spot: 47, to: 'Y' });
  P('r2-g-2', { formation: 'gun-trips-rt', defense: 'c3-nickel', teams: { off: 'NO', def: 'TB' }, hash: 'R', spot: 33, to: 'H' });
  P('r2-g-3', { formation: 'i-form', defense: 'c3-43-over', teams: { off: 'TEN', def: 'JAX' }, hash: 'L', spot: 26, to: 'Y' });
  P('r2-g-4', { formation: 'gun-empty', defense: 'c3-dime', teams: { off: 'GB', def: 'CHI' }, spot: 54, to: 'H' });
  P('r2-g-5', { formation: 'pistol', mirror: true, defense: 'c2-43-under', teams: { off: 'PIT', def: 'SEA' }, hash: 'L', spot: 31, to: 'H' });

  /* ── helpers for writing lessons (rank 1's) ── */
  const card = (title, teaches, ...say) => {
    const s = say.map(([focus, text]) => ({ focus: CS.toArr(focus), text }));
    return { title, teaches, say: s, text: s.map((b) => b.text).join(' ') };
  };
  const onPlay = (c, play, extra) => ({ ...c, play, ...(extra || {}) });

  /* ── helpers for writing puzzles ── */
  const tap = (id, play, prompt, find, answer, tags, why, extra) => ({ id, type: 'tap', play, prompt, find, answer, tags, why, ...(extra || {}) });
  const choice = (id, play, prompt, q, options, answer, tags, why, extra) => ({ id, type: 'choice', play, prompt, q, options: options.map(([t, v]) => ({ t, v })), answer, tags, why, ...(extra || {}) });
  // place: one man to his alignment in the play (`at: 'align'`, read from the library), from a start
  // that is not right; tolerance 1 yd (a man a yard off his spot is still "there" in a diagram, and
  // every landmark here is more than 2 yd from the next, so one drop can never count for two).
  const TOL_WHY = 'One yard: close enough to read as his spot on the diagram, and well under half the distance to any other landmark here.';
  const place = (id, play, prompt, who, from, tags, why, extra) => {
    const c = CS.compile(L.PLAYS[play]), p = c.byId[who];
    return { id, type: 'place', play, prompt, move: [who], at: { [who]: 'align' }, from: { [who]: from }, tol: 1, tolWhy: TOL_WHY, answer: { [who]: { x: p.x, y: p.y } }, tags, why, ...(extra || {}) };
  };
  // assign, rule 'fit' (cs-pz-assign.js): each defensive lineman to the gap his shade puts him in.
  const GAPS8 = ['D-gap-L', 'C-gap-L', 'B-gap-L', 'A-gap-L', 'A-gap-R', 'B-gap-R', 'C-gap-R', 'D-gap-R'];
  const fit = (id, play, prompt, blockers, answer, tags, why) => ({ id, type: 'assign', rule: 'fit', play, blockers, targets: GAPS8, prompt, answer, tags, why });

  const PERS = [['11', '11'], ['12', '12'], ['21', '21'], ['22', '22']];
  const BACKFIELD = [['I-formation', 'I'], ['Singleback', 'singleback'], ['Shotgun', 'gun'], ['Pistol', 'pistol']];
  const SETS = [['2x2', '2x2'], ['3x1 (trips)', '3x1'], ['Bunch', 'bunch'], ['Empty', 'empty']];
  const NUMS = [['#1', 1], ['#2', 2], ['#3', 3]];
  const DEFS = [['4-3', '4-3'], ['3-4', '3-4'], ['Nickel', 'nickel'], ['Dime', 'dime']];
  const GAPW = { 'A-gap-L': 'Left A gap', 'A-gap-R': 'Right A gap', 'B-gap-L': 'Left B gap', 'B-gap-R': 'Right B gap', 'C-gap-L': 'Left C gap', 'C-gap-R': 'Right C gap', 'D-gap-L': 'Left D gap', 'D-gap-R': 'Right D gap' };
  const gapOpts = (...gs) => gs.map((g) => [GAPW[g], g]);
  const WR = [['1', 1], ['2', 2], ['3', 3], ['4', 4]];

  const units = [
    /* ── 1. personnel ── */
    {
      id: 'r2-u1', title: 'Personnel', blurb: 'The two-digit code for who is on the field.', play: 'r2-pers',
      cards: [
        card('Personnel', ['pers:code'],
          ['backs', 'Personnel is a two-digit code for who is on the field.'],
          [['FB', 'RB'], 'The first digit counts the backs, running backs and fullbacks together.'],
          ['Y', 'The second digit counts the tight ends.'],
          [['X', 'Z'], 'Wide receivers are 5 minus both digits, because the other six are the five linemen and the quarterback.']),
        card('Count heads', ['pers:count'],
          ['Y', 'Count who comes on the field, not where he lines up.'],
          ['Y', 'A tight end split out wide is still a tight end.'],
          ['backs', '11 personnel, one back and one tight end, is the most common grouping in the NFL today.']),
        card('The groupings', ['pers:code'],
          ['Y', 'Coach School teaches six groupings: 10, 11, 12, 13, 21 and 22.'],
          ['Y', '12 is one back and two tight ends, and 13 is one back and three.'],
          [['FB', 'RB'], 'This I-formation is 21, two backs and one tight end, and 22 is two backs and two tight ends.'],
          ['backs', 'The two digits never add up to more than 5.']),
      ],
      walk: [
        { prompt: 'Two backs here. Tap the one in front, the fullback.', look: ['backs'], find: { role: 'FB' }, answer: 'FB' },
        { prompt: 'Now tap the only tight end.', look: ['line'], find: { role: 'TE' }, answer: 'Y' },
      ],
      puzzles: [
        choice('r2-u1-p1', 'r2-pers', 'What personnel is on the field?', 'personnel', PERS, 2, ['pers:code'], 'Two backs (the fullback and the tailback) and one tight end: 21.'),
        choice('r2-u1-p2', 'r2-pers', 'In 21 personnel, how many wide receivers are on the field?', 'persWr', WR.slice(0, 3), 1, ['pers:code'], '5 minus 2 backs minus 1 tight end leaves 2.', { code: '21' }),
        choice('r2-u1-p3', 'r2-v-ace', 'What personnel is on the field?', 'personnel', PERS, 1, ['pers:code'], 'One back and two tight ends: 12.'),
        choice('r2-u1-p4', 'r2-v-gun', 'The tight end is split out. What personnel is on the field?', 'personnel', PERS, 0, ['pers:count'], 'A tight end split out is still a tight end: one back, one tight end, 11.', { focus: ['Y'] }),
        tap('r2-u1-p5', 'r2-v-ace', 'Two tight ends here. Tap the one on the left.', { role: 'TE', side: 'L' }, 'U', ['pers:count'], 'U is the tight end on the left end of the line; Y is on the right.'),
        choice('r2-u1-p6', 'r2-v-ace', 'In 10 personnel, how many wide receivers are on the field?', 'persWr', WR, 3, ['pers:code'], 'One back, no tight ends: 5 minus 1 leaves 4.', { code: '10' }),
        choice('r2-u1-p7', 'r2-v-empty', 'Nobody stands beside the quarterback. What personnel is this?', 'personnel', PERS, 0, ['pers:count'], 'The running back is split out as a slot, but he is still a back: one back, one tight end, 11.', { focus: ['RB'] }),
        choice('r2-u1-p8', 'r2-v-empty', 'In 13 personnel, how many wide receivers are on the field?', 'persWr', WR.slice(0, 3), 0, ['pers:code'], 'One back and three tight ends: 5 minus 4 leaves 1.', { code: '13' }),
      ],
    },
    /* ── 2. the backfield: I, singleback, Ace, shotgun, pistol ── */
    {
      id: 'r2-u2', title: 'Formations', blurb: 'I-formation, singleback, Ace, shotgun and pistol.', play: 'r2-form',
      cards: [
        onPlay(card('Formation', ['form:what'],
          [['ol', 'backs', 'receivers'], 'A formation is where the 11 line up.'],
          ['backs', 'The same personnel can line up in many different formations.'],
          [['QB', 'FB', 'RB'], 'In the I-formation the quarterback is under center, with the fullback and the tailback stacked in a line behind him.'],
          ['RB', 'Coaches build it for a downhill run game, running straight at the defense.']), 'r2-v-iform'),
        onPlay(card('Singleback and Ace', ['form:single'],
          ['RB', 'Singleback means one back, about 6 or 7 yards deep, behind a quarterback under center.'],
          [['U', 'Y'], 'The Ace is a singleback formation with two tight ends.'],
          [['X', 'Z'], 'Here both tight ends are the ends of the line, so both wide receivers stand off it: a receiver on the line outside a tight end would cover him up and make him ineligible.']), 'r2-v-ace'),
        onPlay(card('Shotgun', ['form:gun'],
          ['QB', 'In the shotgun the quarterback stands about 5 yards behind the center, with the back beside him.'],
          ['RB', 'In Coach School the back stands 2 yards to one side of him.'],
          ['QB', 'It is a pass-first look: the quarterback sees the field earlier.']), 'r2-v-gun'),
        card('Pistol', ['form:pistol'],
          ['QB', 'The pistol puts the quarterback about 4 yards back, between under center and the shotgun.'],
          ['RB', 'The back stands right behind him, not beside him.'],
          [['QB', 'RB'], 'It lets a team run downhill and still see the field from depth.']),
      ],
      walk: [
        { prompt: 'The pistol. Tap the player who stands about 4 yards behind the center.', look: ['ol'], find: { role: 'QB' }, answer: 'QB' },
        { prompt: 'Tap the player right behind him.', look: ['QB'], find: { role: 'RB' }, answer: 'RB' },
      ],
      puzzles: [
        choice('r2-u2-p1', 'r2-form', 'What is this backfield?', 'backfield', BACKFIELD, 3, ['form:pistol'], 'The quarterback is about 4 yards back with the back right behind him: the pistol.'),
        place('r2-u2-p2', 'r2-form', 'This is the pistol. Drag the running back to his spot.', 'RB', { x: 28.67, y: -5 }, ['form:pistol'], 'In the pistol the back lines up right behind the quarterback, about 7 yards deep.', { zoom: ['backs'], trap: { RB: { x: 28.67, y: -4 } } }),
        choice('r2-u2-p3', 'r2-v-iform', 'What is this backfield?', 'backfield', BACKFIELD, 0, ['form:what'], 'Under center with the fullback and the tailback stacked behind him: the I-formation.'),
        place('r2-u2-p4', 'r2-v-iform', 'This is the I-formation. Drag the fullback to his spot.', 'FB', { x: 24.67, y: -5 }, ['form:what'], 'In the I the fullback stands in line between the quarterback and the tailback.', { zoom: ['backs'] }),
        choice('r2-u2-p5', 'r2-v-ace', 'What is this backfield?', 'backfield', BACKFIELD, 1, ['form:single'], 'One back behind a quarterback under center: singleback. With two tight ends it is the Ace.'),
        choice('r2-u2-p6', 'r2-v-ace', 'In this Ace, is X on the line or off it?', 'onLine', [['On the line', 'on'], ['Off the line', 'off']], 1, ['form:single'], 'Off. The tight ends are the ends of the line, so X stands a yard back to keep the tight end on his side eligible.', { of: 'X', focus: ['X'] }),
        choice('r2-u2-p7', 'r2-v-gun-m', 'What is this backfield?', 'backfield', BACKFIELD, 2, ['form:gun'], 'About 5 yards back with the back beside him: the shotgun.'),
        choice('r2-u2-p8', 'r2-v-single-m', 'What is this backfield?', 'backfield', BACKFIELD, 1, ['form:single'], 'Under center with one back deep behind him: singleback.'),
      ],
    },
    /* ── 3. receiver sets and numbering ── */
    {
      id: 'r2-u3', title: 'Receiver sets', blurb: '2x2, trips, bunch, empty, and #1, #2, #3.', play: 'r2-trips',
      cards: [
        onPlay(card('2x2', ['set:count'],
          ['receivers', 'Coaches also name a formation by how its receivers split: count them on each side of the ball.'],
          [['X', 'H'], '2x2 means two receivers on each side.'],
          [['Y', 'Z'], 'Here that is X and H on the left, and Y and Z on the right.']), 'r2-v-gun'),
        card('Trips', ['set:count'],
          [['Z', 'H', 'Y'], '3x1, called trips, puts three receivers on one side.'],
          ['X', 'The other side has one.'],
          [['Z', 'H', 'Y'], 'This is trips right, because the three are on the right.']),
        onPlay(card('Bunch', ['set:bunch'],
          [['Z', 'H', 'Y'], 'Bunch packs three receivers in a tight triangle.'],
          [['Z', 'H', 'Y'], 'Packed that close they are hard to press, which means to jam a receiver at the line.'],
          ['Z', 'In Coach School the front man, the point, stands on the line; which one is on varies by team.']), 'r2-v-bunch'),
        onPlay(card('Empty', ['set:empty'],
          ['QB', 'Empty means no back beside or behind the quarterback, so five receivers go out.'],
          ['RB', 'Here the running back lines up as a slot receiver.'],
          ['ol', 'That leaves five blockers, the five linemen, to protect the quarterback.']), 'r2-v-empty'),
        card('Counting receivers', ['set:numbers'],
          ['Z', 'Receivers are numbered from the outside in on each side: #1 is the widest, #2 next, #3 next.'],
          [['H', 'Y'], 'In this trips right, Z is #1, H is #2 and Y is #3.'],
          ['db', 'Defenses, and many pass plays, count receivers by these numbers instead of by name.']),
      ],
      walk: [
        { prompt: 'Count from the outside in on the right. Tap #1.', look: ['los'], find: { num: 1, side: 'R' }, answer: 'Z' },
        { prompt: 'Now tap #3 on the right.', look: ['los'], find: { num: 3, side: 'R' }, answer: 'Y' },
      ],
      puzzles: [
        choice('r2-u3-p1', 'r2-trips', 'What receiver set is this?', 'set', SETS, 1, ['set:count'], 'Three receivers on the right, one on the left: 3x1, trips.'),
        tap('r2-u3-p2', 'r2-trips', 'Tap #2 on the right.', { num: 2, side: 'R' }, 'H', ['set:numbers'], 'From the outside in: Z is #1, H is #2.'),
        place('r2-u3-p3', 'r2-v-trips', 'Make this trips right: drag H, the slot, to his spot.', 'H', { x: 15, y: -1 }, ['set:count'], 'Trips right puts three receivers on the right: H stands between Z and Y, a yard off the line.', { zoom: ['receivers'], trap: { H: 'H~mirror' } }),
        choice('r2-u3-p4', 'r2-v-gun', 'What receiver set is this?', 'set', SETS, 0, ['set:count'], 'Two receivers on each side: 2x2.'),
        choice('r2-u3-p5', 'r2-v-bunch', 'Three receivers on the right, packed in a tight triangle. What is this set called?', 'set', SETS.filter(([, v]) => v !== '3x1'), 1, ['set:bunch'], 'It is three and one, and packed this tight it has its own name: bunch.'),
        choice('r2-u3-p6', 'r2-v-empty-m', 'What receiver set is this?', 'set', SETS, 3, ['set:empty'], 'Nobody beside or behind the quarterback, five receivers out: empty.'),
        choice('r2-u3-p7', 'r2-v-gun', 'What number is the ringed receiver?', 'recNum', NUMS, 1, ['set:numbers'], 'On the right, Z is the widest (#1) and Y is next (#2).', { of: 'Y', focus: ['Y'] }),
        tap('r2-u3-p8', 'r2-v-empty-m', 'Tap #3 on the left.', { num: 3, side: 'L' }, 'Y', ['set:numbers', 'set:empty'], 'Count from the sideline in: Z is #1, the back is #2 and Y is #3.'),
      ],
    },
    /* ── 4. shift and motion ── */
    {
      id: 'r2-u4', title: 'Shift and motion', blurb: 'Who may move before the snap, and the rules for it.', play: 'r2-motion',
      cards: [
        card('Shift', ['move:shift'],
          ['backs', 'Before the snap an offense can change its look.'],
          ['line', 'A shift is two or more players changing position at the same time before the snap.'],
          ['line', 'After a shift, all 11 must be set, standing still, for at least one full second.']),
        card('Motion', ['move:motion'],
          ['Z', 'Motion is one player moving at the snap.'],
          ['Z', 'He must be a backfield player, off the line, and he may not be moving toward the opponent\'s goal line when the ball is snapped.'],
          ['X', 'A man on the line like X may not be in motion at the snap, and only one player may be in motion at a time.']),
        card('Why move', ['move:motion'],
          ['Z', 'Motion can change the formation\'s strength.'],
          ['db', 'It also changes leverage, which side of a receiver his defender lines up on.'],
          ['db', 'How the defense moves with him can even show man coverage or zone, which you will learn as a coordinator.']),
      ],
      walk: [
        { prompt: 'Tap the receiver on the right who may go in motion.', look: ['los'], find: { side: 'R', onLine: false, pos: ['WR', 'TE'] }, answer: 'Z' },
        { prompt: 'Now the one on the left.', look: ['los'], find: { side: 'L', onLine: false, pos: ['WR', 'TE'] }, answer: 'H' },
      ],
      puzzles: [
        tap('r2-u4-p1', 'r2-motion', 'Tap the receiver on the right who may go in motion.', { side: 'R', onLine: false, pos: ['WR', 'TE'] }, 'Z', ['move:motion'], 'Z is off the line. Y, the other receiver on the right, is on it.'),
        choice('r2-u4-p2', 'r2-motion', 'After a shift, how long must all 11 be set?', 'fact', [['Half a second', 0.5], ['One full second', 1], ['Two seconds', 2], ['Three seconds', 3]], 1, ['move:shift'], 'At least one full second, every man standing still.', { truth: 1, src: 'facts A, rank 2, Shift vs motion' }),
        tap('r2-u4-p3', 'r2-v-iform', 'Tap the receiver who may go in motion.', { onLine: false, pos: ['WR', 'TE'] }, 'Z', ['move:motion'], 'X and the tight end are on the line. Z is the only receiver off it.'),
        choice('r2-u4-p4', 'r2-v-iform', 'How many players may be in motion at the snap?', 'fact', [['One', 1], ['Two', 2], ['Three', 3], ['Any number', 'any']], 0, ['move:motion'], 'Only one player may be in motion.', { truth: 1, src: 'facts A, rank 2, Shift vs motion' }),
        choice('r2-u4-p5', 'r2-v-pistol', 'At the snap, a man in motion may not be moving which way?', 'fact', [['Toward the opponent\'s goal line', 'forward'], ['Across the field', 'across'], ['Back, away from the line', 'back']], 0, ['move:motion'], 'He may move across or back, but not toward the opponent\'s goal line.', { truth: 'forward', src: 'facts A, rank 2, Shift vs motion' }),
        choice('r2-u4-p6', 'r2-v-pistol', 'Two receivers change places at the same time before the snap. What is that called?', 'fact', [['A shift', 'shift'], ['Motion', 'motion'], ['An audible', 'audible']], 0, ['move:shift'], 'Two or more players changing position at the same time is a shift. Then all 11 must be set for a second.', { truth: 'shift', src: 'facts A, rank 2, Shift vs motion' }),
        tap('r2-u4-p7', 'r2-v-trips-m', 'Tap the one player on the right who may go in motion.', { side: 'R', onLine: false, team: 'off' }, 'RB', ['move:motion'], 'The running back is a backfield player, so he may go in motion. X, the only receiver on the right, is on the line.'),
      ],
    },
    /* ── 5. defensive packages: base, nickel, dime ── */
    {
      id: 'r2-u5', title: 'Base, nickel, dime', blurb: '4-3, 3-4, nickel and dime, and matching personnel.', play: 'r2-def',
      cards: [
        onPlay(card('Base: the 4-3', ['dpk:base'],
          ['dl', 'A defense\'s base is its standard personnel.'],
          ['dl', 'A 4-3 has four defensive linemen.'],
          ['lb', 'Behind them stand three linebackers: Sam, Mike and Will.']), 'r2-v-over'),
        onPlay(card('Base: the 3-4', ['dpk:base'],
          ['dl', 'A 3-4 has three down linemen and four linebackers.'],
          [['OLB-L', 'OLB-R'], 'The outside linebackers are usually the edge rushers.'],
          ['NT', 'In the traditional 3-4 the nose tackle is head-up on the center and the ends are head-up on the tackles.']), 'r2-v-34'),
        card('Nickel', ['dpk:sub'],
          ['NB', 'Nickel means five defensive backs.'],
          [['MIKE', 'WILL'], 'It is usually a 4-2-5: four linemen, two linebackers and five DBs.'],
          ['NB', 'The nickel back usually covers a slot receiver.']),
        onPlay(card('Dime', ['dpk:sub'],
          ['DIME', 'Dime means six defensive backs.'],
          ['MIKE', 'In Coach School the dime is a 4-1-6, with one linebacker; some teams play a 3-2-6.'],
          [['NB', 'DIME'], 'Against 10 personnel, four wide receivers, the common answer is nickel or dime.']), 'r2-v-dime'),
        card('Matching personnel', ['dpk:match'],
          [['H', 'Y'], 'The defense substitutes to match the offense\'s personnel.'],
          ['NB', 'Against 11 personnel and its three wide receivers, the common answer is nickel.'],
          ['dl', 'Against 21, two backs and a tight end, it is base.']),
      ],
      walk: [
        { prompt: 'Tap the fifth defensive back, the nickel back.', look: ['db'], find: { role: 'NB' }, answer: 'NB' },
        { prompt: 'Two linebackers in a 4-2-5. Tap the Mike.', look: ['dl'], find: { role: 'MIKE' }, answer: 'MIKE' },
      ],
      puzzles: [
        choice('r2-u5-p1', 'r2-def', 'What defense is this?', 'defense', DEFS, 2, ['dpk:sub'], 'Five defensive backs, four linemen and two linebackers: nickel, a 4-2-5.'),
        place('r2-u5-p2', 'r2-def', 'Drag the nickel back to his spot.', 'NB', { x: 27, y: 8.5 }, ['dpk:sub'], 'The nickel back lines up inside the slot receiver on his side, about 5 yards off the ball.', { zoom: ['db'] }),
        choice('r2-u5-p3', 'r2-v-over', 'What defense is this?', 'defense', DEFS, 0, ['dpk:base'], 'Four linemen and three linebackers: a 4-3.'),
        choice('r2-u5-p4', 'r2-v-34', 'What defense is this?', 'defense', DEFS, 1, ['dpk:base'], 'Three down linemen and four linebackers: a 3-4.'),
        choice('r2-u5-p5', 'r2-v-34', 'How many down linemen does this 3-4 have?', 'count', [['3', 3], ['4', 4], ['5', 5]], 0, ['dpk:base'], 'The nose and two ends: three. The outside linebackers stand on the line too, but they are linebackers.', { pos: ['DE', 'DT', 'NT'] }),
        choice('r2-u5-p6', 'r2-v-dime', 'What defense is this?', 'defense', DEFS, 3, ['dpk:sub'], 'Six defensive backs and one linebacker: dime.'),
        choice('r2-u5-p7', 'r2-v-dime', 'The offense sends in 21 personnel. What is the defense\'s common answer?', 'persAnswer', [['Base', 'base'], ['Nickel', 'nickel'], ['Nickel or dime', 'nickel or dime']], 0, ['dpk:match'], 'Two backs and a tight end: the defense stays in its base.', { code: '21' }),
        place('r2-u5-p8', 'r2-v-over', 'Drag the Sam linebacker to his spot in this 4-3.', 'SAM', { x: 27.5, y: 8.5 }, ['dpk:base'], 'The Sam is the strong-side linebacker: he lines up on the tight end\'s side, outside him.', { zoom: ['lb', 'Y'] }),
      ],
    },
    /* ── 6. gaps and holes ── */
    {
      id: 'r2-u6', title: 'Gaps and holes', blurb: 'A, B, C, D gaps, and the hole numbers a run call uses.', play: 'r2-gaps',
      cards: [
        { ...card('Gaps', ['gap:letters'],
          [['C', 'RG'], 'Gaps are the spaces between offensive linemen, lettered from the center out.'],
          [['RG', 'RT'], 'The A gap is between the center and a guard, and the B gap is between a guard and a tackle.'],
          [['RT', 'Y'], 'The C gap is between the tackle and the tight end, or just outside the tackle when there is no tight end. The D gap is outside the tight end.']), gaps: true },
        { ...card('Who stands in a gap', ['gap:fit'],
          ['DT-L', 'A defensive lineman shaded half a yard to one side of a blocker stands in the gap on that side.'],
          ['DT-R', 'This tackle is on the outside shoulder of the right guard, so he is in the right B gap.'],
          ['dl', 'In a one-gap front, that gap is his job.']), gaps: true },
        card('Holes', ['gap:holes'],
          ['ol', 'A run call names a hole, a gap with a number.'],
          [['C', 'RG'], 'In Coach School holes are numbered from the center out, even to the right and odd to the left.'],
          [['RT', 'Y'], 'So the right A, B, C and D gaps are the 2, 4, 6 and 8 holes, and on the left they are 1, 3, 5 and 7.'],
          ['ball', 'Numbering varies by team: some number over the players instead, or switch the sides.']),
      ],
      walk: [
        { prompt: 'The right A gap is between the center and which lineman? Tap him.', look: ['C'], find: { role: 'RG' }, answer: 'RG' },
        { prompt: 'The left C gap is just outside which lineman? Tap him.', look: ['ol'], find: { role: 'LT' }, answer: 'LT' },
      ],
      puzzles: [
        fit('r2-u6-p1', 'r2-gaps', 'Connect each defensive lineman to the gap he stands in: tap a lineman, then a gap letter.', ['DE-L', 'DT-L', 'DT-R', 'DE-R'],
          // By hand (1c, 4-3 Over vs singleback): DE-L 23.17, outside the LT (23.67), no tight end on the left -> left C;
          // DT-L 26.17, the center's left shade -> left A; DT-R 28.67, outside the RG (28.17) -> right B; DE-R 30.17,
          // outside the RT (29.67), inside the tight end (31.17) -> right C.
          { 'DE-L': 'C-gap-L', 'DT-L': 'A-gap-L', 'DT-R': 'B-gap-R', 'DE-R': 'C-gap-R' }, ['gap:fit'], 'Each lineman stands in the gap on the side he is shaded to: left C, left A, right B, right C.'),
        choice('r2-u6-p2', 'r2-gaps', 'In Coach School, which gap is the 6 hole?', 'hole', gapOpts('C-gap-L', 'B-gap-R', 'C-gap-R', 'D-gap-R'), 2, ['gap:holes'], 'Even holes are on the right: 2 A, 4 B, 6 C. The 6 hole is the right C gap.', { hole: 6 }),
        fit('r2-u6-p3', 'r2-v-under', 'A 4-3 Under. Connect each defensive lineman to the gap he stands in.', ['DE-L', 'DT-L', 'NT', 'DE-R'],
          // By hand (1d Under vs singleback): DE-L 22.67, outside the LT -> left C; DT-L 24.67, outside the LG
          // (25.17) -> left B; NT 27.17, the center's right shade -> right A; DE-R 30.17 -> right C.
          { 'DE-L': 'C-gap-L', 'DT-L': 'B-gap-L', NT: 'A-gap-R', 'DE-R': 'C-gap-R' }, ['gap:fit'], 'In the Under the nose shades to the strong side, into the right A gap, and the other tackle lines up on the weak side, in the left B gap.'),
        choice('r2-u6-p4', 'r2-v-under', 'In Coach School, what number is the left B gap?', 'holeNum', [['2', 2], ['3', 3], ['4', 4], ['5', 5]], 1, ['gap:holes'], 'Odd numbers on the left, from the center out: 1 is A, 3 is B.', { gap: 'B-gap-L' }),
        choice('r2-u6-p5', 'r2-v-under', 'In Coach School, which gap is the 1 hole?', 'hole', gapOpts('A-gap-L', 'A-gap-R', 'B-gap-L', 'D-gap-L'), 0, ['gap:holes'], 'The 1 is the first hole on the left: the left A gap.', { hole: 1 }),
        fit('r2-u6-p6', 'r2-v-nickel-m', 'No tight end on the line here. Connect each defensive lineman to the gap he stands in.', ['DE-L', 'DT-L', 'DT-R', 'DE-R'],
          // By hand (1e nickel, mirrored with the 2x2 left; the ball on the left hash shifts everyone alike):
          // mirrored, the 3 technique is outside the LG -> left B, the 1 is on the center's right -> right A,
          // the ends are outside the tackles with no tight end inline -> left C and right C.
          { 'DE-L': 'C-gap-L', 'DT-L': 'B-gap-L', 'DT-R': 'A-gap-R', 'DE-R': 'C-gap-R' }, ['gap:fit', 'gap:letters'], 'With no tight end inline, the C gap is just outside each tackle, and both ends stand there.'),
        choice('r2-u6-p7', 'r2-v-over', 'Does every team number its holes the same way?', 'fact', [['Yes, it is a rule', 'yes'], ['No, it varies by team', 'no']], 1, ['gap:holes'], 'It varies: some teams number over the players, or switch the sides. Even right, odd left is Coach School\'s system.', { truth: 'no', src: 'facts B 8, Hole numbering' }),
        choice('r2-u6-p8', 'r2-v-over', 'In Coach School, what number is the right D gap?', 'holeNum', [['6', 6], ['7', 7], ['8', 8]], 2, ['gap:holes', 'gap:letters'], 'The D gap is outside the tight end, the fourth hole out: on the right that is 8.', { gap: 'D-gap-R' }),
      ],
    },
    /* ── 7. reading a huddle call ── */
    {
      id: 'r2-u7', title: 'The huddle call', blurb: 'Formation, motion, play, snap count: reading a call.', play: 'r2-call',
      cards: [
        card('A play call', ['call:order'],
          ['backs', 'A play call is an ordered list. In Coach School, and on many teams, it goes: the formation, then any shift or motion, then the play, then the snap count.'],
          [['QB', 'RB'], 'This one reads "I right, 26 Power, on two".'],
          // One sentence for the formation and the snap count, so the card stays at 4 with the
          // Coach School qualifier the rules review added to the first bubble.
          [['Y', 'C'], '"I right" is the formation, the I with the tight end on the right, and "on two" is the snap count: the ball is snapped on the second "hut".']),
        card('The back and the hole', ['call:digits'],
          ['RB', 'In Coach School the first digit of a run call is the back who carries: 1 is the quarterback, 2 the tailback, 3 the fullback.'],
          [['RT', 'Y'], 'The second digit is the hole, so 26 sends the tailback to the 6 hole, the right C gap.'],
          ['RB', 'Power is the name of the play. The digit system varies widely by team.']),
        onPlay(card('The formation part', ['call:order'],
          ['QB', '"Gun" in a call means the shotgun.'],
          [['Z', 'H', 'Y'], '"Trips right" means three receivers on the right.'],
          ['X', 'So a call that starts "Gun Trips Right" has told everyone the formation before it names the play.']), 'r2-trips'),
      ],
      walk: [
        { prompt: 'The call is 26 Power. Tap the back who carries the ball.', look: ['QB'], find: { role: 'RB' }, answer: 'RB' },
        { prompt: 'In Coach School, the 6 hole is just outside which lineman? Tap him.', look: ['ol'], find: { role: 'RT' }, answer: 'RT' },
      ],
      puzzles: [
        tap('r2-u7-p1', 'r2-call', 'The call is 26 Power. Tap the back who carries the ball.', { role: 'RB' }, 'RB', ['call:digits'], 'The 2 is the tailback, the deep back in the I.'),
        choice('r2-u7-p2', 'r2-call', 'In Coach School\'s "26 Power", which gap is the 6 hole?', 'hole', gapOpts('C-gap-L', 'B-gap-R', 'C-gap-R', 'D-gap-R'), 2, ['call:digits', 'gap:holes'], 'Even is right: 2 A, 4 B, 6 C. The tailback runs at the right C gap.', { hole: 6 }),
        choice('r2-u7-p3', 'r2-v-iform-m', 'A run call starts with 3. In Coach School, who carries?', 'backDigit', [['The quarterback', 'QB'], ['The tailback', 'RB'], ['The fullback', 'FB']], 2, ['call:digits'], 'In Coach School 1 is the quarterback, 2 the tailback, 3 the fullback.', { digit: 3 }),
        tap('r2-u7-p4', 'r2-v-iform-m', 'The call is 32. Tap the back who carries the ball.', { role: 'FB' }, 'FB', ['call:digits'], 'In Coach School the 3 is the fullback, the back in front.'),
        choice('r2-u7-p5', 'r2-v-iform-m', 'In a Coach School play call, what comes first?', 'fact', [['The formation', 'formation'], ['The play', 'play'], ['The snap count', 'snap'], ['The motion', 'motion']], 0, ['call:order'], 'Formation first, then any shift or motion, then the play, then the snap count.', { truth: 'formation', src: 'facts A, rank 2, Reading a huddle call' }),
        choice('r2-u7-p6', 'r2-v-trips', 'The call ends "on two". When is the ball snapped?', 'fact', [['On the second "hut"', 'hut2'], ['With two seconds left on the play clock', 'clock2'], ['After two players go in motion', 'motion2']], 0, ['call:order'], 'On two: the ball is snapped on the second "hut".', { truth: 'hut2', src: 'facts A, rank 2, Reading a huddle call' }),
        choice('r2-u7-p7', 'r2-v-trips', 'The call starts "Gun Trips Right". What receiver set is that?', 'set', SETS, 1, ['call:order', 'set:count'], 'Trips is 3x1: three receivers on the right, and here they are.'),
        choice('r2-u7-p8', 'r2-v-trips', 'In Coach School\'s "23", which gap does the tailback run at?', 'hole', gapOpts('A-gap-L', 'B-gap-L', 'B-gap-R', 'C-gap-L'), 1, ['call:digits', 'gap:holes'], 'Odd is left: 1 A, 3 B. The 3 hole is the left B gap.', { hole: 3 }),
      ],
    },
  ];

  // Game Day: a pool of 16; each exam draws 12 with at least one from every unit (CS.pickGameDay).
  const g = (u, p) => ({ ...p, unit: u });
  const gameDay = [
    g('r2-u1', choice('r2-gd-1', 'r2-g-1', 'What personnel is on the field?', 'personnel', PERS, 1, ['pers:code'], 'One back and two tight ends: 12.')),
    g('r2-u1', choice('r2-gd-2', 'r2-g-4', 'In 22 personnel, how many wide receivers are on the field?', 'persWr', WR.slice(0, 3), 0, ['pers:code'], 'Two backs and two tight ends: 5 minus 4 leaves 1.', { code: '22' })),
    g('r2-u1', choice('r2-gd-3', 'r2-g-4', 'Nobody stands beside the quarterback. What personnel is this?', 'personnel', PERS, 0, ['pers:count'], 'The back is split out, but he is still a back: 11.', { focus: ['RB'] })),
    g('r2-u2', choice('r2-gd-4', 'r2-g-5', 'What is this backfield?', 'backfield', BACKFIELD, 3, ['form:pistol'], 'About 4 yards back with the back right behind him: the pistol.')),
    g('r2-u2', choice('r2-gd-5', 'r2-g-3', 'What is this backfield?', 'backfield', BACKFIELD, 0, ['form:what'], 'Under center with the fullback and the tailback stacked behind: the I-formation.')),
    g('r2-u3', choice('r2-gd-6', 'r2-g-2', 'What receiver set is this?', 'set', SETS, 1, ['set:count'], 'Three on the right, one on the left: trips.')),
    g('r2-u3', tap('r2-gd-7', 'r2-g-2', 'Tap #3 on the right.', { num: 3, side: 'R' }, 'Y', ['set:numbers'], 'From the outside in: Z, H, then Y.')),
    g('r2-u3', choice('r2-gd-8', 'r2-g-4', 'What receiver set is this?', 'set', SETS, 3, ['set:empty'], 'Five receivers out, nobody in the backfield: empty.')),
    g('r2-u4', tap('r2-gd-9', 'r2-g-3', 'Tap the receiver who may go in motion.', { onLine: false, pos: ['WR', 'TE'] }, 'Z', ['move:motion'], 'X and the tight end are on the line; Z is a yard off.')),
    g('r2-u4', choice('r2-gd-10', 'r2-g-1', 'How many players may be in motion at the snap?', 'fact', [['One', 1], ['Two', 2], ['Any number', 'any']], 0, ['move:motion'], 'Only one.', { truth: 1, src: 'facts A, rank 2, Shift vs motion' })),
    g('r2-u5', choice('r2-gd-11', 'r2-g-1', 'What defense is this?', 'defense', DEFS, 1, ['dpk:base'], 'Three down linemen and four linebackers: a 3-4.')),
    g('r2-u5', choice('r2-gd-12', 'r2-g-4', 'What defense is this?', 'defense', DEFS, 3, ['dpk:sub'], 'Six defensive backs: dime.')),
    g('r2-u5', choice('r2-gd-13', 'r2-g-2', 'The offense sends in 11 personnel. What is the defense\'s common answer?', 'persAnswer', [['Base', 'base'], ['Nickel', 'nickel'], ['Nickel or dime', 'nickel or dime']], 1, ['dpk:match'], 'Three wide receivers: nickel.', { code: '11' })),
    g('r2-u6', fit('r2-gd-14', 'r2-g-3', 'Connect each defensive lineman to the gap he stands in.', ['DE-L', 'DT-L', 'DT-R', 'DE-R'],
      { 'DE-L': 'C-gap-L', 'DT-L': 'A-gap-L', 'DT-R': 'B-gap-R', 'DE-R': 'C-gap-R' }, ['gap:fit'], 'Each lineman stands in the gap on the side he is shaded to.')),
    g('r2-u6', choice('r2-gd-15', 'r2-g-5', 'In Coach School, which gap is the 4 hole?', 'hole', gapOpts('B-gap-L', 'A-gap-R', 'B-gap-R', 'C-gap-R'), 2, ['gap:holes'], 'Even is right: 2 A, 4 B.', { hole: 4 })),
    g('r2-u7', choice('r2-gd-16', 'r2-g-3', 'A run call starts with 2. In Coach School, who carries?', 'backDigit', [['The quarterback', 'QB'], ['The tailback', 'RB'], ['The fullback', 'FB']], 1, ['call:digits'], '2 is the tailback.', { digit: 2 })),
  ];

  for (const u of units) for (const pz of u.puzzles) pz.unit = u.id;
  CS.RANK_DATA = CS.RANK_DATA || [];
  CS.RANK_DATA[1] = {
    rank: 1, id: 'r2', title: 'Quality Control Coach', subtitle: 'Groupings and formations', promotesTo: 'Position Coach (Offense)',
    units, gameDay,
  };
})(typeof window !== 'undefined' ? window : globalThis);
