/** "The loading screen is gone" signal, so entrance motion starts when it can be seen. */
const EVENT = "intro:done";

export function introIsDone() {
  return document.documentElement.classList.contains("intro-seen");
}

export function markIntroDone() {
  if (introIsDone()) return;
  document.documentElement.classList.add("intro-seen");
  window.dispatchEvent(new Event(EVENT));
}

export function onIntroDone(cb: () => void) {
  if (introIsDone()) {
    cb();
    return () => {};
  }
  window.addEventListener(EVENT, cb, { once: true });
  return () => window.removeEventListener(EVENT, cb);
}
