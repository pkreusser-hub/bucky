/* Coach School puzzle type: CHOICE. A question over a diagram with 2-4 answers. Pure: loads in
   the page and in a Node vm (the suite), registers into CS.puzzleTypes.choice.

   Each option carries a value `v`. The question's true value comes from the play itself wherever
   it can (`q` below works it out from the alignment), so a puzzle cannot quietly disagree with its
   own diagram; for a plain fact (`q:'fact'`) it is the fact-sheet value written in `truth`, with
   the section in `src`. Exactly one option may carry the true value: two options that are both
   right are flagged, as is a stored answer that is not the true one.

   puzzle: { id, type:'choice', play, prompt, q, of?, truth?, src?, options:[{t, v}], answer, tags, focus?, look?, why }

   Plugin contract (cs-core.js): the answer is the index of the option he picked; T.truth() is the
   index of the one true option (T.value() is the true value itself). The page side builds the
   option buttons in ctx.panel; it is the code that used to sit in cs-ui's askPuzzle, unchanged. */
(function (root) {
  'use strict';
  const CS = root.CS;
  const ofPlayer = (q) => (c, pz) => { if (!c.byId[pz.of]) throw new Error(`puzzle ${pz.id}: ${pz.of} is not on the field`); return q(c, pz.of, pz); };
  // The true value of each kind of question, from the compiled play.
  const Q = {
    fact: (c, pz) => pz.truth,
    role: ofPlayer((c, id) => CS.roleOf(c, id)),
    onLine: ofPlayer((c, id) => (c.byId[id].y >= CS.ON_LINE_Y ? 'on' : 'off')),
    eligible: ofPlayer((c, id) => { const e = CS.isEligible(c, id); return e == null ? null : e ? 'yes' : 'no'; }),
    // Inline = on the line, next to a tackle (the sheet's inline TE stands 1.5 yd outside him).
    teAlign: ofPlayer((c, id) => {
      const p = c.byId[id];
      if (p.pos !== 'TE') return null;
      const tackles = c.off.filter((q) => q.pos === 'T');
      const next = tackles.some((t) => Math.abs(t.x - p.x) <= 2);
      return p.y >= CS.ON_LINE_Y && next ? 'inline' : 'flexed';
    }),
    onLineCount: (c) => c.off.filter((p) => p.y >= CS.ON_LINE_Y).length,
    backfieldCount: (c) => c.off.filter((p) => p.y < CS.ON_LINE_Y).length,
    count: (c, pz) => c.def.filter((p) => [].concat(pz.pos).includes(p.pos)).length,
    strength: (c) => CS.strengthOf(c),
    fieldSide: (c) => CS.fieldSide(c),
    boundarySide: (c) => { const f = CS.fieldSide(c); return f === 'L' ? 'R' : f === 'R' ? 'L' : null; },
    redZone: (c) => (CS.inRedZone(CS.num(c.play.spot, 25)) ? 'yes' : 'no'),
    // QB depth (fact sheet, rank 1): under center about 1 yd, pistol about 4, shotgun about 5.
    qbAlign: (c) => { const y = c.qb.y; return y >= -1.5 ? 'under' : y >= -4.5 ? 'pistol' : 'gun'; },
    /* rank 4 (fact sheet Part A "Rank 4", sections 1c, 1d, 4, 5, 8) */
    // A defender's technique, from where he stands (CS.techOf: the nearest blocker and which shoulder).
    tech: ofPlayer((c, id) => CS.techOf(c, id)),
    // One-gap or two-gap, as the alignment shows it ("Spot it: head-up alignments"): head-up on a
    // blocker (an even technique, no "i") is two-gap; a shade is one-gap.
    gapping: ofPlayer((c, id) => { const t = CS.techOf(c, id); return t == null || t === 'wide' ? null : /^[0246]$/.test(t) ? 'two' : 'one'; }),
    // Over or Under (4-3), by the sheet's "Spot it: which side the 3-technique is on": to the
    // strength, Over; away from it, Under. No 3 technique on the field (a 3-4): no answer.
    front: (c) => {
      const three = c.def.filter((p) => CS.techOf(c, p.id) === '3'), str = CS.strengthOf(c);
      if (three.length !== 1 || !str || str === 'M') return null;
      return three[0].side === str ? 'over' : 'under';
    },
    // The coverage the play's defense plays (5a), as its tag: 'cov:3', 'cov:tampa2', ...
    coverage: (c) => (c.defense && c.defense.coverage) || null,
    // How many defenders are responsible for deep zones at the snap (5: "Deep counts defenders
    // responsible for deep zones at the snap"), counted on the field: zone defenders whose zone is a
    // deep one (fact sheet 4). Tampa 2's Mike runs the middle hole, which is not a deep zone: 2.
    deep: (c, pz, lib) => c.def.filter((p) => p.role === 'zone' && lib.ZONES[p.src.zone] && lib.ZONES[p.src.zone].deep).length,
    // A defender's job: man, zone or rush.
    job: ofPlayer((c, id) => (c.byId[id].team === 'def' && ['man', 'zone', 'rush'].includes(c.byId[id].role) ? c.byId[id].role : null)),
    // The stunt the play's line runs (L.STUNTS, rank 4): 'te-twist' | 'et-twist'.
    stunt: (c) => c.play.stunt || null,
    /* rank 2 (fact sheet Part A "Rank 2", sections 1b, 2, 8) */
    // Personnel: backs (RB + FB) then tight ends, counted by who is on the field, not where he stands.
    personnel: (c) => `${c.off.filter((p) => p.pos === 'RB' || p.pos === 'FB').length}${c.off.filter((p) => p.pos === 'TE').length}`,
    // A grouping's wide receivers and the defense's common answer to it: section 2's table.
    persWr: (c, pz, lib) => (lib.PERSONNEL[pz.code] ? lib.PERSONNEL[pz.code].wr : null),
    persAnswer: (c, pz, lib) => (lib.PERSONNEL[pz.code] ? lib.PERSONNEL[pz.code].answer : null),
    // The backfield, read off the alignment: under center with two backs stacked behind him is the
    // I; under center with one back, singleback (the Ace is a singleback formation); about 4 yd back
    // with the back right behind him, the pistol; about 5 yd back, the shotgun.
    backfield: (c) => {
      const q = c.qb, backs = c.off.filter((p) => (p.pos === 'RB' || p.pos === 'FB') && p.y < -1.5);
      if (q.y >= -1.5) {
        if (backs.length === 2 && backs.every((b) => Math.abs(b.x - q.x) < 0.25)) return 'I';
        return backs.length === 1 ? 'singleback' : null;
      }
      if (q.y >= -4.5) return backs.length === 1 && Math.abs(backs[0].x - q.x) < 0.25 && backs[0].y < q.y ? 'pistol' : null;
      return 'gun';
    },
    // The receiver set: no back in the backfield = empty; three on one side packed within 2 yd
    // across = bunch; three and one = 3x1; two and two = 2x2.
    set: (c) => {
      if (!c.off.some((p) => (p.pos === 'RB' || p.pos === 'FB') && p.y < -1.5)) return 'empty';
      const rn = CS.receiverNumbers(c), by = { L: [], R: [] };
      for (const [id, r] of Object.entries(rn)) by[r.side].push(c.byId[id]);
      const n = [by.L.length, by.R.length].sort().join('');
      if (n === '13') { const three = by.L.length === 3 ? by.L : by.R, xs = three.map((p) => p.x); return Math.max(...xs) - Math.min(...xs) <= 2 ? 'bunch' : '3x1'; }
      return n === '22' ? '2x2' : null;
    },
    recNum: ofPlayer((c, id) => { const r = CS.receiverNumbers(c)[id]; return r ? r.n : null; }),
    // The defense's package: base 4-3 or 3-4 by its front, else nickel or dime (1d, 1e).
    defense: (c) => { const f = c.defense && c.defense.front; return f === '43-over' || f === '43-under' ? '4-3' : f === '34' ? '3-4' : f === 'nickel' || f === 'dime' ? f : null; },
    // Holes (section 8, CS convention): a hole's gap, and a gap's hole.
    hole: (c, pz, lib) => lib.HOLES[pz.hole] || null,
    holeNum: (c, pz, lib) => { const k = Object.keys(lib.HOLES).find((n) => lib.HOLES[n] === pz.gap); return k == null ? null : Number(k); },
    // The back digit of a run call (section 8, CS convention): 1 QB, 2 tailback, 3 fullback.
    backDigit: (c, pz, lib) => lib.BACK_DIGITS[pz.digit] || null,
  };
  function value(pz, lib) {
    lib = lib || CS.lib;
    const play = lib.PLAYS[pz.play];
    if (!play) throw new Error(`puzzle ${pz.id}: unknown play ${pz.play}`);
    const f = Q[pz.q];
    if (!f) throw new Error(`puzzle ${pz.id}: unknown question kind ${pz.q}`);
    return f(CS.compile(play, lib), pz, lib);
  }
  const same = (a, b) => a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-9);
  const T = {
    name: 'choice',
    Q,
    value,
    // The right answer in answer shape: the index of the one option carrying the true value (null
    // when there is not exactly one; validate() says why).
    truth(pz, lib) {
      const v = value(pz, lib), right = (pz.options || []).map((o, i) => (v != null && same(o.v, v) ? i : -1)).filter((i) => i >= 0);
      return right.length === 1 ? right[0] : null;
    },
    // answer = the index of the option he picked.
    check(pz, answer, lib) {
      const o = (pz.options || [])[answer];
      if (!o) return false;
      const v = value(pz, lib);
      return v != null && same(o.v, v);
    },
    distractors(pz) { return (pz.options || []).map((o, i) => i).filter((i) => i !== pz.answer); },
    validate(pz, lib) {
      lib = lib || CS.lib;
      const e = [], L = `puzzle ${pz.id}`;
      if (!lib.PLAYS[pz.play]) return [`${L}: unknown play ${pz.play}`];
      if (!Q[pz.q]) return [`${L}: unknown question kind ${pz.q}`];
      if (!pz.prompt || typeof pz.prompt !== 'string') e.push(`${L}: no prompt`);
      const os = pz.options || [];
      if (os.length < 2 || os.length > 4) e.push(`${L}: ${os.length} options (2-4)`);
      if (new Set(os.map((o) => String(o.t).toLowerCase())).size !== os.length) e.push(`${L}: two options read the same`);
      if (pz.q === 'fact' && !pz.src) e.push(`${L}: a fact question must name its fact-sheet section in src`);
      let v;
      try { v = value(pz, lib); } catch (err) { return e.concat(`${L}: ${err.message}`); }
      if (v == null) e.push(`${L}: the question has no answer on this play`);
      const right = os.map((o, i) => (same(o.v, v) ? i : -1)).filter((i) => i >= 0);
      if (right.length === 0) e.push(`${L}: no option is right (true value ${v})`);
      if (right.length > 1) e.push(`${L}: options ${right.join(' and ')} are both right: two right answers`);
      if (right.length === 1 && right[0] !== pz.answer) e.push(`${L}: the right option is ${right[0]} but the stored answer is ${pz.answer}`);
      return e;
    },

    /* ── page side (the plugin contract): moved here unchanged from cs-ui's askPuzzle ── */
    // The options are buttons in the panel; a press is the answer.
    mount(ctx) {
      const op = ctx.panel;
      (ctx.pz.options || []).forEach((o, i) => {
        const b = ctx.doc.createElement('button'); b.type = 'button'; b.textContent = o.t; b.dataset.i = String(i);
        b.addEventListener('click', () => ctx.submit(i));
        op.appendChild(b);
      });
      op.hidden = false;
      return {
        // First miss: that option goes red and stays pressed out; one more try.
        missed(ans) {
          const b = op.children[ans];
          if (b) { b.classList.add('bad'); b.disabled = true; }
          ctx.feedback('bad', ['Not that one. One more try.']);
        },
        // Over: every option locks, the right one green, his wrong pick red.
        resolved({ ok, picked }) {
          [...op.children].forEach((b, i) => {
            b.disabled = true;
            if (i === ctx.pz.answer) b.classList.add('good');
            else if (i === picked && !ok) b.classList.add('bad');
          });
        },
        destroy() { op.textContent = ''; op.hidden = true; },
      };
    },
    rightName(pz) { return pz.options[pz.answer].t; },
    // Where the explanation points: the thing the question is about when there is one. A pure fact
    // question has nothing on the field to show, so its explanation stays in the panel.
    lookOf(pz, ctx) {
      const CS = ctx.CS, play = ctx.play;
      if (pz.look) return CS.toArr(pz.look);
      const c = CS.compile(play), tes = c.off.filter((p) => p.pos === 'TE');
      const byQ = { fieldSide: ['field'], boundarySide: ['boundary'], redZone: ['redzone'], onLineCount: ['line'], qbAlign: ['QB'],
        strength: tes.length === 1 ? [tes[0].id] : ['field'], count: pz.pos && pz.pos.includes('LB') ? ['lb'] : pz.pos && pz.pos.includes('CB') ? ['db'] : pz.pos && pz.pos.includes('DE') ? ['dl'] : null,
        personnel: ['backs'], backfield: ['backs'], set: ['receivers'], defense: ['dl'] };
      const f = pz.of ? [pz.of] : byQ[pz.q] || null;
      return f && f.every((tok) => CS.focusOf(play, tok, ctx.field.PRE)) ? f : null;
    },
  };
  CS.puzzleTypes = CS.puzzleTypes || {};
  CS.puzzleTypes.choice = T;
})(typeof window !== 'undefined' ? window : globalThis);
