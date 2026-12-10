import { randomInt } from "node:crypto";
import type { PrismaClient } from "@prisma/client";

export { normalizeInvitationCode } from "./links";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function newInvitationCode() {
  return Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
}

export async function getOrCreateInvitationCode(
  db: Pick<PrismaClient, "invitationCode">,
  userId: string,
): Promise<string> {
  const lookup = { where: { userId }, select: { code: true } };
  const existing = await db.invitationCode.findUnique(lookup);
  if (existing) return existing.code;

  for (let attempt = 0; attempt < 20; attempt++) {
    const code = newInvitationCode();
    const inserted = await db.invitationCode.createMany({ data: [{ userId, code }], skipDuplicates: true });
    if (inserted.count === 1) return code;

    // Another request may have assigned this user a code, or another user owns this candidate.
    const winner = await db.invitationCode.findUnique(lookup);
    if (winner) return winner.code;
  }
  throw new Error("暂时无法分配邀请码，请稍后重试。");
}
