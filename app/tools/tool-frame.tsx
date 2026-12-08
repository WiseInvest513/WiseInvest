import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Calculator, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./tool-appearance.module.css";

export function ToolFrame({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={cn(styles.frame, wide && styles.wide)}>
      <Link href="/tools" className={styles.back}>
        <ArrowLeft size={15} aria-hidden="true" />
        工具箱
      </Link>
      {children}
    </div>
  );
}

export function ToolHeading({
  title,
  description,
  icon: Icon = Calculator,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
}) {
  return (
    <header className={`${styles.hero} mb-5`}>
      <span className={styles.heroIcon}><Icon size={22} aria-hidden="true" /></span>
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
    </header>
  );
}
