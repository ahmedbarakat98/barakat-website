"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Dict } from "@/i18n/en";
import photo from "../../../public/barakat.jpg";

const TOUCH_STAYS = 4500;

/** Hover, tap or focus the photo: a message pops up beside it. */
export default function PhotoCard({ t }: { t: Dict["hero"] }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const show = (on: boolean) => {
    clearTimeout(timer.current);
    setOpen(on);
  };

  return (
    <div className="survey-frame" data-open={open || undefined}>
      <button
        type="button"
        aria-label={`${t.photoAlt}. ${t.message.title} ${t.message.text}`}
        onPointerEnter={(e) => e.pointerType === "mouse" && show(true)}
        onPointerLeave={(e) => e.pointerType === "mouse" && show(false)}
        onPointerUp={(e) => {
          if (e.pointerType === "mouse") return;
          show(!open);
          if (!open) timer.current = window.setTimeout(setOpen, TOUCH_STAYS, false);
        }}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && show(true)}
        onBlur={() => show(false)}
        className="relative block w-full touch-manipulation overflow-hidden rounded-2xl shadow-[0_24px_48px_-20px_rgba(0,0,0,0.45)]"
      >
        <Image
          src={photo}
          alt=""
          priority
          placeholder="blur"
          sizes="(min-width: 1024px) 256px, (min-width: 768px) 224px, 144px"
          className="aspect-[4/5] h-full w-full object-cover object-top"
        />
      </button>
      <div aria-hidden className="photo-message">
        <strong className="block text-sm text-brand-ink md:text-base">{t.message.title}</strong>
        <span className="mt-0.5 block text-xs leading-5 md:text-sm">{t.message.text}</span>
      </div>
    </div>
  );
}
