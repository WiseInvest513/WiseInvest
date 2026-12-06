-- Reading completion is explicit; historical page views are not completed lessons.
CREATE TABLE "user_article_progress" (
    "user_id" TEXT NOT NULL,
    "article_id" TEXT NOT NULL,
    "series_id" TEXT,
    "href" TEXT NOT NULL,
    "last_read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    CONSTRAINT "user_article_progress_pkey" PRIMARY KEY ("user_id", "article_id"),
    CONSTRAINT "user_article_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "user_article_progress_user_id_last_read_at_idx" ON "user_article_progress"("user_id", "last_read_at");

CREATE TABLE "user_series_progress" (
    "user_id" TEXT NOT NULL,
    "series_id" TEXT NOT NULL,
    "article_id" TEXT NOT NULL,
    "href" TEXT NOT NULL,
    "last_read_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_series_progress_pkey" PRIMARY KEY ("user_id", "series_id"),
    CONSTRAINT "user_series_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
