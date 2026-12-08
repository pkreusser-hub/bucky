/**
 * Rank 4's reads of a defense, worked out from where the men stand (cs-core CS.techOf / CS.edgeOf, the
 * choice kinds tech / gapping / front / coverage / deep / job / stunt, the tap keys tech / job / zone /
 * deep / edge / stunt). Every expected value is typed here by hand from the fact sheet, never read
 * back from the code under test:
 *   1c/1d  the technique of every down lineman of the 4-3 Over, the 4-3 Under and the 3-4, and the
 *          Under's Sam (Over: 5 3 1 5; Under: 5, a 1 nose to the strength, a 3 weak, a wide 5, the Sam
 *          a 9; 3-4: 0 4 4); a 2i placed by hand at 27.67; the same lineup mirrored and on a hash.
 *   8      odd = shade, even = head-up; a head-up man is two-gap ("Spot it: head-up alignments").
 *   A r4   Over / Under by "which side the 3-technique is on"; contain = "the edge player".
 *   5a     the "deep" column: Cover 0 0, Cover 1 1, Cover 2 2, Tampa 2 2 (+ the Mike in the middle
 *          hole, not a deep zone), Cover 3 3, Cover 4 4, Cover 6 3, 2-man 2; and who plays man.
 *   STUNTS T-E: the tackle first, the end loops; E-T the reverse.
 */
export async function node(H) {
  const { check, loadVm, J } = H;
  const ctx = loadVm(), CS = ctx.CS, L = CS.lib;
  const have = typeof CS.techOf === 'function' && typeof CS.edgeOf === 'function';
  check(have, 'CS.techOf and CS.edgeOf exist');
  const Q = (CS.puzzleTypes.choice && CS.puzzleTypes.choice.Q) || {};
  const PASS = { QB: { drop: 3 }, LT: { pass: 'set' }, LG: { pass: 'set' }, C: { pass: 'set' }, RG: { pass: 'set' }, RT: { pass: 'set' } };
  let n = 0;
  const mk = (formation, defense, o) => {
    const id = 'dr-' + (++n);
    L.PLAYS[id] = { id, formation, defense, teams: { off: 'KC', def: 'BUF' }, home: 'off', spot: 35, dist: 10, ...(o || {}),
      assign: { ...PASS, ...((o && o.assign) || {}) }, ball: [{ t: 0, ev: 'snap' }] };
    return id;
  };
  const techs = (id, who) => { const c = CS.compile(L.PLAYS[id]); return who.map((w) => (have ? CS.techOf(c, w) : null)); };

  // 1c / 1d by hand.
  const over = mk('singleback', 'c3-43-over'), under = mk('singleback', 'c3-43-under'), t34 = mk('singleback', 'c3-34');
  check(J(techs(over, ['DE-L', 'DT-L', 'DT-R', 'DE-R'])) === J(['5', '1', '3', '5']), `4-3 Over (1d): DE-L 5, DT-L 1, DT-R 3, DE-R 5 (${J(techs(over, ['DE-L', 'DT-L', 'DT-R', 'DE-R']))})`);
  check(J(techs(under, ['DE-L', 'DT-L', 'NT', 'DE-R', 'SAM'])) === J(['wide', '3', '1', '5', '9']), `4-3 Under (1d): DE-L wide 5, DT-L 3, NT 1, DE-R 5, the Sam 9 (${J(techs(under, ['DE-L', 'DT-L', 'NT', 'DE-R', 'SAM']))})`);
  check(J(techs(t34, ['DE-L', 'NT', 'DE-R'])) === J(['4', '0', '4']), `3-4 (1d): 4, 0, 4 (${J(techs(t34, ['DE-L', 'NT', 'DE-R']))})`);
  // A 2i by hand: the inside shade of the right guard (1c: 27.67); 0.3 yd off it is no technique.
  const i2 = mk('singleback', 'c3-43-over', { align: { 'DT-R': { x: 27.67, y: 1 } } }), off = mk('singleback', 'c3-43-over', { align: { 'DT-R': { x: 27.37 + 0.6, y: 1 } } });
  check(J(techs(i2, ['DT-R'])) === J(['2i']) && J(techs(off, ['DT-R'])) === J([null]), `a man at 27.67 is a 2i; at 27.97 (0.3 yd from the 2i, 0.2 from head-up on the guard) he is no technique (${J(techs(i2, ['DT-R']))}, ${J(techs(off, ['DT-R']))})`);
  // Mirrored on the left hash: the same numbers (the line moves with him).
  const overM = mk('singleback', 'c3-43-over', { mirror: true, hash: 'L' });
  const cm = CS.compile(L.PLAYS[overM]), byTech = {};
  for (const p of cm.def.filter((q) => CS.DL.includes(q.pos))) byTech[p.side + (have ? CS.techOf(cm, p.id) : '?')] = true;
  check(J(Object.keys(byTech).sort()) === J(['L3', 'L5', 'R1', 'R5']),`the Over mirrored on the left hash: a 3 and a 5 on the left (the strength), a 1 and a 5 on the right (${J(Object.keys(byTech).sort())})`);
  // A pressed corner at the line is not in the front: no technique, never the edge.
  const c0 = mk('gun-2x2', 'c0-nickel', { assign: { RB: { block: 'B-gap-R' } } });
  const cc0 = CS.compile(L.PLAYS[c0]);
  check(have && CS.techOf(cc0, 'CB-L') === null && CS.edgeOf(cc0, 'L') === 'DE-L' && CS.edgeOf(cc0, 'R') === 'DE-R', `Cover 0: the pressed corners (y 1) have no technique and are not the edge; the ends are (${have && CS.edgeOf(cc0, 'L')}, ${have && CS.edgeOf(cc0, 'R')})`);
  const c34 = CS.compile(L.PLAYS[t34]), cu = CS.compile(L.PLAYS[under]);
  check(have && CS.edgeOf(c34, 'L') === 'OLB-L' && CS.edgeOf(c34, 'R') === 'OLB-R' && CS.edgeOf(cu, 'R') === 'SAM', 'the edge player: the 3-4\'s outside linebackers (1d: 21.67 and 32.17, outside the ends), the Under\'s Sam on the right (31.67, outside the 5 at 30.17)');

  // Choice kinds.
  const ask = (q, id, of) => { try { const c = CS.compile(L.PLAYS[id]); return Q[q] ? Q[q](c, { of, q }, L) : undefined; } catch (e) { return 'threw: ' + e.message; } };
  check(ask('front', over) === 'over' && ask('front', under) === 'under' && ask('front', overM) === 'over' && ask('front', mk('singleback', 'c2-43-under', { mirror: true })) === 'under' && ask('front', t34) === null,
    'front: the 3 technique to the strength is the Over, away from it the Under, mirrored too; a 3-4 (no 3) has no answer');
  check(ask('gapping', t34, 'NT') === 'two' && ask('gapping', t34, 'DE-L') === 'two' && ask('gapping', over, 'DT-R') === 'one' && ask('gapping', over, 'DT-L') === 'one' && ask('gapping', under, 'DE-L') === null,
    'gapping: head-up (0, 4) two-gap, a shade (3, 1) one-gap, a wide 5 no answer');
  check(ask('tech', under, 'SAM') === '9' && ask('tech', over, 'MIKE') === null, 'tech: the Under\'s Sam is a 9; an off-the-ball Mike has no technique');
  // 5a's deep column, typed from the sheet.
  const DEEP = { c0: 0, c1: 1, c2: 2, t2: 2, c3: 3, c4: 4, c6: 3, c2m: 2 };
  const got = {};
  for (const k of Object.keys(DEEP)) got[k] = ask('deep', mk('gun-2x2', k + '-nickel', { assign: { RB: { block: 'B-gap-R' } } }));
  check(J(got) === J(DEEP), `deep: the count of deep-zone defenders matches 5a's deep column for all eight coverages (${J(got)})`);
  const c2m = mk('gun-2x2', 'c2m-nickel', { assign: { RB: { block: 'B-gap-R' } } }), c3 = mk('gun-2x2', 'c3-nickel');
  check(ask('job', c2m, 'CB-L') === 'man' && ask('job', c2m, 'FS') === 'zone' && ask('job', c3, 'CB-L') === 'zone' && ask('job', c3, 'DT-L') === 'rush' && ask('coverage', c2m) === 'cov:2man',
    'job: 2-man corners man and safeties zone (5a), Cover 3 corners zone, the line rushes; coverage reads the defense\'s 5a row');

  // Tap keys.
  const tapM = (play, find) => { try { return CS.puzzleTypes.tap.matches({ id: 't', play, find }, L); } catch (e) { return ['threw: ' + e.message]; } };
  check(J(tapM(under, { tech: '9' })) === J(['SAM']) && J(tapM(over, { tech: '5' })) === J(['DE-L', 'DE-R']) && J(tapM(over, { tech: '5', side: 'R' })) === J(['DE-R']), 'tap tech: the Under\'s 9 is the Sam; the Over has two 5s, one a side');
  check(J(tapM(c3, { zone: 'deep-third-M' })) === J(['FS']) && J(tapM(c3, { deep: true })) === J(['CB-L', 'CB-R', 'FS']) && J(tapM(c2m, { job: 'man' })) === J(['CB-L', 'CB-R', 'MIKE', 'NB', 'WILL']),
    'tap zone / deep / job: Cover 3\'s deep middle third is the FS, its three deep are the corners and the FS; 2-man\'s man defenders are the corners, the nickel, the Mike and the Will');
  check(J(tapM(t34, { edge: 'L' })) === J(['OLB-L']) && J(tapM(c0, { edge: 'R' })) === J(['DE-R']), 'tap edge: the 3-4\'s left OLB; in Cover 0 the right end, not the pressed corner');
  const te = L.STUNTS['te-twist'].play, et = L.STUNTS['et-twist'].play;
  check(J(tapM(te, { stunt: 'first' })) === J(['DT-L']) && J(tapM(te, { stunt: 'loop' })) === J(['DE-L']) && J(tapM(et, { stunt: 'first' })) === J(['DE-L']) && J(tapM(over, { stunt: 'first' })) === J([]),
    'tap stunt: T-E, the tackle first and the end loops; E-T, the end first; no stunt on the play, nobody');
  check(ask('stunt', te) === 'te-twist' && ask('stunt', et) === 'et-twist', 'stunt: the play\'s stunt');
}
