-- A planned series can say when the first match starts and where (decided 2026-12-29). Both are optional and are shown on the
-- series page and on the invite picture. Apply to Neon project "Indoor Khelo", branch main, BEFORE deploying the code.
-- Only adds columns, so the app that is live now keeps working.

alter table series add column if not exists start_time time;
alter table series add column if not exists ground text not null default '' check (char_length(ground) <= 80);
