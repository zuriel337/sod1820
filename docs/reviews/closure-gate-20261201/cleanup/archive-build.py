#!/usr/bin/env python3
"""Rebuild the 12 archive commits deterministically from archive-register.tsv (no refs are written; it prints the commit SHAs).
Each commit has the tree 2996659925befa626b269a304dc40d6cffb71aee (the tree of main after #1638) and up to 100 closed heads as parents, so every head stays reachable from
one ref. Usage: archive-build.py [--check archive-commits.json]   (run in a clone that has fetched every listed head)"""
import csv,json,os,subprocess,sys
TREE="2996659925befa626b269a304dc40d6cffb71aee"
here=os.path.dirname(os.path.abspath(__file__))
rows=[r for r in csv.DictReader(open(os.path.join(here,"archive-register.tsv"),encoding="utf-8",errors="replace"),delimiter="\t")]
env=dict(os.environ,GIT_AUTHOR_NAME="SOD1820 closure archive",GIT_AUTHOR_EMAIL="noreply@sod1820.invalid",GIT_COMMITTER_NAME="SOD1820 closure archive",GIT_COMMITTER_EMAIL="noreply@sod1820.invalid",GIT_AUTHOR_DATE="2026-12-02T12:00:00+00:00",GIT_COMMITTER_DATE="2026-12-02T12:00:00+00:00")
out=[]
for k in range(0,len(rows),100):
    chunk=rows[k:k+100]; ref=f"archive/closed-20261202-{k//100+1:02d}"
    assert all(r["archive_ref"]==ref for r in chunk), "register and chunking disagree"
    args=["git","commit-tree",TREE]
    for r in chunk: args+=["-p",subprocess.check_output(["git","rev-parse","--verify",r["head"]+"^{commit}"],text=True).strip()]
    msg=f"Archive of closed branches (closure package 2.12.2026): {ref}, {len(chunk)} heads. Restore: git branch <name> <sha> using archive-register.tsv."
    out.append([ref,subprocess.check_output(args+["-m",msg],text=True,env=env,stderr=subprocess.DEVNULL).strip(),len(chunk)])
for ref,c,n in out: print(ref,c,n)
if len(sys.argv)>2 and sys.argv[1]=="--check":
    want=json.load(open(sys.argv[2])); ok=[o[:2]==w[:2] for o,w in zip(out,want)]
    print("MATCH" if all(ok) and len(out)==len(want) else "MISMATCH"); sys.exit(0 if all(ok) else 1)
