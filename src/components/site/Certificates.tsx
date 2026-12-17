"use client";
import { useRef } from "react";
import { CardStack } from "@/components/card-stack";
import type { StaticImageData } from "next/image";
import type { Dict } from "@/i18n/en";
import { usePinnedIndex } from "@/lib/scroll";
import { cn } from "@/lib/utils";
import ScrubTitle from "./ScrubTitle";

/** Each scroll step deals the next certificate off the stack. */
export default function Certificates({ t, images }: { t: Dict["certificates"]; images: StaticImageData[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [active] = usePinnedIndex(ref, images.length);

  return (
    <div ref={ref}>
      <div className="sticky top-0 flex min-h-svh items-center pb-8 pt-20 md:pb-20 md:pt-24 short:py-4">
        <div className="mx-auto w-full max-w-6xl px-6">
          <ScrubTitle>{t.title}</ScrubTitle>
          <div className="mt-8 grid grid-cols-1 items-center gap-6 md:mt-14 lg:grid-cols-[1fr_auto] lg:gap-16 short:mt-2 short:grid-cols-[1fr_auto] short:gap-8">
            <ol className="order-2 max-w-prose lg:order-1 short:order-1 lg:space-y-5">
              {t.items.map((c, i) => (
                <li
                  key={c.name}
                  className={cn(
                    "border-s-2 ps-5 transition-colors duration-300",
                    i === active ? "border-brand-ink" : "border-border max-lg:sr-only",
                  )}
                >
                  <h3
                    className={cn(
                      "text-lg font-bold transition-colors duration-300",
                      i === active ? "text-brand-ink" : "text-muted-foreground",
                    )}
                  >
                    {c.name}
                  </h3>
                  <p className={cn("mt-1 leading-7", i !== active && "lg:sr-only")}>{c.text}</p>
                </li>
              ))}
            </ol>
            <div className="order-1 lg:order-2 short:order-2">
              <CardStack
                active={active}
                items={images.map((src, i) => ({ id: i, src, alt: t.items[i].alt }))}
              />
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden style={{ height: `${images.length * 55}svh` }} />
    </div>
  );
}
