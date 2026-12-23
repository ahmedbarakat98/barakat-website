import { Download, GraduationCap, Landmark, Mail } from "lucide-react";
import { SiGithub, SiLinkedin } from "react-icons/si";
import LogoLoop from "@/components/LogoLoop";
import { TextGenerateEffect } from "@/components/text-generate-effect";
import { techLogos } from "@/Types/logoLoop";
import type { Dict, Lang } from "@/i18n/en";
import MotionProvider from "./MotionProvider";
import Controls from "./Controls";
import HeroGlobe from "./HeroGlobe";
import CairoTimeline from "./CairoTimeline";
import Certificates from "./Certificates";
import ScrubTitle from "./ScrubTitle";
import StoryIntro from "./StoryIntro";
import StoryRail from "./StoryRail";
import ProjectSlider from "./ProjectSlider";
import PhotoCard from "./PhotoCard";
import RoleLabel from "./RoleLabel";
import certFrontend from "../../../public/frontend.png";
import certMarketing from "../../../public/digital marketing.png";
import certData from "../../../public/data analyst.png";
import certPython from "../../../public/python.png";

const EMAIL = "ahmedbarakat9850@gmail.com";

const links = [
  { label: "GitHub", href: "https://github.com/ahmedbarakat98", icon: SiGithub },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/ahmedbarakatdev/", icon: SiLinkedin },
];

const CHAPTERS = ["home", "about", "timeline", "skills", "certificates", "projects", "call"];

const wrap = "mx-auto w-full max-w-6xl px-6";

export default function HomePage({ lang, t }: { lang: Lang; t: Dict }) {
  return (
    <MotionProvider>
      <Controls lang={lang} t={t.controls} />

      <StoryRail ids={CHAPTERS} />

      <main>
        <section id="home" className="relative flex min-h-svh flex-col overflow-hidden">
          <HeroGlobe rtl={lang === "ar"} />
          <div
            className={`${wrap} relative flex flex-1 flex-col justify-center pb-6 pt-7 md:pb-20 md:pt-24 short:py-4!`}
          >
            <div className="grid grid-cols-1 gap-x-12 gap-y-7 landscape:grid-cols-[minmax(0,1fr)_auto] landscape:items-center md:grid-cols-[minmax(0,1fr)_auto] md:items-center lg:gap-x-20">
              <div className="w-28 landscape:order-2 landscape:w-36 md:order-2 md:w-56 md:landscape:w-56 lg:w-64 lg:landscape:w-64 short:w-32!">
                <PhotoCard t={t.hero} />
                <p className="mt-4 hidden justify-between gap-2 whitespace-nowrap rounded-md bg-background/75 px-2 py-1 text-xs text-muted-foreground md:flex short:hidden">
                  <span>{t.hero.place}</span>
                  <span dir="ltr" className="font-mono">
                    30.04° N, 31.24° E
                  </span>
                </p>
              </div>

              <div>
                <RoleLabel roles={t.hero.roles} />
                <h1 className="mt-4 text-[2.5rem] font-bold leading-tight max-[359px]:text-4xl md:text-5xl lg:text-6xl short:mt-1 short:text-4xl rtl:leading-[1.4]">
                  <span className="block text-lg font-normal text-muted-foreground md:text-xl">
                    {t.hero.hello}
                  </span>
                  {t.hero.first} <span className="text-brand-ink">{t.hero.last}</span>
                </h1>
                <TextGenerateEffect
                  words={t.hero.tagline}
                  className="mt-3 max-w-lg text-lg leading-relaxed md:mt-4 md:text-xl"
                />
                <div className="mt-6 flex flex-col gap-3 md:mt-9 md:gap-5 short:mt-4 short:flex-row short:items-center">
                  <div className="flex gap-3">
                    <a
                      href="/CV Ahmed Barakat.pdf"
                      download
                      className="flex h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand px-3 font-semibold text-brand-foreground transition-transform hover:scale-[1.03] sm:flex-none sm:px-7 short:px-4"
                    >
                      <Download aria-hidden className="size-4" />
                      {t.hero.cv}
                    </a>
                    <a
                      href="#call"
                      className="flex h-12 flex-1 items-center justify-center whitespace-nowrap rounded-full border border-brand-ink bg-background/60 px-3 font-semibold transition-colors hover:text-brand-ink sm:flex-none sm:px-7 short:px-4"
                    >
                      {t.hero.contact}
                    </a>
                  </div>
                  <div className="-ms-2 flex gap-2">
                    {links.map(({ label, href, icon: Icon }) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        className="p-2.5 transition-colors hover:text-brand-ink"
                      >
                        <Icon aria-hidden className="size-6" />
                      </a>
                    ))}
                    <a
                      href={`mailto:${EMAIL}`}
                      aria-label={t.contact.email}
                      className="p-2.5 transition-colors hover:text-brand-ink"
                    >
                      <Mail aria-hidden className="size-6" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <a
            href="#about"
            className="scroll-cue relative mx-auto mb-4 flex w-fit flex-col items-center gap-2 px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            {t.hero.scroll}
            <span aria-hidden className="scroll-cue-line" />
          </a>
        </section>

        <section id="about">
          <StoryIntro beats={t.story.beats} />
          <div className={`${wrap} py-24 md:py-32`}>
            <ScrubTitle>{t.education.title}</ScrubTitle>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {t.education.items.map((item) => {
                const Icon = item.icon === "degree" ? GraduationCap : Landmark;
                return (
                  <div key={item.name} className="glow-border rise rounded-2xl">
                    <div className="h-full rounded-[14px] bg-card p-7">
                      <h3 className="flex items-center gap-3 text-xl font-bold">
                        <Icon aria-hidden className="size-6 text-brand-ink" />
                        {item.name}
                      </h3>
                      <div className="mt-4 space-y-1">
                        {item.lines.map((l) => (
                          <p key={l}>{l}</p>
                        ))}
                      </div>
                      <p className="mt-4 text-sm text-muted-foreground">{item.when}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="timeline">
          <div className={`${wrap} pb-10`}>
            <ScrubTitle>{t.timeline.title}</ScrubTitle>
            <p className="mt-5 max-w-prose text-lg leading-8 text-muted-foreground">{t.timeline.intro}</p>
          </div>
          <CairoTimeline t={t.timeline} />
        </section>

        <section id="skills" className="py-24 md:py-32">
          <div className={wrap}>
            <ScrubTitle>{t.skills.title}</ScrubTitle>
            <TextGenerateEffect words={t.skills.intro} className="mt-5 max-w-prose text-lg leading-8" />
          </div>
          <div dir="ltr" className="mt-12">
            <LogoLoop
              logos={techLogos}
              speed={70}
              logoHeight={50}
              gap={56}
              pauseOnHover
              scaleOnHover
              fadeOut
              fadeOutColor="var(--background)"
              ariaLabel={t.skills.label}
            />
          </div>
        </section>

        <section id="certificates" className="overflow-x-clip">
          <Certificates t={t.certificates} images={[certPython, certData, certFrontend, certMarketing]} />
        </section>

        <section id="projects">
          <ProjectSlider t={t.projects} />
        </section>

        <section id="call" className="relative overflow-hidden border-t border-border bg-card py-24 md:py-32">
          <div className={wrap}>
            <span aria-hidden className="drop-pin" />
            <ScrubTitle>{t.contact.title}</ScrubTitle>
            <TextGenerateEffect words={t.contact.text} className="mt-5 max-w-prose text-lg leading-8" />
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-lg">
              {links.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 py-2 font-medium hover:text-brand-ink"
                >
                  <Icon aria-hidden className="size-5" />
                  {label}
                </a>
              ))}
              <a
                href={`mailto:${EMAIL}`}
                className="inline-flex items-center gap-2 py-2 font-medium hover:text-brand-ink"
              >
                <Mail aria-hidden className="size-5" />
                {t.contact.email}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card py-8 text-sm text-muted-foreground">
        <p className={wrap}>
          © {new Date().getFullYear()} {t.footer}
        </p>
      </footer>
    </MotionProvider>
  );
}
