import type { StaticImageData } from "next/image";
import edge from "../../public/12345.png";
import maxab from "../../public/mxb.jpg";
import foodica from "../../public/logo white.png";
import etqan from "../../public/Etqan.png";
import worx from "../../public/business worx.png";

export type PlaceId = "maspero" | "katameya" | "maadi" | "zahraa" | "aburawash" | "mohandessin";
export type JobId = "hassanallam" | "edgepro" | "maxab1" | "maxab2" | "etqan" | "foodica" | "worx";

/** District centres, [longitude, latitude]. Approximate on purpose. */
export const places: Record<PlaceId, [number, number]> = {
  maspero: [31.2347, 30.0533],
  katameya: [31.394, 29.987],
  maadi: [31.262, 29.96],
  zahraa: [31.317, 29.967],
  aburawash: [31.083, 30.043],
  mohandessin: [31.2, 30.056],
};

export type Job = {
  id: JobId;
  year: string;
  place: PlaceId;
  url?: string;
  logo?: StaticImageData;
  /** Background the logo was designed for. */
  logoBg?: string;
};

export const jobs: Job[] = [
  { id: "hassanallam", year: "2021", place: "maspero" },
  { id: "edgepro", year: "2022", place: "katameya", url: "https://edge-pro.com/", logo: edge, logoBg: "#ffffff" },
  { id: "maxab1", year: "2023", place: "maadi", url: "https://www.maxab.io/", logo: maxab, logoBg: "#3577bd" },
  { id: "maxab2", year: "2024", place: "maadi", url: "https://www.maxab.io/", logo: maxab, logoBg: "#3577bd" },
  { id: "etqan", year: "2024", place: "zahraa", url: "https://etqan-egy.com/", logo: etqan, logoBg: "#ffffff" },
  { id: "foodica", year: "2026", place: "aburawash", url: "https://foodica-web-site.vercel.app/", logo: foodica, logoBg: "#15120c" },
  { id: "worx", year: "2026", place: "mohandessin", logo: worx, logoBg: "#ffffff" },
];
