import type { ReactNode } from "react";
import styles from "./directory-intro.module.css";

type DirectoryIntroProps = {
  title: string;
  icon: string;
  meta?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
};

export function DirectoryIntro({ title, icon, meta, description, actions, children }: DirectoryIntroProps) {
  return (
    <header className={styles.intro}>
      <div className={styles.top}>
        <div className={styles.identity}>
          <img src={icon} width={56} height={56} alt="" className={styles.icon} />
          <div>
            <div className={styles.heading}>
              <h1>{title}</h1>
              {meta && <span>{meta}</span>}
            </div>
            {description && <p>{description}</p>}
          </div>
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {children}
    </header>
  );
}
