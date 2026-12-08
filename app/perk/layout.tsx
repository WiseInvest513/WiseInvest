import type { ReactNode } from "react";
import { EditorialSurface } from "@/components/editorial-surface";

export default function PerkLayout({ children }: { children: ReactNode }) {
  return <EditorialSurface section="perks">{children}</EditorialSurface>;
}
