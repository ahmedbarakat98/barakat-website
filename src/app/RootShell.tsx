import type { Metadata } from "next";
import "./globals.css";
import { geistMono, geistSans } from "./fonts";
import type { Dict, Lang } from "@/i18n/en";
import { personJsonLd, SITE_URL } from "@/content/site";
import { cn } from "@/lib/utils";
import Loader from "@/components/site/Loader";

/**
 * Runs before first paint: applies the saved theme and skips the loading
 * screen if it was already shown in this tab.
 */
const bootScript = `(function(){var d=document.documentElement;try{if(localStorage.getItem("theme")==="light")d.classList.remove("dark");if(sessionStorage.getItem("intro"))d.classList.add("intro-seen")}catch(e){}})()`;

export function buildMetadata(lang: Lang, t: Dict): Metadata {
  const path = lang === "ar" ? "/ar" : "/";
  return {
    metadataBase: new URL(SITE_URL),
    title: t.meta.title,
    description: t.meta.description,
    alternates: { canonical: path, languages: { en: "/", ar: "/ar", "x-default": "/" } },
    openGraph: {
      type: "website",
      url: path,
      title: t.meta.title,
      description: t.meta.description,
      locale: lang === "ar" ? "ar_EG" : "en_US",
      images: [{ url: `/og-${lang}.jpg`, width: 1200, height: 630, alt: t.meta.title }],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootShell({
  lang,
  t,
  fontClass,
  children,
}: {
  lang: Lang;
  t: Dict;
  fontClass?: string;
  children: React.ReactNode;
}) {
  return (
    <html
      lang={lang}
      dir={lang === "ar" ? "rtl" : "ltr"}
      className={cn("dark", geistSans.variable, geistMono.variable, fontClass)}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd(lang, t.timeline.items.worx.role)),
          }}
        />
        <noscript>
          <style>{`#intro{display:none!important}.reveal-word{opacity:1!important}`}</style>
        </noscript>
      </head>
      <body className="antialiased">
        <Loader t={t.loader} />
        {children}
      </body>
    </html>
  );
}
