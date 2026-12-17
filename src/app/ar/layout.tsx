import RootShell, { buildMetadata } from "../RootShell";
import { ar } from "@/i18n/ar";
import { alexandria } from "./font";

export const metadata = buildMetadata("ar", ar);

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RootShell lang="ar" t={ar} fontClass={alexandria.variable}>
      {children}
    </RootShell>
  );
}
