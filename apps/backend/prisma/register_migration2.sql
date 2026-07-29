INSERT INTO _prisma_migrations (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
VALUES ('2', 'manual-apply-2', now(), '20260728000000_feedback_complaint', NULL, NULL, now(), 1)
ON CONFLICT (id) DO NOTHING;
