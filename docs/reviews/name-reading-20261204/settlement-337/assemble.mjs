// Release preparation only. Preserve the verified v95 changes missing from main.
// Inputs: canonical package-ai-analyze output, then an authorized readback of ai-analyze.
// No network, keys, private packets, checkout merges or deployment.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
const old=fileURLToPath(new URL("../backup/ai-analyze-v92.bundle.index.ts",import.meta.url));
const [built,current,out]=process.argv.slice(2);
const sha=b=>createHash("sha256").update(b).digest("hex");
const pin=(file,hash)=>assert.equal(sha(readFileSync(file)),hash,file);
pin(old,"9ad6ff905912ec6c3148bc9ff8269b69bac5a5f4c74f66eebe20e298d569687b");
pin(current,"7353b3e42cbdc71f006a55eeb83fc2ccc3c5133d2195f8e4ffc4a864e2b20fa0");
pin(built,"04cede87f162d3e7b6dc063252ba34032269af17ed194b70147b5b92ba2b45ae");
const join=(a,b,c)=>execFileSync("git",["merge-file","-p","--",a,b,c],{maxBuffer:2**21});
const candidate=join(built,old,current);
assert.equal(sha(candidate),"e9eb59cf04fb4d71409a103bfcb0a1e3180aec6ce7cd35c40aa8469be2b8f1b6");
writeFileSync(out,candidate,{mode:0o600,flag:"wx"});
assert.deepEqual(join(out,current,old),readFileSync(built));
console.log(sha(candidate));
