import type { ReactNode } from "react";
import { EditorialSurface } from "@/components/editorial-surface";

export default function GetLayout({ children }: { children: ReactNode }) {
  return <EditorialSurface section="perks">{children}</EditorialSurface>;
}
