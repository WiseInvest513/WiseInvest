import assert from "node:assert/strict";
import test from "node:test";
import { createTsLoader } from "./helpers/load-ts-module.mjs";

const load = createTsLoader();
const { getInvitationMonthWindows, getMonthlyInvitationActivity } = load("lib/invitations/monthly.ts");

for (const { name, instant, currentStart, previousStart, previousEnd } of [
  { name: "普通月份保留北京时间的日与时分秒、毫秒", instant: "2026-12-10T16:05:21.987Z", currentStart: "2026-11-30T16:00:00.000Z", previousStart: "2026-10-31T16:00:00.000Z", previousEnd: "2026-11-10T16:05:21.987Z" },
  { name: "北京元旦零时跨年", instant: "2025-12-31T16:00:00.000Z", currentStart: "2025-12-31T16:00:00.000Z", previousStart: "2025-11-30T16:00:00.000Z", previousEnd: "2025-11-30T16:00:00.000Z" },
  { name: "上月缺少31日时包含平年2月最后一整日", instant: "2025-03-31T03:00:00.000Z", currentStart: "2025-02-28T16:00:00.000Z", previousStart: "2025-01-31T16:00:00.000Z", previousEnd: "2025-02-28T15:59:59.999Z" },
  { name: "上月缺少30日时包含闰年2月最后一整日", instant: "2024-03-30T03:00:00.000Z", currentStart: "2024-02-29T16:00:00.000Z", previousStart: "2024-01-31T16:00:00.000Z", previousEnd: "2024-02-29T15:59:59.999Z" },
  { name: "上月存在闰日时截止同一时刻", instant: "2024-03-29T03:00:00.123Z", currentStart: "2024-02-29T16:00:00.000Z", previousStart: "2024-01-31T16:00:00.000Z", previousEnd: "2024-02-29T03:00:00.123Z" },
]) {
  test(name, () => {
    const { current, previous } = getInvitationMonthWindows(new Date(instant));
    assert.deepEqual([current.start, current.end, previous.start, previous.end].map(date => date.toISOString()),
      [currentStart, instant, previousStart, previousEnd]);
  });
}

test("读事务按各自事件发生时间和邀请人计算月度统计，同时保留累计数", async () => {
  const owner = "inviter";
  const other = "other";
  const thisStart = "2026-11-30T16:00:00.000Z";
  const now = "2026-12-11T03:10:23.123Z";
  const afterNow = "2026-12-11T03:10:23.124Z";
  const lastStart = "2026-10-31T16:00:00.000Z";
  const lastEnd = "2026-11-11T03:10:23.123Z";
  const afterLast = "2026-11-11T03:10:23.124Z";
  const beforeBoth = "2026-10-31T15:59:59.999Z";
  function delegate(dates, timestampField, isReward = false) {
    return {
      async count({ where }) {
        const inviterId = isReward ? where.invitation?.inviterId : where.inviterId;
        assert.equal(inviterId, owner);
        const range = where[timestampField];
        assert.deepEqual(Object.keys(where).sort(), [isReward ? "invitation" : "inviterId", ...(range ? [timestampField] : [])].sort());
        return dates.filter(([id, date]) => id === inviterId && (!range || (new Date(date) >= range.gte && new Date(date) <= range.lte))).length;
      },
      findMany: async () => [], groupBy: async () => [],
    };
  }

  const tx = {
    invitationClick: delegate([[owner, lastStart], [owner, thisStart], [owner, now], [owner, afterNow], [other, now]], "createdAt"),
    invitation: delegate([[owner, beforeBoth], [owner, lastEnd], [owner, afterLast], [owner, now], [other, thisStart]], "createdAt"),
    invitationReward: delegate([[owner, thisStart], [owner, now], [owner, afterNow], [other, lastEnd]], "approvedAt", true),
    invitationWithdrawal: { findFirst: async () => null, groupBy: async () => [] },
  };
  const db = { $transaction: async (read, options) => {
    assert.equal(options.isolationLevel, "RepeatableRead");
    return read(tx);
  }};
  const loadQueries = createTsLoader({
    "@/lib/prisma": { getPrisma: () => db },
    "./monthly": {
      getMonthlyInvitationActivity(client, id, asOf) {
        assert.equal(client, tx);
        assert.equal(id, owner);
        assert.ok(asOf instanceof Date);
        return getMonthlyInvitationActivity(client, id, new Date(now));
      },
    },
    "./ledger": { getInvitationRewardCurrency: () => null },
    "./payout-contact": { getInvitationPayoutContact: () => null },
  });
  const report = await loadQueries("lib/invitations/queries.ts").getAccountInvitations(owner);
  assert.deepEqual([report.clicks, report.registrations, report.vips], [4, 4, 3]);
  assert.deepEqual(report.monthly, {
    current: { startDay: "2026-12-01", endDay: "2026-12-11", clicks: 2, registrations: 1, vips: 2 },
    previous: { startDay: "2026-11-01", endDay: "2026-11-11", clicks: 1, registrations: 1, vips: 0 },
  });
});
