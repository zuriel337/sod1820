import React, { useEffect, useState } from "react";
import { Palette2029Provider, royalMasterPreview, use2029Palette } from "../../lib/palette2029.js";
import Sod2029Shell from "./Sod2029Shell.jsx";
import RoyalSheet2029 from "./RoyalSheet2029.jsx";
import { calcGem } from "../../lib/gematriaCore.js";
import { elsSearchHistoryEntry } from "../../lib/research/elsSavedDiscovery.js";
import { elsResearchReturnLoad } from "../../lib/research/elsResearchReturnSnapshot.js";
import Native from "./ElsNativeClassic2029.jsx";
import ProfileSwitch from "./ElsMatrixProfileSwitch.jsx";
import { CipherCommentList2029 } from "./CipherComments2029.jsx";
import { normalizePostCommunityComment } from "./postComments2029.js";
import { reviewCandidate, stageReviewContribution, reviewOccurrences, getSavedMatrices, readReviewHistory, recordReviewSearch, persistReviewHistory } from "./elsReliabilityFixture.js";
import "./els2029-research.css";

// Reproducible coordinates from the checked-in text. No row IDs, profiles,
// live metadata or media. Opening and verification use the existing engine.
const example = (term, skip, start, direction, findings) => ({
  id: "example-" + skip, title: term, search_term: term, scope: "torah",
  skip_distance: skip, start_index: start, direction, corpus_id: "0b022e8eef6f9c16",
  positions: { findings },
});
const examples = [
  example("קולומביה", 4545, 248765, "fwd", [{ t: "חללנהל", sh: ["1514_1_254827"] }]),
  example("אזנקוט", 12369, 278555, "back", [
    {t:"הערבימיעשואתו",sh:[],sourceShown:["1_1_204341"]}, {t:"רדמהרמזה",sh:[],sourceShown:["1_1_266180"]},
    {t:"כישחתעמכ",sh:[],sourceShown:["1_1_266188"]}, {t:"אשר",sh:[],sourceShown:["1_1_266196"]},
    {t:"פנדרוס",sh:[],sourceShown:[]},
  ]),
  example("ובו תגנב", 4286, 73698, "back", [
    {t:"בנימינ",sh:[],sourceShown:["1_1_69412"]}, {t:"עלהבידי",sh:["4287_-1_60843"]},
  ]),
  example("תורה קדשה", 10065, 50890, "fwd", []),
];

examples[1].reviewSlug="example-azankot";
const axisExample = {...examples[1],
  positions:{findings:[{t:"ורעחטאו",sh:["12371_1_229078"]},...examples[1].positions.findings]}};
const reverseExample = example("עלה בידי",4287,60843,"back",[{t:"ובותגנב",sh:["4286_-1_73698"]}]);
reverseExample.reviewSlug="example-ale";
examples.push(reverseExample);

const outcomes = {
  running:"החיפוש מתבצע…", empty:"לא נמצאו התאמות בהיקף שנבדק", partial:"כיסוי חלקי · הסריקה לא הושלמה",
  stopped:"החיפוש נעצר", failed:"החיפוש נכשל", candidate:"מועמד שטרם אומת",
  outside:"מופע מחוץ לחלון", verified:"נמצאו התאמות מאומתות",
};
const corpus = scope => scope === "tanakh"
  ? "0b022e8eef6f9c16a20c3836c11e652e5cac45469016766f7f4fc670c9f84e1b" : "0b022e8eef6f9c16";
function History({rows,persisted,clear,state,fold,busy,repeat,resume,expand}) {
  return <details className="els29-review-history r29-card">
    <summary>היסטוריית המחקר · {rows.length}</summary>
    <p>{persisted ? "עד 50 חיפושים בכרטיסייה הזאת בלבד. הספירה נפרדת מהממצאים." : "האחסון חסום. ההיסטוריה זמינה עד רענון הדף."}</p>
    {!rows.length ? <p>טרם בוצע חיפוש.</p> : null}
    {rows.map(entry=>{
      const m=entry.metadata, r=m.receipt, box=m.window;
      const local=entry.searchKind==="window";
      const same=state?.verification?.state==="MATCH" && state.scope===entry.scope && state.verification.corpus_id===m.corpusId;
      const ready=!local || (same && m.axis===state.axis.hitId && fold!==null && (state.findings?.length<24 || state.findings.some(f=>f.t===entry.term)));
      const canContinue=!local && same && state.termRaw===entry.term && state.search?.occurrences?.continuation &&
        m.outcome==="partial" && rows.find(e=>e.searchKind!=="window")===entry;
      return <article key={entry.id} className="r29-card">
        <strong>{entry.term}</strong> · {outcomes[m.outcome]}
        <div>{entry.scope==="torah"?"תורה":"תנ״ך"} · {local?"חיפוש במטריצה":m.terms.length>1?"הצלבה":"חיפוש ראשי"} · {new Date(m.endedAt||m.startedAt).toLocaleString("he-IL")}</div>
        {box?.S ? <div>חלון <bdi>{box.r1-box.r0+1} × {box.cw}</bdi> · רוחב שורה {box.S}</div> : null}
        {r?.min ? <div>דילוגים <bdi>{r.min}–{r.max}</bdi> · שני הכיוונים</div> : null}
        {r?.kind==="window" ? <small>{r.skipCount} דילוגים אפשריים בחלון · {r.count} התאמות שאינן חופפות במלואן לציר</small>
        : r?.kind==="ordered" ? <small>בדיקה סדורה {r.through>1?"עד דילוג "+r.through:"ללא טווח מלא"} · הגילוי הנוסף נבדק בנפרד</small>
        : <small>אין אישור לכיסוי מלא.</small>}
        {m.found>0 && <div>מופעים שאומתו · {m.found}</div>}
        <details><summary>פרטי הבדיקה</summary>
          {r?.hitIds?.length>0 && <div>מזהי מופעים מאומתים · {r.hitIds.length} מתוך {r.verified}
            <div dir="ltr">{r.hitIds.join(" · ")}</div></div>}
          {r?.kind==="ordered" && <div>התאמות בעמוד הסדור · {r.count ?? "לא ידוע"}</div>}
          <bdi>{m.engine} · {m.corpusId}</bdi>
          {m.axis && <div>ציר <bdi>{m.axis}</bdi></div>}
          {box?.S && <div>שורות <bdi>{box.r0}–{box.r1}</bdi> · עמודות <bdi>{box.c0}–{box.c0+box.cw-1}</bdi> · ספירה מאפס</div>}
        </details>
        <div className="els29-review-actions">
          {ready ? <button className="r29-btn is-quiet" disabled={busy} onClick={()=>repeat(entry)}>{local?"חפש מחדש בחלון הנוכחי":"חפש מחדש"}</button>
            : <small>חזרו לציר המקורי כדי לחפש בו שוב.</small>}
          {ready && local && !fold && state.ui?.ctxR < 8 && <button className="r29-btn is-quiet" disabled={busy} onClick={expand}>הרחב את החלון</button>}
          {canContinue && <button className="r29-btn is-primary" disabled={busy} onClick={resume}>המשך סריקה</button>}
        </div>
      </article>;
    })}
    {rows.length ? <button className="r29-btn is-quiet" disabled={busy} onClick={clear}>נקה היסטוריית בדיקה</button> : null}
  </details>;
}

function Timeline({matrix,state,items,credit,proposals,openItem,save,owned,busy}) {
  const root=items.find(i=>i.axis);
  if (!matrix?.reviewSlug || !root) return <button className="r29-btn is-quiet" onClick={save} disabled={busy}>
    {owned?"עדכן מטריצה":"שמור מטריצה"}
  </button>;
  const candidate=items.find(i=>reviewCandidate(matrix,state,i.occurrenceId,proposals));
  const linked=proposals.filter(p=>p.target_id===matrix.id);
  const source=items.find(i=>i.skip===1);
  const discussion=[
    {id:matrix.id,author_name:credit,body:"מחקר מקורי · "+matrix.search_term+" · ציר מאומת",occurrenceId:root.occurrenceId},
    {id:"reference",parent_id:matrix.id,author_name:"תרומת מערכת",created_at:"2026-12-01T10:00:00Z",
      body:source?"הפניה לרצף מקור · "+source.label+" · מאושר בדוגמה":"הפניה לציר המקורי · מאושר בדוגמה",
      occurrenceId:(source || root).occurrenceId},
    {id:"reply",parent_id:"reference",author_name:"חוקר בדיקה",created_at:"2026-12-02T10:00:00Z",
      body:"תגובה להפניה · אפשר לבדוק את האותיות במטריצה."},
    ...linked,
  ];
  const comments=discussion.map(row=>({...normalizePostCommunityComment(row,"local-review"),occurrenceId:row.occurrenceId}));
  return <section className="els29-review-thread r29" aria-label="ציר זמן מחקרי">
    <h3>ציר זמן מחקרי · {matrix.search_term}</h3>
    <p>המחשת דיון בלבד. התגובות והתאריכים לדוגמה. הצעות נשארות כאן עד לרענון.</p>
    {candidate ? <button className="r29-btn is-primary" disabled={busy} onClick={()=>openItem(candidate)}>הוסף גילוי למטריצה</button>
      : <p>להצעה חדשה יש לבחור ממצא מאומת שעדיין לא נוסף.</p>}
    <button className="r29-btn is-quiet" disabled={busy} onClick={save}>שמור עותק אישי</button>
    {linked.length>0 && <p role="status">הצעות מקומיות שממתינות לאישור · {linked.length}</p>}
    <CipherCommentList2029 rows={comments} renderAction={comment=>{
      const item=items.find(i=>i.occurrenceId===comment.occurrenceId);
      return item ? <button className="r29-btn is-quiet" disabled={busy} onClick={()=>openItem(item)}>
        {item.label} · הצג מופע
      </button> : null;
    }}/>
  </section>;
}

function Inspector({items, close, promote, focus, lens, discover, save, pairs, back, credit, proposal}) {
  const [chosen,choose] = useState(null);
  const item = items.find(i=>i.occurrenceId===chosen) || items[0];
  const run = action => event => { close(); action(item,event); };
  const source = item.skip===1;
  return <RoyalSheet2029 data-sheet="els-axis" portalRoot={document.fullscreenElement} titleId="els-axis-title" onClose={close}>
    <h2 id="els-axis-title">{item.term==="ורעחטאו"?"ורע חטאו":item.term==="ובותגנב"?"ובו תגנב":item.label}</h2>
    <p>{source?"רצף מקור":item.axis?"ציר מרכזי":"ממצא מאומת"} · דילוג <bdi>{item.skip}</bdi> · {item.dir===1?"קדימה":"אחורה"}</p>
    <p>מיקום התחלתי <bdi>{item.start+1}</bdi> · ספירה מאחת{credit && <><br/>מחקר מקורי · {credit}</>}</p>
    {items.length>1 && <div className="els29-review-actions" aria-label="מופעים באות שנבחרה">
      {items.map(i=><button key={i.occurrenceId} className="r29-btn is-quiet" aria-pressed={item===i}
        onClick={()=>choose(i.occurrenceId)}>{i.label} · {i.skip}</button>)}
    </div>}
    {!source && !item.axis && <button className="r29-btn is-primary" onClick={run(promote)}>הפוך לציר מרכזי</button>}
    {back && <button className="r29-btn is-quiet" onClick={run(back.go)}>חזרה אל {back.label}</button>}
    <div className="els29-review-actions">
      <button className="r29-btn is-quiet" onClick={run(focus)}>מיקוד במטריצה</button>
      <button className="r29-btn is-quiet" onClick={run(i=>lens(i,"verse-context"))}>פסוקי המקור</button>
      {!source && <button className="r29-btn is-quiet" onClick={run(i=>lens(i,"line-context"))}>המשך לשני הכיוונים</button>}
      {item.axis && <button className="r29-btn is-quiet" data-royal-action="journey" onClick={run(discover)}>גלה סביב הציר</button>}
      {!item.axis && !source && <button className="r29-btn is-quiet" onClick={run(pairs)}>חפש מפגשים עם הציר</button>}
      <button className="r29-btn is-quiet" onClick={run(save)}>{credit?"שמור עותק אישי":"שמירה"}</button>
    </div>
    {proposal?.(item,close)}
    <details><summary>גימטריה רגילה · {calcGem(item.term)}</summary>
      <p>{Array.from(item.term,c=>c+" "+calcGem(c)).join(" + ")}</p>
    </details>
    <button className="r29-btn is-quiet" onClick={close}>סגור חלונית ציר</button>
  </RoyalSheet2029>;
}

export default function ElsReliabilityPreview2029() {
  const exampleKey = new URLSearchParams(window.location.search).get("example");
  const direct = ["axis","return","azankot"].includes(exampleKey);
  const [matrix,setMatrix] = useState(() => exampleKey==="axis" ? axisExample : exampleKey==="return" ? reverseExample : direct ? examples[1] : examples[0]);
  const [journey,load] = useState(null);
  const [trail,setTrail] = useState([]);
  const open = row => { setTrail([]); load(null); setLatest(null); setMatrix(row); };
  const promote = (item, snapshot) => {
    if (!snapshot) return;
    setTrail(prev=>[...prev.slice(-19),snapshot]);
    const words=item.words.map(word=>{
      const f=snapshot.findings.find(f=>f.t===word.t);
      return f ? {...word,sh:f.shown,sourceShown:f.sourceShown} : word;
    });
    load({...item,words,corpusId:snapshot.corpusId,researchNonce:crypto.randomUUID()});
  };
  const last=trail.at(-1);
  const back=last && {label:last.term,go:()=>{
    const origin={...last.axis,term:last.normalizedTerm,corpus:last.scope,corpusId:last.corpusId};
    load({...elsResearchReturnLoad({origin,returnSnapshot:last}),researchNonce:crypto.randomUUID()});
    setTrail(prev=>prev.slice(0,-1));
  }};
  const original=matrix===axisExample ? examples[1] : matrix;
  const credit=original?.reviewSlug ? "יניב לוי" : null;
  const [history,setHistory]=useState(readReviewHistory);
  const [persisted,setPersisted]=useState(true);
  const [latest,setLatest]=useState(null);
  useEffect(()=>{setPersisted(persistReviewHistory(history));},[history]);
  const record=(request,op)=>{
    const entry=elsSearchHistoryEntry(request,op);
    if (!entry) return;
    setHistory(prev=>recordReviewSearch(prev,entry));
    if (request.kind==="findings") setLatest({seq:request.seq,message:outcomes[entry.metadata.outcome]});
  };
  const [proposals,setProposals]=useState([]);
  const proposal=(state,item,close)=>{
    if (!reviewCandidate(original,state,item.occurrenceId,proposals)) return null;
    return <button className="r29-btn is-primary" onClick={()=>{
      setProposals(prev=>stageReviewContribution(prev,original,state,item.occurrenceId,original.id));
      close();
      if (!document.fullscreenElement) requestAnimationFrame(()=>document.querySelector(".els29-review-thread")?.scrollIntoView({block:"start"}));
    }}>הוסף גילוי למטריצה · הצעה מקומית</button>;
  };
  const [saved, setSaved] = useState([]);
  const [profile, change] = useState("RESEARCH");
  useEffect(() => {
    const refresh = () => getSavedMatrices().then(setSaved);
    refresh();
    window.addEventListener("els-review-saved", refresh);
    return () => window.removeEventListener("els-review-saved", refresh);
  }, []);
  const palette = use2029Palette();
  const royal = royalMasterPreview(palette);
  return <Palette2029Provider value={royal}>
    <div data-royal-review={palette.preset==="dark" ? "night" : "reading"} style={{
      "--r29-action-fill":royal.royalAction, "--r29-action-icon":royal.royalIcon,
      "--r29-selected":royal.royalSelected, "--r29-journey":royal.royalJourney, "--r29-ai":royal.royalIntelligence,
    }}>
    <Sod2029Shell surface="els" title="הצופן התנ״כי" introVariant="compact" wide>
    <details className="sod29-section r29" open={!direct || saved.length > 0} aria-label="בדיקת אמינות">
      <summary>פריוויו מוגן · דוגמאות ושחזורים</summary>
      <p>הבדיקה מול עותק מקומי של הטקסט. השמירות זמינות עד רענון הדף. אין פרסום או כתיבה לחשבון.</p>
      {credit && <p>מחקר מקורי · {credit}{matrix!==examples[1] && " · המופע הנוסף להמחשה בלבד"}</p>}
      {matrix===examples[1] && <p>תוצאת החיפוש המקורי של פנדרוס אינה ידועה. בבדיקה נפרדת בחלון <bdi>25 × 200</bdi> לא נמצאו קווים שלמים לפנדרוס או לפינדרוס. בדיקה רחבה יותר נעצרה.</p>}
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
        {examples.map(row => <button key={row.id} className="r29-btn is-quiet" aria-pressed={matrix === row}
          onClick={() => open(row)}>{row.title}</button>)}
        <button className="r29-btn is-quiet" aria-pressed={matrix===axisExample} onClick={() => open(axisExample)}>אזנקוט · בדיקת ציר</button>
        <button className="r29-btn is-primary" onClick={() => open(null)}>חיפוש חדש</button>
      </div>
      {saved.length > 0 && <div aria-label="שמירות בבדיקה">{saved.map(row =>
        <button key={row.id} className="r29-btn is-quiet" onClick={() => open(row)}>שחזור · {row.title}</button>)}</div>}
    </details>
    <section className="sod29-focus-stage" data-els-2029-surface="v1">
      <section className="sod29-section" data-els-classic-2029="native-v1">
        <Native researchLoad={journey} onResearchRestore={promote} review={{Timeline,original,proposals,proposal,Inspector,occurrences:reviewOccurrences,back,credit,History,history,persisted,corpus,record,latest,clear:()=>setHistory([])}} initialFindingsOpen={direct && !!credit} key={matrix===axisExample?"axis":matrix?.id || "new"} matrix={matrix} matrixFirst compactWorkspace unifiedWorkspace
          researchProfile={profile === "RESEARCH"} onResearchProfileChange={enabled => change(enabled ? "RESEARCH" : "CLASSIC")}
          compactProfiles={<ProfileSwitch compact profile={profile} onChange={change} allowed={["CLASSIC","RESEARCH"]} />} />
      </section>
    </section>
  </Sod2029Shell></div></Palette2029Provider>;
}
