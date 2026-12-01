#!/usr/bin/env python3
"""Print the second Tzvi batch SQL for review. This script opens no connection."""

import argparse
from pathlib import Path


ROOT = Path(__file__).resolve().parent
NEXT_VALUES = "68,76,232,378,760"
TRANSACTION = """begin isolation level serializable;
set local lock_timeout='3s';
set local statement_timeout='15s';
"""
RECEIPT_COLUMNS = "value,word_id,node_id,edge_id,node_after,edge_after"


def frozen_sql(name, replacements):
    sql = (ROOT / f"WORLD337_ZVI_ATOMIC_{name}.sql").read_text(encoding="utf-8")
    for original, replacement in replacements.items():
        if sql.count(original) != 1:
            raise ValueError(f"Unexpected change to the reviewed {name} template")
        sql = sql.replace(original, replacement)
    return sql


def apply_sql():
    preflight = (ROOT / "WORLD337_ZVI_ATOMIC_NEXT_PREFLIGHT.sql").read_text(encoding="utf-8")
    preflight = preflight.rstrip().removesuffix(";")
    return TRANSACTION + """lock table public.nodes,public.edges in share row exclusive mode;
create temp table world337_zvi_preflight on commit drop as
with next_batch as (
""" + preflight + """
)
select p.value,p.phrase,p.word_id,p.number_node,p.method,p.visibility_tier,p.word_ok,
  p.source_ok and p.finding_ok as sources_ok,
  n.is_active and n.type='number' and n.label=p.value::text
    and public.fn_graph_space_is_public(n.metadata) as number_ok,
  w.node_id as prior_word_node,
  (select count(*) from public.nodes g where g.type='entity'
    and (g.identity_key='gw:'||p.word_id or g.label=p.phrase)) as matching_word_nodes,
  1::bigint as occurrences,0::bigint as repeated_occurrences,
  array['channel_updates:'||p.source_id] as sources,array[p.finding_id] as existing_findings,
  p.ready_for_rehearsal as ready_for_link_approval
from next_batch p
join public.gematria_words w on w.id=p.word_id
join public.nodes n on n.id=p.number_node;
""" + frozen_sql("APPLY", {
        "18,310,620,686,1020": NEXT_VALUES,
        "world_337_zvi_atomic_01": "world_337_zvi_atomic_02",
        "from 8::numeric": "from 5::numeric",
        "from 3::numeric": "from 0::numeric",
    }) + f"select {RECEIPT_COLUMNS} from pg_temp.world337_zvi_receipt order by value;\nrollback;\n"


def rollback_sql():
    return frozen_sql("ROLLBACK", {
        "18,310,620,686,1020": NEXT_VALUES,
        "n.metadata->>'source' is distinct from 'world_337_zvi_atomic_01'":
            "n.metadata->>'source' is distinct from 'world_337_zvi_atomic_02'",
        "e.metadata->>'source' is distinct from 'world_337_zvi_atomic_01'":
            "e.metadata->>'source' is distinct from 'world_337_zvi_atomic_02'",
    })


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("part", choices=("apply", "rollback"))
    arguments = parser.parse_args()
    print(apply_sql() if arguments.part == "apply" else rollback_sql(), end="")
