// ZURIEL 25.12.2026: on the number page (מלכות) the structure opens under the tapped square, the squares fold into one window
// with the list, the gematria squares take the pressed method's colour, and the equal phrases run in two rows.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const stage=read('src/components/number2029/FusionNumberStage2029.jsx')
const css=read('src/components/number2029/royalFusionNumber2029.css')

test('the new window belongs to royal mode only; the other rooms keep the small window', () => {
  assert.match(stage,/const smart=royalMode&&!props\.kingdom/)
  assert.match(stage,/const royalMode=useExperienceMode\(\)==='royal'/)
  assert.match(stage,/return \[methodButton\(m\),smart\?<React\.Fragment key="structure">\{structure\(true\)\}<\/React\.Fragment>:\s*<NumberPeek2029/)
})

test('the structure is rendered once: under the square, inside the window, or in its usual place', () => {
  assert.equal(stage.split('<Parts inline=').length-1,1)
  assert.match(stage,/\{value!=null&&!structureAt&&structure\(false\)\}/)
  assert.match(stage,/\{inWindow&&structureAt&&structure\(true\)\}/)
  assert.match(stage,/<summary>חתכים ופעולות<\/summary>/)
})

test('folding keeps every capability reachable and is remembered on this device', () => {
  for(const label of ['לכווץ את השיטות ולחבר לרשימה','ריבועים ⌄','חלונית','המבנה ']) assert.ok(stage.includes(label),label)
  assert.match(stage,/localStorage\.setItem\('sod29\.number\.compact'/)
  assert.match(stage,/aria-label="שיטת החיבור"/)
})

test('gematria squares follow the pressed method, with no brown fill, and two rows below the wide layout', () => {
  assert.match(stage,/'--rf-m':tone\(key\)/)
  assert.match(css,/--sq-on:color-mix\(in srgb,var\(--rf-m,#448ddf\) 56%,var\(--bg\)\)/)
  assert.doesNotMatch(css,/#8f6c1f|#c9973f|#9a6fd0/)
  assert.match(css,/\.rf-reel>div\{display:grid;grid-auto-flow:column;grid-template-rows:repeat\(2,minmax\(58px,auto\)\)/)
})
