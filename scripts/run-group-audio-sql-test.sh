#!/usr/bin/env bash
# Local disposable PostgreSQL only, with networking disabled. Never connects to Supabase.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
NAME="sod-group-audio-$$"
trap 'docker rm -f "$NAME" >/dev/null 2>&1 || true' EXIT
docker run --rm -d --network none --name "$NAME" -e POSTGRES_HOST_AUTH_METHOD=trust -v "$ROOT:/w:ro" -w /w postgres:17-alpine >/dev/null
for i in $(seq 1 30); do
  if docker exec "$NAME" pg_isready -U postgres >/dev/null 2>&1; then break; fi
  sleep 1
done
# Reuse the existing synthetic foundation, stopping before its historical backfill scenarios.
sed '/^select expect(not exists (select id, body, created_at, contributor_slug/,$d' "$ROOT/tests/sql/group_source_media_v1.sql" | docker exec -i -w /w/tests/sql "$NAME" psql -X -U postgres -v ON_ERROR_STOP=1 >/dev/null
docker exec "$NAME" psql -X -U postgres -v ON_ERROR_STOP=1 -f /w/tests/sql/fixtures/group_audio_live_base_20261129.sql >/dev/null
docker exec "$NAME" psql -X -U postgres -v ON_ERROR_STOP=1 -f /w/docs/reviews/shimon-audio149-20261128/audio-proposal.sql >/dev/null
docker exec "$NAME" psql -X -U postgres -v ON_ERROR_STOP=1 -f /w/tests/sql/group_audio_149.sql
