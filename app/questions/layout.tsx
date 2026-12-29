import { DirectoryEvents } from "@/components/directory-events";
import type { ReactNode } from "react";
import { EditorialSurface } from "@/components/editorial-surface";
import styles from "./questions.module.css";

export default function QuestionsLayout({ children }: { children: ReactNode }) {
  return <EditorialSurface section="articles"><div className={styles.page} data-directory="questions"><DirectoryEvents area="questions" />{children}</div></EditorialSurface>;
}
