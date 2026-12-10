CREATE TABLE "invitation_codes" (
    "user_id" TEXT NOT NULL,
    "code" VARCHAR(6) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "invitation_codes_pkey" PRIMARY KEY ("user_id"),
    CONSTRAINT "invitation_codes_format" CHECK ("code" COLLATE "C" ~ '^[A-Z]{6}$'),
    CONSTRAINT "invitation_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "invitation_codes_code_key" ON "invitation_codes"("code");
