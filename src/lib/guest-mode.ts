// In-memory only: cleared on reload. Never persists.
let _isGuest = false;
const listeners = new Set<() => void>();

export function isGuest(): boolean {
  return _isGuest;
}

export function setGuest(v: boolean) {
  if (_isGuest === v) return;
  _isGuest = v;
  listeners.forEach((l) => l());
}

export function subscribeGuest(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
