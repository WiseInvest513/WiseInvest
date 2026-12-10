"use client";

import { useState } from "react";
import { UserRound } from "lucide-react";
import styles from "./account-profile-summary.module.css";

export function AccountProfileAvatar({ name, image }: { name: string; image?: string | null }) {
  const [failed, setFailed] = useState(false);
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase("zh-CN");
  return (
    <span className={styles.avatar} aria-hidden="true">
      {image && !failed
        // Account avatars may come from the user's OAuth provider or upload.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={image} alt="" width={48} height={48} referrerPolicy="no-referrer" onError={() => setFailed(true)} />
        : initial || <UserRound size={22} strokeWidth={1.6} />}
    </span>
  );
}
