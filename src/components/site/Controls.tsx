"use client";
import { Languages, Moon, Sun } from "lucide-react";
import type { Dict, Lang } from "@/i18n/en";

const button =
  "flex h-11 cursor-pointer items-center justify-center rounded-full border border-border bg-card/85 text-foreground backdrop-blur transition-colors hover:border-brand-ink";

export default function Controls({ lang, t }: { lang: Lang; t: Dict["controls"] }) {
  const toggleTheme = () => {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  };

  // Land on the same section in the other language.
  const keepSection = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const here = [...document.querySelectorAll<HTMLElement>("main section[id]")]
      .filter((s) => s.getBoundingClientRect().top < window.innerHeight * 0.4)
      .pop();
    const path = lang === "ar" ? "/" : "/ar";
    e.currentTarget.href = here && here.id !== "home" ? `${path}#${here.id}` : path;
  };

  return (
    <div className="fixed end-4 top-4 z-40 flex gap-2 md:end-6 md:top-6">
      {/* A plain link: each language is its own document with its own lang and dir. */}
      <a
        href={lang === "ar" ? "/" : "/ar"}
        hrefLang={lang === "ar" ? "en" : "ar"}
        lang={lang === "ar" ? "en" : "ar"}
        onClick={keepSection}
        className={`${button} w-11`}
      >
        <Languages aria-hidden className="size-5" />
        <span className="sr-only">{t.otherLang}</span>
      </a>
      <button type="button" onClick={toggleTheme} className={`${button} w-11`}>
        <Sun aria-hidden className="hidden size-5 dark:block" />
        <Moon aria-hidden className="size-5 dark:hidden" />
        <span className="sr-only dark:hidden">{t.toDark}</span>
        <span className="sr-only hidden dark:block">{t.toLight}</span>
      </button>
    </div>
  );
}
