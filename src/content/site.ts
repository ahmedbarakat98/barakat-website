import type { Lang } from "@/i18n/en";

/** Change this if the site moves to its own domain. */
export const SITE_URL = "https://barakat-website.vercel.app";

/** Structured data that tells search engines who the site is about. */
export const personJsonLd = (lang: Lang, jobTitle: string) => ({
  "@context": "https://schema.org",
  "@type": "Person",
  name: lang === "ar" ? "أحمد بركات" : "Ahmed Barakat",
  alternateName: lang === "ar" ? "Ahmed Barakat" : "أحمد بركات",
  url: lang === "ar" ? `${SITE_URL}/ar` : SITE_URL,
  jobTitle,
  worksFor: { "@type": "Organization", name: "Business WorX" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Helwan University" },
  address: { "@type": "PostalAddress", addressLocality: "Cairo", addressCountry: "EG" },
  knowsAbout: ["Frontend development", "React", "Next.js", ".NET", "GIS", "QGIS", "ArcGIS", "PostGIS", "IT administration"],
  sameAs: ["https://github.com/ahmedbarakat98", "https://www.linkedin.com/in/ahmedbarakatdev/"],
});
