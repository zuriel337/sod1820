-- READ ONLY. Post-release acceptance of the runtime-incident monitoring (8.12.2026). Replace :release_at with the time the released build became live
-- on the apex (the alias move). Save the result as JSON and give it to scripts/lib/app-health-receipt.mjs (evaluateReceipt).
-- Never applies anything; never reads a person's identity (the visitor id is cut to 8 characters, as in the audit queries).
select ts, ingest_at, left(sod_id, 8) as sod, path, device, is_bot, event_type, props
from public.events
where surface = 'app_health' and event_type = 'runtime_error' and ts >= :release_at::timestamptz
order by ts;
