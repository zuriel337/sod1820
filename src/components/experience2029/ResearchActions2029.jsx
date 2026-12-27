import React, {useState} from "react";
import {useAuth} from "../../lib/AuthContext.jsx";
import {useResearch} from "../../lib/research/ResearchProvider.jsx";
import {entityFromPhrase,entityFromNumber} from "../../lib/research/entity.js";
import {buildCalculatorSavedEntity,matchingSavedCalculatorPhrase} from "../../lib/research/calculatorSavedEntity2029.js";
import {localMethodVersion} from "../../lib/research/gematriaFindingIdentity.js";
import {numberCutOrdinals,readNumberCut} from "../../lib/research/numberCutAddress2029.js";
import {entityIdentity} from "../../lib/research/researchSyncState.js";
import {numberExpressionFocusHref} from "../../lib/research/numberExpressionFocus.js";
import {personalActionsLocked} from "../../lib/publicLaunch2029.js";
import {use2029Shell} from "./Sod2029Shell.jsx";
import PersonalSaveButton2029 from "../userCenter/PersonalSaveButton2029.jsx";
import NavigationIcon2029 from "./NavigationIcon2029.jsx";
import FindingShare2029 from "./FindingShare2029.jsx";

// A projection of the current result. The private return station stays in viewReturn.
// `finding`: a thing worth keeping that is not a number (a verse, a chapter, a result of a method). It is kept as the entity it is, and has no calculator.
// `share`: the place's own sharing, when what is shared is the open place itself and not a line of a calculation.
// `personalOnly`: the number window shows save, research and pin; sharing and calculating belong to the calculator it opened from.
export default function ResearchActions2029({expression,method,label,result,root,partial,link,partner,personalOnly=false,finding:given=null,share=null}) {
  const auth=useAuth(), research=useResearch(), shell=use2029Shell();
  const [feedback,inform]=useState("");
  const value=Number(result);
  const named=Boolean(expression && method && !/^\d+$/.test(expression));
  const valid=result!=null && Number.isSafeInteger(value) && value>0;
  const bare=valid && numberExpressionFocusHref(value);
  const focused=valid && named && numberExpressionFocusHref(value,{expression,method});
  // The same finding is the same item here, in the calculator, in the Hall and in the books (12.1): expression, method, version and cut.
  const choice=!given && focused && {expression,methodKey:method,methodLabel:label,resultValue:value,methodVersion:localMethodVersion(method),
    ...numberCutOrdinals(readNumberCut(/\?[^#]*/.exec(link||"")?.[0]))};
  const kept=choice && buildCalculatorSavedEntity(choice,matchingSavedCalculatorPhrase(choice,research.saved));
  const finding=given || {
    ...(kept || (named ? entityFromPhrase(expression,value) : entityFromNumber(value))),
    link:link || focused || bare,
    metadata:{...kept?.metadata,method:named?method:null,value,root:root??value,...(partner?{crossingPartner:partner}:{})}
  };
  const same=row=>entityIdentity(row)===entityIdentity(finding) || Boolean(finding.metadata?.findingId && row?.metadata?.findingId===finding.metadata.findingId);
  const inResearch=(research.cart||[]).some(same);
  const saved=(research.saved||[]).find(same);
  const pinned=research.isPinned?.(finding.id);
  function act(pin){
    if(personalActionsLocked(auth)||!auth.user?.id){
      inform("כניסה לחשבון נדרשת לפעולות אישיות");
      shell.openWorkspace?.();
      return;
    }
    // Research and pin belong to every signed-in member, on every page (53c696ac, decision 2); the provider admits the action.
    const ok=pin?research.togglePin?.(finding):research.addToResearch?.(finding);
    inform(ok?(pin?(pinned?"ההצמדה הוסרה":"הוצמד"):"נוסף למחקר"):"הפעולה לא בוצעה. נסו שוב.");
  }
  const simple={option:"המספר בלבד",url:"https://sod1820.co.il"+bare,title:String(value)};
  const detail={option:"השם והתוצאה",url:"https://sod1820.co.il"+focused,
    title:expression+" · "+value+" · "+(label==="רגיל"||method==="רגיל"?"גימטריה רגילה":label||method)};
  const choices=focused?[detail,simple,{...detail,option:"כולל הפירוט",url:detail.url+"#rf-parts"}]:[simple];
  // When this same calculation was opened from the calculator, the button goes back to that exact place (ZURIEL 25.12.2026).
  // On a phone the header has no return button, so this is the visible way back.
  const calculator=()=>{
    const back=research.context?.returnTo, from=back?.selection;
    if(back?.lens==="gematria" && from?.expression===expression && from?.method===method && from?.resultValue===value && shell.returnExact) return shell.returnExact();
    shell.go("/gematria?"+new URLSearchParams({q:expression||String(value),...(method?{m:method}:{})}));
  };
  if(!valid && !given)return <div className="research337" role="status"><small>ממתינים לתוצאת החישוב…</small></div>;
  return <div className="research337" data-keeps={given?"thing":undefined} role="group" aria-label="פעולות מחקר" dir="rtl">
    <PersonalSaveButton2029 royal compact entity={finding}/>
    <button type="button" aria-pressed={inResearch} disabled={inResearch} onClick={()=>act(false)}>
      <NavigationIcon2029 name="research" size={19}/>{inResearch?"במחקר":"למחקר"}
    </button>
    <button type="button" aria-pressed={!!pinned} onClick={()=>act(true)}>
      <svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true"><path d="M8 3h8l-1 7 4 5H5l4-5zM12 15v7"/></svg>{pinned?"מוצמד":"הצמדה"}
    </button>
    {!personalOnly && <>
    {share || <FindingShare2029 kind="number" label="שיתוף" number={value} choices={choices} url={choices[0].url}
      expression={named?expression:""} value={value} method={label||method} sourceSurface="number-finding-2029"/>}
    {valid && <button type="button" onClick={calculator} data-research-calculator><NavigationIcon2029 name="calculator" size={19}/>מחשבון</button>}
    </>}
    {partial && <small>השמירה משחזרת את הביטוי והשיטה בלבד. החתך נשמר בחזרה באותו מסע.</small>}
    {saved && named && !given && saved.metadata?.method!==method && <small>הביטוי כבר בשמורים. השיטה הנוכחית לא אומתה בשמירה.</small>}
    {feedback && <small role="status">{feedback}</small>}
  </div>;
}
