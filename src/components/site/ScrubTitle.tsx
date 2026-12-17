"use client";
import { useEffect, useRef } from "react";
import { onScrollFrame } from "@/lib/scroll";

/** Chapter line whose words light up one by one as it scrolls into place. */
export default function ScrubTitle({ children, className = "" }: { children: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const words = Array.from(el.children) as HTMLElement[];
    return onScrollFrame(() => {
      const vh = window.innerHeight;
      const top = el.getBoundingClientRect().top;
      if (top > vh * 1.2 || top < -vh) return;
      const p = (vh * 0.92 - top) / (vh * 0.42);
      words.forEach((w, i) => {
        const t = Math.max(0, Math.min(1, p * (words.length + 1) - i));
        w.style.opacity = String(0.18 + 0.82 * t);
      });
    });
  }, []);

  return (
    <h2 ref={ref} className={`max-w-3xl text-3xl font-bold leading-tight text-balance sm:text-4xl md:text-5xl short:text-2xl md:leading-tight rtl:leading-[1.4] ${className}`}>
      {children.split(" ").map((word, i) => (
        <span key={i}>{word} </span>
      ))}
    </h2>
  );
}
