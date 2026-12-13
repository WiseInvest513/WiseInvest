import type { ReactNode } from "react";
import { EditorialSurface } from "@/components/editorial-surface";

export default function ChangelogLayout({ children }: { children: ReactNode }) {
  return <EditorialSurface section="changelog">{children}</EditorialSurface>;
}
