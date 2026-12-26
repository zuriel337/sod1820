// קהילת הרמז · preview scope of the chat component (ZURIEL 26.12.2026, 337). One flag, one parameter; nothing else lives here.
// The flag exists only in the isolated review build (VITE_REMEZ_PREVIEW), so the production chat is the classic chat, byte for byte, and this scope is dead code there.
export const REMEZ_SCOPE_PARAM = "scope";
export const REMEZ_SCOPE_VALUE = "remez";
export const remezScopeOf = params => params?.get?.(REMEZ_SCOPE_PARAM) === REMEZ_SCOPE_VALUE;
export function withRemezScope(search, on) {
  const params = new URLSearchParams(search);
  if (on) params.set(REMEZ_SCOPE_PARAM, REMEZ_SCOPE_VALUE); else params.delete(REMEZ_SCOPE_PARAM);
  return params;
}
