"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, MapPin } from "lucide-react";
import { jobs, places } from "@/content/timeline";
import type { Dict } from "@/i18n/en";
import { canRun3D } from "@/three/canRun3D";
import { cn } from "@/lib/utils";

export default function CairoTimeline({ t }: { t: Dict["timeline"] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const goTo = useRef<(index: number) => void>(() => {});
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);

  // The entry nearest the reading line is the active one.
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const line = window.innerHeight * (window.innerWidth < 768 ? 0.66 : 0.5);
      let best = 0;
      let bestDistance = Infinity;
      Array.from(listRef.current?.children ?? []).forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const d = Math.max(r.top - line, line - r.bottom, 0);
        if (d < bestDistance) {
          bestDistance = d;
          best = i;
        }
      });
      if (best !== activeRef.current) {
        activeRef.current = best;
        setActive(best);
        goTo.current(best);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Load the map only when the section is close.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canRun3D()) return;
    let cancelled = false;
    let cleanup = () => {};
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        Promise.all([import("@/three/stage"), import("@/three/cairo")])
          .then(([{ createStage }, { createCairo }]) => {
            if (cancelled) return;
            const cairo = createCairo(jobs.map((j) => places[j.place]));
            cairo.onLabel((x, y) => {
              const el = labelRef.current;
              if (el) el.style.transform = `translate(${x * canvas.clientWidth}px, ${y * canvas.clientHeight}px) translate(-50%, -100%)`;
            });
            cairo.goTo(activeRef.current);
            const stage = createStage(canvas, cairo, { onFirstFrame: () => setReady(true), lite: window.innerWidth < 768, glow: 0.17 });
            goTo.current = (i) => {
              cairo.goTo(i);
              stage.wake();
            };
            cleanup = () => {
              goTo.current = () => {};
              stage.destroy();
            };
          })
          .catch(() => {});
      },
      { rootMargin: "600px" },
    );
    near.observe(canvas);
    return () => {
      cancelled = true;
      near.disconnect();
      cleanup();
    };
  }, []);

  const place = jobs[active].place;
  const [lng, lat] = places[place];

  return (
    <div className="md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="sticky top-0 z-10 h-[40svh] overflow-hidden border-b border-border bg-background md:order-2 md:h-svh md:border-0">
        <div className="map-grid absolute inset-0" hidden={ready} />
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t.mapLabel}
          className={cn(
            "absolute inset-0 h-full w-full transition-opacity duration-700 md:[mask-composite:intersect] md:[mask-image:linear-gradient(to_bottom,transparent_6%,black_26%,black_85%,transparent),linear-gradient(to_right,transparent,black_16%,black_84%,transparent)]",
            ready ? "opacity-100" : "opacity-0",
          )}
        />
        <div
          ref={labelRef}
          aria-hidden
          className={cn("absolute left-0 top-0 will-change-transform", !ready && "!transform-none inset-0 flex items-center justify-center")}
        >
          <div className="whitespace-nowrap rounded-lg border border-border bg-card/90 px-3 py-1.5 text-center text-sm font-semibold shadow-lg">
            {t.places[place]}
            <span dir="ltr" className="block font-mono text-[11px] font-normal text-muted-foreground">
              {lat.toFixed(2)}° N, {lng.toFixed(2)}° E
            </span>
          </div>
        </div>
        <p className="absolute bottom-2 end-3 text-[11px] text-muted-foreground md:bottom-6 md:end-6">{t.mapCredit}</p>
      </div>

      <ol ref={listRef} className="px-6 md:ps-10 lg:ps-16">
        {jobs.map((job, i) => {
          const item = t.items[job.id];
          const [x, y] = places[job.place];
          return (
            <li
              key={job.id}
              className={cn(
                "group flex min-h-[56svh] flex-col justify-center py-12 md:min-h-[85svh] md:max-w-xl",
                i === active ? "is-active" : "",
              )}
            >
              <p className="text-5xl font-bold tabular-nums text-brand-ink transition-colors duration-500 md:text-7xl md:text-muted-foreground/70 md:group-[.is-active]:text-brand-ink">{job.year}</p>
              <h3 className="mt-4 text-2xl font-bold text-balance">{item.role}</h3>
              <p className="mt-1 text-lg">{item.company}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.when}</p>
              <p className="mt-4 leading-7 text-muted-foreground">{item.text}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 text-sm font-medium">
                {job.logo && (
                  <span className="flex h-14 w-28 items-center justify-center overflow-hidden rounded-xl border border-border p-2" style={{ background: job.logoBg }}>
                    <Image src={job.logo} alt={item.company} sizes="112px" className="h-full w-full object-contain" />
                  </span>
                )}
                {job.url && (
                  <a href={job.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 py-2 hover:text-brand-ink">
                    {t.visit}
                    <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
                  </a>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${y},${x}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 py-2 hover:text-brand-ink"
                >
                  <MapPin aria-hidden className="size-4" />
                  {t.openMap}
                </a>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
