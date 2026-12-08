import type { ReactNode } from "react";
import { AdminNav } from "@/app/admin/admin-nav";
import styles from "./admin.module.css";

export function AdminShell({ children, role = "ADMIN" }: { children: ReactNode; role?: string }) {
  return (
    <div className={styles.shell}>
      <div className={styles.layout}>
        <aside className={styles.rail}>
          <AdminNav role={role} />
        </aside>
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
