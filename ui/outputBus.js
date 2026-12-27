// tui/outputBus.js

const listeners = new Set();
const shellListeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
}

export function unsubscribe(fn) {
  listeners.delete(fn);
}

export function pushOutput(uuid, data) {

  for (const fn of listeners) {
    fn(uuid, data);
  }
}

/* One-shot command output and interactive reverse-shell events are kept on
 * separate buses so the dashboard can render them differently. */

export function subscribeShell(fn) {
  shellListeners.add(fn);
}

export function unsubscribeShell(fn) {
  shellListeners.delete(fn);
}

export function pushShell(uuid, data) {

  for (const fn of shellListeners) {
    fn(uuid, data);
  }
}
