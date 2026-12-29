-- Anonymous Shanghai-day totals only. No reader, URL, session or event records.
CREATE TABLE public.article_action_daily (
    "day" DATE NOT NULL,
    "article" TEXT NOT NULL,
    "reads" BIGINT NOT NULL DEFAULT 0,
    "engaged" BIGINT NOT NULL DEFAULT 0,
    "next" BIGINT NOT NULL DEFAULT 0,
    "tutorial" BIGINT NOT NULL DEFAULT 0,
    "tool" BIGINT NOT NULL DEFAULT 0,
    "perk" BIGINT NOT NULL DEFAULT 0,
    "copy" BIGINT NOT NULL DEFAULT 0,
    "register" BIGINT NOT NULL DEFAULT 0,
    "vip" BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT article_action_daily_pkey PRIMARY KEY ("day", "article"),
    CONSTRAINT article_action_nonnegative CHECK (
        LEAST("reads","engaged","next","tutorial","tool","perk","copy","register","vip") >= 0
    )
) WITH (fillfactor = 80);
