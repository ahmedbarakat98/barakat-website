"use client";
import { useEffect, useRef, useState } from "react";
import type { Dict } from "@/i18n/en";
import { onScrollFrame } from "@/lib/scroll";
import { canRun3D } from "@/three/canRun3D";
import { cn } from "@/lib/utils";

/** Chapter one: text scrolls by while the point cloud behind it changes shape. */
export default function StoryIntro({ beats }: { beats: Dict["story"]["beats"] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canRun3D()) return;
    let cancelled = false;
    let cleanup = () => {};
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        Promise.all([import("@/three/stage"), import("@/three/story")])
          .then(([{ createStage }, { createStory }]) => {
            if (cancelled) return;
            const lite = window.innerWidth < 768;
            const story = createStory({ lite, rtl: document.documentElement.dir === "rtl" });
            const stage = createStage(canvas, story, { onFirstFrame: () => setReady(true), lite });
            const off = onScrollFrame(() => {
              const list = listRef.current;
              if (!list) return;
              const r = list.getBoundingClientRect();
              const step = r.height / beats.length;
              const p = Math.max(
                0,
                Math.min(beats.length - 1, (window.innerHeight / 2 - r.top) / step - 0.5),
              );
              story.progress(p);
              stage.wake();
            });
            cleanup = () => {
              off();
              stage.destroy();
            };
          })
          .catch(() => {}); // the words tell the story on their own
      },
      { rootMargin: "300px" },
    );
    near.observe(canvas);
    return () => {
      cancelled = true;
      near.disconnect();
      cleanup();
    };
  }, [beats.length]);

  return (
    <div className="relative">
      <div aria-hidden className="sticky top-0 h-svh overflow-hidden">
        <canvas
          ref={canvasRef}
          className={cn(
            "h-full w-full transition-opacity duration-1000 [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_86%,transparent)]",
            ready ? "opacity-100" : "opacity-0",
          )}
        />
      </div>
      <ol ref={listRef} className="relative -mt-[100svh] mx-auto w-full max-w-6xl px-6">
        {beats.map((beat) => (
          <li
            key={beat.title}
            className="flex min-h-svh items-end pb-[8svh] landscape:min-h-[120svh] landscape:items-center landscape:pb-0"
          >
            <div className="rounded-2xl bg-background/80 p-5 backdrop-blur-sm landscape:max-w-[min(28rem,42vw)] landscape:bg-transparent landscape:p-0 landscape:backdrop-blur-none">
              <h2 className="text-3xl font-bold max-[359px]:text-2xl text-balance rtl:leading-[1.4] md:text-4xl rtl:md:leading-[1.4] short:text-2xl">{beat.title}</h2>
              <p className="mt-4 text-lg leading-8 max-[389px]:mt-2 max-[389px]:text-base max-[389px]:leading-7 short:mt-2 short:text-base short:leading-7 text-muted-foreground">{beat.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
