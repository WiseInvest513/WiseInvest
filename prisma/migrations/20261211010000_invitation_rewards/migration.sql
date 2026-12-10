-- CreateEnum
CREATE TYPE "InvitationRewardSource" AS ENUM ('PARTNER_APPROVAL', 'MANUAL_UPGRADE');

-- CreateEnum
CREATE TYPE "InvitationWithdrawalStatus" AS ENUM ('PENDING', 'SETTLED', 'REJECTED');

-- CreateTable
CREATE TABLE "invitation_clicks" (
    "id" TEXT NOT NULL,
    "inviter_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invitation_clicks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invitations" (
    "invited_user_id" TEXT NOT NULL,
    "inviter_id" TEXT NOT NULL,
    "click_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invitations_pkey" PRIMARY KEY ("invited_user_id")
);

-- CreateTable
CREATE TABLE "invitation_rewards" (
    "invited_user_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 88,
    "currency" TEXT,
    "approved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approved_by_id" TEXT NOT NULL,
    "source" "InvitationRewardSource" NOT NULL,
    "withdrawal_id" TEXT,

    CONSTRAINT "invitation_rewards_pkey" PRIMARY KEY ("invited_user_id")
);

-- CreateTable
CREATE TABLE "invitation_withdrawals" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "request_key" VARCHAR(128) NOT NULL,
    "amount" INTEGER NOT NULL,
    "currency" TEXT NOT NULL,
    "status" "InvitationWithdrawalStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMP(3),
    "reviewed_by_id" TEXT,
    "review_note" VARCHAR(500),
    "payout_contact" TEXT,

    CONSTRAINT "invitation_withdrawals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invitation_withdrawal_items" (
    "withdrawal_id" TEXT NOT NULL,
    "invited_user_id" TEXT NOT NULL,

    CONSTRAINT "invitation_withdrawal_items_pkey" PRIMARY KEY ("withdrawal_id","invited_user_id")
);

-- CreateIndex
CREATE INDEX "invitation_clicks_inviter_id_created_at_idx" ON "invitation_clicks"("inviter_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "invitation_clicks_id_inviter_id_key" ON "invitation_clicks"("id", "inviter_id");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_click_id_key" ON "invitations"("click_id");

-- CreateIndex
CREATE INDEX "invitations_inviter_id_created_at_idx" ON "invitations"("inviter_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "invitations_click_id_inviter_id_key" ON "invitations"("click_id", "inviter_id");

-- CreateIndex
CREATE INDEX "invitation_rewards_withdrawal_id_idx" ON "invitation_rewards"("withdrawal_id");

-- CreateIndex
CREATE INDEX "invitation_withdrawals_user_id_created_at_idx" ON "invitation_withdrawals"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "invitation_withdrawals_status_created_at_idx" ON "invitation_withdrawals"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "invitation_withdrawals_user_id_request_key_key" ON "invitation_withdrawals"("user_id", "request_key");

-- AddForeignKey
ALTER TABLE "invitation_clicks" ADD CONSTRAINT "invitation_clicks_inviter_id_fkey" FOREIGN KEY ("inviter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_inviter_id_fkey" FOREIGN KEY ("inviter_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_user_id_fkey" FOREIGN KEY ("invited_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_click_id_inviter_id_fkey" FOREIGN KEY ("click_id", "inviter_id") REFERENCES "invitation_clicks"("id", "inviter_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_rewards" ADD CONSTRAINT "invitation_rewards_invited_user_id_fkey" FOREIGN KEY ("invited_user_id") REFERENCES "invitations"("invited_user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_rewards" ADD CONSTRAINT "invitation_rewards_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_rewards" ADD CONSTRAINT "invitation_rewards_withdrawal_id_fkey" FOREIGN KEY ("withdrawal_id") REFERENCES "invitation_withdrawals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_withdrawals" ADD CONSTRAINT "invitation_withdrawals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_withdrawals" ADD CONSTRAINT "invitation_withdrawals_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_withdrawal_items" ADD CONSTRAINT "invitation_withdrawal_items_withdrawal_id_fkey" FOREIGN KEY ("withdrawal_id") REFERENCES "invitation_withdrawals"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invitation_withdrawal_items" ADD CONSTRAINT "invitation_withdrawal_items_invited_user_id_fkey" FOREIGN KEY ("invited_user_id") REFERENCES "invitation_rewards"("invited_user_id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Application invariants that must hold for concurrent requests as well.
ALTER TABLE "invitations" ADD CONSTRAINT "invitation_not_self" CHECK ("inviter_id" <> "invited_user_id");
ALTER TABLE "invitation_rewards" ADD CONSTRAINT "invitation_reward_amount" CHECK ("amount" = 88);
ALTER TABLE "invitation_withdrawals" ADD CONSTRAINT "invitation_withdrawal_amount" CHECK ("amount" > 0 AND "amount" % 88 = 0);
CREATE UNIQUE INDEX "invitation_withdrawals_one_pending_per_currency" ON "invitation_withdrawals" ("user_id", "currency") WHERE "status" = 'PENDING';
