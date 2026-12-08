import type { ReactNode } from "react";
import { EditorialSurface } from "@/components/editorial-surface";

export default function PlatformsLayout({ children }: { children: ReactNode }) {
  return <EditorialSurface section="articles">{children}</EditorialSurface>;
}
