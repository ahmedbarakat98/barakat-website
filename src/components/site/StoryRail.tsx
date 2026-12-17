"use client";
import { useEffect, useRef } from "react";
import { onScrollFrame } from "@/lib/scroll";

/** The route through the story: a line that fills as you scroll, with a stop per chapter. */
export default function StoryRail({ ids }: { ids: string[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const stops = Array.from(el.querySelectorAll<HTMLElement>("[data-stop]"));
    return onScrollFrame(() => {
      const mid = window.innerHeight * 0.5;
      let at = 0;
      ids.forEach((id, i) => {
        const r = document.getElementById(id)?.getBoundingClientRect();
        if (r && r.top <= mid) at = i + Math.min(1, (mid - r.top) / r.height);
      });
      const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const p = end ? 1 : Math.min(1, at / (ids.length - 1));
      el.style.setProperty("--p", p.toFixed(4));
      stops.forEach((s, i) => s.toggleAttribute("data-on", i / (ids.length - 1) <= p + 0.001));
    });
  }, [ids]);

  return (
    <div ref={root} aria-hidden className="story-rail">
      <span className="story-rail-fill" />
      {ids.map((id, i) => (
        <span key={id} data-stop className="story-stop" style={{ "--at": i / (ids.length - 1) } as React.CSSProperties} />
      ))}
    </div>
  );
}
