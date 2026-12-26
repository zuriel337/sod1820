// ZURIEL 22.12.2026: the rooms that work are open to every visitor. Their document is the public derivation
// (scripts/lib/royal-lab-document.mjs); the owner document is never named as a public destination.
export const openLabs=new Set(['gematria','gatam','cross','math','cipher','tanakh','yetzirah','zvi'])

// A page of the site that continues the same subject. It stands beside the room and never replaces it.
export const also=Object.freeze({
 gematria:{to:'/gematria',cta:'למחשבון הגימטריה'},
 cross:{to:'/cross',cta:'להצלבות שפורסמו'},
 math:{to:'/number/358',cta:'לדף המספר 358'},
})

// Rooms whose tool is a page of the site. Whether the room is shown is decided by the state of that page (hallRegistrations2029.js), never here.
export const live=Object.freeze({
 calculator:{to:'/gematria',cta:'פתיחת המחשבון'},
 cipher:{to:'/code',cta:'פתיחת הצופן'},
 ahavat:{to:'/book/ahavat-torah',cta:'פתיחת הספר'},
 families:{to:'/books',cta:'כניסה לספרייה'},
})

// The line the room of the crossings opens on, until the reader writes a word: what the heart of the priestly blessing meets. The structure itself, and the count behind this
// number, stand in birkatKohanim2029.js and load with the stones (test/birkat-kohanim-2029.test.mjs holds the two together).
export const crossExample=Object.freeze({expression:'פנים חדשות',method:'רגיל',resultValue:898})
