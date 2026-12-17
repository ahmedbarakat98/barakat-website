import RootShell, { buildMetadata } from "../RootShell";
import { en } from "@/i18n/en";

export const metadata = buildMetadata("en", en);

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RootShell lang="en" t={en}>
      {children}
    </RootShell>
  );
}
