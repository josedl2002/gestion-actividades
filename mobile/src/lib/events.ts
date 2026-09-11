type LogoutCallback = () => void;

let logoutCallbacks: LogoutCallback[] = [];

export function onLogout(callback: LogoutCallback): () => void {
  logoutCallbacks.push(callback);
  return () => {
    logoutCallbacks = logoutCallbacks.filter((cb) => cb !== callback);
  };
}

export function emitLogout() {
  logoutCallbacks.forEach((cb) => cb());
}
