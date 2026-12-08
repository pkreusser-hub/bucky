/**
 * Rank 2 after the NFL-rules review (2026-11-12, docs/coachschool.md "Fable 5.2 rules review of rank
 * 2, applied"). Each check pins one correction so the wording it replaced cannot come back.
 *
 *   node: every rank-2 set-identification question (units and Game Day) offers exactly one option
 *         that is true of its formation (bunch is also 3x1, so the bunch question may not offer 3x1);
 *         the bunch puzzle's stored answer is bunch; no rank-2 string carries a corrected-away phrase;
 *         every rank-2 question about a hole number (puzzle, Game Day or walkthrough prompt) says
 *         "Coach School", and so does every card that numbers a hole; the fact sheet's huddle-call
 *         example is the legal one (Z off the line in the I) and Z really is off the line there.
 *
 * Scope of the hole rule: questions and cards, not answer explanations or play callouts. A "why"
 * is read right after a question that already said "In Coach School", and a callout plays inside
 * unit 6 or 7, whose cards say it; repeating the qualifier in every sentence would bury the lesson.
 */
import fs from 'node:fs';
import path from 'node:path';

// What each formation's receiver split really is. Bunch is three receivers on one side and one on
// the other, so "3x1" is also true of it: a question that offers both has two right answers.
const SET_TRUTH = {
  'gun-2x2': ['2x2'],
  'gun-trips-rt': ['3x1'],
  'gun-bunch-rt': ['bunch', '3x1'],
  'gun-empty': ['empty'],
};

const GONE = [
  'so a man on the line like X never can be',
  'Three receivers: 11 personnel',
  'Gun Trips Right, Z Jet',
  'not by their names',
];

// A question about hole numbers: "the 6 hole", "what number is the left B gap", or a quoted run
// call like "26 Power" / "23".
const HOLE_Q = /\b[1-9] hole\b|\bnumber is the\b[^?]*\bgap\b|"\d\d\b/i;
const HOLE_CARD = /\b[1-9] hole\b|\b[1-9],? [1-9],? [1-9] and [1-9] holes\b/i;

export async function node(H) {
  const { CS, L, check, ROOT, J } = H;
  const R = (CS.RANK_DATA || [])[1];
  check(!!R && R.id === 'r2', 'rank 2 is loaded for the rules-review checks');
  if (!R) return;
  const U = R.units, ALL = [...U.flatMap((u) => u.puzzles), ...R.gameDay];

  // 1. Set questions: exactly one true option, and it is the stored answer.
  const sets = ALL.filter((p) => p.type === 'choice' && p.q === 'set');
  const bad = [];
  for (const p of sets) {
    const play = L.PLAYS[p.play], f = play && play.formation, truth = SET_TRUTH[f];
    if (!truth) { bad.push(`${p.id}: no truth for formation ${f}`); continue; }
    const right = p.options.map((o, i) => (truth.includes(o.v) ? i : -1)).filter((i) => i >= 0);
    if (right.length !== 1 || right[0] !== p.answer) bad.push(`${p.id} (${f}): true options ${J(right.map((i) => p.options[i].v))}, stored ${J(p.options[p.answer] && p.options[p.answer].v)}`);
  }
  check(sets.length >= 7 && bad.length === 0, `rank 2: each of ${sets.length} set questions offers exactly one option true of its formation, and stores it ${bad.join(' | ')}`);
  const bunch = ALL.find((p) => p.id === 'r2-u3-p5');
  check(!!bunch && L.PLAYS[bunch.play].formation === 'gun-bunch-rt' && bunch.options[bunch.answer].v === 'bunch' && !bunch.options.some((o) => o.v === '3x1'),
    `the bunch puzzle's answer is bunch and it offers no 3x1 ${bunch ? J(bunch.options.map((o) => o.v)) + ' @' + bunch.answer : 'missing'}`);

  // 2. Corrected-away phrases: rank-2 data, its plays' callouts and names, and the fact sheet.
  const plays = Object.keys(L.PLAYS).filter((id) => id.startsWith('r2-')).map((id) => L.PLAYS[id]);
  const text = J(R) + J(plays.map((p) => [p.name, p.callouts]));
  const facts = fs.readFileSync(path.join(ROOT, 'docs', 'coachschool-facts.md'), 'utf8');
  const found = GONE.filter((s) => text.includes(s) || text.includes(J(s).slice(1, -1)) || facts.includes(s));
  check(found.length === 0, `no rank-2 string or fact sheet line carries a phrase the rules review corrected ${J(found)}`);

  // 3. Hole numbers are Coach School's convention: every question about them says so.
  const prompts = [
    ...ALL.map((p) => [p.id, p.prompt]),
    ...U.flatMap((u) => (u.walk || []).map((w, i) => [`${u.id} walk ${i + 1}`, w.prompt])),
  ];
  const holeQs = prompts.filter(([, s]) => HOLE_Q.test(s));
  const bare = holeQs.filter(([, s]) => !/Coach School/.test(s)).map(([id]) => id);
  const kinds = ALL.filter((p) => p.type === 'choice' && (p.q === 'hole' || p.q === 'holeNum'));
  const kindsBare = kinds.filter((p) => !/Coach School/.test(p.prompt)).map((p) => p.id);
  check(holeQs.length >= 8 && bare.length === 0 && kinds.length >= 7 && kindsBare.length === 0,
    `rank 2: every one of ${holeQs.length} questions about a hole number (${kinds.length} hole/holeNum choices) says "Coach School" ${J([...bare, ...kindsBare])}`);
  const cards = U.flatMap((u) => u.cards.map((c) => [`${u.id} "${c.title}"`, c.text]));
  const holeCards = cards.filter(([, s]) => HOLE_CARD.test(s));
  const cardsBare = holeCards.filter(([, s]) => !/Coach School/.test(s)).map(([id]) => id);
  check(holeCards.length >= 2 && cardsBare.length === 0, `rank 2: every card that numbers a hole (${holeCards.map(([id]) => id).join(', ')}) says "Coach School" ${J(cardsBare)}`);

  // 4. The fact sheet's huddle example is legal: Z is off the line in the I, so he may go in motion.
  check(facts.includes('*"I Right, Z Jet, 26 Power, on two"*'), 'the fact sheet\'s huddle-call example is "I Right, Z Jet, 26 Power, on two"');
  const Z = (L.FORMATIONS['i-form'].players || []).find((p) => p.id === 'Z');
  check(!!Z && Z.y < CS.ON_LINE_Y && !Z.on, `in the I-formation Z is off the line (y ${Z && Z.y}), so the example's jet motion is legal`);
  const ZT = (L.FORMATIONS['gun-trips-rt'].players || []).find((p) => p.id === 'Z');
  check(!!ZT && ZT.y >= CS.ON_LINE_Y, `in gun trips Z is on the line (y ${ZT && ZT.y}), which is why the old example could not stand`);

  // 5. Cards stay 3-4 sentences after the longer wording (ranks.mjs holds the rule; this names it).
  const SENT = (s) => (s.match(/[.!?](?=\s|$)/g) || []).length;
  const call = U.find((u) => u.id === 'r2-u7').cards.find((c) => c.title === 'A play call');
  check(!!call && SENT(call.text) >= 3 && SENT(call.text) <= 4 && /In Coach School, and on many teams/.test(call.text),
    `the play-call card carries the Coach School qualifier and stays at ${call && SENT(call.text)} sentences`);
}
