import test from "node:test";
import assert from "node:assert/strict";
import { shellByteException, shellByteAllowance, approvedShellBytes, SHELL_EXCEPTION_MAX_BYTES } from "../scripts/lib/shellByteException2029.mjs";
import { compareShell } from "../scripts/test-2029-shell-budget.mjs";

const ID = "5cc9647a-1111-4222-8333-444455556666";
const HEAD = "7919471fca23c1957a07723b2f01a80e47e109e7";
const tail = ` ל־#1751 ראש ${HEAD.slice(0, 9)}`;
const base = { eagerJsFiles: 3, frameJsFiles: 2, eagerJsGzip: 500, frameJsGzip: 400, frameCssGzip: 300 };

test("only a declaration line with a recorded id and a cap within the ceiling is read", () => {
  assert.deepEqual(shellByteException(`x\nחריגה מאושרת: work_log ${ID} עד 20 בתים${tail}\ny`), { ref: ID, bytes: 20, pr: 1751, head: HEAD.slice(0, 9) });
  assert.deepEqual(shellByteException(`approved exception: ${ID} up to 5 bytes for #7 head ${HEAD.slice(0, 12)}`), { ref: ID, bytes: 5, pr: 7, head: HEAD.slice(0, 12) });
  assert.equal(shellByteException(`חריגה מאושרת: עד 20 בתים${tail}`), null, "no id: text is not an approval");
  assert.equal(shellByteException(`חריגה מאושרת: ${ID}${tail}`), null, "no cap");
  assert.equal(shellByteException(`חריגה מאושרת: ${ID} עד ${SHELL_EXCEPTION_MAX_BYTES + 1} בתים${tail}`), null, "above the ceiling the declaration is invalid, not clamped");
  assert.equal(shellByteException(`חריגה מאושרת: ${ID} עד 0 בתים${tail}`), null);
  assert.equal(shellByteException(`הסבר: חריגה מאושרת היא מנגנון. ${ID} עד 20 בתים${tail}`), null, "a mention is not a declaration");
  assert.equal(shellByteException(undefined), null);
});

test("the approval row's quote must name the cap", () => {
  assert.equal(approvedShellBytes("מאשר חריגה של עד 20 בתים לענף זה"), 20);
  assert.equal(approvedShellBytes("מאשר מיזוג"), 0);
});

test("the allowance is bytes only, bounded, and never touches file counts or a missing allowance", () => {
  assert.throws(() => compareShell(base, { ...base, eagerJsGzip: 501 }), /grew/, "no allowance: exact, as before");
  compareShell(base, { ...base, eagerJsGzip: 520, frameJsGzip: 405, frameCssGzip: 300 }, { allow: 20 });
  for (const key of ["eagerJsGzip", "frameJsGzip", "frameCssGzip"]) assert.throws(() => compareShell(base, { ...base, [key]: base[key] + 21 }, { allow: 20 }), /grew/);
  for (const key of ["eagerJsFiles", "frameJsFiles"]) assert.throws(() => compareShell(base, { ...base, [key]: base[key] + 1 }, { allow: 20 }), /grew/, "file counts stay exact");
  const seen = []; compareShell(base, { ...base, eagerJsGzip: 510 }, { allow: 20, onAllowed: (key, grew, cap) => seen.push([key, grew, cap]) });
  assert.deepEqual(seen, [["eagerJsGzip", 10, 20]], "the use of an allowance is reported");
});

test("CI applies the allowance only to this PR and this exact head; a new commit or another PR gets none; no PR event gets none", () => {
  const body = `חריגה מאושרת: work_log ${ID} עד 20 בתים${tail}`;
  assert.equal(shellByteAllowance(body, { pr: "1751", head: HEAD }), 20);
  assert.equal(shellByteAllowance(body, { pr: 1751, head: "ffffffff0" + HEAD.slice(9) }), 0, "a new head voids it");
  assert.equal(shellByteAllowance(body, { pr: 1752, head: HEAD }), 0, "another PR");
  assert.equal(shellByteAllowance(body, {}), 0, "no PR or head");
  assert.equal(shellByteAllowance(`חריגה מאושרת: work_log ${ID} עד 20 בתים`, { pr: 1751, head: HEAD }), 0, "a declaration without PR and head is not read");
  assert.equal(shellByteAllowance(body.replace("עד 20", "עד 65"), { pr: 1751, head: HEAD }), 0, "above the ceiling");
});
