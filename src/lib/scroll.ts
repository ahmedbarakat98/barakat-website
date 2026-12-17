"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/** Calls back at most once per frame while the page scrolls or resizes. */
export function onScrollFrame(cb: () => void) {
  let raf = 0;
  const run = () => {
    raf = 0;
    cb();
  };
  const ask = () => {
    if (!raf) raf = requestAnimationFrame(run);
  };
  ask();
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", ask);
    window.removeEventListener("resize", ask);
  };
}

const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(max, v));

/** Distance scrolled before the scene pins, and the distance it stays pinned. */
function measure(el: HTMLElement) {
  const scene = el.firstElementChild as HTMLElement;
  const overflow = Math.max(0, scene.offsetHeight - window.innerHeight);
  // Content taller than the screen scrolls to its end first, so nothing is cut off.
  scene.style.top = `${-overflow}px`;
  const rect = el.getBoundingClientRect();
  return { top: rect.top, overflow, travel: rect.height - scene.offsetHeight };
}

/**
 * A section whose first child is pinned while a spacer after it scrolls by: scrolling through it steps from
 * one item to the next. Normal scrolling, never hijacked.
 */
export function usePinnedIndex(ref: RefObject<HTMLElement | null>, count: number) {
  const [index, setIndex] = useState(0);
  const current = useRef(0);

  useEffect(
    () =>
      onScrollFrame(() => {
        const el = ref.current;
        if (!el) return;
        const { top, overflow, travel } = measure(el);
        const next = clamp(Math.floor(((-top - overflow) / travel) * count), 0, count - 1);
        if (next !== current.current) {
          current.current = next;
          setIndex(next);
        }
      }),
    [ref, count],
  );

  const goTo = useCallback(
    (i: number) => {
      const el = ref.current;
      if (!el) return;
      const { top, overflow, travel } = measure(el);
      window.scrollTo({ top: window.scrollY + top + overflow + (travel * (clamp(i, 0, count - 1) + 0.5)) / count });
    },
    [ref, count],
  );

  return [index, goTo] as const;
}
