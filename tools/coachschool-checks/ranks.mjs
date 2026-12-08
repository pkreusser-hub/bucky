/**
 * Every loaded rank (assets/coachschool/cs-rank-N.js), checked the same way, and the multi-rank map.
 * A6 still holds rank 1 to its own word-for-word rules; this module is what every rank, the next one
 * included, has to pass without anyone writing a new check for it.
 *
 *   node:    each file's script tag is on the page and fills CS.RANK_DATA[N-1]; index, title and
 *            promotesTo agree with CS.RANKS; ids are unique across every rank; no rank file overwrites a
 *            library play; a tag is taught on a card (this rank or an earlier one) before a puzzle tests
 *            it, and every tag a rank teaches it also tests; every puzzle validates, its stored answer
 *            passes its own checker and every distractor fails it; every play exists, validates and is
 *            between two real NFL teams; a watched play has 2-3 callouts; cards are 3-4 sentences in
 *            bubbles of 1-2, every focus token resolves; no emoji; route / zone chalk only where the rank
 *            lists it in `chalk` (ranks 1 and 2 list nothing); Game Day pool >= 12, every unit in it,
 *            pickGameDay draws 12. Review mixing (CS.reviewPicks) on a hand fixture with a pinned
 *            clock: due tags first, oldest first, two different first tags, deterministic per seed,
 *            nothing from the rank being played or later; and on the real ranks.
 *   browser: for every loaded rank, a student seeded at that rank: the map opens on it (earlier ranks
 *            folded, later and unloaded ranks locked, "Coming soon" where no file), a real tap on its
 *            first unit, its first puzzle answered by a real tap (+10), the set carries the review
 *            puzzles the hand fixture pins (due tags), a review answered right is +5 and leaves the
 *            unit's first-try score alone; Game Day passed promotes onto the next rank's map; every
 *            rank's card bubbles draw no chalk unless asked; the layout rules (field >= 90% of the
 *            column, square pixels, no page scroll) on every rank's puzzle screens at 390x844 and
 *            360x740; the two teams' kits tell apart on every rank's plays; no page errors; plates.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const J = JSON.stringify;
const SENT = (s) => (s.match(/[.!?](?=\s|$)/g) || []).length;
const EMOJI = /\p{Extended_Pictographic}/u;

export async function node(H) {
  const { CS, L, check, ROOT, FILES } = H;
  const RD = CS.RANK_DATA || [];
  const rankFiles = FILES.filter((f) => /^cs-rank-\d+\.js$/.test(f));
  const html = fs.readFileSync(path.join(ROOT, 'coachschool.html'), 'utf8');

  // Files, tags on the page, and the slots they fill.
  const nums = rankFiles.map((f) => Number(f.match(/\d+/)[0]));
  check(rankFiles.length >= 2 && nums.every((n, i) => n === i + 1), `rank files are cs-rank-1.js .. cs-rank-${rankFiles.length}.js with no gap (${rankFiles.join(', ')})`);
  const tagAt = rankFiles.map((f) => html.indexOf(`<script src="assets/coachschool/${f}"></script>`));
  check(tagAt.every((i) => i >= 0) && tagAt.every((i, k) => k === 0 || i > tagAt[k - 1]), `every rank file has its script tag on the page, in rank order ${J(tagAt)}`);
  check(RD.length === rankFiles.length && RD.every(Boolean), `CS.RANK_DATA holds one entry per rank file (${RD.length})`);

  const ids = new Map(), dupes = [];
  const seen = (id, where) => { if (ids.has(id)) dupes.push(`${id} (${ids.get(id)} and ${where})`); else ids.set(id, where); };
  const taught = new Set(), allTaught = [];
  RD.forEach((R, r) => {
    const tag = `rank ${r + 1} (${R.id})`;
    check(R.rank === r && R.title === CS.RANKS[r] && R.promotesTo === CS.RANKS[r + 1] && R.id === 'r' + (r + 1) && typeof R.subtitle === 'string' && R.subtitle.length > 0,
      `${tag}: index ${R.rank}, title "${R.title}" and promotesTo "${R.promotesTo}" agree with CS.RANKS, id r${r + 1}, a subtitle`);
    const U = R.units, ALL = [...U.flatMap((u) => u.puzzles), ...R.gameDay];
    check(U.length >= 5 && U.length <= 8, `${tag}: ${U.length} units`);
    seen(R.id, 'rank');
    for (const u of U) { seen(u.id, R.id); check(u.id.startsWith(R.id + '-'), `${tag}: unit ${u.id} carries its rank's prefix`); }
    for (const pz of ALL) seen(pz.id, R.id);

    // Plays: every one a screen of this rank draws.
    const used = new Set([...U.map((u) => u.play), ...U.flatMap((u) => u.cards.map((c) => c.play).filter(Boolean)), ...ALL.map((p) => p.play)]);
    const badPlays = [...used].filter((id) => !L.PLAYS[id] || CS.validatePlay(L.PLAYS[id]).length);
    check(badPlays.length === 0, `${tag}: all ${used.size} plays exist and validate ${badPlays.map((id) => id + ': ' + (L.PLAYS[id] ? CS.validatePlay(L.PLAYS[id]).join('; ') : 'missing')).join(' | ')}`);
    const own = Object.keys(L.PLAYS).filter((id) => id.startsWith(R.id + '-'));
    const teams = new Set([...used].flatMap((id) => { const p = L.PLAYS[id]; return [p && p.teams && p.teams.off, p && p.teams && p.teams.def]; }));
    check(!teams.has(undefined) && !teams.has(null) && [...teams].every((t) => L.TEAMS[t]), `${tag}: every play is between two real NFL teams from TEAMS (${teams.size} teams)`);
    const sameTeam = [...used].filter((id) => L.PLAYS[id].teams.off === L.PLAYS[id].teams.def);
    check(sameTeam.length === 0, `${tag}: no play has a team against itself ${sameTeam.join(',')}`);

    // Puzzles: validate, stored answer right, every distractor wrong.
    const pzBad = [], ansBad = [], disBad = [];
    for (const pz of ALL) {
      let e;
      try { e = CS.validatePuzzle(pz); } catch (err) { e = [String(err.message || err)]; }
      if (e.length) pzBad.push(e.join('; '));
      if (!CS.checkPuzzle(pz, pz.answer)) ansBad.push(pz.id);
      const ds = CS.distractorsOf(pz);
      if (!ds.length || ds.some((d) => CS.checkPuzzle(pz, d))) disBad.push(pz.id);
    }
    check(pzBad.length === 0, `${tag}: all ${ALL.length} puzzles validate ${pzBad.slice(0, 3).join(' | ')}`);
    check(ansBad.length === 0, `${tag}: every stored answer passes its own checker ${ansBad.join(',')}`);
    check(disBad.length === 0, `${tag}: every distractor fails its checker ${disBad.join(',')}`);
    check(ALL.every((p) => p.type === 'choice' || p.type === 'tap' || p.type === 'place' || p.type === 'assign' || p.type === 'route' || p.type === 'predict' || p.type === 'call'), `${tag}: every puzzle is a registered type`);

    // Taught before tested: a card's `teaches`, this rank or any earlier one.
    const mine = new Set(), early = [];
    for (const u of U) {
      for (const c of u.cards) for (const t of c.teaches || []) { taught.add(t); mine.add(t); }
      for (const pz of u.puzzles) for (const t of pz.tags || []) if (!taught.has(t)) early.push(`${pz.id}:${t}`);
    }
    for (const pz of R.gameDay) for (const t of pz.tags || []) if (!taught.has(t)) early.push(`${pz.id}:${t}`);
    check(early.length === 0, `${tag}: every tag is taught on a card (this rank or earlier) before a puzzle tests it ${early.join(',')}`);
    const tested = new Set(ALL.flatMap((p) => p.tags || []));
    const untested = [...mine].filter((t) => !tested.has(t));
    check(mine.size >= 10 && untested.length === 0, `${tag}: all ${mine.size} tags it teaches are tested ${untested.join(',')}`);
    check(ALL.every((p) => (p.tags || []).length >= 1), `${tag}: every puzzle carries at least one tag (a review needs one)`);
    allTaught.push(mine);

    // Lesson shape.
    const shape = [];
    for (const u of U) {
      const p = L.PLAYS[u.play];
      if (!(u.cards.length >= 3 && u.cards.length <= 5)) shape.push(`${u.id}: ${u.cards.length} cards`);
      u.cards.forEach((c) => {
        const n = (c.say || []).reduce((k, b) => k + SENT(b.text), 0);
        if (n < 3 || n > 4) shape.push(`${u.id} "${c.title}": ${n} sentences`);
        for (const b of c.say || []) if (SENT(b.text) < 1 || SENT(b.text) > 2) shape.push(`${u.id} "${c.title}": a bubble of ${SENT(b.text)} sentences`);
        if (c.gaps != null && c.gaps !== true && typeof c.gaps !== 'object') shape.push(`${u.id} "${c.title}": gaps is ${J(c.gaps)}`);
      });
      if (!(p && (p.callouts || []).length >= 2 && (p.callouts || []).length <= 3)) shape.push(`${u.id}: its play carries ${p && (p.callouts || []).length} callouts`);
      const walkBad = u.walk.filter((w) => !CS.checkPuzzle({ id: 'walk', type: 'tap', play: u.play, find: w.find, answer: w.answer }, w.answer) || CS.validatePuzzle({ id: 'walk', type: 'tap', play: u.play, prompt: w.prompt, find: w.find, answer: w.answer, tags: [] }).length);
      if (u.walk.length < 2 || walkBad.length) shape.push(`${u.id}: walkthrough ${u.walk.length} steps, ${walkBad.length} bad`);
      if (!(u.puzzles.length >= 6 && u.puzzles.length <= 8)) shape.push(`${u.id}: ${u.puzzles.length} puzzles`);
      if (!(u.puzzles[0].play === u.play && u.puzzles[1].play === u.play)) shape.push(`${u.id}: puzzles 1-2 are not on the unit's play`);
      if (u.puzzles.slice(2).some((q) => q.play === u.play)) shape.push(`${u.id}: a puzzle past the second repeats the taught play`);
      if (u.puzzles.some((q) => q.unit !== u.id)) shape.push(`${u.id}: a puzzle does not name its unit`);
    }
    check(shape.length === 0, `${tag}: 3-5 cards of 3-4 sentences in bubbles of 1-2, a watched play with 2-3 callouts, a walkthrough of one right player per step, 6-8 puzzles with the first two on the unit's play ${shape.slice(0, 5).join(' | ')}`);

    // Every focus token resolves on its own play (cards, callouts, walkthrough looks).
    const unresolved = [];
    const tryTok = (play, tok, t, where) => {
      const f = CS.focusOf(play, tok, t);
      if (!f) unresolved.push(`${where}:${tok}`);
      else if (f.ids && f.ids.some((id) => !CS.compile(play).byId[id])) unresolved.push(`${where}:${tok}(ids)`);
      else if (f.marks && f.marks.some((m) => !(m.at.y > CS.VIEW.Y0 && m.at.y < CS.VIEW.Y1 && m.at.x >= 0 && m.at.x <= CS.FIELD_W))) unresolved.push(`${where}:${tok}(off-window)`);
    };
    let nB = 0;
    for (const u of U) {
      for (const c of u.cards) {
        const play = L.PLAYS[c.play || u.play];
        for (const b of c.say || []) { nB++; if (!(b.focus && b.focus.length)) unresolved.push(`${u.id} "${c.title}": a bubble points at nothing`); for (const tok of b.focus || []) tryTok(play, tok, -1.2, `${u.id} "${c.title}"`); }
      }
      const lp = L.PLAYS[u.play];
      for (const k of lp.callouts || []) for (const tok of [].concat(k.focus)) tryTok(lp, tok, k.t, `${lp.id}@${k.t}`);
      for (const w of u.walk) { if (!(w.look && w.look.length)) unresolved.push(`${u.id} walk: no look`); for (const tok of w.look || []) tryTok(lp, tok, -1.2, `${u.id} walk`); }
    }
    check(nB >= 40 && unresolved.length === 0, `${tag}: all ${nB} bubbles, every callout and walkthrough look point at something that resolves ${unresolved.slice(0, 5).join(', ')}`);

    // No emoji in anything the rank shows.
    const text = J(R) + J(own.map((id) => L.PLAYS[id].callouts || []));
    check(!EMOJI.test(text), `${tag}: no emoji anywhere in its content or its plays' callouts`);

    // Chalk only where the rank lists it (R.chalk: the steps allowed; ranks 1 and 2 list none).
    const allow = new Set(R.chalk || []), flagged = [];
    const flag = (where, o) => { if (o && (o.routes || o.zones) && !allow.has(where)) flagged.push(where); };
    for (const u of U) {
      u.cards.forEach((c, i) => { flag(`${u.id} card ${i + 1}`, c); (c.say || []).forEach((b, j) => flag(`${u.id} card ${i + 1}.${j + 1}`, b)); });
      u.walk.forEach((w, i) => flag(`${u.id} walk ${i + 1}`, w));
    }
    ALL.forEach((q) => flag(q.id, q));
    own.forEach((id) => { flag(id, L.PLAYS[id]); (L.PLAYS[id].callouts || []).forEach((k, i) => flag(`${id} note ${i + 1}`, k)); });
    check(flagged.length === 0, `${tag}: no step asks for route or zone chalk it does not list ${flagged.slice(0, 6).join(', ')}`);

    // Game Day.
    check(R.gameDay.length >= 12 && U.every((u) => R.gameDay.some((q) => q.unit === u.id)) && R.gameDay.every((q) => U.some((u) => u.id === q.unit)), `${tag}: Game Day pool of ${R.gameDay.length} covers all ${U.length} units and names only its own`);
    const gd = CS.pickGameDay(R.gameDay, 'ranks-check'), gd2 = CS.pickGameDay(R.gameDay, 'ranks-check');
    check(gd.length === CS.GAMEDAY.n && new Set(gd.map((q) => q.id)).size === gd.length && U.every((u) => gd.some((q) => q.unit === u.id)) && J(gd.map((q) => q.id)) === J(gd2.map((q) => q.id)),
      `${tag}: pickGameDay draws ${gd.length} different questions covering every unit, the same for the same seed`);
  });
  check(dupes.length === 0, `rank, unit and puzzle ids are unique across all ${RD.length} ranks (${ids.size}) ${dupes.slice(0, 4).join(', ')}`);

  // No rank file overwrites a library play: load the page's files without the rank files and compare.
  {
    const c0 = vm.createContext({});
    for (const f of FILES.filter((x) => !/^cs-rank-/.test(x))) vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/coachschool', f), 'utf8'), c0, { filename: f });
    const lib0 = c0.CS.lib;
    const clobbered = Object.keys(lib0.PLAYS).filter((id) => J(lib0.PLAYS[id]) !== J(L.PLAYS[id]));
    const stray = Object.keys(L.PLAYS).filter((id) => !lib0.PLAYS[id] && !RD.some((R) => id.startsWith(R.id + '-')));
    check(Object.keys(lib0.PLAYS).length >= 10 && clobbered.length === 0, `no rank file changes a library play (${Object.keys(lib0.PLAYS).length} compared against the library loaded alone) ${clobbered.join(', ')}`);
    check(stray.length === 0, `every play a rank file adds carries its rank's prefix ${stray.join(', ')}`);
  }

  /* ── review mixing (CS.reviewPicks), the rule in docs/coachschool.md ── */
  check(CS.REVIEW_N === 2 && typeof CS.reviewPicks === 'function' && typeof CS.reviewSeed === 'function', 'CS.REVIEW_N is 2; CS.reviewPicks and CS.reviewSeed exist');
  if (typeof CS.reviewPicks === 'function' && typeof CS.reviewSeed === 'function') {
    // Hand fixture, clock pinned at NOW. Rank 0 has five puzzles; the student has boxes for x, y, z
    // and none for w. x is due (since 100), y is due (since 50, older), z is not due.
    //   candidates: a [x], b [x,y], c [z], e [y] (d [w] has a tag he never met)
    //   due first, the oldest due first: b (y at 50), e (y at 50), a (x at 100), then c (not due).
    //   b and e both fall at 50, so the seed orders them; whichever comes first is picked, and the
    //   other is picked too only if its first tag differs: b's first tag is x, e's is y, so the pick
    //   is {b, e} in the seed's order, never a or c.
    const NOW = 1000;
    const pz = (id, tags) => ({ id, type: 'choice', tags });
    const F = [{ rank: 0, id: 'f1', units: [{ id: 'f1-u1', puzzles: [pz('a', ['x']), pz('b', ['x', 'y']), pz('c', ['z']), pz('d', ['w']), pz('e', ['y'])] }] },
      { rank: 1, id: 'f2', units: [{ id: 'f2-u1', puzzles: [pz('n1', ['x'])] }] }];
    const st = { srs: { x: { box: 1, due: 100 }, y: { box: 2, due: 50 }, z: { box: 3, due: 1e12 } }, xp: 0 };
    const seeds = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8'];
    const got = seeds.map((s) => CS.reviewPicks(F, 1, st, s, NOW).map((q) => q.id));
    check(got.every((g) => g.length === 2 && g.slice().sort().join() === 'b,e'), `fixture: the two due-tag puzzles with the oldest due are picked, whatever the seed (${J(got.slice(0, 4))})`);
    check(new Set(got.map((g) => g.join())).size === 2, `fixture: the seed decides the order of two puzzles due at the same moment (${[...new Set(got.map((g) => g.join()))].join(' / ')})`);
    // Make e not due: now a (x at 100) is the next due after b; b's and a's first tags are both x, so a
    // is skipped for two different concepts and the not-due c fills the second place.
    const st2 = { srs: { ...st.srs, y: { box: 2, due: 1e12 } }, xp: 0 };
    const g2 = CS.reviewPicks(F, 1, st2, 's1', NOW).map((q) => q.id);
    // Now only x is due: a [x] and b [x,y] both have their first due at 100, ordered by the seed; the
    // first of them is picked, the second shares first tag x and is skipped; c or e (not due) fills,
    // whichever the seed puts first. So exactly one of a/b and exactly one of c/e.
    check(g2.length === 2 && ['a', 'b'].includes(g2[0]) && ['c', 'e'].includes(g2[1]), `fixture: one puzzle per first tag before a repeat; the second place goes to a different concept (${g2.join(',')})`);
    // A tie on first tags only: rank 0 with two puzzles both first-tagged x. No other concept: both come back.
    const F3 = [{ rank: 0, id: 'f1', units: [{ id: 'u', puzzles: [pz('p', ['x']), pz('q', ['x'])] }] }, { rank: 1, id: 'f2', units: [] }];
    check(CS.reviewPicks(F3, 1, st, 's1', NOW).map((q) => q.id).sort().join() === 'p,q', 'fixture: with only one concept on offer, the skipped puzzle fills the set');
    check(CS.reviewPicks(F, 0, st, 's1', NOW).length === 0 && CS.reviewPicks(F, 1, { srs: {} }, 's1', NOW).length === 0, 'fixture: nothing to review in rank 0, nor with no boxes yet');
    const out = CS.reviewPicks(F, 1, st, 's1', NOW);
    check(out.every((q) => q.review === true) && !F[0].units[0].puzzles.some((q) => 'review' in q) && out.every((q) => q.id !== 'n1'), 'fixture: each pick is a copy marked review, the original untouched, nothing from the rank being played');
    check(J(CS.reviewPicks(F, 1, st, 's1', NOW)) === J(CS.reviewPicks(F, 1, st, 's1', NOW)), 'fixture: the same seed and clock give the same set');
    check(CS.reviewSeed('Testy', 'r2-u1', { xp: 120 }) === 'Testy:r2-u1:120' && CS.reviewSeed('', 'r2-u1', { xp: 0 }) === 'guest:r2-u1:0', 'the seed is user:unit:xp (guest when no one is signed in; xp 0 kept)');
  }
  // The real ranks: a student at rank r who has met every earlier tag gets two earlier-rank puzzles.
  for (let r = 1; r < RD.length; r++) {
    const srs = {};
    for (let k = 0; k < r; k++) for (const t of allTaught[k]) srs[t] = { box: 3, due: 1e13 };
    const st = { srs, xp: 500 };
    const earlier = new Set(RD.slice(0, r).flatMap((R) => R.units.flatMap((u) => u.puzzles.map((p) => p.id))));
    const sets = RD[r].units.map((u) => CS.reviewPicks(RD, r, st, CS.reviewSeed('Testy', u.id, st), 1e12));
    check(sets.every((s) => s.length === 2 && s.every((q) => earlier.has(q.id) && q.review) && s[0].tags[0] !== s[1].tags[0]),
      `rank ${r + 1}: every unit's set gets 2 review puzzles from earlier ranks, two different concepts ${J(sets.map((s) => s.map((q) => q.id)))}`);
    check(new Set(sets.map((s) => s.map((q) => q.id).join())).size >= Math.min(3, sets.length), `rank ${r + 1}: the units do not all get the same review pair (the seed carries the unit)`);
  }
  // Rank 3's choice kinds read the route off the play's own assignment (fact sheet 3, the CS tree):
  // hand values from the tree, curl 4, post 8; a named route with no number (seam) has no answer.
  // The variants are fresh objects, so CS.compile's identity cache cannot hand back the old play.
  const QC = CS.puzzleTypes.choice.Q, base = L.PLAYS['r3-tree'];
  const ask = (play, q, of = 'X') => { try { return QC[q](CS.compile(play, L), { id: 'fx', of }, L); } catch (e) { return 'threw: ' + e.message; } };
  const withX = (route) => ({ ...base, assign: { ...(base || {}).assign, X: { ...((base || {}).assign || {}).X, route } } });
  check(!!base && ask(base, 'route') === 'curl' && ask(base, 'routeNum') === 4, `choice route/routeNum: r3-tree's X curl reads curl, number 4 (${base && ask(base, 'route')}, ${base && ask(base, 'routeNum')})`);
  check(!!base && ask(withX('post'), 'route') === 'post' && ask(withX('post'), 'routeNum') === 8, `choice route/routeNum: X on a post reads post, number 8 (${base && ask(withX('post'), 'routeNum')})`);
  check(!!base && ask(withX('seam'), 'routeNum') === null, `choice routeNum: a seam has no tree number, so the question has no answer (${base && ask(withX('seam'), 'routeNum')})`);
  check(!!base && /not on the field/.test(String(ask(base, 'routeNum', 'NOPE'))), 'choice routeNum: a player not on the field is an error, not a silent null');
}

/* ═════════════ browser ═════════════ */
export async function browser(H) {
  const { check, open, plate, settle } = H;
  const KEY = 'cs_state_v1_Testy', USER = { choreUser: 'Testy', cs_muted: '1' };
  const PHONE = { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
  const mode = (pg) => pg.evaluate(() => window.__CS__.ui.mode);
  const tapAt = async (pg, p) => { await pg.touchscreen.tap(p.x, p.y); await settle(pg, 80); };
  const tapPlayer = async (pg, id) => {
    const p = await pg.evaluate((id) => { const q = window.__CS__.spriteRect(id); return { x: (q.left + q.right) / 2, y: (q.top + q.bottom) / 2 }; }, id);
    await tapAt(pg, p);
  };
  const tapSel = async (pg, sel) => {
    const p = await pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    if (!p) return false;
    await tapAt(pg, p); return true;
  };
  // A real answer by touch: a choice's option button, a tap puzzle's player. (The other types have
  // their own real-drag checks in their modules.)
  const answerByTouch = async (pg, right) => {
    const q = await pg.evaluate((right) => {
      const CS = window.CS, m = window.__CS__.ui.mode, pz = CS.lib && m && m.pz ? [...CS.RANK_DATA.flatMap((R) => R.units.flatMap((u) => u.puzzles)), ...CS.RANK_DATA.flatMap((R) => R.gameDay)].find((p) => p.id === m.pz) : null;
      if (!pz) return null;
      const T = CS.puzzleTypes[pz.type], ans = right ? T.truth(pz, CS.lib) : T.distractors(pz, CS.lib)[0];
      return { type: pz.type, ans };
    }, right);
    if (!q) return 'no puzzle';
    if (q.type === 'choice') return (await tapSel(pg, `#stOpts button[data-i="${q.ans}"]`)) ? q.type : 'no option button';
    if (q.type === 'tap') { await tapPlayer(pg, q.ans); return q.type; }
    await pg.evaluate((r) => window.__CS__.ui.answer(r), right); await settle(pg, 60);
    return q.type + ' (hook)';
  };

  // The page's own rank data, so the browser part needs no copy of it.
  const { page: p0, errors: e0 } = await open(PHONE, { hash: '#map', storage: USER });
  const RD = await p0.evaluate(() => {
    const CS = window.CS;
    return { ranks: CS.RANKS, data: CS.RANK_DATA.map((R) => ({ rank: R.rank, id: R.id, title: R.title, subtitle: R.subtitle, units: R.units.map((u) => ({ id: u.id, puzzles: u.puzzles.map((p) => ({ id: p.id, tags: p.tags, type: p.type })), teaches: u.cards.flatMap((c) => c.teaches || []) })), gameDay: R.gameDay.length })) };
  });
  await p0.close();
  check(e0.length === 0, `the map opens with no page errors ${J(e0.slice(0, 2))}`);
  const T0 = Date.now();

  for (let r = 0; r < RD.data.length; r++) {
    const R = RD.data[r];
    const tag = `rank ${r + 1} (${R.id})`;
    // Seed: at rank r, every earlier rank's units done, a box for every tag taught before this rank.
    // Two of those tags are due (a day and two days ago), every other box months off: the set's review
    // pair is then the hand-picked pair below, whatever the seed. Picked from the data: tags carried by
    // exactly one earlier puzzle, on puzzles with different first tags.
    const units = {}, srs = {};
    for (const E of RD.data.slice(0, r)) {
      for (const u of E.units) { units[u.id] = { done: true, best: u.puzzles.length }; for (const t of u.teaches) srs[t] = { box: 3, due: T0 + 90 * 864e5 }; }
    }
    let want = [];
    if (r > 0) {
      const earlier = RD.data.slice(0, r).flatMap((E) => E.units.flatMap((u) => u.puzzles));
      const count = {};
      for (const p of earlier) for (const t of p.tags) count[t] = (count[t] || 0) + 1;
      const solo = earlier.filter((p) => p.tags.every((t) => srs[t]) && p.tags.some((t) => count[t] === 1));
      const a = solo[0], b = solo.find((p) => p.tags[0] !== a.tags[0] && p !== a);
      const ta = a.tags.find((t) => count[t] === 1), tb = b.tags.find((t) => count[t] === 1);
      srs[ta] = { box: 1, due: T0 - 2 * 864e5 }; srs[tb] = { box: 1, due: T0 - 864e5 };
      want = [a.id, b.id];   // oldest due first
    }
    const state = { v: 1, xp: 1000 * r + 40, rank: r, units, srs, seenPlays: [], streak: { n: 0, last: null, freezes: 1 }, promos: r ? [r] : [] };
    const seed = { ...USER, [KEY]: J(state) };

    // The map.
    const { page: pg, errors } = await open(PHONE, { hash: '#map', storage: seed });
    await settle(pg, 150);
    const map = await pg.evaluate(() => {
      const cards = [...document.querySelectorAll('#ranks .rank')];
      return cards.map((c) => ({ r: Number(c.dataset.rank), cls: c.className, sub: c.querySelector('.rsub').textContent, lock: !!c.querySelector('.rhead svg'),
        units: [...c.querySelectorAll('button.unit[data-unit]')].map((b) => ({ id: b.dataset.unit, dis: b.disabled, vis: b.offsetParent !== null })),
        expand: !!c.querySelector('.expand'), gd: c.querySelector('button.gd') ? { id: c.querySelector('button.gd').id, dis: c.querySelector('button.gd').disabled } : null,
        top: c.getBoundingClientRect().top, film: !!c.querySelector('#btnFilm') }));
    });
    const now = map.find((c) => c.r === r), probs = [];
    if (!now || !/\bnow\b/.test(now.cls)) probs.push('no now card');
    else {
      if (J(now.units.map((u) => u.id)) !== J(R.units.map((u) => u.id))) probs.push('now card lists other units');
      if (!(now.units[0] && !now.units[0].dis && now.units[0].vis && now.units.slice(1).every((u) => u.dis))) probs.push('unit 1 open, the rest locked: no');
      if (!(now.gd && now.gd.id === 'btnGameDay' && now.gd.dis)) probs.push('Game Day not locked');
      if (r > 0 && !(now.top >= -1 && now.top < 120)) probs.push(`the now card is not in view (top ${now.top})`);
      if (!now.film) probs.push('no film room under the now card');
    }
    for (const c of map) {
      if (c.r < r && !(/\bdone\b/.test(c.cls) && c.sub === 'Promoted' && c.expand && c.units.length && c.units.every((u) => !u.vis))) probs.push(`rank ${c.r + 1} is not folded as done`);
      if (c.r > r && !(/\blocked\b/.test(c.cls) && c.lock && c.units.length === 0 && !c.gd)) probs.push(`rank ${c.r + 1} is not locked`);
      if (c.r >= RD.data.length && c.sub !== 'Coming soon') probs.push(`rank ${c.r + 1} (no file) does not say Coming soon`);
    }
    check(map.length === RD.ranks.length && probs.length === 0, `${tag}: the map opens on it (units in order, unit 1 open, Game Day locked, earlier ranks folded as Promoted, later ranks locked, "Coming soon" where no file) ${probs.join('; ')}`);
    if (r > 0) {
      // The fold opens and closes on a real tap, and its units are really shown / really gone.
      await tapSel(pg, `.rank[data-rank="${r - 1}"] .expand`);
      const open1 = await pg.evaluate((k) => { const c = document.querySelector(`.rank[data-rank="${k}"]`); return { vis: [...c.querySelectorAll('button.unit[data-unit]')].every((b) => b.offsetParent !== null), ex: c.querySelector('.expand').getAttribute('aria-expanded') }; }, r - 1);
      await tapSel(pg, `.rank[data-rank="${r - 1}"] .expand`);
      const shut = await pg.evaluate((k) => [...document.querySelectorAll(`.rank[data-rank="${k}"] button.unit[data-unit]`)].every((b) => b.offsetParent === null), r - 1);
      check(open1.vis && open1.ex === 'true' && shut, `${tag}: "Show units" on rank ${r} opens its units (all laid out) and a second tap folds them away again`);
      // A unit of a later rank is the map; a Game Day of a rank he passed is a retake.
      const later = RD.data[r + 1];
      if (later) { await pg.evaluate((u) => { location.hash = '#unit/' + u; }, later.units[0].id); await settle(pg, 120); const m = await mode(pg); check(m.kind === 'map', `${tag}: a unit of rank ${r + 2} he has not reached is the map (${m.kind})`); }
    }
    if (r === 1) await plate(pg, 'ranks-r2-map.png');
    // An unloaded rank's Game Day is the map.
    await pg.evaluate((k) => { location.hash = '#gameday/' + k; }, RD.data.length); await settle(pg, 120);
    check((await mode(pg)).kind === 'map', `${tag}: #gameday/${RD.data.length} (no file) is the map`);
    await pg.evaluate(() => { location.hash = '#map'; }); await settle(pg, 120);

    // A real tap on unit 1 opens it; straight to its puzzles.
    await tapSel(pg, `.rank[data-rank="${r}"] button.unit[data-unit="${R.units[0].id}"]`);
    const h1 = await pg.evaluate(() => location.hash), m1 = await mode(pg);
    check(h1 === '#unit/' + R.units[0].id && m1.kind === 'card' && m1.rank === r, `${tag}: a real tap on unit 1 opens its first chalk-talk card (${h1}, ${m1.kind}, rank ${m1.rank})`);
    await pg.evaluate((u) => { location.hash = '#unit/' + u + '/puzzles'; }, R.units[0].id); await settle(pg, 200);
    const m2 = await mode(pg);
    const setWant = R.units[0].puzzles.map((p) => p.id).concat(want);
    check(m2.pz === R.units[0].puzzles[0].id && J(m2.set) === J(setWant), `${tag}: the set is unit 1's ${R.units[0].puzzles.length} puzzles${r ? ' then the 2 review puzzles whose tags are due, oldest due first' : ', no review in rank 1'} ${J(m2.set && m2.set.slice(-3))} want ${J(setWant.slice(-3))}`);
    // Layout of the puzzle screen.
    const lay = await pg.evaluate(() => {
      const cv = document.getElementById('cs-stage').getBoundingClientRect(), col = document.getElementById('stBox').getBoundingClientRect(), W = window.__CS__.field.world;
      return { cw: cv.width, colW: col.width, cl: cv.left, colL: col.left, cr: cv.right, colR: col.right, ppx: cv.width / W.W, ppy: cv.height / W.VH, sy: document.scrollingElement.scrollHeight - innerHeight, sx: document.scrollingElement.scrollWidth - innerWidth };
    });
    check(lay.cw >= 0.9 * lay.colW - 0.5 && lay.cl >= lay.colL - 0.5 && lay.cr <= lay.colR + 0.5 && Math.abs(lay.ppx - lay.ppy) < 0.01 && lay.sy <= 0 && lay.sx <= 0, `${tag}: unit 1's first puzzle screen keeps the layout rules (field ${(lay.cw / lay.colW * 100).toFixed(1)}% of the column, square pixels, no page scroll) ${J(lay)}`);
    const xp0 = (await pg.evaluate(() => window.__CS__.ui.state.xp));
    const how = await answerByTouch(pg, true);
    const m3 = await mode(pg), xp1 = await pg.evaluate(() => window.__CS__.ui.state.xp);
    check(m3.done && m3.ok === true && xp1 - xp0 === 10, `${tag}: its first puzzle (${how}) answered right by a real tap: done, right, +10 XP (got ${xp1 - xp0})`);
    if (r > 0) {
      // The rest of the unit right first time, then the reviews.
      let xr = r === 1 ? null : 1, rv = [], label = '';
      for (let i = 1; i < setWant.length; i++) {
        await pg.evaluate(() => window.__CS__.ui.next()); await settle(pg, 60);
        const mm = await mode(pg);
        if (mm.review) {
          label = await pg.evaluate(() => document.getElementById('stStep') ? document.getElementById('stStep').textContent : '');
          const xa = await pg.evaluate(() => window.__CS__.ui.state.xp);
          const hw = await answerByTouch(pg, true);
          const xb = await pg.evaluate(() => window.__CS__.ui.state.xp);
          rv.push({ id: mm.pz, d: xb - xa, hw, label });
          if (xr == null) { xr = 1; await plate(pg, 'ranks-r2-review.png'); }
        } else await pg.evaluate(() => window.__CS__.ui.answer(true));
        await settle(pg, 40);
      }
      check(rv.length === 2 && rv.every((x) => x.d === 5 && /: review \d+\/\d+$/.test(x.label)) && J(rv.map((x) => x.id)) === J(want), `${tag}: the two review puzzles come last, labelled review, each answered right by touch for +5 XP (${J(rv)})`);
      await pg.evaluate(() => window.__CS__.ui.next()); await settle(pg, 120);
      const st = await pg.evaluate(() => window.__CS__.ui.state);
      check(st.units[R.units[0].id] && st.units[R.units[0].id].best === R.units[0].puzzles.length, `${tag}: the unit's first-try score counts its own ${R.units[0].puzzles.length} puzzles, not the reviews (best ${st.units[R.units[0].id] && st.units[R.units[0].id].best})`);
      // The review answers are logged review: true: their tags' boxes moved (box 1 -> 2).
      check(want.every((id) => { const p = RD.data.slice(0, r).flatMap((E) => E.units.flatMap((u) => u.puzzles)).find((q) => q.id === id); return p.tags.every((t) => st.srs[t] && st.srs[t].box >= 2); }), `${tag}: a right review moves its tags up a Leitner box`);
    }
    check(errors.length === 0, `${tag}: no page errors on its map, unit and puzzles ${J(errors.slice(0, 3))}`);
    await pg.close();

    // Game Day passed promotes, and the promoted student lands on the next rank's map.
    if (r < RD.ranks.length - 1) {
      const all = { ...units }; for (const u of R.units) all[u.id] = { done: true, best: u.puzzles.length };
      const sd = { ...USER, [KEY]: J({ ...state, units: all }) };
      const { page: pq, errors: eq } = await open(PHONE, { hash: '#map', storage: sd });
      await settle(pq, 120);
      await tapSel(pq, '#btnGameDay');
      const g0 = await mode(pq);
      check(g0.kind === 'gameday' && g0.rank === r, `${tag}: a real tap on Game Day opens this rank's exam (${g0.kind}, rank ${g0.rank})`);
      for (let i = 0; i < 12; i++) { await pq.evaluate(() => window.__CS__.ui.answer(true)); await settle(pq, 20); await pq.evaluate(() => window.__CS__.ui.next()); await settle(pq, 20); }
      await settle(pq, 200);
      const pr = await pq.evaluate(() => ({ vis: document.getElementById('promo').offsetParent !== null || getComputedStyle(document.getElementById('promo')).display !== 'none', newt: document.getElementById('promoNew').textContent, body: document.getElementById('promoBody').textContent, rank: window.__CS__.ui.state.rank }));
      const next = RD.data[r + 1];
      check(pr.vis && pr.rank === r + 1 && pr.newt === RD.ranks[r + 1] && (next ? pr.body.includes(next.subtitle.toLowerCase() + ' are next') : /coming soon/.test(pr.body)),
        `${tag}: 12 of 12 promotes to ${RD.ranks[r + 1]}; the contract names it and what comes next ("${pr.body}")`);
      if (r === 1) await plate(pq, 'ranks-r2-promo.png');
      await tapSel(pq, '#promoOk');
      await settle(pq, 200);
      const lm = await pq.evaluate(() => { const c = document.querySelector('#ranks .rank.now'); return { hash: location.hash, now: c ? Number(c.dataset.rank) : null, top: c ? c.getBoundingClientRect().top : null, promo: document.getElementById('promo').offsetParent === null }; });
      check(lm.hash === '#map' && lm.promo && (next ? lm.now === r + 1 && lm.top >= -1 && lm.top < 120 : lm.now === null), `${tag}: signing lands on the map${next ? `, opened on rank ${r + 2}` : `; rank ${r + 2} has no file yet, so no card is "now"`} ${J(lm)}`);
      check(eq.length === 0, `${tag}: no page errors through Game Day and the promotion ${J(eq.slice(0, 3))}`);
      await pq.close();
    }
  }

  // Every rank's chalk-talk bubbles draw no route or zone chalk unless asked; every rank's puzzle
  // screens keep the layout rules at both phone sizes; the two kits tell apart on every rank's plays.
  {
    const top = RD.data.length - 1;
    const st = { v: 1, xp: 5000, rank: top, units: {}, srs: {}, seenPlays: [], streak: { n: 0, last: null, freezes: 1 }, promos: [] };
    for (const E of RD.data) for (const u of E.units) st.units[u.id] = { done: true, best: 6 };
    const sd = { ...USER, [KEY]: J(st) };
    const { page: pc, errors: ec } = await open(PHONE, { hash: '#map', storage: sd, reduced: true });
    const ch = await pc.evaluate(async () => {
      const CS = window.CS, C = window.__CS__, out = { n: 0, bad: [], gapBad: [], gapN: 0, back: [] };
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const R of CS.RANK_DATA) for (const u of R.units) {
        location.hash = '#unit/' + u.id; await wait(80);
        for (let i = 0; i < 40; i++) {
          const m = C.ui.mode;
          if (!m || m.kind !== 'card') break;
          const c = u.cards[C.ui.mode.step];
          out.n++;
          const ch = C.field.chalk, b = c && c.say[m.bubble];
          const asked = c && (c.routes || c.zones || (b && (b.routes || b.zones)));
          if (!asked && (!ch || ch.routes.length || ch.zones.length)) out.bad.push(`${u.id} card ${m.step + 1}.${m.bubble + 1}: ${JSON.stringify(ch)}`);
          const gl = C.field.overlays.gaps.length;
          if (c && c.gaps ? gl === 0 : gl > 0) out.gapBad.push(`${u.id} card ${m.step + 1}.${m.bubble + 1}: ${gl} gap letters, gaps ${!!(c && c.gaps)}`);
          if (c && c.gaps) out.gapN++;
          C.ui.next(); await wait(30);
        }
        location.hash = '#map'; await wait(40);
        // Back onto a gaps card from a puzzle still on the stage: the letters must survive the puzzle's teardown.
        const gi = u.cards.findIndex((c) => c.gaps);
        if (gi >= 0) {
          location.hash = '#unit/' + u.id + '/puzzles'; await wait(120);
          location.hash = '#unit/' + u.id; await wait(120);
          for (let k = 0; k < 40 && C.ui.mode.kind === 'card' && C.ui.mode.step < gi; k++) { C.ui.next(); await wait(20); }
          out.back.push({ u: u.id, step: C.ui.mode.step, letters: C.field.overlays.gaps.length, handle: C.ui.handle });
          location.hash = '#map'; await wait(40);
        }
      }
      return out;
    });
    check(ch.gapN >= 2 && ch.gapBad.length === 0, `the gap letters are drawn on every bubble of a card that asks for them (${ch.gapN}) and on no other card ${ch.gapBad.slice(0, 3).join(' | ')}`);
    check(ch.back.length >= 1 && ch.back.every((x) => x.letters >= 8 && x.handle === null), `back from a unit's puzzles onto its gaps card, the puzzle is gone and the card's letters are up ${J(ch.back)}`);
    check(ch.n >= 150 && ch.bad.length === 0, `on all ${ch.n} chalk-talk bubbles of all ${RD.data.length} ranks no route or zone chalk is drawn unless the card asks ${ch.bad.slice(0, 3).join(' | ')}`);
    check(ec.length === 0, `no page errors walking every rank's cards ${J(ec.slice(0, 3))}`);
    // Kits: every rank's own plays in the film room (rank 1's are B15's; the same bar, 22).
    const kit = await pc.evaluate(async () => {
      const CS = window.CS, out = [];
      const ids = Object.keys(CS.lib.PLAYS).filter((k) => CS.RANK_DATA.some((R) => R.rank > 0 && k.startsWith(R.id + '-')));
      for (const id of ids) {
        location.hash = '#film/' + id;
        await new Promise((r) => setTimeout(r, 60));
        const C = window.__CS__, c = document.getElementById('cs-stage'), g = c.getContext('2d'), cr = c.getBoundingClientRect(), sx = c.width / cr.width, sy = c.height / cr.height;
        const avg = { off: [0, 0, 0, 0], def: [0, 0, 0, 0] };
        for (const p of CS.compile(CS.lib.PLAYS[id]).all) {
          const q = C.spriteRect(p.id);
          if (!q) continue;
          const d = g.getImageData(Math.round((q.left - cr.left) * sx), Math.round((q.top - cr.top) * sy), Math.max(1, Math.round((q.right - q.left) * sx)), Math.max(1, Math.round((q.bottom - q.top) * sy))).data;
          for (let i = 0; i < d.length; i += 4) { if (d[i + 1] > d[i] + 30 && d[i + 1] > d[i + 2] + 30) continue; const a = avg[p.team]; a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; a[3]++; }
        }
        const m = (a) => a.slice(0, 3).map((v) => v / a[3]), o = m(avg.off), e = m(avg.def);
        out.push({ id, dist: Math.hypot(o[0] - e[0], o[1] - e[1], o[2] - e[2]) });
      }
      return out;
    });
    if (RD.data.length > 1) {
      const worst = kit.reduce((a, b) => (b.dist < a.dist ? b : a), { id: '-', dist: Infinity });
      check(kit.length >= 15 && worst.dist >= 22, `on all ${kit.length} plays of ranks 2+ the two teams' sprites differ (worst ${worst.id}: ${worst.dist.toFixed(0)}, need 22) ${kit.filter((k) => k.dist < 22).map((k) => k.id + ":" + k.dist.toFixed(0)).join(", ")}`);
    }
    await pc.close();

    for (const [w, h] of [[390, 844], [360, 740]]) {
      const { page: pl, errors: el } = await open({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, { hash: '#map', storage: sd });
      const r = await pl.evaluate(async () => {
        const CS = window.CS, C = window.__CS__, out = [];
        const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 60))));
        const list = [];
        for (const R of CS.RANK_DATA) if (R.rank > 0) { for (const u of R.units) for (const p of u.puzzles) list.push(p); for (const p of R.gameDay) list.push(p); }
        location.hash = '#unit/' + CS.RANK_DATA[CS.RANK_DATA.length - 1].units[0].id;
        await new Promise((res) => setTimeout(res, 150));
        const m = () => {
          const cv = document.getElementById('cs-stage').getBoundingClientRect(), col = document.getElementById('stBox').getBoundingClientRect(), W = C.field.world;
          return { cw: cv.width, cl: cv.left, cr: cv.right, colW: col.width, colL: col.left, colR: col.right, ppx: cv.width / W.W, ppy: cv.height / W.VH, sy: document.scrollingElement.scrollHeight - innerHeight, sx: document.scrollingElement.scrollWidth - innerWidth };
        };
        for (const pz of list) {
          C.ui.ask(pz, { tries: 1, gameDay: true }); await frame();
          const a = m();
          C.ui.answer(false); await frame(); await frame();
          out.push({ id: pz.id, a, b: m(), done: C.ui.mode && C.ui.mode.done });
          C.field.pause();
        }
        return out;
      });
      const bad = (s) => !(s.cw >= 0.9 * s.colW - 0.5 && s.cl >= s.colL - 0.5 && s.cr <= s.colR + 0.5 && Math.abs(s.ppx - s.ppy) < 0.01 && s.sy <= 0 && s.sx <= 0);
      const fails = r.filter((x) => bad(x.a) || bad(x.b) || !x.done);
      if (RD.data.length > 1) check(r.length >= 60 && fails.length === 0, `${w}x${h}: on all ${r.length} puzzle screens of ranks 2+ (before and after a wrong answer) the field is at least 90% of the column wide, square pixels, no page scroll ${J(fails.slice(0, 3).map((x) => x.id))}`);
      check(el.length === 0, `${w}x${h}: ranks 2+ puzzle screens raise no page errors ${J(el.slice(0, 3))}`);
      await pl.close();
    }

    // Plates of rank 2's screens to look at (--plates only): a formation card, a place puzzle wrong
    // then right, a gaps assign puzzle, the huddle-call unit's card and its watched play.
    if (H.PLATES && RD.data[1]) {
      const { page: pp } = await open(PHONE, { hash: '#map', storage: sd });
      const go = async (h, ms = 900) => { await pp.evaluate((x) => { location.hash = x; }, h); await settle(pp, ms); };
      await go('#unit/r2-u2'); await plate(pp, 'ranks-r2-formation-card.png');
      await go('#unit/r2-u2/puzzles');
      await pp.evaluate(() => window.__CS__.ui.answer(true)); await settle(pp, 60);
      await pp.evaluate(() => window.__CS__.ui.next()); await settle(pp, 900);
      await plate(pp, 'ranks-r2-place-ask.png');
      await pp.evaluate(() => window.__CS__.ui.answer(false)); await settle(pp, 3500);
      await plate(pp, 'ranks-r2-place-wrong.png');
      await pp.evaluate(() => window.__CS__.ui.answer(true)); await settle(pp, 3500);
      await plate(pp, 'ranks-r2-place-right.png');
      await go('#unit/r2-u6/puzzles'); await plate(pp, 'ranks-r2-gaps-assign.png');
      await go('#unit/r2-u6'); await plate(pp, 'ranks-r2-gaps-card.png');
      await go('#unit/r2-u7'); await plate(pp, 'ranks-r2-huddle-card.png');
      const nc = RD.data[1].units.find((u) => u.id === 'r2-u7');
      if (nc) {
        for (let i = 0; i < 20; i++) { const m = await mode(pp); if (m.kind !== 'card') break; await pp.evaluate(() => window.__CS__.ui.next()); await settle(pp, 120); }
        await pp.evaluate(() => window.__CS__.ui.next()); await settle(pp, 1800);
        await plate(pp, 'ranks-r2-huddle-watch.png');
      }
      await pp.close();
    }
  }
}
