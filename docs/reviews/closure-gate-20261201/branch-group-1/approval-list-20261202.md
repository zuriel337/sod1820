# קבוצת סגירה ראשונה · רשימה לאישור מרוכז · 2.12.2026

**לא נמחק דבר.** רשימה מדויקת של **59 ענפים** לאישור מחיקה אחד, בלי הרחבה לקבוצות אחרות.

## אימות מעודכן (על main `1d586d75e`)
לכל ענף ברשימה: ה־SHA לא השתנה מאז המפקד; הוא או בהיסטוריה של main או שכל הקומיטים שלו שווים לשינוי שכבר ב־main (`git cherry`); אין PR פתוח; אין אזכור ביומן ב־45 הימים האחרונים (למעט השניים שהוצאו); ואין אזכור בקבצי main (השם `noop` מופיע כמילה כללית בקוד, ואינו הפניה לענף).

## הוצאו מהרשימה (היו ב־61)

- `ci-verify/394a2ba8-20261107`: נרשם ביומן כראיית אימות (CI_G4_S2_COMPLETION, שורות 542d9d0c ו־989aafa7). בהוראה שם: למחוק רק באישור טכני רגיל, ובשגיאת 403 לעצור. נשאר עד הכרעה מפורשת
- `gpt/legacy-live-hero-only-20261025`: נרשם ביומן כענף שימור של בסיס ה־Legacy החי (LEGACY_HOME_HERO_PUBLIC_ALIAS_FIX_20261025, שורה 1511ca36). נשאר עד הכרעה מפורשת

## שימור ההיסטוריה אחרי המחיקה
- ענפים שבהיסטוריה של main: התוכן נשמר שם.
- ענפים שנשארו מ־PR: GitHub שומר את ראש ה־PR (`refs/pull/N/head`).
- כל הראשים שאינם בהיסטוריה של main: ב־`group-1.bundle` (מאומת, sha256 `d282e9d5c05f7e0e1e2a29cd2b5361f5a320f8164005771a068180f7b862f4d5`). שחזור: `git fetch group-1.bundle 'refs/remotes/origin/<name>:refs/heads/<name>'`.

## הרשימה

| # | ענף | ראש | קומיט אחרון | ראיה שהתוכן ב־main | היכן נשמרת ההיסטוריה |
|---|---|---|---|---|---|
| 1 | `ccr-dcadb071-v1z5ol-now-orgeula-text` | `3f65a4df5ae3` | 2026-11-19 | git cherry: אין שארית | refs/pull/1430/head |
| 2 | `claude/awesome-dirac-0yqvnu` | `3b85f40446f0` | 2026-10-01 | git cherry: אין שארית | bundle |
| 3 | `claude/awesome-dirac-1kc373` | `3c0ed408624f` | 2026-10-01 | git cherry: אין שארית | bundle |
| 4 | `claude/awesome-dirac-26wmc8` | `278d412692e0` | 2026-09-30 | git cherry: אין שארית | refs/pull/853/head |
| 5 | `claude/awesome-dirac-30k2ng` | `91fe576eab2e` | 2026-10-01 | git cherry: אין שארית | bundle |
| 6 | `claude/awesome-dirac-4rhyic` | `8b55d9eb918a` | 2026-10-12 | git cherry: אין שארית | refs/pull/1044/head |
| 7 | `claude/awesome-dirac-7av98u` | `1205a6f299ab` | 2026-09-26 | git cherry: אין שארית | refs/pull/726/head |
| 8 | `claude/awesome-dirac-8qjblv` | `2651148e96c2` | 2026-10-01 | git cherry: אין שארית | bundle |
| 9 | `claude/awesome-dirac-b9fled` | `072def0c676c` | 2026-10-01 | git cherry: אין שארית | bundle |
| 10 | `claude/awesome-dirac-bgcjzg` | `a3f211d78bed` | 2026-10-01 | git cherry: אין שארית | bundle |
| 11 | `claude/awesome-dirac-btnzhc` | `8dfadcdbfb27` | 2026-10-01 | git cherry: אין שארית | bundle |
| 12 | `claude/awesome-dirac-c5drll` | `ed4bf711d823` | 2026-10-01 | git cherry: אין שארית | bundle |
| 13 | `claude/awesome-dirac-czoi89` | `60aafaecc0e4` | 2026-10-05 | git cherry: אין שארית | bundle |
| 14 | `claude/awesome-dirac-d8vql0` | `5cb0c0b89869` | 2026-10-01 | git cherry: אין שארית | bundle |
| 15 | `claude/awesome-dirac-ff1809` | `947cbdc0cb4d` | 2026-10-01 | git cherry: אין שארית | bundle |
| 16 | `claude/awesome-dirac-j071o0` | `02fe80874e15` | 2026-10-12 | git cherry: אין שארית | refs/pull/1039/head |
| 17 | `claude/awesome-dirac-pbodgr` | `14b7716ac834` | 2026-10-05 | git cherry: אין שארית | bundle |
| 18 | `claude/awesome-dirac-rlocoj` | `6c59ad1850f8` | 2026-10-01 | git cherry: אין שארית | bundle |
| 19 | `claude/awesome-dirac-sktymu` | `567c1f9f0dd9` | 2026-10-01 | git cherry: אין שארית | bundle |
| 20 | `claude/awesome-dirac-vj3os8` | `49920423ff63` | 2026-10-01 | git cherry: אין שארית | bundle |
| 21 | `claude/awesome-dirac-wc8zef` | `86443f1b77dc` | 2026-10-01 | git cherry: אין שארית | bundle |
| 22 | `claude/awesome-dirac-yh8ktj` | `e4e09f6a8455` | 2026-10-05 | git cherry: אין שארית | bundle |
| 23 | `claude/findings-cipher-storage-r71s6k` | `6f38d45bfac8` | 2026-07-21 | git cherry: אין שארית | refs/pull/125/head (older head) + bundle |
| 24 | `claude/gematria-analysis-page-issue-mcbyck` | `b1f4a3b593a4` | 2026-07-23 | git cherry: אין שארית | bundle |
| 25 | `claude/master-0b-post-release-pointer-sync` | `edb4898df6d6` | 2026-09-06 | בהיסטוריה של main | main history |
| 26 | `claude/profiles-canonical-table-ok4cwj` | `c83ea209bb0c` | 2026-07-23 | git cherry: אין שארית | bundle |
| 27 | `claude/research-intake-v6-extraction-integrity` | `d662b4ac88ff` | 2026-08-27 | git cherry: אין שארית | refs/pull/220/head |
| 28 | `claude/roadmap-v4` | `d0d2e5f18c77` | 2026-08-20 | git cherry: אין שארית | bundle |
| 29 | `claude/sod1820-ssot-audit-u5gplb` | `b033599b68f3` | 2026-08-21 | בהיסטוריה של main | main history |
| 30 | `claude/stop-bot-activity-groups-1tjxcw` | `4649eed44cb7` | 2026-07-22 | git cherry: אין שארית | bundle |
| 31 | `claude/tree-program-status-check-ot3k07` | `9ff21483f0cb` | 2026-07-23 | git cherry: אין שארית | bundle |
| 32 | `claude/verse-identity-foundation-audit-j67tu5` | `4be3f19e6aa1` | 2026-09-07 | git cherry: אין שארית | refs/pull/355/head |
| 33 | `claude/work-journal-today-pizwkt` | `e2ac8363ef3b` | 2026-08-29 | git cherry: אין שארית | bundle |
| 34 | `claude/writer-os-h5k9ww` | `fb0d2dad80e6` | 2026-08-14 | git cherry: אין שארית | refs/pull/153/head (older head) + bundle |
| 35 | `codex/connection-depth-fidelity-20261010` | `60e0a84242c0` | 2026-10-10 | git cherry: אין שארית | refs/pull/1016/head |
| 36 | `codex/g4-group-source-repeats-20261013` | `106fda82b6c8` | 2026-10-12 | git cherry: אין שארית | refs/pull/1063/head |
| 37 | `codex/g4-visual-gate-popup-20261013` | `a7f996f37fa9` | 2026-10-12 | git cherry: אין שארית | refs/pull/1065/head |
| 38 | `gpt/2029-current-main-release-handoff-20261104` | `aa27f03fa3bb` | 2026-11-04 | git cherry: אין שארית | refs/pull/1196/head |
| 39 | `gpt/2029-images-sitemap-handoff-20261104` | `f81f8b6b8f39` | 2026-11-04 | git cherry: אין שארית | refs/pull/1194/head |
| 40 | `gpt/authorization-bedrock-reproducibility-v1` | `b692e9504b50` | 2026-09-08 | git cherry: אין שארית | refs/pull/386/head |
| 41 | `gpt/bennett-isolation-public-search-v1` | `77a10dd488a2` | 2026-10-05 | git cherry: אין שארית | refs/pull/949/head |
| 42 | `gpt/calculator-2029-current-main-release-gate-v2` | `00e75dc59d8d` | 2026-09-26 | git cherry: אין שארית | refs/pull/730/head |
| 43 | `gpt/entity-hub-1237-observatory-v1` | `d805ba9177be` | 2026-09-05 | git cherry: אין שארית | refs/pull/330/head |
| 44 | `gpt/g2-v12-release-check` | `5f4e9fe70e88` | 2026-09-14 | בהיסטוריה של main | main history |
| 45 | `gpt/g2-v12-release-check2` | `5f4e9fe70e88` | 2026-09-14 | בהיסטוריה של main | main history |
| 46 | `gpt/g2-v12-release-check3` | `5f4e9fe70e88` | 2026-09-14 | בהיסטוריה של main | main history |
| 47 | `gpt/g2-v12-release-check4` | `5f4e9fe70e88` | 2026-09-14 | בהיסטוריה של main | main history |
| 48 | `gpt/g3-d2-public-material-current-main-v2` | `916480c35f09` | 2026-09-30 | git cherry: אין שארית | refs/pull/855/head |
| 49 | `gpt/g3-h2-legacy-subscription-coverage-v1` | `620ac183d6b6` | 2026-09-30 | git cherry: אין שארית | refs/pull/835/head |
| 50 | `gpt/g3-h2-legacy-subscription-coverage-v1-reconcile` | `83b100226c74` | 2026-09-30 | git cherry: אין שארית | refs/pull/838/head |
| 51 | `gpt/g3-system-frame-command-island-polish-v1` | `63c76b1640fb` | 2026-09-18 | git cherry: אין שארית | refs/pull/502/head |
| 52 | `gpt/home-hero-actions-lower-v1` | `7057edefefea` | 2026-09-05 | git cherry: אין שארית | refs/pull/324/head |
| 53 | `gpt/home-motion-preview-20261012` | `92e3a929d980` | 2026-10-12 | git cherry: אין שארית | bundle |
| 54 | `gpt/release-revision-replay-v1` | `a4f1f5b76724` | 2026-09-04 | בהיסטוריה של main | main history |
| 55 | `gpt/research-viewer-judgment-surface-v1` | `032f005cab75` | 2026-09-01 | git cherry: אין שארית | refs/pull/273/head |
| 56 | `gpt/semantic-animation-projection-v1-fix1` | `cbe695a667f4` | 2026-10-05 | git cherry: אין שארית | bundle |
| 57 | `gpt/unified-2029-contextual-goldens-reconcile-v1` | `cec4f1e9282d` | 2026-09-30 | git cherry: אין שארית | refs/pull/868/head |
| 58 | `gpt/w2-2b-release-current-main-v1-copy` | `9d32fce0dca7` | 2026-09-11 | בהיסטוריה של main | main history |
| 59 | `noop` | `7274a8b159d7` | 2026-09-01 | בהיסטוריה של main | main history |

## הפקודה (לא הורצה; רק אחרי אישור מפורש לרשימה הזאת)
```
git push origin --delete \
  ccr-dcadb071-v1z5ol-now-orgeula-text \
  claude/awesome-dirac-0yqvnu \
  claude/awesome-dirac-1kc373 \
  claude/awesome-dirac-26wmc8 \
  claude/awesome-dirac-30k2ng \
  claude/awesome-dirac-4rhyic \
  claude/awesome-dirac-7av98u \
  claude/awesome-dirac-8qjblv \
  claude/awesome-dirac-b9fled \
  claude/awesome-dirac-bgcjzg \
  claude/awesome-dirac-btnzhc \
  claude/awesome-dirac-c5drll \
  claude/awesome-dirac-czoi89 \
  claude/awesome-dirac-d8vql0 \
  claude/awesome-dirac-ff1809 \
  claude/awesome-dirac-j071o0 \
  claude/awesome-dirac-pbodgr \
  claude/awesome-dirac-rlocoj \
  claude/awesome-dirac-sktymu \
  claude/awesome-dirac-vj3os8 \
  claude/awesome-dirac-wc8zef \
  claude/awesome-dirac-yh8ktj \
  claude/findings-cipher-storage-r71s6k \
  claude/gematria-analysis-page-issue-mcbyck \
  claude/master-0b-post-release-pointer-sync \
  claude/profiles-canonical-table-ok4cwj \
  claude/research-intake-v6-extraction-integrity \
  claude/roadmap-v4 \
  claude/sod1820-ssot-audit-u5gplb \
  claude/stop-bot-activity-groups-1tjxcw \
  claude/tree-program-status-check-ot3k07 \
  claude/verse-identity-foundation-audit-j67tu5 \
  claude/work-journal-today-pizwkt \
  claude/writer-os-h5k9ww \
  codex/connection-depth-fidelity-20261010 \
  codex/g4-group-source-repeats-20261013 \
  codex/g4-visual-gate-popup-20261013 \
  gpt/2029-current-main-release-handoff-20261104 \
  gpt/2029-images-sitemap-handoff-20261104 \
  gpt/authorization-bedrock-reproducibility-v1 \
  gpt/bennett-isolation-public-search-v1 \
  gpt/calculator-2029-current-main-release-gate-v2 \
  gpt/entity-hub-1237-observatory-v1 \
  gpt/g2-v12-release-check \
  gpt/g2-v12-release-check2 \
  gpt/g2-v12-release-check3 \
  gpt/g2-v12-release-check4 \
  gpt/g3-d2-public-material-current-main-v2 \
  gpt/g3-h2-legacy-subscription-coverage-v1 \
  gpt/g3-h2-legacy-subscription-coverage-v1-reconcile \
  gpt/g3-system-frame-command-island-polish-v1 \
  gpt/home-hero-actions-lower-v1 \
  gpt/home-motion-preview-20261012 \
  gpt/release-revision-replay-v1 \
  gpt/research-viewer-judgment-surface-v1 \
  gpt/semantic-animation-projection-v1-fix1 \
  gpt/unified-2029-contextual-goldens-reconcile-v1 \
  gpt/w2-2b-release-current-main-v1-copy \
  noop
```

אישור מדויק נדרש לרשימה הזאת בלבד, ולא לענף אחר.
