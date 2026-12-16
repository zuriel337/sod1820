#!/bin/sh
# Faithful-to-source test of the a1 contract SQL against the REAL rule-integrity guard (fn_rule_compaction_integrity_guard_v1), local PostgreSQL 16.
# Run as root; needs /usr/lib/postgresql/16/bin. Nothing here touches the live database.
# Replica: public.nodes (live columns, 4 live unique indexes, weight check), live v4 metadata of both rules, the live ownership chain
# (platform_tiers_law v6, system_suggestions_law v7) and work_log 846305da. Descriptions are placeholders of the live length; md5 literals are
# replaced by the placeholders' md5 in test copies only (the live md5 conditions were checked read-only on the live row).
# guard-live-code.sql = the live function with comments removed; comment-stripped, whitespace-normalised md5 equals live: 01c2bb4394d46a2d506ab77108a20073.
set -e
H=$(cd "$(dirname "$0")" && pwd); A="$H/.."; D=/tmp/pgfaith; P=/usr/lib/postgresql/16/bin; R="runuser -u postgres --"
rm -rf $D; mkdir $D; chown postgres $D; cp "$H"/*.sql "$A"/a1-*.sql $D/; chmod 644 $D/*.sql
$R $P/initdb -D $D/d -A trust >/dev/null; $R $P/pg_ctl -D $D/d -o "-p 55433 -k $D" -l $D/log -w start >/dev/null
export PGHOST=$D PGPORT=55433; Q="$R $P/psql -q -v ON_ERROR_STOP=1"
$Q -d postgres -f $D/replica-setup.sql; $Q -d postgres -f $D/guard-live-code.sql
MQ=$($Q -At -d postgres -c "select md5(description) from nodes where is_active and rule_id='ai_quota_law'")
MC=$($Q -At -d postgres -c "select md5(description) from nodes where is_active and rule_id='ai_analyze_contract'")
sed "s/cec7a326902cbbebb5c7f4409d9fd0c2/$MQ/" $D/a1-ai-quota-law-v5.sql > $D/t-q.sql
sed "s/27cfe2dab93b7482a98f35d4f5fd2900/$MC/" $D/a1-ai-analyze-contract-v5.sql > $D/t-c.sql
$R $P/createdb -T postgres fwd; $R $P/createdb -T postgres rb
echo "[1] forward a1.1 + a1.2"; for f in t-q t-c; do $Q -d fwd -f $D/$f.sql >/dev/null; done; echo PASS
echo "[2] unmodified files are refused by their own md5 guard (replica text differs)"; $R $P/createdb -T postgres neg; $Q -d neg -f $D/a1-ai-quota-law-v5.sql 2>&1 | grep -q "not the active row" && echo PASS
echo "[3] roll-forward after forward apply"; for f in t-q t-c; do $Q -d rb -f $D/$f.sql >/dev/null; done
for f in a1-ai-quota-law-v5.rollback a1-ai-analyze-contract-v5.rollback; do $Q -d rb -f $D/$f.sql >/dev/null; done
$Q -At -d rb -c "select rule_id, rule_version, is_active, md5(description)=(select md5(description) from nodes n2 where n2.rule_id=nodes.rule_id and n2.rule_version=4) same_as_v4 from nodes where rule_id in ('ai_quota_law','ai_analyze_contract') and rule_version>=4 order by 1,2"
echo "[4] control: reactivating v4 (the old rollback form) is refused for ai_analyze_contract"
$R $P/createdb -T postgres ctl; for f in t-q t-c; do $Q -d ctl -f $D/$f.sql >/dev/null; done
$Q -d ctl -c "begin; update nodes set is_active=false where rule_id='ai_analyze_contract' and rule_version=5; update nodes set is_active=true where rule_id='ai_analyze_contract' and rule_version=4; commit;" 2>&1 | grep -q "owner-creation verdict" && echo PASS
$R $P/pg_ctl -D $D/d stop -m fast >/dev/null; rm -rf $D
