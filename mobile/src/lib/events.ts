const AUTH_LOGOUT_EVENT = 'auth:logout';

export function emitLogout() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
  }
}
