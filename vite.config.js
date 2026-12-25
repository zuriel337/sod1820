import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { publicLabDocument } from './scripts/lib/royal-lab-document.mjs'
import { assertRoyalPalaceDocument2029, royalBackdropDocument2029, royalPalaceDocument2029 } from './scripts/lib/royal-backdrop-document.mjs'

const rootDir = fileURLToPath(new URL('.', import.meta.url))
// SOD_BUILD_TARGET is still passed by existing scripts and is ignored: 2029 is the only target.
const is2029 = true
// The palace is the only official build (ZURIEL, 23.12.2026, journal 53c696ac). It used to be chosen by the environment variable
// VITE_ROYAL_FOUNDATION_PREVIEW, so a deploy that forgot it returned the previous design with every gate green. The value the code reads is
// fixed here for every build; the environment no longer decides it.
const palaceDefine = { 'import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW': JSON.stringify('true') }

// The HTML labs are standalone documents. A disabled React route alone cannot
// keep them out of a product build. Filter the original public copy at source.
const isolatedReview = process.env.VITE_PUBLIC_LAUNCH_READ_ONLY_PREVIEW === 'true'
  && process.env.VITE_ROYAL_HERE_REVIEW === 'owner-only'
  && process.env.VITE_ROYAL_HEICHAL_20 === 'owner-only'
const productAssets = {
  name: 'royal-product-assets',
  apply: 'build',
  writeBundle({ dir }) {
    if (!dir) return
    // The emitted document must be the palace's; without its first-frame mark the build fails instead of shipping the previous design.
    assertRoyalPalaceDocument2029(readFileSync(resolve(dir, '2029.html'), 'utf8'))
    if (isolatedReview) return
    const publicRoot = resolve(rootDir, 'public')
    const privateAssets = new Set(['tree337', 'royal337/heichal-v14.html', 'royal337/heichal-v20.html']
      .map(file => resolve(publicRoot, file)))
    cpSync(publicRoot, dir, { recursive: true, force: false, filter: file => !privateAssets.has(file) })
    for (const [file, bytes] of publicLabDocument(readFileSync(resolve(publicRoot, 'royal337/heichal-v20.html'), 'utf8'))) {
      mkdirSync(dirname(resolve(dir, file)), { recursive: true })
      writeFileSync(resolve(dir, file), bytes)
    }
  },
}

// 2029 is the only product. The single entry is 2029.html; there is no Legacy document or build target.
export default defineConfig({
  // Reuse the reviewed F20 boundary: the existing Supabase/Auth client remains
  // single; only its optional Realtime transport waits for a channel action.
  // (is2029 is constant true now; the conditional form is kept because the Realtime entry-split contract test asserts it.)
  resolve: is2029 ? {
    alias: [
      { find: /^@supabase\/auth-js$/, replacement: resolve(rootDir, 'src/lib/authLazy2029.js') },
      { find: /^@supabase\/realtime-js$/, replacement: resolve(rootDir, 'src/lib/realtimeLazy2029.js') },
      // Same boundary for Storage (shell budget, 16.11.2026): only from().upload/getPublicUrl are used; the real client loads on the first upload.
      { find: /^@supabase\/storage-js$/, replacement: resolve(rootDir, 'src/lib/storageLazy2029.js') },
    ],
  } : undefined,
  plugins: [react(), productAssets, { name: 'royal-backdrop-document-2029', transformIndexHtml(html) {
    const document = royalBackdropDocument2029(html)
    // The streamed article precedes the lazy frame CSS. Reserve the same closed
    // crown and one-line discovery slot as RoyalMotion, including without JS.
    return document.replace('</head>', `<style data-royal-reading>
      html{--reading-reserve:132px;--reading-bar:78px;--reading-crown:65px}
      @media(max-width:1050px){html{--reading-bar:63px;--reading-crown:52px}}
      @media(max-width:980px){html{--reading-reserve:122px}}
      @media(max-width:340px){html{--reading-reserve:116px}}
      html.sod-af-first #root,html:has(#sod29-ssr-article:not([data-ssr-standalone])) #root{margin-block-end:calc(var(--reading-bar) - var(--reading-reserve))}
      html.sod-af-first #root .sod29-opening,body:has(#sod29-ssr-article:not([data-ssr-standalone])) .sod29-opening{--o-bar:var(--reading-bar);--o-crown:var(--reading-crown);--o-reserve:0px}
      #sod29-ssr-article:not([data-ssr-standalone])>.sod29-main{padding-block-start:46px!important}
      @media(min-width:981px){#sod29-ssr-article .sod29-main-stage.has-context-rail>.sod29-content{width:100%}}
      #sod29-ssr-article .sod29-reading-post{color:#faf9f4;--s29-ink-soft:#c8d6e6}
      #sod29-ssr-article[data-frame-theme-preset=light] .sod29-reading-post{color:#122546;--s29-ink-soft:#33425a}
      #sod29-ssr-article[data-frame-theme-preset=parchment] .sod29-reading-post{color:#122546;--s29-ink-soft:#554633}
      #sod29-ssr-article :is(.sod29-reading-post,h1,h2,h3){font-family:Rubik,sans-serif!important}
      #sod29-ssr-article .k29-cats .k29-cat{display:inline-flex;align-items:center;min-height:44px}
      .surface-post .sod29-reading-post .sod29-reading-hero-copy>.sod29-post-details:not([open]){min-block-size:44px;min-inline-size:min(100%,12em)}
    </style></head>`)
  } }, { name: 'royal-palace-document-2029', transformIndexHtml: royalPalaceDocument2029 }],
  define: { __SOD_2029_BUILD__: JSON.stringify(is2029), ...palaceDefine },
  build: {
    copyPublicDir: isolatedReview,
    emptyOutDir: true,
    manifest: true,
    rollupOptions: {
      // These URL, return and presentation helpers are already dependencies
      // of the initial document. Keep their small shared runtime in one
      // download and leave the deferred page, client and lab imports alone.
      output: {
        // Every page downloads the names of the deferred files (the entry chunk's preload table). Seven hash characters
        // instead of eight (the least the bundler accepts here) keep that table small.
        entryFileNames: 'assets/[name]-[hash:7].js',
        chunkFileNames: 'assets/[name]-[hash:7].js',
        assetFileNames: 'assets/[name]-[hash:7][extname]',
        codeSplitting: {
          groups: [{
            name: 'publicReadingRelease2029',
            test: /(?:node_modules\/tslib\/tslib\.es6\.\w+|\/src\/lib\/(publicReadingRelease2029|publicLaunch2029|themePreset2029|paletteTokens2029|format|publicPostUrls|elsJourney|privacy|research\/elsResearchReturnSnapshot)\.js)$/,
            includeDependenciesRecursively: false,
          }, {
            // The Home's words, its search field and the field's rule stay one file, also now that the site search reads the rule.
            name: 'homePublicWords2029', test: /\/src\/(?:lib\/home(?:PublicWords|Search)2029\.js|components\/experience2029\/HomeSearch2029\.jsx)$/, includeDependenciesRecursively: false,
          }],
        },
      },
      input: resolve(rootDir, '2029.html'),
    },
  },
})
