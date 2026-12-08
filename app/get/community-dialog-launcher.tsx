"use client";

import { useState, type ReactNode } from "react";
import styles from "./get.module.css";
import { CommunityDialog } from "@/components/community-dialog";

export function CommunityDialogLauncher({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={styles.button}
      >
        {children}
      </button>
      <CommunityDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
