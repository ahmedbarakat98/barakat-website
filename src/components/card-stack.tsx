"use client";
import * as m from "motion/react-m";
import Image, { type StaticImageData } from "next/image";

type Card = { id: number; src: StaticImageData; alt: string };

/** A stack of cards. Cards before `active` have been dealt away. */
export const CardStack = ({
  items,
  active,
  offset = 15,
  scaleFactor = 0.04,
}: {
  items: Card[];
  active: number;
  offset?: number;
  scaleFactor?: number;
}) => (
  <div className="relative mx-auto mt-6 aspect-[4/3] w-full max-w-[min(24rem,46svh)] md:max-w-sm lg:w-[26rem] lg:max-w-md short:w-60! short:max-w-none!">
    {items.map((card, i) => {
      const depth = i - active;
      const dealt = depth < 0;
      return (
        <m.div
          key={card.id}
          aria-hidden={depth !== 0}
          className="absolute inset-x-0 h-full overflow-hidden rounded-2xl border border-border bg-white p-3 shadow-xl"
          style={{ transformOrigin: "top center", zIndex: items.length - i }}
          initial={false}
          animate={{
            y: dealt ? 60 : depth * -offset,
            x: dealt ? -70 : 0,
            rotate: dealt ? -9 : 0,
            opacity: dealt ? 0 : 1,
            scale: dealt ? 0.96 : 1 - depth * scaleFactor,
          }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="relative h-full w-full">
            <Image src={card.src} alt={card.alt} fill sizes="(min-width: 1024px) 416px, 100vw" className="object-contain" />
          </div>
        </m.div>
      );
    })}
  </div>
);
