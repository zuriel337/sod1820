// The Raziel seal drawing only (copied from RoyalMotion2029); the rest of that module is not part of the preview.
export function RazielSeal(){return <svg viewBox="0 0 72 72" width="60" height="60" aria-hidden="true"><g stroke="currentColor" fill="none" strokeWidth=".85"><circle cx="36" cy="36" r="27"/><circle cx="36" cy="36" r="32" strokeDasharray="1 4"/>{[0,45,90,135].map(x=><ellipse key={x} cx="36" cy="36" rx="12" ry="33" transform={'rotate('+x+' 36 36)'}/>)}</g><path fill="currentColor" d="M36 13Q38 34 59 36Q38 38 36 59Q34 38 13 36Q34 34 36 13"/></svg>}
export default () => null;
