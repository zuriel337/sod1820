// Test-only projection of the already explicit Preview scopes in App2029.
// It never changes runtime routing or grants a canonical Production rewrite.
import assert from 'node:assert/strict';
export function productionApp2029Source(source) {
  assert.match(source,/const publicFoundationPreview = import\.meta\.env\.VITE_PUBLIC_FOUNDATION_PREVIEW === "true" \|\| PUBLIC_READING_RELEASE;/);
  const block=source.match(/\{publicFoundationPreview && <>[\s\S]*?<\/>\}/)?.[0];
  assert.ok(block,'public Foundation routes must retain their explicit Preview guard');
  const paths=[...block.matchAll(/<Route\s+path="([^"]+)"/g)].map(m=>m[1]);
  // These exact additions were already accepted by Doc37's public URL
  // continuity package. Keep the fixture closed: any extra route still fails.
  assert.deepEqual(paths,['/','/post','/verified','/number','/number/:value','/gallery','/gematria',
    '/tag/:slug','/category/:slug','/community','/community/calculator','/community/researchers','/members',
    '/community/comments','/forum','/forum/:id','/or-geula','/or-geula/video/:id','/contact','/codes','/codes/:slug','/:slug'],
    'new Foundation routes require explicit scope review');
  let result=source.replace(block,'');
  for (const [route,component,guard] of [['/posts','Posts2029Page','import.meta.env.VITE_FUNCTIONAL_UNIFIED_PREVIEW === "true"'],
    ['/archive','PublicArchive2029Page','PUBLIC_READING_RELEASE'],
    ['/reality','RealityPublicReading2029Page','PUBLIC_READING_RELEASE'],
    ['/cross','PostsTaxonomy2029Page','PUBLIC_READING_RELEASE'],
    ['/languages','PostsTaxonomy2029Page','PUBLIC_READING_RELEASE'],
    ['/findings','PublishedFindings2029Page','PUBLIC_READING_RELEASE'],
    ['/research','GematriaEntry2029','(import.meta.env.VITE_FUNCTIONAL_UNIFIED_PREVIEW === "true" || PUBLIC_READING_RELEASE)']]) {
    const guarded=`{${guard} && <Route path="${route}" element={<${component} />} />}`;
    assert.ok(result.includes(guarded),`${route} must retain its explicit accepted build guard`);
    result=result.replace(guarded,'');
  }
  for (const route of ["/timeline", "/broadcasts"]) {
    const guarded = `{PUBLIC_READING_RELEASE && <Route path="${route}" element={<PublicHistory2029Page path="${route}" />} />}`;
    assert.ok(result.includes(guarded), `${route} must use its own public history reader and build guard`);
    result = result.replace(guarded, "");
  }
  // Raziel private preview entry: build-flag gated, built only by the protected review build of its one branch.
  assert.match(source, /const razielEntryPreviewEnabled = import\.meta\.env\.VITE_RAZIEL_ENTRY_PREVIEW === "true";/);
  const razielEntry = result.match(/\{razielEntryPreviewEnabled && <Route path="\/2029\/raziel" element=\{.*<RazielPreviewEntry2029 \/>.*\} \/>\}/)?.[0];
  assert.ok(razielEntry, "/2029/raziel must retain its explicit preview guard");
  result = result.replace(razielEntry, "");
  return result;
}
