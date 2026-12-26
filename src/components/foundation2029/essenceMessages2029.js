// Only pass a state when the owner has reported it. The preview marks all illustrative states.
export const ESSENCE_STATES = Object.freeze({
 load:     {label:"טעינה",       kind:"loading",icon:"books",stone:"teal", title:"העמוד נטען"},
 scan:     {label:"סריקה",       kind:"loading",icon:"scan",stone:"teal", title:"מחפשים במקורות"},
 wait:     {label:"המתנה ממושכת",kind:"loading",icon:"now",stone:"azure", title:"החיפוש במקורות נמשך"},
 save:     {label:"שמירה",       kind:"loading",icon:"save",stone:"azure", title:"שומרים את המחקר"},
 saved:    {label:"הצלחה",       kind:"success",icon:"check",stone:"azure", title:"המחקר נשמר"},
 error:    {label:"שגיאה",       kind:"error",icon:"issue",stone:"ruby", title:"החיפוש לא הושלם",detail:"אפשר לנסות שוב."},
 offline:  {label:"ניתוק",       kind:"unavailable",icon:"signal",stone:"steel", title:"החיבור נותק",detail:"כשהחיבור יחזור, אפשר לנסות שוב."},
 locked:   {label:"נעילה",       kind:"gated",icon:"privacy",stone:"steel",title:"הגישה למחקר נעולה",detail:"דרושה הרשאה לצפייה במחקר הזה."},
 partial:  {label:"תוצאות חלקיות",kind:"partial",icon:"layers",stone:"teal",title:"תוצאות חלקיות",detail:"רק חלק מהמקורות נבדקו."},
 empty:    {label:"מסך ריק",     kind:"empty",icon:"search",stone:"azure",title:"לא נמצאו תוצאות",detail:"כדאי לנסות מילה אחרת."},
 sync:     {label:"סנכרון",    kind:"loading",icon:"signal",stone:"azure", title:"מעדכנים את השינויים"},
 synced:   {label:"סנכרון הושלם",kind:"success",icon:"check",stone:"azure",title:"השינויים סונכרנו"},
 notice:   {label:"התראה",     kind:"notice",icon:"issue",stone:"ruby", title:"השמירה טרם אושרה",detail:"כדאי לבדוק אם המחקר נשמר לפני היציאה."},
 complete: {label:"השלמת מחקר", kind:"complete",icon:"check",stone:"teal",title:"המחקר הושלם"}
})
export const progressCopy = Object.freeze({
 systemWorking:"בתהליך", noRealPercent:"", completedPercent:n=>n+"%", stepsDone:(n,total)=>n+" מתוך "+total,
 whatHappens:"שלבי הבדיקה", operationalStages:"", runningSafe:"הבדיקה נמשכת.",
 meantime:"בינתיים", longWaitLead:"",waitingContext:"", minimize:"להמשיך ברקע",cancel:"ביטול"
})
// Unit counts are scoped to the same running operation. Avoid rounding a partially completed job to 100%.
export function knownUnits(d) {
 if (!d || d.measured!==true || !Number.isSafeInteger(d.done)||!Number.isSafeInteger(d.total)||d.total<=0||d.done<0||d.done>d.total) return null
 if(d.done<d.total && Math.round(100*d.done/d.total)===100)return null
 return {current:d.done,total:d.total}
}
export function canShowResult(id,facts={}) {
 const ok = facts?.confirmed===true && (!facts.failed || id==="error" || id==="offline")
 switch(id){
 case "sync":return ok && facts.syncPending===true && facts.syncAcknowledged!==true
 case "synced":return ok && facts.syncAcknowledged===true && facts.syncPending!==true
 case "notice":return ok && facts.saveUnconfirmed===true && facts.saveAcknowledged!==true
 case "saved": return ok && facts.saveAcknowledged===true && facts.savePending!==true && facts.failed!==true
 case "complete":return ok && facts.researchFinished===true && facts.partial===false && !facts.searchActive
 case "empty":return ok && facts.queryFinished===true && facts.resultCount===0 && facts.partial===false
 case "partial":return ok && facts.partial===true && Number.isSafeInteger(facts.resultCount) && facts.resultCount>0
 case "locked":return ok && facts.permissionDenied===true
 case "offline":return ok && facts.disconnected===true
 case "error":return ok && facts.failed===true
 case "wait":return ok && facts.searchActive===true && facts.longWait===true
 case "scan":return ok && facts.searchActive===true
 case "load":return ok && facts.loading===true
 case "save":return ok && facts.savePending===true && facts.saveAcknowledged!==true
 default:return false
 }
}
