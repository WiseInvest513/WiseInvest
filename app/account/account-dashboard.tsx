import type { ReactNode } from "react";
import Link from "next/link";
import type { AccountPreviewData, AccountSection } from "./account-model";
import type { getAccountDashboardCatalog } from "./account-dashboard-data";
import { ReadingSpace } from "./reading-space";
import { AccountProfileSummary } from "./account-profile-summary";
import { AccountProfileLearning } from "./account-profile-learning";
import { AccountFollowUpdates } from "./account-follow-updates";
import { AccountHomeMembership, type AccountHomeMembershipDetails } from "./account-home-membership";
import { AccountUpdatesPanel } from "./account-site-updates";
import { AccountSectionShell, accountDirectoryLabel, accountDisplayName, type AccountDirectoryPerson } from "./account-section-shell";
import styles from "./account-dashboard.module.css";
import homeStyles from "./account-home.module.css";

type AccountPerson = AccountDirectoryPerson & { createdAt?: Date; image?: string | null };

export function AccountDashboard({
  person, section, data, basePath = "/account", preview, previewResume, contact, membership,
}: {
  person: AccountPerson;
  section: AccountSection;
  data: ReturnType<typeof getAccountDashboardCatalog>;
  basePath?: string;
  preview?: AccountPreviewData;
  previewResume?: { articleId: string; href: string; heading: string | null; cover?: string };
  contact?: ReactNode;
  membership?: AccountHomeMembershipDetails;
}) {
  const name = accountDisplayName(person);
  return (
    <AccountSectionShell person={person} active={section} basePath={basePath} preview={Boolean(preview)}>
      <header className={styles.header}>
        <div>
          {section !== "profile" && <Link className={styles.back} href={basePath}>个人中心</Link>}
          <h1>{section === "profile" ? "个人中心" : accountDirectoryLabel(section)}</h1>
        </div>
        {preview && <span className={styles.preview}>本地演示数据</span>}
      </header>
      {section === "profile" ? (
        <div className={homeStyles.home}>
          <AccountProfileSummary name={name} wiseUserId={person.wiseUserId} email={person.email}
            createdAt={person.createdAt} image={person.image} membershipTier={person.membershipTier} preview={Boolean(preview)} />
          <div className={homeStyles.primary} data-account-home-primary>
            <AccountProfileLearning catalog={data.catalog} articleIndex={data.articleIndex} basePath={basePath}
              preview={preview} previewResume={previewResume} />
            <AccountFollowUpdates preview={Boolean(preview)} />
          </div>
          <AccountHomeMembership tier={person.membershipTier} details={membership}
            previewHref={preview ? `${basePath}/vip` : undefined} />
          {contact}
          <AccountUpdatesPanel copyHref={`${basePath}/invitations#invitation-copy`} />
        </div>
      ) : <ReadingSpace {...data} tab={section} basePath={basePath} preview={preview} />}
    </AccountSectionShell>
  );
}
