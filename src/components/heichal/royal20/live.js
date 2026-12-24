// ZURIEL 22.12.2026: the rooms that work are open to every visitor; the book "אהבת תורה" stays "בבנייה". Their document is the public derivation
// (scripts/lib/royal-lab-document.mjs); the owner document is never named as a public destination.
import {METHODS_LAB} from '../../../lib/research/textMethods2029/gate.js'
export const openLabs=new Set(['gematria','gatam','cross','math','cipher','tanakh','yetzirah','zvi'])

// A page of the site that continues the same subject. It stands beside the room and never replaces it.
export const also=Object.freeze({
 gematria:{to:'/gematria',cta:'למחשבון הגימטריה'},
 cross:{to:'/cross',cta:'להצלבות שפורסמו'},
 math:{to:'/number/358',cta:'לדף המספר 358'},
 cipher:{to:'/code',cta:'לחיפוש בצופן התנ״כי'},
})

// Rooms whose own tool is not built yet, while an open page of the site already serves the visitor.
export const live=Object.freeze({
 mirrors:{to:'/languages',cta:'לשבילי שפה',summary:'קוראים את המאמרים שפורסמו על קשרים בין שפות. הכלי להשוואת שפות עדיין בהכנה.'},
 // Prepared for ZURIEL, and seen in the private review only: the book opened on 24.12.2026, and this row still says that it is closed.
 ...(METHODS_LAB?{ahavat:{to:'/book/ahavat-torah',cta:'לספר',summary:'הספר פתוח: שער, פרקים, עמודים סרוקים ומוזיאון של מחקר.'}}:{}),
 families:{to:'/books',cta:'לספרים ולמקורות',summary:'קוראים בספרים ובמקורות שכבר פתוחים באתר. עיון במקורות פרטיים ידרוש הרשאה.'},
})
