CREATE TABLE "user_inbox_reads" (
    "user_id" TEXT NOT NULL,
    "message_key" TEXT NOT NULL,
    "read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_inbox_reads_pkey" PRIMARY KEY ("user_id", "message_key"),
    CONSTRAINT "user_inbox_reads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "user_inbox_preferences" (
    "user_id" TEXT NOT NULL,
    "muted" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "user_inbox_preferences_pkey" PRIMARY KEY ("user_id"),
    CONSTRAINT "user_inbox_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
