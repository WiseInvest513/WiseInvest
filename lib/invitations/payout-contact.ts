export function getInvitationPayoutContact(): string | null {
  return process.env.INVITATION_PAYOUT_CONTACT?.trim() || null;
}
