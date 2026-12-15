import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDown, ArrowRight, BookOpen, ChevronRight, type LucideIcon } from "lucide-react";
import { siteConfig } from "@/lib/config";
import styles from "./crypto/crypto-learning.module.css";

type LearningTone = "blue" | "green" | "orange" | "red";

type LearningDestination = { label: string; href: string };

export type LearningPageContent = {
  href: string;
  breadcrumb: string;
  title: ReactNode;
  answer: ReactNode;
  roles: readonly { label: string; explanation: string }[];
  diagram: {
    title: ReactNode;
    caption: string;
    note: string;
    steps: readonly {
      title: string;
      location: string;
      icon: LucideIcon;
      tone: LearningTone;
      field: string;
      value: string;
      statusIcon?: LucideIcon | null;
      explanation: string;
    }[];
  };
  actions: readonly [LearningDestination, LearningDestination];
  next: { description: string; links: readonly LearningDestination[] };
};

export function learningMetadata(href: string, title: string, description: string): Metadata {
  const canonical = siteConfig.url(href);
  const pageTitle = `${title} | ${siteConfig.name}`;
  return {
    title: pageTitle,
    description,
    alternates: { canonical },
    openGraph: { title: pageTitle, description, url: canonical, type: "website" },
    twitter: { title: pageTitle, description },
  };
}

export function LearningLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link className={styles.textLink} href={href} prefetch={false} data-list-lift="row">
      {children}<ArrowRight size={15} aria-hidden="true" />
    </Link>
  );
}

export function LearningLesson({ id, title, icon: Icon, tone, children }: {
  id: string;
  title: string;
  icon: LucideIcon;
  tone: LearningTone;
  children: ReactNode;
}) {
  return (
    <section className={styles.section} aria-labelledby={`${id}-title`} id={id}>
      <h2 id={`${id}-title`}><span data-site-tile data-sample-tone={tone}><Icon aria-hidden="true" /></span>{title}</h2>
      <div className={styles.lesson} data-site-panel>{children}</div>
    </section>
  );
}

export function LearningPage({ content, children }: { content: LearningPageContent; children: ReactNode }) {
  const { breadcrumb, href, title, answer, roles, diagram, actions, next } = content;
  const [firstAction, secondAction] = actions;
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "首页", item: siteConfig.url("/") },
      { "@type": "ListItem", position: 2, name: breadcrumb, item: siteConfig.url(href) },
    ],
  };

  return (
    <div data-site-canvas>
      <div className={styles.page}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs).replace(/</g, "\\u003c") }} />
        <nav className={styles.breadcrumb} aria-label="面包屑">
          <Link href="/" prefetch={false}>首页</Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page">{breadcrumb}</span>
        </nav>

        <div className={styles.hero} data-site-panel>
          <header className={styles.intro}>
            <h1>{title}</h1>
            <p className={styles.answer}>{answer}</p>
            <dl className={styles.roles}>
              {roles.map(({ label, explanation }) => (
                <div key={label}><dt>{label}</dt><dd>{explanation}</dd></div>
              ))}
            </dl>
          </header>

          <div className={styles.heroActions}>
            <a className={styles.primary} data-site-action href={firstAction.href}>{firstAction.label}<ArrowDown size={15} aria-hidden="true" /></a>
            <a className={styles.textLink} href={secondAction.href}>{secondAction.label}<ArrowDown size={15} aria-hidden="true" /></a>
          </div>

          <figure className={styles.diagram} aria-labelledby="learning-example-title">
            <figcaption className={styles.diagramHeader}>
              <h2 id="learning-example-title">{diagram.title}</h2>
              <span className={styles.exampleLabel}>教学示意</span>
              <p>{diagram.caption}</p>
            </figcaption>
            <ol className={styles.timeline}>
              {diagram.steps.map(({ title: stepTitle, location, icon: Icon, tone, field, value, statusIcon: StatusIcon, explanation }) => (
                <li className={styles.step} key={stepTitle} data-sample-tone={tone}>
                  <span className={styles.stepIcon} data-site-tile><Icon aria-hidden="true" /></span>
                  <div className={styles.record}>
                    <div className={styles.recordHeader}>
                      <h3>{stepTitle}</h3>
                      <span className={styles.location}>{location}</span>
                    </div>
                    <dl className={styles.field}>
                      <dt>{field}</dt>
                      <dd>{StatusIcon && <StatusIcon size={13} aria-hidden="true" />}{value}</dd>
                    </dl>
                    <p>{explanation}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className={styles.diagramNote}>{diagram.note}</p>
          </figure>
        </div>

        {children}

        <nav id="continue-learning" className={styles.continue} aria-label="继续学习" data-site-panel>
          <span data-site-tile data-sample-tone="blue"><BookOpen aria-hidden="true" /></span>
          <div><h2>继续学习</h2><p>{next.description}</p></div>
          <div className={styles.readMore}>
            {next.links.map(({ href: nextHref, label }) => <LearningLink key={nextHref} href={nextHref}>{label}</LearningLink>)}
          </div>
        </nav>
      </div>
    </div>
  );
}
