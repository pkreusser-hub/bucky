/* Coach School, rank 3: POSITION COACH (OFFENSE), routes, drops, protection and the run game. Data
   only (lessons, plays, puzzles, Game Day). Loads after cs-core.js, cs-lib.js, the puzzle types and
   cs-rank-2.js; Node vm loadable for the suite.

   Every football statement here comes from docs/coachschool-facts.md, Part A "Rank 3" and the
   sections it points at (3 route tree, 5b and 6 for the coverages a route beats, 7 run schemes,
   8 gaps, 9 pressure), unless a line says otherwise. Where the sheet marks a Coach School convention
   (the route tree's numbers, the drop depths, man protection in order, the hot side) the copy says
   "in Coach School" or "teams vary". Reading level as ranks 1 and 2: 3-4 sentences per chalk-talk
   card, real coaching words, each explained the first time it appears.

   Shape as rank 2 (cs-rank-2.js): unit = { id, title, blurb, play, cards, walk, puzzles }. The first
   two puzzles of every set use the unit's own play; the rest are variants. Puzzle types: route (pick
   the route that beats the coverage, L.ROUTE_BEATS), assign (rule 'slide' and 'man' for protection,
   rule 'run' for inside zone, power and counter, judged by CS.runBlocks), choice (with rank 3's
   question kinds `route` and `routeNum`, read off the play's own assignment) and tap. After any
   answer the play runs; a wrong route is broken up or picked, a wrong protection gets the
   quarterback sacked, a wrong run block lets a man through (the types' own outcome runs).

   Left out, and why (docs/coachschool.md, the rank 3 entry):
   - Screens: the sheet has them, but the engine has no receiver who blocks a defender (a bubble's
     "blockers in front") and no lineman who pass-sets and then releases downfield.
   - Play-action is taught on one card and in fact questions only: the engine cannot fake a handoff
     and then throw (a handoff makes a play a run), so no play shows it.
   - Predict: its reads are the concepts' conflict defenders (rank 5); nothing here needs one.
   - Under-center drop depths: the engine drops the QB 2 / 3.5 / 5 yd from wherever he stands, which
     matches the shotgun picture (a 3-step from the gun ends about where a 5-step under center does)
     but not the sheet's 5 / 7 / 9 yd under center. So every pass play here is from the gun, and the
     under-center numbers are taught on cards and asked as facts, never shown.

   Route and zone chalk: on only where routes or coverages are the point (R.chalk lists every step):
   the route tree, the coverage beaters and the drops. Protection and the run game have none. */
(function (root) {
  'use strict';
  const CS = root.CS, L = CS.lib;

  /* ── plays ── */
  const OL = ['LT', 'LG', 'C', 'RG', 'RT'];
  const R1 = (v) => Math.ceil(v * 10 - 1e-9) / 10;
  // A pass from the gun: the line sets, the QB drops `drop` steps, each receiver runs what `routes`
  // gives him, the back blocks unless told otherwise, and the ball is thrown at throwT. The catch is
  // timed by the ball's flight at about 30 yd/s (the route type's own pace, cs-pz-route.js), never
  // under 0.4 s.
  function P(id, o) {
    const assign = { QB: { drop: o.drop || 3 } };
    for (const k of OL) assign[k] = { pass: o.slide ? 'slide-' + o.slide : 'set' };
    for (const [k, r] of Object.entries(o.routes || {})) assign[k] = { route: r };
    if (!assign.RB && !(o.assign && o.assign.RB)) assign.RB = { block: 'B-gap-R' };
    const base = { id, home: 'off', spot: 35, dist: 10, ...o, assign: { ...assign, ...(o.assign || {}) }, tags: o.tags || [] };
    for (const k of ['to', 'throwT', 'drop', 'slide', 'chalk', 'zoneChalk']) delete base[k];
    // `routes` on a play is its route-chalk flag (watch and the film room), not the route list.
    base.routes = !!o.chalk; base.zones = !!o.zoneChalk;
    // compile caches by object, so every try below is a fresh play.
    const mk = (cat) => ({ ...base, ball: [{ t: 0, ev: 'snap' }, { t: o.throwT, ev: 'throw', to: o.to }, { t: cat, ev: 'catch' }] });
    // The catch: where the receiver is when a 30 yd/s ball gets to him (a few passes settle it).
    let cat = R1(o.throwT + 0.4);
    for (let k = 0; k < 4; k++) {
      const v = mk(cat), q = CS.poseAt(v, o.throwT).players.QB, r = CS.poseAt(v, cat).players[o.to];
      cat = R1(o.throwT + Math.max(0.4, Math.hypot(q.x - r.x, q.y - r.y) / 30));
    }
    L.PLAYS[id] = mk(cat);
  }
  // A run: the library's play for the scheme (RUN_SCHEMES[s].play, fact sheet 7), other teams and
  // another spot. The variant is no longer the scheme's canonical play: `scheme` and `src` go (the
  // suite counts the six canonical runs by `scheme`), and a puzzle diagram carries no callouts.
  function RUN(id, scheme, o) {
    const v = CS.variantOf(L.PLAYS[L.RUN_SCHEMES[scheme].play], { tag: 'r3', ...o });
    v.id = id;
    delete v.scheme; delete v.src;
    if (!o.callouts) delete v.callouts;
    v.tags = [];
    L.PLAYS[id] = v;
  }

  /* Lesson plays (one per unit, with callouts). */
  // 1. The route tree: curl-flat on both sides against Cover 3 (fact sheet 6: "#1 curl at 12, #2
  // flat", beats Cover 3). The nickel widens to the flat (5a: he has the curl, then the flat), so the
  // curl behind him is thrown. Numbers from the tree (3): curl 4, flat 1.
  P('r3-tree', { name: 'Curl and flat', formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'CIN', def: 'BAL' }, spot: 32, drop: 5,
    routes: { X: 'curl', H: 'flat', Z: 'curl', Y: 'flat' }, assign: { NB: { aim: 'flat-R' } }, to: 'Z', throwT: 1.9, chalk: true,
    callouts: [
      { t: -1.0, focus: ['X', 'Z'], text: 'Both outside receivers run the curl: the 4 in our tree.' },
      { t: 0.8, focus: ['H', 'Y'], text: 'The two inside men run the flat, the 1. Odd numbers break outside.' },
      { t: 2.0, focus: 'Z', text: 'The 4 breaks inside, back toward the quarterback. Even numbers break in.' },
    ] });
  // 2. A route that beats the coverage: the hitch against Cover 3 (fact sheet 6, basic beaters:
  // "deep-third corners bail; the hitch sits in front of them").
  P('r3-beat', { name: 'Hitch vs Cover 3', formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'SF', def: 'ARI' }, hash: 'L', spot: 41,
    routes: { X: 'hitch', H: 'seam', Z: 'hitch', Y: 'seam' }, to: 'X', throwT: 1.0, chalk: true, zoneChalk: true,
    callouts: [
      { t: -1.0, focus: ['CB-L', 'FS', 'CB-R'], text: 'Cover 3: three deep defenders, each with a third of the field.' },
      { t: 0.6, focus: 'CB-L', text: 'At the snap the corner bails, backing up into his deep third.' },
      { t: 1.4, focus: 'X', text: 'The hitch stops at 6 yards and turns back, in front of him.' },
    ] });
  // 3. Drops and timing: slant-flat from the gun on a 3-step (fact sheet 3: the slant is "3-step
  // timing"; rank 3: the drop matches the route so the ball comes out on the break). The nickel widens
  // to the flat, so the slant opens (6: "widen to the flat (slant opens)"); the ball goes to Z.
  P('r3-drop', { name: 'The quick game', formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'LAC', def: 'DEN' }, spot: 28, drop: 3,
    routes: { X: 'slant', H: 'flat', Z: 'slant', Y: 'flat' }, assign: { NB: { aim: 'flat-R' } }, to: 'Z', throwT: 0.6, chalk: true,
    callouts: [
      { t: -1.0, focus: 'QB', text: 'In the shotgun the quarterback starts about 5 yards deep.' },
      { t: 0.5, focus: 'QB', text: 'Three steps: the quick game. His drop is short because the routes are.' },
      { t: 0.6, focus: 'Z', text: 'His last step lands as the slant breaks, and the ball comes out on time.' },
    ] });
  // 4. Slide protection: the line slides left, the back takes the first threat away from it, the end
  // outside the right tackle (rank 3, "Pass protection"; the library's smash play does the same).
  P('r3-slide', { name: 'Slide left', formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'MIN', def: 'GB' }, hash: 'R', spot: 45, drop: 5, slide: 'L',
    routes: { X: 'curl', H: 'seam', Z: 'curl', Y: 'seam' }, assign: { RB: { block: 'C-gap-R' } }, to: 'X', throwT: 1.9,
    callouts: [
      { t: -1.0, focus: 'ol', text: 'Slide protection: watch the line\'s first step at the snap.' },
      { t: 0.4, focus: 'ol', text: 'All five step left together, each one taking a gap, not a man.' },
      { t: 0.9, focus: ['RB', 'DE-R'], text: 'The back takes the first threat away from the slide: this end.' },
    ] });
  // 5. Inside zone right (fact sheet 7) against the 4-3 Over.
  RUN('r3-iz', 'inside-zone', { name: 'Inside zone right', teams: { off: 'PHI', def: 'NYG' }, spot: 38,
    callouts: [
      { t: -1.0, focus: ['RG', 'DT-R'], text: 'A man in his playside gap: the right guard is covered, so he blocks him.' },
      { t: 0.5, focus: ['C', 'MIKE'], text: 'Nobody is on the center. He helps the guard, then climbs to the linebacker.' },
      { t: 1.1, focus: 'RB', text: 'The back aims at the playside guard and reads the first lineman.' },
    ] });
  // 6. Power right (fact sheet 7), the I-formation's 26 Power.
  RUN('r3-power', 'power', { name: 'Power right', teams: { off: 'TEN', def: 'HOU' }, spot: 30,
    callouts: [
      { t: 0.3, focus: ['RG', 'RT'], text: 'The playside linemen block down, on the man to their inside.' },
      { t: 0.7, focus: ['FB', 'DE-R'], text: 'The fullback kicks out the end man on the line.' },
      { t: 1.3, focus: ['LG', 'RB'], text: 'The backside guard pulls through the hole, and the back follows him.' },
    ] });
  // 7. Trap right (fact sheet 7).
  RUN('r3-trap', 'trap', { name: 'Trap right', teams: { off: 'CHI', def: 'DET' }, spot: 44,
    callouts: [
      { t: -1.0, focus: 'DT-R', text: 'Nobody blocks this tackle at the snap. That is on purpose.' },
      { t: 0.5, focus: ['LG', 'DT-R'], text: 'The guard pulls and blocks him from the side.' },
      { t: 1.0, focus: 'RB', text: 'The back hits it quick and inside, right behind the trap block.' },
    ] });

  /* Card plays (no callouts). */
  RUN('r3-c-oz', 'outside-zone', { name: 'Outside zone right', teams: { off: 'SEA', def: 'LAR' }, spot: 36 });
  RUN('r3-c-counter', 'counter', { name: 'Counter right', teams: { off: 'WSH', def: 'DAL' }, spot: 33 });
  RUN('r3-c-draw', 'draw', { name: 'Draw', teams: { off: 'NYJ', def: 'MIA' }, spot: 40 });
  P('r3-c-c2', { name: 'Cover 2', formation: 'gun-2x2', defense: 'c2-nickel', teams: { off: 'BUF', def: 'NE' }, spot: 37,
    routes: { X: 'corner', H: 'seam', Z: 'hitch', Y: 'seam' }, to: 'X', throwT: 1.9, drop: 5 });
  // Cover 0 (5a: man on every receiver, six rush; the Mike rushes when the back blocks). Five
  // linemen and the back block six in order; the seventh, the Mike, comes free.
  P('r3-c-c0', { name: 'Cover 0', formation: 'gun-2x2', defense: 'c0-nickel', teams: { off: 'LV', def: 'KC' }, spot: 48,
    routes: { X: 'slant', H: 'slant', Z: 'slant', Y: 'slant' }, to: 'H', throwT: 0.8 });
  P('r3-c-man', { name: 'Man protection', formation: 'gun-2x2', defense: 'fz-nickel', teams: { off: 'NO', def: 'ATL' }, spot: 39,
    routes: { X: 'slant', H: 'flat', Z: 'slant', Y: 'flat', RB: 'flat' },
    assign: { LT: { pass: 'set', on: 'DE-L' }, LG: { pass: 'set', on: 'DT-L' }, C: { pass: 'set', on: 'MIKE' }, RG: { pass: 'set', on: 'DT-R' }, RT: { pass: 'set', on: 'DE-R' }, RB: { route: 'flat', side: 'R' } },
    to: 'Z', throwT: 0.9 });

  /* Puzzle plays. */
  // Route tree.
  P('r3-v-tree-1', { formation: 'gun-2x2', defense: 'c4-nickel', teams: { off: 'GB', def: 'CHI' }, hash: 'L', spot: 30, drop: 5,
    routes: { X: 'dig', H: 'hitch', Z: 'post', Y: 'out' }, to: 'Y', throwT: 1.4 });
  P('r3-v-tree-2', { formation: 'gun-trips-rt', defense: 'c3-nickel', teams: { off: 'DAL', def: 'PHI' }, hash: 'R', spot: 52, drop: 5,
    routes: { X: 'comeback', Y: 'drag', H: 'seam', Z: 'corner' }, to: 'Y', throwT: 1.2 });
  P('r3-v-tree-3', { formation: 'gun-2x2', mirror: true, defense: 'c2-nickel', teams: { off: 'PIT', def: 'CLE' }, spot: 44, drop: 3,
    routes: { X: 'out', H: 'slant', Z: 'go', Y: 'hitch' }, to: 'H', throwT: 0.9 });
  // Beating a coverage. Cover 2: nobody runs a flat (curl-flat) or a corner behind a hitch (smash)
  // unless the puzzle wants it, so each offered route is graded by the single-route rows alone.
  P('r3-v-c2', { formation: 'gun-2x2', defense: 'c2-nickel', teams: { off: 'IND', def: 'JAX' }, hash: 'R', spot: 34, drop: 5,
    routes: { X: 'go', H: 'curl', Z: 'dig', Y: 'curl' }, to: 'H', throwT: 1.9 });
  P('r3-v-c2-m', { formation: 'gun-2x2', mirror: true, defense: 'c2-43-over', teams: { off: 'NYG', def: 'WSH' }, hash: 'L', spot: 47, drop: 5,
    routes: { X: 'dig', H: 'curl', Z: 'out', Y: 'curl' }, to: 'Z', throwT: 1.7 });
  P('r3-v-c3', { formation: 'gun-trips-rt', defense: 'c3-nickel', teams: { off: 'TB', def: 'NO' }, spot: 26, drop: 3,
    routes: { X: 'go', Y: 'drag', H: 'seam', Z: 'go' }, to: 'Y', throwT: 1.0 });
  P('r3-v-c3-m', { formation: 'gun-2x2', mirror: true, defense: 'c3-nickel', teams: { off: 'CAR', def: 'ATL' }, hash: 'R', spot: 58, drop: 3,
    routes: { X: 'hitch', H: 'seam', Z: 'go', Y: 'seam' }, to: 'X', throwT: 1.0 });
  // Drops.
  P('r3-v-drop-5', { formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'KC', def: 'LAC' }, hash: 'L', spot: 37, drop: 5,
    routes: { X: 'curl', H: 'seam', Z: 'out', Y: 'seam' }, to: 'Z', throwT: 1.6 });
  P('r3-v-drop-7', { formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'DET', def: 'MIN' }, spot: 31, drop: 7,
    routes: { X: 'curl', H: 'hitch', Z: 'dagger-dig', Y: 'seam' }, to: 'Z', throwT: 2.6 });
  P('r3-v-drop-3', { formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'WSH', def: 'PHI' }, hash: 'L', spot: 54, drop: 3,
    routes: { X: 'go', H: 'seam', Z: 'hitch', Y: 'seam' }, to: 'Z', throwT: 1.0 });
  // Protection.
  P('r3-v-slide-r', { formation: 'singleback', defense: 'c3-43-under', teams: { off: 'JAX', def: 'TEN' }, hash: 'L', spot: 42, drop: 5, slide: 'R',
    routes: { X: 'curl', H: 'seam', Z: 'curl', Y: 'flat' }, assign: { RB: { block: 'C-gap-L' } }, to: 'Z', throwT: 1.8 });
  P('r3-v-slide-l', { formation: 'pistol', defense: 'c2-43-over', teams: { off: 'BAL', def: 'PIT' }, hash: 'R', spot: 29, drop: 5, slide: 'L',
    routes: { X: 'curl', H: 'seam', Z: 'curl', Y: 'out' }, assign: { RB: { block: 'C-gap-R' } }, to: 'X', throwT: 1.8 });
  P('r3-v-fz', { formation: 'gun-2x2', defense: 'fz-nickel', teams: { off: 'CLE', def: 'CIN' }, hash: 'L', spot: 33,
    routes: { X: 'slant', H: 'flat', Z: 'slant', Y: 'flat', RB: 'flat' }, assign: { RB: { route: 'flat', side: 'R' } }, to: 'Z', throwT: 0.9 });
  // Cover 1 with the robber as the fifth rusher (5a: the Will, "rat/robber (low middle) or 5th
  // rusher"); he comes through the left B gap, the lane the library gives his blitz (`alt`).
  P('r3-v-c1-5', { formation: 'gun-2x2', defense: 'c1-nickel', teams: { off: 'MIA', def: 'BUF' }, hash: 'R', spot: 41,
    routes: { X: 'slant', H: 'flat', Z: 'slant', Y: 'flat', RB: 'flat' }, assign: { RB: { route: 'flat', side: 'R' }, WILL: { rush: 'B-gap-L' } }, to: 'X', throwT: 0.9 });
  P('r3-v-34', { formation: 'ace', defense: 'c3-34', teams: { off: 'NE', def: 'NYJ' }, spot: 27,
    routes: { X: 'slant', U: 'flat', Z: 'slant', Y: 'flat', RB: 'flat' }, assign: { RB: { route: 'flat', side: 'R' }, MIKE: { rush: 'A-gap-L' } }, to: 'Z', throwT: 0.9 });
  // The hot throw: Cover 0 against an empty set (5 blockers, 6 rushers; fact sheet 9 "Empty (5
  // blockers): any 6th rusher is unblocked"). The line takes five in order and the Will comes free
  // from the left, so the inside receiver on the left, H, runs the hot slant (9, CS convention).
  P('r3-v-hot', { formation: 'gun-empty', defense: 'c0-nickel', teams: { off: 'SF', def: 'SEA' }, spot: 46,
    routes: { X: 'go', H: 'slant', Z: 'go', Y: 'seam', RB: 'hitch' },
    assign: { LT: { pass: 'set', on: 'DE-L' }, LG: { pass: 'set', on: 'DT-L' }, C: { pass: 'set', on: 'SS' }, RG: { pass: 'set', on: 'DT-R' }, RT: { pass: 'set', on: 'DE-R' }, WILL: { then: 'QB' } },
    to: 'H', throwT: 0.7 });
  P('r3-v-hot-m', { formation: 'gun-2x2', defense: 'c0-nickel', teams: { off: 'HOU', def: 'IND' }, hash: 'L', spot: 36,
    routes: { X: 'go', H: 'curl', Z: 'go', Y: 'curl', RB: 'flat' }, to: 'H', throwT: 0.8 });
  // Runs.
  RUN('r3-v-iz-under', 'inside-zone', { teams: { off: 'ARI', def: 'SF' }, defense: 'c3-43-under', hash: 'L', spot: 31 });
  RUN('r3-v-iz', 'inside-zone', { teams: { off: 'DEN', def: 'LV' }, defense: 'c2-43-over', hash: 'R', spot: 45 });
  RUN('r3-v-oz', 'outside-zone', { teams: { off: 'LAR', def: 'SEA' }, hash: 'L', spot: 41 });
  RUN('r3-v-power', 'power', { teams: { off: 'BAL', def: 'CIN' }, defense: 'c4-43-over', hash: 'L', spot: 36 });
  RUN('r3-v-counter', 'counter', { teams: { off: 'WSH', def: 'NYG' }, hash: 'R', spot: 29 });
  RUN('r3-v-trap', 'trap', { teams: { off: 'GB', def: 'MIN' }, defense: 'c2-43-over', hash: 'L', spot: 48 });
  RUN('r3-v-draw', 'draw', { teams: { off: 'KC', def: 'DEN' }, hash: 'R', spot: 34 });
  // Game Day.
  P('r3-g-1', { formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'ATL', def: 'TB' }, hash: 'R', spot: 39, drop: 5,
    routes: { X: 'comeback', H: 'seam', Z: 'post', Y: 'seam' }, to: 'X', throwT: 2.0 });
  P('r3-g-2', { formation: 'gun-2x2', mirror: true, defense: 'c2-nickel', teams: { off: 'DAL', def: 'NYG' }, spot: 43, drop: 5,
    routes: { X: 'go', H: 'curl', Z: 'dig', Y: 'curl' }, to: 'Y', throwT: 1.8 });
  P('r3-g-3', { formation: 'gun-2x2', defense: 'c3-nickel', teams: { off: 'PIT', def: 'BAL' }, hash: 'L', spot: 25, slide: 'R',
    routes: { X: 'slant', H: 'flat', Z: 'slant', Y: 'flat' }, assign: { RB: { block: 'C-gap-L' } }, to: 'H', throwT: 0.9 });
  P('r3-g-4', { formation: 'gun-2x2', defense: 'fz-nickel', teams: { off: 'SEA', def: 'ARI' }, hash: 'R', spot: 50,
    routes: { X: 'slant', H: 'flat', Z: 'slant', Y: 'flat', RB: 'flat' }, assign: { RB: { route: 'flat', side: 'R' } }, to: 'X', throwT: 0.9 });
  RUN('r3-g-iz', 'inside-zone', { teams: { off: 'MIN', def: 'DET' }, defense: 'c4-43-over', spot: 40 });
  RUN('r3-g-power', 'power', { teams: { off: 'CLE', def: 'PIT' }, defense: 'c2-43-over', hash: 'R', spot: 33 });
  RUN('r3-g-counter', 'counter', { teams: { off: 'NO', def: 'CAR' }, defense: 'c4-43-over', hash: 'L', spot: 46 });
  RUN('r3-g-trap', 'trap', { teams: { off: 'BUF', def: 'MIA' }, hash: 'R', spot: 38 });

  /* ── helpers for writing lessons (rank 1's) ── */
  const card = (title, teaches, ...say) => {
    const s = say.map(([focus, text]) => ({ focus: CS.toArr(focus), text }));
    return { title, teaches, say: s, text: s.map((b) => b.text).join(' ') };
  };
  const onPlay = (c, play, extra) => ({ ...c, play, ...(extra || {}) });

  /* ── helpers for writing puzzles ── */
  const tap = (id, play, prompt, find, answer, tags, why, extra) => ({ id, type: 'tap', play, prompt, find, answer, tags, why, ...(extra || {}) });
  const choice = (id, play, prompt, q, options, answer, tags, why, extra) => ({ id, type: 'choice', play, prompt, q, options: options.map(([t, v]) => ({ t, v })), answer, tags, why, ...(extra || {}) });
  const fact = (id, play, prompt, options, answer, tags, why, truth, src, extra) => choice(id, play, prompt, 'fact', options, answer, tags, why, { truth, src, ...(extra || {}) });
  // route (cs-pz-route.js): the right route is the one ROUTE_BEATS says beats the play's coverage.
  // `zones: true` draws the coverage's zones (the question is about them); `routes` chalks the
  // other receivers a combo needs, never the receiver himself.
  const route = (id, play, prompt, receiver, offer, ans, tags, why, extra) => ({ id, type: 'route', play, prompt, receiver, offer, zones: true, answer: { id: receiver, route: ans }, tags, why, ...(extra || {}) });
  const GAPS8 = ['D-gap-L', 'C-gap-L', 'B-gap-L', 'A-gap-L', 'A-gap-R', 'B-gap-R', 'C-gap-R', 'D-gap-R'];
  const slide = (id, play, side, blockers, prompt, answer, tags, why) => ({ id, type: 'assign', rule: 'slide', slide: side, play, blockers, targets: GAPS8, prompt, answer, tags, why });
  const man = (id, play, targets, prompt, answer, tags, why) => ({ id, type: 'assign', rule: 'man', play, blockers: OL, targets, prompt, answer, tags, why });
  const run = (id, play, blockers, targets, prompt, answer, tags, why) => ({ id, type: 'assign', rule: 'run', play, blockers, targets, prompt, answer, tags, why });

  const TREE = [['0', 0], ['1', 1], ['2', 2], ['3', 3], ['4', 4], ['5', 5], ['6', 6], ['7', 7], ['8', 8], ['9', 9]];
  const nums = (...ns) => ns.map((n) => TREE[n]);
  const DROPS = [['3-step', 3], ['5-step', 5], ['7-step', 7]];
  const S3 = 'facts B 3, Route tree';
  const SA = 'facts A, rank 3';

  const units = [
    /* ── 1. the route tree ── */
    {
      id: 'r3-u1', title: 'The route tree', blurb: 'Numbered routes, odd out and even in, stem and break.', play: 'r3-tree',
      cards: [
        { ...card('The route tree', ['tree:what'],
          ['receivers', 'A route tree is a numbered menu of routes for a receiver.'],
          ['receivers', 'The numbers let one word of a play call give three receivers their routes, like "Spread 948".'],
          [['X', 'Z'], 'Numbering varies by system: this is the Coach School tree, and other teams swap numbers or use names.']), routes: true },
        { ...card('Odd out, even in', ['tree:numbers'],
          [['H', 'Y'], 'In our tree odd numbers break outside: 1 flat, 3 comeback, 5 out, 7 corner.'],
          [['X', 'Z'], 'Even numbers break inside: 2 slant, 4 curl, 6 dig, 8 post.'],
          ['receivers', 'The 0 is the hitch and the 9 is the go, straight up the field.']), routes: true },
        { ...card('Stem, break, depth', ['tree:stem'],
          ['Z', 'Every route starts with a stem, the release and the straight run up the field.'],
          ['Z', 'The break is the cut. Depth is how far downfield he is when he makes it: the curl breaks at 12 yards.'],
          ['QB', 'The quarterback throws to where the break will be, not to where the receiver is.']), routes: true },
        onPlay({ ...card('Routes with names', ['tree:named'],
          ['H', 'Some routes have a name and no number in our tree.'],
          ['H', 'The seam is a vertical by a slot or a tight end, up the gap between deep zones.'],
          ['Y', 'The drag crosses the field shallow, 2 to 5 yards deep.']), routes: true }, 'r3-v-tree-2'),
      ],
      walk: [
        { prompt: 'Even numbers break inside. Tap a receiver running the 4, the curl, on the right.', look: ['receivers'], find: { role: 'Z' }, answer: 'Z', routes: true },
        { prompt: 'Odd numbers break outside. Tap the receiver running the 1, the flat, on the left.', look: ['receivers'], find: { role: 'H' }, answer: 'H', routes: true },
      ],
      puzzles: [
        choice('r3-u1-p1', 'r3-tree', 'X\'s route is chalked. What number is it in the Coach School tree?', 'routeNum', nums(2, 4, 6, 8), 1, ['tree:numbers'], 'He goes up 12 yards and turns in, back toward the quarterback: the curl, the 4.', { of: 'X', routes: ['X'] }),
        choice('r3-u1-p2', 'r3-tree', 'H\'s route is chalked. What is it?', 'route', [['Slant', 'slant'], ['Flat', 'flat'], ['Out', 'out'], ['Hitch', 'hitch']], 1, ['tree:numbers'], 'He breaks outside low, flat to the sideline: the flat, the 1.', { of: 'H', routes: ['H'] }),
        choice('r3-u1-p3', 'r3-v-tree-1', 'X\'s route is chalked. What number is it?', 'routeNum', nums(4, 5, 6, 7), 2, ['tree:numbers'], 'Straight in at 12 yards, flat across the field: the dig, the 6.', { of: 'X', routes: ['X'] }),
        choice('r3-u1-p4', 'r3-v-tree-1', 'Z\'s route is chalked. What number is it?', 'routeNum', nums(7, 8, 9), 1, ['tree:numbers'], 'Up 12 yards, then in at 45 degrees toward the goalposts: the post, the 8.', { of: 'Z', routes: ['Z'] }),
        choice('r3-u1-p5', 'r3-v-tree-2', 'H\'s route is chalked. What is it?', 'route', [['Seam', 'seam'], ['Post', 'post'], ['Corner', 'corner'], ['Drag', 'drag']], 0, ['tree:named'], 'A vertical by an inside receiver is the seam.', { of: 'H', routes: ['H'] }),
        choice('r3-u1-p6', 'r3-v-tree-2', 'Z\'s route is chalked. What number is it?', 'routeNum', nums(3, 5, 7, 9), 2, ['tree:numbers', 'tree:stem'], 'Up 12 yards, then out at 45 degrees toward the pylon: the corner, the 7.', { of: 'Z', routes: ['Z'] }),
        fact('r3-u1-p7', 'r3-v-tree-3', 'What is the break of a route?', [['The cut', 'cut'], ['The straight run off the line', 'stem'], ['The yards he runs after the catch', 'rac']], 0, ['tree:stem'], 'The stem is the release and the straight run; the break is the cut.', 'cut', SA + ', Stem / break / depth'),
        fact('r3-u1-p8', 'r3-v-tree-3', 'Does every team number its routes the same way?', [['Yes, it is a rule', 'yes'], ['No, it varies by system', 'no']], 1, ['tree:what'], 'It varies: some swap 3 and 5, some start from a different number, some use names. This is Coach School\'s tree.', 'no', S3),
      ],
    },
    /* ── 2. routes that beat a coverage ── */
    {
      id: 'r3-u2', title: 'Beat the coverage', blurb: 'The hitch against Cover 3, the corner, seam and post against Cover 2.', play: 'r3-beat',
      cards: [
        { ...card('Cover 3', ['beat:c3'],
          [['CB-L', 'FS', 'CB-R'], 'Cover 3 has three deep defenders, each with a third of the field.'],
          [['CB-L', 'CB-R'], 'The corners line up off, about 7 yards deep, and bail into their thirds at the snap.'],
          ['X', 'So a hitch, stopping at 6 yards and turning back, sits in front of a bailing corner.']), zones: true },
        onPlay({ ...card('Cover 2', ['beat:c2'],
          [['FS', 'SS'], 'Cover 2 has two deep safeties, each with half the field.'],
          [['CB-L', 'CB-R'], 'The corners stand shallow, about 5 yards, and sit in the flats.'],
          ['X', 'That leaves a hole along the sideline behind the corner: the corner route.'],
          ['H', 'And the deep middle between the safeties is open for a seam or a post.']), zones: true }, 'r3-c-c2'),
        { ...card('Beat the look', ['beat:c3', 'beat:c2'],
          ['receivers', 'The hitch beats Cover 3; the corner, the seam and the post beat Cover 2.'],
          ['db', 'Tell them apart before the snap: one high safety and deep corners is Cover 3, two high safeties and shallow corners is Cover 2.'],
          ['X', 'Run a route against the wrong look and the man who owns that spot is waiting there.']), zones: true },
      ],
      walk: [
        { prompt: 'Cover 3. Tap the defender who bails into the deep third on the left.', look: ['db'], find: { pos: 'CB', side: 'L' }, answer: 'CB-L', zones: true },
        { prompt: 'Tap the receiver whose hitch sits in front of him.', look: ['receivers'], find: { role: 'X' }, answer: 'X', routes: true },
      ],
      puzzles: [
        route('r3-u2-p1', 'r3-beat', 'Cover 3. Tap X, then pick the route that beats it.', 'X', ['hitch', 'comeback', 'dig', 'go'], 'hitch', ['beat:c3'], 'Deep-third corners bail, and the hitch sits in front of them.'),
        tap('r3-u2-p2', 'r3-beat', 'The hitch sits in front of a defender who bails. Tap him on the left.', { pos: 'CB', side: 'L' }, 'CB-L', ['beat:c3'], 'In Cover 3 the corner backs up into his deep third, so the hitch stops in front of him.', { zones: true }),
        route('r3-u2-p3', 'r3-v-c2', 'Cover 2. Tap Z, then pick the route that beats it.', 'Z', ['corner', 'out', 'hitch', 'comeback'], 'corner', ['beat:c2'], 'The corner route goes to the hole behind the squatting corner and outside the half safety.'),
        route('r3-u2-p4', 'r3-v-c2', 'Cover 2. Tap H, the slot, then pick the route that beats it.', 'H', ['seam', 'out', 'hitch', 'curl'], 'seam', ['beat:c2'], 'The seam runs up the deep middle, between the two half safeties.'),
        route('r3-u2-p5', 'r3-v-c3', 'Cover 3. Tap Z, then pick the route that beats it.', 'Z', ['comeback', 'hitch', 'post', 'go'], 'hitch', ['beat:c3'], 'The corner bails deep, so the hitch sits underneath him.'),
        route('r3-u2-p6', 'r3-v-c2-m', 'Cover 2. Tap X, then pick the route that beats it.', 'X', ['post', 'out', 'hitch', 'comeback'], 'post', ['beat:c2'], 'The post splits the two half safeties.'),
        route('r3-u2-p7', 'r3-v-c3-m', 'Cover 3. Tap Z, then pick the route that beats it.', 'Z', ['hitch', 'corner', 'dig', 'go'], 'hitch', ['beat:c3'], 'Against bailing corners the hitch sits in front of them.'),
        fact('r3-u2-p8', 'r3-v-c2-m', 'How many deep defenders does Cover 2 have?', [['One', 1], ['Two', 2], ['Three', 3], ['Four', 4]], 1, ['beat:c2'], 'Two safeties, each with a deep half.', 2, 'facts B 5b, Cover 2'),
      ],
    },
    /* ── 3. QB drops and timing ── */
    {
      id: 'r3-u3', title: 'Drops and timing', blurb: '3, 5 and 7 steps, the shotgun, and the ball on the break.', play: 'r3-drop',
      cards: [
        card('Drops', ['drop:steps'],
          ['QB', 'A drop is the quarterback\'s steps back from the center before he throws.'],
          ['QB', 'Under center a 3-step takes him about 5 yards deep, a 5-step about 7 and a 7-step about 9.'],
          ['receivers', '3-step is the quick game, 5-step the intermediate routes, 7-step the deep ones. These are Coach School teaching numbers; teams vary.']),
        card('From the shotgun', ['drop:gun'],
          ['QB', 'In the shotgun the quarterback starts about 5 yards deep.'],
          ['QB', 'He is already back, so his drops are shorter.'],
          ['QB', 'A 3-step from the gun times like a 5-step under center.']),
        { ...card('On time', ['drop:timing'],
          ['QB', 'The drop matches the route\'s depth.'],
          [['Z', 'X'], 'Then his last step lands as the receiver breaks, and the ball comes out on time.'],
          [['X', 'Z'], 'The slant and the hitch are 3-step routes, the quick game.']), routes: true },
      ],
      walk: [
        { prompt: 'Tap the player who takes the drop.', look: ['backs'], find: { role: 'QB' }, answer: 'QB' },
        { prompt: 'A 3-step goes with a quick route. Tap the receiver on the left running the slant.', look: ['receivers'], find: { role: 'X' }, answer: 'X', routes: true },
      ],
      puzzles: [
        fact('r3-u3-p1', 'r3-drop', 'X and Z run slants. What drop goes with them?', DROPS, 0, ['drop:timing'], 'The slant is a 3-step route: the quick game.', 3, S3 + ' (slant: 3-step timing)', { routes: ['X', 'Z'] }),
        fact('r3-u3-p2', 'r3-drop', 'This quarterback is in the shotgun. About how deep does he start?', [['1 yard', 1], ['5 yards', 5], ['9 yards', 9]], 1, ['drop:gun'], 'In the shotgun he stands about 5 yards behind the center.', 5, SA + ', QB drops and timing'),
        fact('r3-u3-p3', 'r3-v-drop-5', 'Under center, which drop is the quick game?', DROPS, 0, ['drop:steps'], '3-step is the quick game; 5-step is intermediate and 7-step deep.', 3, SA + ', QB drops and timing'),
        fact('r3-u3-p4', 'r3-v-drop-5', 'Under center, about how deep does a 5-step drop take the quarterback?', [['About 5 yards', 5], ['About 7 yards', 7], ['About 9 yards', 9]], 1, ['drop:steps'], 'About 7 yards. A 3-step is about 5 and a 7-step about 9. Teams vary.', 7, SA + ', QB drops and timing'),
        fact('r3-u3-p5', 'r3-v-drop-7', 'A 3-step drop from the shotgun times like which drop under center?', DROPS, 1, ['drop:gun'], 'He starts about 5 yards deep, so the gun 3-step times like a 5-step under center.', 5, SA + ', QB drops and timing'),
        fact('r3-u3-p6', 'r3-v-drop-7', 'Why does the drop match the route\'s depth?', [['So the ball comes out on the break', 'break'], ['So the line has less to block', 'line'], ['So the receiver can run faster', 'speed']], 0, ['drop:timing'], 'The drop matches the route so the ball comes out as the receiver breaks.', 'break', SA + ', QB drops and timing'),
        route('r3-u3-p7', 'r3-v-drop-3', 'A 3-step drop against Cover 3. Tap Z, then pick the quick route that beats it.', 'Z', ['hitch', 'comeback', 'dig'], 'hitch', ['drop:timing', 'beat:c3'], 'The hitch is a 3-step route, and it sits in front of the bailing corner.'),
        fact('r3-u3-p8', 'r3-v-drop-7', 'Which drop is for the deep routes?', DROPS, 2, ['drop:steps'], 'The 7-step: about 9 yards under center, for deep routes.', 7, SA + ', QB drops and timing'),
      ],
    },
    /* ── 4. pass protection ── */
    {
      id: 'r3-u4', title: 'Pass protection', blurb: 'Slide, man (big on big), in order, and who is hot.', play: 'r3-slide',
      cards: [
        { ...card('Slide', ['protect:slide'],
          ['ol', 'In slide protection the line slides one way together.'],
          ['ol', 'Each lineman takes a gap rather than a man.'],
          ['RB', 'The back takes the first threat away from the slide. Spot it by the line\'s first step at the snap.']), gaps: true },
        onPlay(card('Man protection', ['protect:man'],
          ['ol', 'In man protection each blocker takes a man.'],
          ['dl', 'It is called BOB: big on big, backs on backers.'],
          ['backs', 'The linemen block the down linemen, and a back who stays in blocks a linebacker.']), 'r3-c-man'),
        onPlay(card('In order', ['protect:order'],
          ['LT', 'In Coach School man protection goes in order along the line, with no crossed blocks.'],
          [['LT', 'LG'], 'The left tackle has the outside man on his side, the left guard the next man in, and so on across to the right tackle.'],
          [['C', 'MIKE'], 'This is how it is normally taught; teams vary.']), 'r3-c-man'),
        onPlay(card('Count them', ['protect:count'],
          ['ol', 'Five linemen and a back are six blockers, so up to six rushers can be blocked.'],
          ['MIKE', 'A seventh rusher, or a sixth when the back runs a route, is unblocked.'],
          ['backs', 'With nobody in the backfield, any sixth rusher is free.']), 'r3-c-c0'),
        onPlay(card('Hot', ['protect:hot'],
          ['MIKE', 'When one rusher is free by design, the ball has to come out before he gets there: that throw is hot.'],
          ['H', 'In Coach School the free man\'s side is the hot side, and the inside receiver there runs a quick route into the space he left.'],
          ['db', 'Against Cover 0, man on everyone and no deep help, the slant is the quick throw.']), 'r3-c-c0'),
      ],
      walk: [
        { prompt: 'The slide goes left. Tap the back who takes the first threat away from it.', look: ['ol'], find: { role: 'RB' }, answer: 'RB' },
        { prompt: 'Tap the rusher he picks up.', look: ['RB'], find: { pos: 'DE', side: 'R' }, answer: 'DE-R' },
      ],
      puzzles: [
        slide('r3-u4-p1', 'r3-slide', 'L', [...OL, 'RB'], 'Slide left. Connect each blocker to the gap he takes: tap a blocker, then a gap letter.',
          // By hand (1a line, 8 gaps; c3-nickel rush lanes C-L, A-L, B-R, C-R): each lineman the next
          // gap to his left; the slide leaves C-gap-R open, away from it: the back's.
          { LT: 'C-gap-L', LG: 'B-gap-L', C: 'A-gap-L', RG: 'A-gap-R', RT: 'B-gap-R', RB: 'C-gap-R' }, ['protect:slide'], 'Each lineman takes the next gap to his left. The end outside the right tackle is the first threat away from the slide: the back\'s man.'),
        tap('r3-u4-p2', 'r3-slide', 'The slide goes left. Tap the rusher the back must pick up.', { pos: 'DE', side: 'R' }, 'DE-R', ['protect:slide'], 'The line takes every gap to the left, so the first threat away from the slide is the right end.'),
        man('r3-u4-p3', 'r3-v-fz', ['DE-L', 'DT-L', 'MIKE', 'DT-R', 'DE-R', 'WILL', 'NB'], 'Five rush, five block. Man protection: connect each lineman to the man he blocks.',
          // By hand: the rushers by the gaps they rush, left to right: DE-L C-L, DT-L A-L, MIKE A-R,
          // DT-R B-R, DE-R C-R; the linemen take them in the same order. Will and nickel drop.
          { LT: 'DE-L', LG: 'DT-L', C: 'MIKE', RG: 'DT-R', RT: 'DE-R' }, ['protect:man', 'protect:order'], 'In order along the line the center picks up the blitzing Mike. The Will and the nickel drop into coverage: nobody blocks a man who is not rushing.'),
        slide('r3-u4-p4', 'r3-v-slide-r', 'R', [...OL, 'RB'], 'Slide right. Connect each blocker to the gap he takes.',
          // By hand (4-3 Under, rush lanes C-L, B-L, A-R, C-R): each lineman the next gap to his right;
          // the slide leaves C-gap-L open: the back's.
          { LT: 'B-gap-L', LG: 'A-gap-L', C: 'A-gap-R', RG: 'B-gap-R', RT: 'C-gap-R', RB: 'C-gap-L' }, ['protect:slide'], 'Each lineman takes the next gap to his right. The end outside the left tackle is the first threat away from the slide: the back\'s man.'),
        man('r3-u4-p5', 'r3-v-c1-5', ['DE-L', 'DT-L', 'WILL', 'DT-R', 'DE-R', 'MIKE', 'NB'], 'Cover 1, and the Will blitzes. Man protection: connect each lineman to his man.',
          // By hand (5a Cover 1, the Will as the fifth rusher through B-gap-L): by gap, left to right,
          // DE-L C-L, WILL B-L, DT-L A-L, DT-R B-R, DE-R C-R. The Mike has the back in man, the nickel Y.
          { LT: 'DE-L', LG: 'WILL', C: 'DT-L', RG: 'DT-R', RT: 'DE-R' }, ['protect:order', 'protect:man'], 'Take them in order along the line: the Will blitzes through the left B gap, so the left guard has him and the center takes the tackle on his left.'),
        fact('r3-u4-p6', 'r3-v-fz', 'Five linemen and the back stay in to block. How many rushers can they block?', [['Five', 5], ['Six', 6], ['Seven', 7]], 1, ['protect:count'], 'Five linemen plus the back is six blockers.', 6, 'facts B 9, Blitz pickup by count'),
        tap('r3-u4-p7', 'r3-v-hot', 'Six rush and five block, so one comes free: the Will, from the left. Tap the hot receiver.', { side: 'L', num: 2 }, 'H', ['protect:hot'], 'The free man\'s side is the hot side, and the inside receiver there, H, runs the quick slant into the space the Will left.'),
        route('r3-u4-p8', 'r3-v-hot-m', 'Cover 0: man on everyone, no deep help, six rush. Tap H, then give him the hot route.', 'H', ['slant', 'corner', 'dig', 'comeback'], 'slant', ['protect:hot'], 'The slant is a quick throw before the unblocked pressure arrives, and it needs no deep help.', { zones: false }),
      ],
    },
    /* ── 5. zone runs ── */
    {
      id: 'r3-u5', title: 'Zone runs', blurb: 'Inside zone, outside zone, covered and uncovered.', play: 'r3-iz',
      cards: [
        card('Zone and gap', ['run:family'],
          ['ol', 'Run schemes come in two families: zone and gap.'],
          ['ol', 'In zone the linemen step together and block whoever shows up in their zone, and the back picks the hole.'],
          ['RB', 'In a gap scheme the linemen block angles, someone pulls, and the hole is set before the snap.']),
        card('Inside zone', ['run:iz'],
          ['ol', 'On inside zone the whole line steps playside, toward the side the run goes, together.'],
          [['RG', 'DT-R'], 'A lineman with a down lineman in his playside gap, or on him, is covered: he blocks that man.'],
          [['C', 'MIKE'], 'An uncovered lineman helps the next man playside on his lineman, then climbs to the linebacker.'],
          ['LT', 'The backside tackle cuts off his gap.']),
        card('The back on inside zone', ['run:iz-read'],
          ['RB', 'The back aims at the playside guard, the A or B gap.'],
          [['DT-R', 'DE-R'], 'He reads the first lineman from the playside A gap outward.'],
          ['RB', 'He hits the front side, or cuts back if the defense flows.']),
        onPlay(card('Outside zone', ['run:oz'],
          ['ol', 'Outside zone, also called stretch or wide zone, stretches the defense sideways.'],
          ['ol', 'Every lineman reach-steps playside and tries to get his head across the defender\'s playside shoulder.'],
          [['RB', 'Y'], 'The back aims at the outside hip of the tight end. If the end man on the line is sealed inside he bounces outside; if not, he cuts up or back.']), 'r3-c-oz'),
      ],
      walk: [
        { prompt: 'Inside zone right. Of the center and the guards, tap the one with nobody in his playside gap or on him.', look: ['ol'], find: { role: 'C' }, answer: 'C' },
        { prompt: 'He helps the guard, then climbs. Tap the linebacker he climbs to.', look: ['C'], find: { role: 'MIKE' }, answer: 'MIKE' },
      ],
      puzzles: [
        run('r3-u5-p1', 'r3-iz', ['RT', 'RG', 'C', 'LG', 'LT'], ['DE-R', 'DT-R', 'MIKE', 'DT-L', 'DE-L'], 'Inside zone right. Connect each lineman to his man: tap a lineman, then a defender.',
          // By hand (7 inside zone; 1d 4-3 Over): RT covered by DE-R (5 technique, his playside C gap);
          // RG covered by DT-R (3 technique, his B gap); C uncovered (nobody in A-gap-R or on him):
          // helps RG, climbs to the Mike; LG covered by DT-L (1 technique, the A gap on his playside);
          // LT, the backside tackle, cuts off DE-L.
          { RT: 'DE-R', RG: 'DT-R', C: 'MIKE', LG: 'DT-L', LT: 'DE-L' }, ['run:iz'], 'Covered men block the man in their playside gap. The center is uncovered: he helps, then climbs to the Mike. The backside tackle cuts off.'),
        tap('r3-u5-p2', 'r3-iz', 'Inside zone right. Tap the lineman who climbs to the linebacker.', { role: 'C' }, 'C', ['run:iz'], 'Nobody is in the center\'s playside gap or on him, so he is uncovered: he helps the guard, then climbs.'),
        run('r3-u5-p3', 'r3-v-iz-under', ['RT', 'RG', 'C', 'LT'], ['DE-R', 'MIKE', 'NT', 'DE-L'], 'Inside zone right against an Under front. Connect each lineman to his man.',
          // By hand (1d Under): NT 27.17 is in A-gap-R, the center's playside gap: the center is covered.
          // The right B gap is empty and nobody is on the RG (28.17): uncovered, he helps the tackle on
          // DE-R and climbs to the Mike. RT covered by DE-R; LT cuts off DE-L.
          { RT: 'DE-R', RG: 'MIKE', C: 'NT', LT: 'DE-L' }, ['run:iz'], 'Same rule, new front: now the nose is in the center\'s playside gap, so the center is covered and the right guard is the one who climbs.'),
        fact('r3-u5-p4', 'r3-v-iz', 'On inside zone, where does the back aim?', [['The playside guard', 'guard'], ['Outside the tight end', 'te'], ['Straight at the center', 'center']], 0, ['run:iz-read'], 'He aims at the playside guard, the A or B gap, and reads the first lineman.', 'guard', 'facts B 7, Inside zone'),
        tap('r3-u5-p5', 'r3-v-oz', 'Outside zone right. The back aims at this man\'s outside hip. Tap him.', { role: 'TE' }, 'Y', ['run:oz'], 'On outside zone the back aims at the outside hip of the tight end.'),
        fact('r3-u5-p6', 'r3-v-oz', 'Outside zone: the end man on the line is sealed inside. What does the back do?', [['Bounce outside', 'bounce'], ['Cut back', 'back'], ['Stop and wait', 'wait']], 0, ['run:oz'], 'Sealed inside, the edge is open: he bounces outside.', 'bounce', 'facts B 7, Outside zone'),
        fact('r3-u5-p7', 'r3-v-iz', 'In a zone scheme, who picks the hole?', [['The back', 'back'], ['The play call', 'call'], ['The center', 'center']], 0, ['run:family'], 'Zone: the back picks the hole. Gap schemes set it before the snap.', 'back', 'facts B 7, Notes'),
        fact('r3-u5-p8', 'r3-v-iz-under', 'On inside zone, what does the backside tackle do?', [['Cuts off his gap', 'cutoff'], ['Pulls to the play side', 'pull'], ['Climbs to the linebacker', 'climb']], 0, ['run:iz'], 'The backside tackle cuts off his gap.', 'cutoff', 'facts B 7, Inside zone'),
      ],
    },
    /* ── 6. power and counter ── */
    {
      id: 'r3-u6', title: 'Power and counter', blurb: 'Down blocks, the kick-out, and pulling linemen.', play: 'r3-power',
      cards: [
        card('Power', ['run:power'],
          [['RG', 'RT'], 'On power the playside linemen down-block: each blocks the defender to his inside.'],
          [['C', 'LT'], 'The center blocks back, and the backside tackle hinges, protecting his inside gap.'],
          [['FB', 'DE-R'], 'The fullback kicks out the end man on the line, blocking him out, away from the hole.'],
          ['LG', 'The backside guard pulls: he leaves his spot at the snap, runs through the hole and leads up on the playside linebacker.']),
        card('The back on power', ['run:power-read'],
          ['RB', 'The back runs off tackle, at the playside B or C gap.'],
          [['LG', 'FB'], 'He follows the puller, inside the kick-out.'],
          [['RT', 'Y'], 'In this 26 Power that is the 6 hole, the right C gap.']),
        onPlay(card('Counter', ['run:counter'],
          ['RB', 'Counter starts with the back taking a step away first, the counter step.'],
          [['RG', 'RT'], 'The playside linemen block down, as on power.'],
          [['LG', 'LT'], 'The backside guard pulls and kicks out the end man; the backside tackle pulls and leads through the hole to the linebacker.']), 'r3-c-counter'),
      ],
      walk: [
        { prompt: 'Power right. Tap the lineman who pulls.', look: ['ol'], find: { role: 'LG' }, answer: 'LG' },
        { prompt: 'Tap the man who kicks out the end man on the line.', look: ['backs'], find: { role: 'FB' }, answer: 'FB' },
      ],
      puzzles: [
        run('r3-u6-p1', 'r3-power', ['RT', 'C', 'FB', 'LG'], ['DT-R', 'DT-L', 'DE-R', 'MIKE'], 'Power right. Connect each blocker to his man: tap a blocker, then a defender.',
          // By hand (7 power; 1d 4-3 Over vs the I): RT down = the man on the line inside him, DT-R (3
          // technique, 28.67); C back = DT-L (1 technique, 26.17, on his backside); FB kick = the EMOL,
          // DE-R (5 technique, 30.17); LG pull-lead = the playside linebacker, the Mike.
          { RT: 'DT-R', C: 'DT-L', FB: 'DE-R', LG: 'MIKE' }, ['run:power'], 'The tackle blocks down, the center blocks back, the fullback kicks out the end, and the pulling guard leads up on the linebacker.'),
        tap('r3-u6-p2', 'r3-power', 'Power right. Tap the man the fullback kicks out.', { pos: 'DE', side: 'R' }, 'DE-R', ['run:power'], 'The fullback kicks out the end man on the line, the right end.'),
        run('r3-u6-p3', 'r3-v-counter', ['RT', 'C', 'LG', 'LT'], ['DT-R', 'DT-L', 'DE-R', 'MIKE'], 'Counter right. Connect each blocker to his man.',
          // By hand (7 counter): RT down on DT-R; C back on DT-L (as on power); LG pull-kick = the
          // EMOL, DE-R; LT pull-lead through the hole to the linebacker, the Mike.
          { RT: 'DT-R', C: 'DT-L', LG: 'DE-R', LT: 'MIKE' }, ['run:counter'], 'Down and back as on power. Two pullers: the guard kicks out the end, the tackle leads through the hole to the linebacker.'),
        tap('r3-u6-p4', 'r3-v-counter', 'Counter right. Tap the lineman who pulls and kicks out the end man.', { role: 'LG' }, 'LG', ['run:counter'], 'On counter the backside guard pulls and kicks out the end man on the line.'),
        run('r3-u6-p5', 'r3-v-power', ['RT', 'C', 'FB', 'LG'], ['DT-R', 'DT-L', 'DE-R', 'MIKE'], 'Power right, against Cover 4. Connect each blocker to his man.',
          { RT: 'DT-R', C: 'DT-L', FB: 'DE-R', LG: 'MIKE' }, ['run:power'], 'The coverage behind changed; the front did not, so the blocks are the same.'),
        fact('r3-u6-p6', 'r3-v-power', 'On power, the back runs at which gap?', [['The playside B or C gap, off tackle', 'off-tackle'], ['Wherever the line opens a hole', 'read'], ['Outside the tight end', 'outside']], 0, ['run:power-read'], 'Off tackle, the playside B or C gap: the hole is set before the snap.', 'off-tackle', 'facts B 7, Power'),
        fact('r3-u6-p7', 'r3-v-counter', 'On counter, what does the back do first?', [['Steps away from the play', 'away'], ['Runs straight at the hole', 'straight'], ['Blocks the end', 'block']], 0, ['run:counter'], 'He jabs away first, the counter step, then follows the pullers.', 'away', 'facts B 7, Counter'),
        tap('r3-u6-p8', 'r3-v-power', 'Power right. Tap the lineman the back follows through the hole.', { role: 'LG' }, 'LG', ['run:power-read'], 'The back follows the puller, the backside guard, inside the kick-out.'),
      ],
    },
    /* ── 7. trap, draw and play-action ── */
    {
      id: 'r3-u7', title: 'Trap, draw, play-action', blurb: 'The unblocked man, the late handoff, and the fake.', play: 'r3-trap',
      cards: [
        card('Trap', ['run:trap'],
          ['DT-R', 'On trap one interior defensive lineman is left unblocked on purpose.'],
          [['RG', 'RT'], 'The linemen next to him release to the linebackers.'],
          [['LG', 'RB'], 'A guard pulls and blocks him from the side, and the back hits quick and inside, right behind that block.']),
        onPlay(card('Draw', ['run:draw'],
          ['ol', 'On a draw the line shows a pass set and lets the rushers come upfield.'],
          ['QB', 'The quarterback drops as if to pass and hands off late.'],
          ['RB', 'The back reads the open lane between the rushers who ran past it.']), 'r3-c-draw'),
        onPlay(card('Play-action', ['pass:pa'],
          [['QB', 'RB'], 'Play-action is the other way round: the quarterback fakes a handoff, then throws.'],
          ['lb', 'It punishes defenders who play the run hard: the linebackers step up, and the ball is thrown behind them.'],
          ['QB', 'A bootleg fakes one way and rolls the quarterback out the other.']), 'r3-c-oz'),
      ],
      walk: [
        { prompt: 'Trap right. Tap the defender nobody blocks at the snap.', look: ['dl'], find: { pos: 'DT', side: 'R' }, answer: 'DT-R' },
        { prompt: 'Tap the lineman who pulls to trap him.', look: ['ol'], find: { role: 'LG' }, answer: 'LG' },
      ],
      puzzles: [
        tap('r3-u7-p1', 'r3-trap', 'Trap right. Tap the defender left unblocked on purpose.', { pos: 'DT', side: 'R' }, 'DT-R', ['run:trap'], 'The right tackle is left alone at the snap, and the pulling guard traps him from the side.'),
        tap('r3-u7-p2', 'r3-trap', 'Tap the lineman who pulls to trap him.', { role: 'LG' }, 'LG', ['run:trap'], 'The backside guard pulls and blocks the unblocked lineman from the side.'),
        fact('r3-u7-p3', 'r3-v-draw', 'On a draw, what does the line show first?', [['A pass set', 'pass'], ['A run block', 'run'], ['A pull', 'pull']], 0, ['run:draw'], 'The line shows pass and lets the rushers come upfield, then steers them past the hole.', 'pass', 'facts B 7, Draw'),
        fact('r3-u7-p4', 'r3-v-draw', 'On a draw, when does the quarterback hand off?', [['Late, after dropping as if to pass', 'late'], ['Right at the snap', 'snap'], ['He never does', 'never']], 0, ['run:draw'], 'He drops as if to pass and hands off late.', 'late', 'facts B 7, Draw'),
        tap('r3-u7-p5', 'r3-v-trap', 'Trap right. The linemen on each side of the trapped man release to the linebackers. Tap the one outside him.', { role: 'RT' }, 'RT', ['run:trap'], 'The linemen next to the trapped man release to the linebackers: the right guard inside him, the right tackle outside.'),
        fact('r3-u7-p6', 'r3-v-trap', 'On play-action, what does the quarterback fake?', [['A handoff', 'handoff'], ['A spike', 'spike'], ['A punt', 'punt']], 0, ['pass:pa'], 'He fakes a handoff before he throws.', 'handoff', SA + ', Play-action'),
        fact('r3-u7-p7', 'r3-v-draw', 'Play-action punishes which defenders?', [['Defenders who play the run hard', 'run'], ['Defenders who drop deep', 'deep'], ['Defenders who blitz from the edge', 'edge']], 0, ['pass:pa'], 'The linebackers step up for the run, and the ball goes behind them.', 'run', SA + ', Play-action'),
        fact('r3-u7-p8', 'r3-v-trap', 'Which family is trap?', [['Gap', 'gap'], ['Zone', 'zone']], 0, ['run:trap', 'run:family'], 'Power, counter and trap are gap schemes: the hole is set before the snap.', 'gap', 'facts B 7, Notes'),
      ],
    },
  ];

  // Game Day: a pool of 16; each exam draws 12 with at least one from every unit (CS.pickGameDay).
  const g = (u, p) => ({ ...p, unit: u });
  const gameDay = [
    g('r3-u1', choice('r3-gd-1', 'r3-g-1', 'X\'s route is chalked. What number is it?', 'routeNum', nums(1, 3, 5, 7), 1, ['tree:numbers'], 'Up 15 yards, then back out toward the sideline: the comeback, the 3.', { of: 'X', routes: ['X'] })),
    g('r3-u1', choice('r3-gd-2', 'r3-g-1', 'Z\'s route is chalked. What number is it?', 'routeNum', nums(6, 7, 8, 9), 2, ['tree:numbers'], 'In at 45 degrees toward the goalposts: the post, the 8.', { of: 'Z', routes: ['Z'] })),
    g('r3-u2', route('r3-gd-3', 'r3-g-2', 'Cover 2. Tap Z, then pick the route that beats it.', 'Z', ['corner', 'out', 'comeback', 'hitch'], 'corner', ['beat:c2'], 'Behind the squatting corner and outside the half safety.')),
    g('r3-u2', route('r3-gd-4', 'r3-g-1', 'Cover 3. Tap Z, then pick the route that beats it.', 'Z', ['hitch', 'dig', 'out', 'comeback'], 'hitch', ['beat:c3'], 'The corner bails, and the hitch sits in front of him.')),
    g('r3-u3', fact('r3-gd-5', 'r3-g-3', 'Under center, about how deep does a 3-step drop take the quarterback?', [['About 5 yards', 5], ['About 7 yards', 7], ['About 9 yards', 9]], 0, ['drop:steps'], 'About 5 yards: the quick game. Teams vary.', 5, SA + ', QB drops and timing')),
    g('r3-u3', fact('r3-gd-6', 'r3-g-3', 'X and Z run slants. What drop goes with them?', DROPS, 0, ['drop:timing'], 'The slant is a 3-step route.', 3, S3 + ' (slant: 3-step timing)', { routes: ['X', 'Z'] })),
    g('r3-u4', slide('r3-gd-7', 'r3-g-3', 'R', [...OL, 'RB'], 'Slide right. Connect each blocker to the gap he takes.',
      { LT: 'B-gap-L', LG: 'A-gap-L', C: 'A-gap-R', RG: 'B-gap-R', RT: 'C-gap-R', RB: 'C-gap-L' }, ['protect:slide'], 'Each lineman takes the next gap to his right; the back takes the end on the left.')),
    g('r3-u4', man('r3-gd-8', 'r3-v-34', ['OLB-L', 'DE-L', 'MIKE', 'NT', 'DE-R', 'OLB-R', 'WILL'], 'A 3-4, and the Mike blitzes. Man protection: connect each lineman to his man.',
      // By hand (1d 3-4; the Mike through A-gap-L): by gap, left to right, OLB-L C-L, DE-L B-L, MIKE
      // A-L, NT A-R, DE-R B-R. The strong outside linebacker and the Will drop.
      { LT: 'OLB-L', LG: 'DE-L', C: 'MIKE', RG: 'NT', RT: 'DE-R' }, ['protect:order', 'protect:man'], 'In order along the line, by the gap each man rushes: the center has the Mike in the A gap, the right guard the nose.')),
    g('r3-u4', fact('r3-gd-9', 'r3-v-hot', 'No back in the backfield, and six rush. How many are unblocked?', [['None', 0], ['One', 1], ['Two', 2]], 1, ['protect:count'], 'Five linemen block five; any sixth rusher is free.', 1, 'facts B 9, Blitz pickup by count')),
    g('r3-u5', run('r3-gd-10', 'r3-g-iz', ['RT', 'RG', 'C', 'LT'], ['DE-R', 'DT-R', 'MIKE', 'DE-L'], 'Inside zone right. Connect each lineman to his man.',
      { RT: 'DE-R', RG: 'DT-R', C: 'MIKE', LT: 'DE-L' }, ['run:iz'], 'Covered men take the man in their playside gap; the uncovered center climbs to the Mike.')),
    g('r3-u5', fact('r3-gd-11', 'r3-g-iz', 'On outside zone, where does the back aim?', [['The outside hip of the tight end', 'te'], ['The playside guard', 'guard'], ['The center', 'center']], 0, ['run:oz'], 'Outside zone aims at the outside hip of the tight end.', 'te', 'facts B 7, Outside zone')),
    g('r3-u6', run('r3-gd-12', 'r3-g-power', ['RT', 'C', 'FB', 'LG'], ['DT-R', 'DT-L', 'DE-R', 'MIKE'], 'Power right. Connect each blocker to his man.',
      { RT: 'DT-R', C: 'DT-L', FB: 'DE-R', LG: 'MIKE' }, ['run:power'], 'Down, back, kick out, and the pulling guard leads up on the linebacker.')),
    g('r3-u6', tap('r3-gd-13', 'r3-g-counter', 'Counter right. Tap the lineman who pulls and leads through the hole.', { role: 'LT' }, 'LT', ['run:counter'], 'The guard kicks out; the backside tackle leads through the hole to the linebacker.')),
    g('r3-u7', tap('r3-gd-14', 'r3-g-trap', 'Trap right. Tap the defender left unblocked on purpose.', { pos: 'DT', side: 'R' }, 'DT-R', ['run:trap'], 'He is left alone, and the pulling guard traps him.')),
    g('r3-u7', fact('r3-gd-15', 'r3-g-trap', 'On a draw, the back runs where?', [['The open lane the rushers ran past', 'lane'], ['Always the 2 hole', 'two'], ['Outside the tight end', 'outside']], 0, ['run:draw'], 'He reads the open lane between rushers who overran it.', 'lane', 'facts B 7, Draw')),
    g('r3-u7', fact('r3-gd-16', 'r3-g-power', 'A bootleg: the quarterback fakes one way and does what?', [['Rolls out the other way', 'roll'], ['Hands off', 'hand'], ['Kneels', 'kneel']], 0, ['pass:pa'], 'He rolls out the other way, usually behind a run-action blocking look.', 'roll', SA + ', Play-action')),
  ];

  for (const u of units) for (const pz of u.puzzles) pz.unit = u.id;
  CS.RANK_DATA = CS.RANK_DATA || [];
  CS.RANK_DATA[2] = {
    rank: 2, id: 'r3', title: 'Position Coach (Offense)', subtitle: 'Routes, protection and the run game', promotesTo: CS.RANKS[3],
    units, gameDay,
    // Route and zone chalk, step by step (ranks.mjs holds every step to this list).
    chalk: [
      'r3-u1 card 1', 'r3-u1 card 2', 'r3-u1 card 3', 'r3-u1 card 4', 'r3-u1 walk 1', 'r3-u1 walk 2',
      'r3-u1-p1', 'r3-u1-p2', 'r3-u1-p3', 'r3-u1-p4', 'r3-u1-p5', 'r3-u1-p6', 'r3-gd-1', 'r3-gd-2',
      'r3-u2 card 1', 'r3-u2 card 2', 'r3-u2 card 3', 'r3-u2 walk 1', 'r3-u2 walk 2',
      'r3-u2-p1', 'r3-u2-p2', 'r3-u2-p3', 'r3-u2-p4', 'r3-u2-p5', 'r3-u2-p6', 'r3-u2-p7', 'r3-gd-3', 'r3-gd-4',
      'r3-u3 card 3', 'r3-u3 walk 2', 'r3-u3-p1', 'r3-u3-p7', 'r3-gd-6',
      'r3-tree', 'r3-beat', 'r3-drop',
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
