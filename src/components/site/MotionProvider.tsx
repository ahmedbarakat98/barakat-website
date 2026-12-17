"use client";
import { LazyMotion, MotionConfig } from "motion/react";

// The animation engine loads after the page, in its own file.
const features = () => import("./motion-features").then((f) => f.default);

export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
