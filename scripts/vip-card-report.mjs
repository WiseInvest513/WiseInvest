import { pathToFileURL } from "node:url";

// Rank before filtering by source. A second binding, resubmission, re-approval
// or re-activation must not turn an existing member into a new conversion.
// Match the original partner account throughout, including after corrections.
export const vipCardReport = `
  WITH submissions AS (
    SELECT target_user_id, created_at, metadata ->> 'partnerAccountId' AS binding,
           metadata ->> 'vipCardSource' AS source,
           row_number() OVER (PARTITION BY target_user_id ORDER BY created_at, id) AS attempt
    FROM audit_logs
    WHERE action = 'PARTNER_ACCOUNT_SUBMITTED' AND target_user_id IS NOT NULL
      AND metadata ->> 'resubmitted' IS NULL
  ), approvals AS (
    SELECT target_user_id, metadata ->> 'partnerAccountId' AS binding, min(created_at) AS verified_at
    FROM audit_logs
    WHERE action = 'PARTNER_ACCOUNT_APPROVED'
    GROUP BY target_user_id, metadata ->> 'partnerAccountId'
  ), upgrades AS (
    SELECT target_user_id, created_at, metadata ->> 'partnerAccountId' AS binding,
           metadata ->> 'previousTier' AS previous_tier,
           row_number() OVER (PARTITION BY target_user_id ORDER BY created_at, id) AS activation
    FROM audit_logs
    WHERE action = 'MEMBERSHIP_UPGRADED'
  )
  SELECT s.source, count(*) AS submitted, count(a.binding) AS verified,
         count(u.binding) AS activated,
         round(100.0 * count(a.binding) / count(*), 1) AS verification_percent
  FROM submissions s
  LEFT JOIN approvals a ON a.target_user_id = s.target_user_id AND a.binding = s.binding AND a.verified_at >= s.created_at
  LEFT JOIN upgrades u ON u.target_user_id = s.target_user_id AND u.binding = a.binding
    AND u.activation = 1 AND u.previous_tier = 'MEMBER' AND u.created_at >= a.verified_at
  WHERE s.attempt = 1 AND s.source IS NOT NULL
  GROUP BY s.source ORDER BY s.source
`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { default: env } = await import("@next/env");
  env.loadEnvConfig(process.cwd());
  if (!process.env.DATABASE_URL) throw Error("请配置只读 DATABASE_URL。");
  const { Client } = await import("pg");
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    const { rows } = await db.query(vipCardReport);
    console.table(rows);
  } finally {
    await db.end();
  }
}
