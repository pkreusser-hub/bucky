/* TEMPORARY TEST PLACEHOLDER (rank-4 worktree only, never committed): rank 3 is being written in a
   sibling worktree, and ranks.mjs requires contiguous rank files. A renamed deep copy of rank 2. */
(function (root) {
  const CS = root.CS, R2 = CS.RANK_DATA[1];
  const ren = (s) => s.replace(/^r2-/, 'r3-');
  const units = R2.units.map((u) => ({ ...JSON.parse(JSON.stringify(u)), id: ren(u.id), puzzles: u.puzzles.map((p) => ({ ...JSON.parse(JSON.stringify(p)), id: ren(p.id), unit: ren(u.id) })) }));
  const gameDay = R2.gameDay.map((p) => ({ ...JSON.parse(JSON.stringify(p)), id: ren(p.id), unit: ren(p.unit) }));
  CS.RANK_DATA[2] = { rank: 2, id: 'r3', title: CS.RANKS[2], subtitle: 'Placeholder', promotesTo: CS.RANKS[3], units, gameDay };
})(typeof window !== 'undefined' ? window : globalThis);
