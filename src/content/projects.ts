import etqanWeb from "../../public/ETQAN WEB.png";
import foodicaWeb from "../../public/fOODICA WEB.png";
import systemArchitect from "../../public/system-architect.jpg";

export const projects = [
  { id: "etqan", image: etqanWeb, url: "https://etqan-five.vercel.app/" },
  { id: "foodica", image: foodicaWeb, url: "https://foodica-web-site.vercel.app/" },
  { id: "systemArchitect", image: systemArchitect, url: "/system-architect.apk" },
] as const;
