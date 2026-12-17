"use client";
import { useEffect, useRef, useState } from "react";
import { onIntroDone } from "@/lib/ready";
import { canRun3D } from "@/three/canRun3D";

export default function HeroTerrain() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !canRun3D()) return;
    let cancelled = false;
    let cleanup = () => {};
    const lite = window.innerWidth < 768;

    const load = () =>
      Promise.all([import("@/three/stage"), import("@/three/terrain")])
        .then(([{ createStage }, { createTerrain }]) => {
          if (cancelled) return;
          const terrain = createTerrain(lite);
          const stage = createStage(canvas, terrain, { onFirstFrame: () => setReady(true), lite });
          const onMove = (e: PointerEvent) => {
            if (e.pointerType === "touch") return;
            const r = canvas.getBoundingClientRect();
            terrain.pointer(
              ((e.clientX - r.left) / r.width) * 2 - 1,
              1 - ((e.clientY - r.top) / r.height) * 2,
            );
          };
          const onScroll = () => terrain.scroll(Math.min(1, window.scrollY / window.innerHeight));
          window.addEventListener("pointermove", onMove, { passive: true });
          window.addEventListener("scroll", onScroll, { passive: true });
          onScroll();
          cleanup = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("scroll", onScroll);
            stage.destroy();
          };
        })
        .catch(() => {}); // the still picture stays

    // The still picture is already there. Bring in Three.js once the page has
    // settled, or as soon as the visitor does something.
    let timer = 0;
    let started = false;
    const signals = ["pointermove", "pointerdown", "keydown", "scroll"] as const;
    const begin = () => {
      if (started) return;
      started = true;
      clearTimeout(timer);
      signals.forEach((s) => window.removeEventListener(s, begin));
      load();
    };
    const offIntro = onIntroDone(() => {
      timer = window.setTimeout(begin, 1800);
      signals.forEach((s) => window.addEventListener(s, begin, { passive: true }));
    });

    return () => {
      cancelled = true;
      started = true;
      offIntro();
      clearTimeout(timer);
      signals.forEach((s) => window.removeEventListener(s, begin));
      cleanup();
    };
  }, []);

  return (
    <div
      aria-hidden
      className="absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent_22%,black_60%,black_84%,transparent)] md:[mask-image:linear-gradient(to_bottom,transparent_4%,black_38%,black_80%,transparent)]"
    >
      <div
        className={`terrain-still absolute inset-0 transition-opacity duration-1000 ${ready ? "opacity-0" : "opacity-100"}`}
      />
      <canvas
        ref={ref}
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
