// A station chosen after the reader went back to an earlier one says which station it left from: transition "branch:<index>", written by
// continueResearchPathContext. The number is the place in the same path. Stations already saved never move, so their numbers stay; stations
// still waiting move when another device saved first, and the numbers that point at them move with them.
const MARK = /^branch:(\d+)$/;

export const branchedFrom = step => { const at = MARK.exec(step?.transition || "")?.[1]; return at == null ? null : Number(at); };

/** first: how many stations the reader's own copy knew as saved. by: how many more there really are. */
export const moveBranchMarks = (steps, first, by) => !by ? steps : steps.map(step => {
  const at = branchedFrom(step);
  return at == null || at < first ? step : { ...step, transition: `branch:${at + by}` };
});
