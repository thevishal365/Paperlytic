# Paperlytic retention readiness

**Activated on 27 December 2026.** Job 1 is active. The first eligible sweep is 1 January 2027 at 00:00 IST (31 December 2026 at 18:30 GMT). Earlier calls return before any deletion.

## Schema and indexes

The text registration day is non-null with zero malformed or future dates. The primary key is DOI. Bookmark ownership and DOI form a unique pair. The only reported foreign key is the validated run_id cascade with an index. Before activation, the audit reported no custom table triggers. RLS is enabled on all five tables. Owner reads and cron inventory were unfiltered.

The B-tree on date DESC NULLS LAST, created_at DESC supports the existing feed order and text ranges. The run-start index supports selective hourly checks. Keep the child index and the user-led bookmark index. A separate global bookmark index was deferred because the table was small. A large first sweep may still use sequential scans. Synthetic plans and row counts do not establish live latency, WAL volume or index size.

## Production activation

The previous daily 03:00 GMT job called public.prune_old_articles() to keep the latest 100,000 articles. It was replaced in place with the hourly retention call. The old function remains unscheduled. The migration and job change ran in one transaction. The eleven ingestion jobs retained the same configuration. Both guards and both new indexes were verified, with RLS still enabled on all five tables.

Edge Function version 6 began converting Crossref timestamps to IST before the January boundary. Legacy November 30 rows are outside January even if their true IST registration day was December 1. The earlier preview is historical. The first sweep will use the cutoffs in effect when it runs.

Frontend commit b94b4d6 published the monthly interface and removed the two guide routes. Both guides returned 404. The 04:06 and 04:09 UTC ingestion runs succeeded for both subjects and released the lease.

## First sweep

The minute-30 GMT schedule includes midnight IST and overlaps ingestion batch 11. Check the job status, batch results and fresh [read-only counts](../supabase/scheduler/retention-editor-audit.sql) after the first eligible tick. Verify new-month records remain. The first real deletion has not yet been observed. Failure rolls back the sweep and the following hour retries. Pausing job 1 prevents further scheduled calls but cannot recover deleted rows.
