#!/usr/bin/env python3
"""Prepare a frozen Zvi cohort transaction for isolated review without opening a connection."""

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DELIMITER = "$world337_reviewed_payload$"


def sql_payload(rows):
    payload = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    if DELIMITER in payload:
        raise ValueError("Invalid transaction payload")
    return f"{DELIMITER}{payload}{DELIMITER}::jsonb"


def prepare(batch, rows, receipt=None):
    sql = f"""begin isolation level serializable;
set local lock_timeout='3s';
set local statement_timeout='15s';
set local world337.zvi_batch='{batch}';
create temp table world337_zvi_plan on commit drop as
select * from jsonb_to_recordset({sql_payload(rows)}) as m(
  word_id uuid,phrase text,value integer,number_id uuid,visibility_tier integer,findings jsonb,sources jsonb);
"""
    if receipt is None:
        body = ROOT / "WORLD337_ZVI_EXPANDED_APPLY.sql"
    else:
        body = ROOT / "WORLD337_ZVI_EXPANDED_ROLLBACK.sql"
        sql += f"""create temp table world337_zvi_expanded_receipt on commit drop as
select * from jsonb_to_recordset({sql_payload(receipt)}) as r(
  word_id uuid,node_id uuid,edge_id uuid,node_after jsonb,edge_after jsonb);
"""
    return sql + body.read_text(encoding="utf-8") + "\nrollback;\n"


if __name__ == "__main__":
    manifest_path = ROOT / "WORLD337_ZVI_EXPANDED_MANIFEST.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("batch", choices=tuple(manifest))
    parser.add_argument("--receipt", type=Path, help="Use the complete original receipt to prepare this cohort's rollback")
    args = parser.parse_args()
    receipt = None if args.receipt is None else json.loads(args.receipt.read_text(encoding="utf-8"))
    if args.receipt is not None and (not isinstance(receipt, list) or not receipt):
        parser.error("The receipt must be a non-empty list of original graph records")
    print(prepare(args.batch, manifest[args.batch], receipt), end="")
