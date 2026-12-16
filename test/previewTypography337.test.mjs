import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
test('Approved typography extends to exports, SVG and the ELS source template',()=>{
  const targets=execFileSync('git',['ls-files','-z','--','src','public','tools/els','2029.html'],{encoding:'utf8'}).split('\0');
  const blocked=/(?:Frank(?:\s|\+|%20|-)*Ruhl|\bGeorgia\b)/i;
  const uses=targets.filter(file=>/\.(?:[cm]?[jt]sx?|css|html|svg)$/.test(file)&&blocked.test(readFileSync(file,'utf8')));
  assert.deepEqual(uses,[]);
});
