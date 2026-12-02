# Stages C and D are PAUSED (ZURIEL, 2.12.2026)
Branch deletion is NOT a blocker for development and is not run by the agent. `cleanup-delete.sh --execute` refuses while this file exists.
Remove it only on ZURIEL's explicit instruction. Closed without deleting branches: #1447, #1478, #1585 (branches kept for restore).

## Head lease (added 2.12.2026, still PAUSED)
When stages C and D are ever resumed on ZURIEL's explicit instruction, each deletion is `--force-with-lease=refs/heads/<b>:<full sha read at verification>` (`cleanup-lib.sh`): a branch whose head moved between verification and deletion is kept and reported, and open PRs are read again right before deleting (fail-closed). Tested on a local bare repository (`test-cleanup-lease.sh`, 12 checks). The pause itself is unchanged: this file still blocks `--execute`.
