import { cn } from "@/lib/utils";
import styles from "./wise-wordmark.module.css";

/** Outlined brand lettering; no font request or layout shift. */
export function WiseWordmark({ className }: { className?: string }) {
  return (
    <img
      src="/images/brand/wise-invest-wordmark.svg?v=orbit-c2"
      alt="Wise Invest"
      width="150"
      height="24"
      className={cn(styles.wordmark, className)}
    />
  );
}
