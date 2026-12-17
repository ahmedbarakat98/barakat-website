"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Dict } from "@/i18n/en";
import { introIsDone, markIntroDone } from "@/lib/ready";

type Point = { grid: [number, number]; map: [number, number]; code: [number, number]; seed: number };

const STAGE_AT = [0, 0.95, 2.3]; // story time: survey grid, contours, code
const READY_AT = 3.7;
const PACE = 1.85; // the whole story plays in about two real seconds
const MAX_WAIT = 7.4;
const EXIT = 0.8;

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** A small invented hill; its level sets become the contour lines. */
const hill = (x: number, y: number) =>
  Math.exp(-((x + 0.35) ** 2 * 3.2 + (y + 0.05) ** 2 * 6)) +
  0.8 * Math.exp(-((x - 0.5) ** 2 * 5 + (y - 0.12) ** 2 * 7)) +
  0.3 * Math.exp(-((x - 0.1) ** 2 * 9 + (y + 0.5) ** 2 * 12));

const LEVELS = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.95];

/** Marching squares: the hill's level sets as short line segments, per level. */
function contourLines() {
  const nx = 90;
  const ny = 60;
  const px = (i: number) => (i / nx - 0.5) * 3;
  const py = (j: number) => (j / ny - 0.5) * 2;
  return LEVELS.map((level) => {
    const out: number[] = [];
    for (let j = 0; j < ny; j += 1)
      for (let i = 0; i < nx; i += 1) {
        const corners = [
          [px(i), py(j)],
          [px(i + 1), py(j)],
          [px(i + 1), py(j + 1)],
          [px(i), py(j + 1)],
        ];
        const hits: number[] = [];
        for (let e = 0; e < 4; e += 1) {
          const [ax, ay] = corners[e];
          const [bx, by] = corners[(e + 1) % 4];
          const a = hill(ax, ay) - level;
          const b = hill(bx, by) - level;
          if (a < 0 === b < 0) continue;
          const k = a / (a - b);
          hits.push(ax + (bx - ax) * k, ay + (by - ay) * k);
        }
        if (hits.length >= 4) out.push(hits[0], hits[1], hits[2], hits[3]);
      }
    return out;
  });
}

function contourPoint(random: () => number): [number, number] {
  const level = LEVELS[Math.floor(random() * LEVELS.length)];
  // Start on a slope of one of the two main hills, then walk to the level.
  const side = random() < 0.55 || level > 0.75 ? -0.35 : 0.5;
  let x = side + (random() - 0.5) * 1.1;
  let y = (random() - 0.5) * 0.9;
  for (let i = 0; i < 24; i += 1) {
    const e = 0.004;
    const h = hill(x, y);
    const gx = (hill(x + e, y) - h) / e;
    const gy = (hill(x, y + e) - h) / e;
    const g = gx * gx + gy * gy + 0.02;
    const step = Math.max(-0.12, Math.min(0.12, (level - h) / g));
    x += gx * step;
    y += gy * step;
  }
  return [x, y];
}

/** Sample the glyphs "</>" into points, in units of half the text width. */
function codePoints(count: number, random: () => number): [number, number][] {
  const c = document.createElement("canvas");
  c.width = 520;
  c.height = 260;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = `700 250px ui-monospace, Menlo, Consolas, monospace`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.direction = "ltr";
  [..."</>"].forEach((ch, i) => g.fillText(ch, 260 + (i - 1) * 150, 138));
  const data = g.getImageData(0, 0, 520, 260).data;
  const inside: [number, number][] = [];
  for (let y = 0; y < 260; y += 3)
    for (let x = 0; x < 520; x += 3)
      if (data[(y * 520 + x) * 4 + 3] > 128) inside.push([(x - 260) / 260, (y - 130) / 260]);
  return Array.from({ length: count }, () =>
    inside.length ? inside[Math.floor(random() * inside.length)] : [0, 0],
  );
}

/**
 * Loading screen that tells the career in three moves: survey points are
 * collected, they settle into contour lines, then the same points write code.
 */
export default function Loader({ t }: { t: Dict["loader"] }) {
  const [gone, setGone] = useState(false);
  const [stage, setStage] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const coords = useRef<HTMLSpanElement>(null);
  const skip = useRef(false);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem("intro", "1");
    } catch {}
    document.documentElement.style.overflow = "";
    markIntroDone();
    setGone(true);
  }, []);

  useEffect(() => {
    if (introIsDone()) {
      setGone(true);
      return;
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !root.current) return finish();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = window.setTimeout(finish, 350);
      return () => clearTimeout(id);
    }

    document.documentElement.style.overflow = "hidden";
    root.current.style.animation = "none"; // JS is alive: the CSS failsafe is not needed

    const css = getComputedStyle(document.documentElement);
    const ink = css.getPropertyValue("--brand-ink").trim();
    let seed = 11;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

    let w = 0;
    let h = 0;
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener("resize", size);

    const count = w < 768 ? 620 : 1100;
    const cols = Math.round(Math.sqrt(count * 1.7));
    const rows = Math.ceil(count / cols);
    const code = codePoints(count, random);
    const points: Point[] = Array.from({ length: count }, (_, i) => ({
      grid: [((i % cols) / (cols - 1) - 0.5) * 2.5, (Math.floor(i / cols) / (rows - 1) - 0.5) * 1.5],
      map: contourPoint(random),
      code: code[i],
      seed: random(),
    }));

    const lines = contourLines();

    let raf = 0;
    let begin = 0;
    let exitAt = 0;
    let shown = 0;

    const frame = (now: number) => {
      if (!begin) begin = now;
      const time = ((now - begin) / 1000) * PACE;
      const loaded = document.readyState === "complete" || time > MAX_WAIT;
      if (!exitAt && (skip.current || (time > READY_AT && loaded))) exitAt = time;
      const out = exitAt ? (time - exitAt) / EXIT : 0;
      if (out >= 1) return finish();

      const s = time >= STAGE_AT[2] ? 2 : time >= STAGE_AT[1] ? 1 : 0;
      if (s !== shown) {
        shown = s;
        setStage(s);
      }

      const unit = Math.min(w * 0.4, h * 0.46);
      const codeUnit = Math.min(w * 0.36, h * 0.42);
      const leave = ease(out);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ink;
      const sweep = Math.min(1, time / 0.85) * 2.9 - 1.45;

      // Contours draw themselves from the summits outwards.
      const fadeLines = 1 - ease((time - STAGE_AT[2]) / 0.45);
      if (time > STAGE_AT[1] && fadeLines > 0) {
        ctx.strokeStyle = ink;
        lines.forEach((line, i) => {
          const t = ease((time - STAGE_AT[1] - 0.15 - (lines.length - i) * 0.07) / 0.5);
          if (!t) return;
          ctx.globalAlpha = t * fadeLines * (i % 3 === 0 ? 0.75 : 0.35);
          ctx.lineWidth = i % 3 === 0 ? 1.6 : 1;
          ctx.beginPath();
          for (let k = 0; k < line.length; k += 4) {
            ctx.moveTo(w / 2 + line[k] * unit, h * 0.46 + line[k + 1] * unit);
            ctx.lineTo(w / 2 + line[k + 2] * unit, h * 0.46 + line[k + 3] * unit);
          }
          ctx.stroke();
        });
      }

      for (const p of points) {
        const lag = p.seed * 0.35;
        const a = ease((time - STAGE_AT[1] - lag) / 0.75);
        const b = ease((time - STAGE_AT[2] - lag) / 0.75);
        if (a === 0 && p.grid[0] > sweep) continue;
        let x = (p.grid[0] + (p.map[0] - p.grid[0]) * a) * unit;
        let y = (p.grid[1] + (p.map[1] - p.grid[1]) * a) * unit;
        x += (p.code[0] * codeUnit - x) * b;
        y += (p.code[1] * codeUnit - y) * b;
        // leave by flying past the camera
        const z = 1 + leave * (1.5 + p.seed * 5);
        const fresh = a === 0 ? Math.max(0, 1 - (sweep - p.grid[0]) * 2.2) : 0;
        const r = (0.9 + p.seed * 0.7 + fresh * 2) * (1 + leave * 1.5);
        ctx.globalAlpha = (0.4 + p.seed * 0.45 + fresh * 0.4 + b * 0.2) * (1 - leave);
        ctx.fillRect(w / 2 + x * z - r, h * 0.46 + y * z - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
      if (time < 0.9) {
        const x = w / 2 + sweep * unit;
        ctx.globalAlpha = 0.5 * (1 - ease((time - 0.6) / 0.3));
        ctx.fillRect(x, h * 0.46 - unit * 0.82, 1, unit * 1.64);
        ctx.globalAlpha = 1;
      }

      const progress = Math.min(1, time / READY_AT);
      if (bar.current) bar.current.style.transform = `scaleX(${exitAt ? 1 : progress * 0.97})`;
      if (coords.current) {
        const k = 1 - ease(progress);
        const lat = 30.0444 + k * 1.9 * Math.cos(time * 5);
        const lng = 31.2357 + k * 2.6 * Math.sin(time * 4);
        coords.current.textContent = `${lat.toFixed(4)}° N  ${lng.toFixed(4)}° E`;
      }
      if (root.current) root.current.style.opacity = String(1 - ease((out - 0.35) / 0.65));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      document.documentElement.style.overflow = "";
    };
  }, [finish]);

  if (gone) return null;

  return (
    <div
      id="intro"
      ref={root}
      role="status"
      aria-label={t.label}
      className="fixed inset-0 z-[100] bg-background text-foreground"
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-x-6 bottom-8 mx-auto max-w-xl md:bottom-12">
        <div className="mb-3 flex items-end justify-between gap-4 text-sm">
          <span aria-hidden>{t.stages[stage]}</span>
          <span
            ref={coords}
            aria-hidden
            dir="ltr"
            className="whitespace-pre font-mono text-xs tabular-nums text-muted-foreground"
          />
        </div>
        <div className="h-0.5 overflow-hidden bg-border">
          <div ref={bar} style={{ transform: "scaleX(0)" }} className="h-full origin-left bg-brand-ink rtl:origin-right" />
        </div>
        <button
          type="button"
          onClick={() => (skip.current = true)}
          className="mx-auto mt-4 block cursor-pointer px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
        >
          {t.skip}
        </button>
      </div>
    </div>
  );
}
