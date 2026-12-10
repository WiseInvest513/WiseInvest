CREATE TABLE "user_topic_follows" (
    "user_id" TEXT NOT NULL,
    "topic_id" TEXT NOT NULL,

    CONSTRAINT "user_topic_follows_pkey" PRIMARY KEY ("user_id", "topic_id")
);

ALTER TABLE "user_topic_follows"
    ADD CONSTRAINT "user_topic_follows_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
