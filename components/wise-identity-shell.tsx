import type { ReactNode } from "react";
import { KeyRound, type LucideIcon } from "lucide-react";
import styles from "./wise-identity-shell.module.css";

type IdentityFeature = {
  icon: LucideIcon;
  tone: "blue" | "green" | "orange";
  title: string;
  description: string;
};

export function WiseIdentityShell({
  title,
  description,
  formTitle,
  formDescription,
  features,
  children,
}: {
  title: string;
  description: string;
  formTitle: string;
  formDescription: string;
  features: IdentityFeature[];
  children: ReactNode;
}) {
  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <header className={styles.intro}>
          <div className={styles.brand}>
            <span className={styles.icon} data-sample-tone="blue"><KeyRound aria-hidden size={20} /></span>
            Wise ID
          </div>
          <h1>{title}</h1>
          <p>{description}</p>
        </header>

        <section className={styles.formCard} aria-labelledby="identity-form-title">
          <header>
            <h2 id="identity-form-title">{formTitle}</h2>
            <p>{formDescription}</p>
          </header>
          {children}
        </section>

        <ul className={styles.features}>
          {features.map(({ icon: Icon, tone, title: featureTitle, description: featureDescription }) => (
            <li key={featureTitle} data-sample-tone={tone}>
              <span className={styles.icon}><Icon aria-hidden size={17} /></span>
              <div>
                <strong>{featureTitle}</strong>
                <p>{featureDescription}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
