"use client";
import { useEffect, useRef, useState } from "react";
import * as m from "motion/react-m";
import { useInView } from "motion/react";
import { onIntroDone } from "@/lib/ready";
import { cn } from "@/lib/utils";

/** Words fade in one after another, once the text is actually on screen. */
export const TextGenerateEffect = ({ words, className }: { words: string; className?: string }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => onIntroDone(() => setIntroDone(true)), []);

  return (
    <p ref={ref} className={cn(className)}>
      {words.split(" ").map((word, i) => (
        <m.span
          key={i}
          className="reveal-word"
          initial={{ opacity: 0 }}
          animate={{ opacity: inView && introDone ? 1 : 0 }}
          transition={{ duration: 0.6, delay: Math.min(i * 0.06, 1.2) }}
        >
          {word}{" "}
        </m.span>
      ))}
    </p>
  );
};
