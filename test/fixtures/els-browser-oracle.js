// Existing browser acceptance oracle. Only isolated fixtures supply this transport.
// No session, remote endpoint or research/publication authority.
export function verify({ op, payload, denied }, letters, TORAH_LEN, ELS_GOLDEN_CORPUS_ID) {
  if (denied) return { ok: false, error: 'bridge_unavailable' };

  const hi = payload.scope === 'tanakh' ? letters.length : TORAH_LEN;
  const corpusId = payload.scope === 'tanakh'
    ? '0b022e8eef6f9c16a20c3836c11e652e5cac45469016766f7f4fc670c9f84e1b'
    : ELS_GOLDEN_CORPUS_ID;
  if(op==='page'){
    const term=payload.term.replace(/[^א-ת]/g,'').replace(/[ךםןףץ]/g,c=>({'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'}[c]));
    const hits=[],size=payload.page_size||500;
    for(let skip=payload.skip_min;skip<=payload.skip_max;skip++){
      for(let start=letters.indexOf(term[0]);start>=0&&start<hi;start=letters.indexOf(term[0],start+1))for(const dir of [1,-1]){
        if(payload.after_skip!=null&&(skip<payload.after_skip||skip===payload.after_skip&&(start<payload.after_start||start===payload.after_start&&dir>=payload.after_dir)))continue;
        const end=start+dir*skip*(term.length-1);if(end<0||end>=hi)continue;
        let ok=true;for(let k=1;k<term.length;k++)if(letters[start+dir*skip*k]!==term[k]){ok=false;break;}
        if(ok)hits.push({skip,dir,start,positions:Array.from(term,(_,k)=>start+dir*skip*k)});
        if(hits.length>size)break;
      }
      if(hits.length>size)break;
    }
    const hasMore=hits.length>size,rows=hits.slice(0,size),last=rows.at(-1);
    return {ok:true,result:{contract:'els_search_page_v1',status:rows.length?'OK':'EXECUTED_EMPTY',scope:payload.scope,corpus_id:corpusId,input:{normalized:term},hits:rows,
      completion:{executed:true,has_more:hasMore,continuation:hasMore?{after:{skip:last.skip,start:last.start,dir:last.dir}}:null}},trace_id:'ordered-page-oracle'};
  }
  if(op!=='verify_batch')return {ok:false,error:'unsupported_test_operation'};
  if (payload.corpus_id !== corpusId) return { ok: true, result: { status: 'CORPUS_MISMATCH' } };
  const term = payload.term.replace(/[^א-ת]/g, '');
  if (payload.candidates.length > 4000 || payload.candidates.length * term.length > 64000) {
    return { ok: false, error: 'budget_exceeded' };
  }
  const verified = [];
  const seen = new Set();
  payload.candidates.forEach((candidate, ordinal) => {
    const id = `${candidate.skip}/${candidate.dir}/${candidate.start}`;
    if (seen.has(id)) return;
    seen.add(id);
    let matches = Number.isInteger(candidate.skip) && candidate.skip >= 2 &&
      [1, -1].includes(candidate.dir) && Number.isInteger(candidate.start);
    for (let offset = 0; matches && offset < term.length; offset++) {
      const index = candidate.start + candidate.dir * candidate.skip * offset;
      matches = index >= 0 && index < hi && letters[index] === term[offset];
    }
    if (matches) verified.push({ ...candidate, input_ordinal: ordinal });
  });
  return { ok: true, result: { status: 'OK', corpus_id: corpusId, verified }, trace_id: 'native-ui-oracle' };
}
