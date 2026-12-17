"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import { canRun3D } from "@/three/canRun3D";
import type { Dict } from "@/i18n/en";
import photo from "../../../public/barakat.jpg";

const FACE = [0.34, 0.71] as const; // where the scope settles without a mouse
const LOCK_AFTER = 650;
const TOUCH_STAYS = 4500;

type Scope = {
  aim(x: number, y: number): void;
  show(on: boolean): void;
  lock(on: boolean): void;
  wake(): void;
  destroy(): void;
};

/** Hover, tap or focus: a surveyor's scope finds the target, then a message pops up. */
export default function ScopePhoto({ t }: { t: Dict["hero"] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scope = useRef<Scope | null>(null);
  const loading = useRef(false);
  const alive = useRef(true);
  const state = useRef({ on: false, locked: false, x: FACE[0] as number, y: FACE[1] as number });
  const timers = useRef<number[]>([]);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    alive.current = true;
    const pending = timers;
    return () => {
      alive.current = false;
      pending.current.forEach(clearTimeout);
      scope.current?.destroy();
      scope.current = null;
      loading.current = false;
    };
  }, []);

  const sync = useCallback(() => {
    const s = state.current;
    scope.current?.aim(s.x, s.y);
    scope.current?.show(s.on);
    scope.current?.lock(s.locked);
    scope.current?.wake();
  }, []);

  const load = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || loading.current || !canRun3D()) return;
    loading.current = true;
    Promise.all([import("@/three/stage"), import("@/three/scope")])
      .then(async ([{ createStage }, { createScope }]) => {
        // twice the display size, so the zoomed view stays sharp
        const scene = createScope(getImageProps({ src: photo, alt: "", width: 414, height: 518 }).props.src);
        await scene.load();
        if (!alive.current) return scene.dispose();
        const stage = createStage(canvas, scene);
        scope.current = { ...scene, wake: stage.wake, destroy: stage.destroy };
        sync();
      })
      .catch(() => {}); // the message still works without 3D
  }, [sync]);

  const open = useCallback(() => {
    const s = state.current;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    s.on = true;
    load();
    sync();
    timers.current.push(
      window.setTimeout(() => {
        s.locked = true;
        setLocked(true);
        sync();
      }, LOCK_AFTER),
    );
  }, [load, sync]);

  const close = useCallback(() => {
    const s = state.current;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    s.on = s.locked = false;
    setLocked(false);
    sync();
  }, [sync]);

  const aimAt = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    state.current.x = (e.clientX - r.left) / r.width;
    state.current.y = 1 - (e.clientY - r.top) / r.height;
  };
  const aimAtFace = () => {
    [state.current.x, state.current.y] = FACE;
  };

  return (
    <div className="survey-frame" data-locked={locked || undefined}>
      <button
        type="button"
        aria-label={`${t.photoAlt}. ${t.scope.title} ${t.scope.text}`}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          aimAt(e);
          open();
        }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || !state.current.on) return;
          aimAt(e);
          sync();
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && close()}
        onPointerUp={(e) => {
          if (e.pointerType === "mouse") return;
          if (state.current.on) return close();
          aimAtFace();
          open();
          timers.current.push(window.setTimeout(close, TOUCH_STAYS));
        }}
        onFocus={(e) => {
          if (!e.currentTarget.matches(":focus-visible") || state.current.on) return;
          aimAtFace();
          open();
        }}
        onBlur={close}
        className="relative block w-full cursor-crosshair touch-manipulation overflow-hidden rounded-2xl shadow-[0_24px_48px_-20px_rgba(0,0,0,0.45)]"
      >
        <Image
          src={photo}
          alt=""
          priority
          placeholder="blur"
          sizes="(min-width: 1024px) 256px, (min-width: 768px) 224px, 144px"
          className="aspect-[4/5] h-full w-full object-cover object-top"
        />
        <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      </button>
      <div aria-hidden className="scope-message">
        <strong className="block text-sm text-brand-ink md:text-base">{t.scope.title}</strong>
        <span className="mt-0.5 block text-xs leading-5 md:text-sm">{t.scope.text}</span>
      </div>
    </div>
  );
}
