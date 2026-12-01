#!/usr/bin/env python3
"""Print a frozen review transaction. This program does not connect to a database."""

import argparse
import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent
DELIMITER = "$world337_zvi_research_review$"


def payload(rows):
    encoded = json.dumps(rows, ensure_ascii=False, separators=(",", ":"))
    if DELIMITER in encoded:
        raise ValueError("Unexpected delimiter in the reviewed payload")
    return f"{DELIMITER}{encoded}{DELIMITER}::jsonb"


def prepare(batch, rows, receipt=None):
    sql = f"""begin isolation level serializable;
set local lock_timeout = '3s';
set local statement_timeout = '15s';
set local world337.zvi_research_batch = '{batch}';
create temp table world337_zvi_research_plan on commit drop as
select * from jsonb_to_recordset({payload(rows)}) as p(
  word_id uuid, phrase text, value integer, number_id uuid, entity_id uuid,
  word_link uuid, visibility_tier integer, findings jsonb, sources jsonb);
"""
    if receipt is not None:
        sql += f"""create temp table world337_zvi_research_receipt on commit drop as
select * from jsonb_to_recordset({payload(receipt)}) as r(
  word_id uuid, node_id uuid, edge_id uuid, created_node boolean, node_after jsonb, edge_after jsonb);
"""
    suffix = "APPLY" if receipt is None else "ROLLBACK"
    return sql + (ROOT / f"WORLD337_ZVI_RESEARCH_{suffix}.sql").read_text(encoding="utf-8") + "\nrollback;\n"


def main():
    manifest = json.loads((ROOT / "WORLD337_ZVI_RESEARCH_MANIFEST.json").read_text(encoding="utf-8"))
    batches = manifest["cohorts"]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("batch", choices=tuple(batches))
    parser.add_argument("--receipt", type=Path, help="Original receipt for controlled reversal")
    options = parser.parse_args()
    receipt = None if options.receipt is None else json.loads(options.receipt.read_text(encoding="utf-8"))
    if options.receipt is not None and (not isinstance(receipt, list) or not receipt):
        parser.error("A complete, non-empty receipt is required")
    print(prepare(options.batch, batches[options.batch], receipt), end="")


if __name__ == "__main__":
    main()
