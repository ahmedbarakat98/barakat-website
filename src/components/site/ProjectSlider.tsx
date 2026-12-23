"use client";
import { useEffect, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import { ArrowLeft, ArrowRight, ArrowUpRight, Download } from "lucide-react";
import { projects } from "@/content/projects";
import type { Dict } from "@/i18n/en";
import { Button } from "@/components/button";
import { canRun3D } from "@/three/canRun3D";
import { usePinnedIndex } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import ScrubTitle from "./ScrubTitle";

export default function ProjectSlider({ t }: { t: Dict["projects"] }) {
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [index, goTo] = usePinnedIndex(root, projects.length);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reveal = useRef<(index: number) => void>(() => {});

  const project = projects[index];
  const text = t.items[project.id];
  const isApp = project.url.endsWith(".apk");
  const action = isApp ? t.download : t.open;

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The reader may already be on a later slide when the 3D finishes loading.
  const indexRef = useRef(index);
  useEffect(() => {
    indexRef.current = index;
    reveal.current(index);
  }, [index]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !visible || !canRun3D()) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (reveal.current.name === "play") return;
    let cancelled = false;
    Promise.all([import("@/three/stage"), import("@/three/reveal")])
      .then(async ([{ createStage }, { createReveal }]) => {
        // Same optimised files next/image serves.
        const scene = createReveal(
          projects.map((p) => getImageProps({ src: p.image, alt: "", width: 1200, height: 675 }).props.src),
        );
        await scene.load(() => indexRef.current);
        if (cancelled) return scene.dispose();
        const stage = createStage(canvas, scene, { onFirstFrame: () => setReady(true) });
        destroy.current = stage.destroy;
        reveal.current = function play(i: number) {
          scene.show(i);
          stage.wake();
        };
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const destroy = useRef<() => void>(() => {});
  useEffect(
    () => () => {
      destroy.current();
      reveal.current = () => {};
    },
    [],
  );

  return (
    <div ref={root}>
      <div className="sticky top-0 flex min-h-svh items-center pb-8 pt-20 md:pb-20 md:pt-24 short:py-4">
        <div className="mx-auto w-full max-w-6xl px-6">
          <ScrubTitle>{t.title}</ScrubTitle>
          <div className="mt-6 grid grid-cols-1 items-center gap-5 lg:mt-10 short:mt-3 short:grid-cols-2 short:gap-6 lg:grid-cols-[minmax(0,8fr)_minmax(0,5fr)] lg:gap-12">
            <a
              href={project.url}
              download={isApp}
              target={isApp ? undefined : "_blank"}
              rel="noopener noreferrer"
              aria-label={`${action}: ${text.name}`}
              className="relative block aspect-video overflow-hidden rounded-2xl border border-border bg-card"
            >
              {projects.map((p, i) => (
                <Image
                  key={p.id}
                  src={p.image}
                  alt={i === index ? t.items[p.id].name : ""}
                  fill
                  sizes="(min-width: 1152px) 680px, 100vw"
                  className={cn(
                    "object-cover object-top transition-opacity duration-500",
                    i === index ? "opacity-100" : "opacity-0",
                  )}
                />
              ))}
              <canvas
                ref={canvasRef}
                aria-hidden
                className={cn("absolute inset-0 h-full w-full", ready ? "opacity-100" : "opacity-0")}
              />
            </a>
            <div>
              <div aria-live="polite" className="min-h-44 lg:min-h-56 short:min-h-0">
                <h3 className="text-2xl font-bold">{text.name}</h3>
                <p className="mt-1 text-muted-foreground">{text.kind}</p>
                <p className="mt-3 leading-7">{text.text}</p>
                <a
                  href={project.url}
                  download={isApp}
                  target={isApp ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  className={cn(
                    "mt-3 inline-flex items-center font-medium",
                    isApp
                      ? "h-11 gap-2 rounded-full bg-brand px-6 text-brand-foreground transition-transform hover:scale-[1.03]"
                      : "gap-1 py-2 text-brand-ink hover:underline",
                  )}
                >
                  {isApp && <Download aria-hidden className="size-4" />}
                  {action}
                  {!isApp && <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />}
                </a>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-11 cursor-pointer rounded-full"
                  disabled={index === 0}
                  onClick={() => goTo(index - 1)}
                  aria-label={t.prev}
                >
                  <ArrowLeft className="size-4 rtl:rotate-180" />
                </Button>
                <Button
                  size="icon"
                  className="size-11 cursor-pointer rounded-full"
                  disabled={index === projects.length - 1}
                  onClick={() => goTo(index + 1)}
                  aria-label={t.next}
                >
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Button>
                <span dir="ltr" className="font-mono text-sm tabular-nums text-muted-foreground">
                  {index + 1} / {projects.length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden style={{ height: `${projects.length * 75}svh` }} />
    </div>
  );
}
