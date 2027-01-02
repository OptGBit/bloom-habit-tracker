/* ── Bloom Extras: Read, Budget, Year/Wheel, Goals, Badges, Review */

function year(){
 const gy=new Date().getFullYear(),first=new Date(gy,0,1),cells=[];for(let i=0;i<(first.getDay()+6)%7;i++)cells.push('<b></b>');
 for(let d=new Date(first);d.getFullYear()==gy;d.setDate(d.getDate()+1)){const k=iso(d),sc=score(k);cells.push(`<button type="button" class="day-sq ${k==iso(new Date())?'td':''}" style="opacity:${.14+.86*sc/100}" title="${k}: ${sc}%" aria-label="${k}: ${sc}% of habits" data-heat="${k}"></button>`)}
 return `<div class="eyebrow">Annual Compass</div><h1>My <i>${gy}</i></h1><section><h2>Word for the year</h2><div class="row"><input type="text" id="word" aria-label="Word for the year" placeholder="Steady" value="${esc(S.word)}"></div></section>
${wheel()}
<section><h2>Every day of ${gy}</h2><p>Richer gold marks days with more rituals kept.</p><div class="days">${cells.join('')}</div></section>`}

/* ── Reading Tracker 2.0 ───────────────────────────────────────── */
const RTIMER_KEY=KEY+'-read-timer';
let rFilter='All',rQuery='',rSort='updated',rTag='',rNewSpine='#c9a96e',editBookId='',rUnlocked=false;
let rBookTab={}; // { [bookId]: 'journal'|'quotes'|'words'|'' }
let rTimer=null; // { id, title, start }
try{
 const rt=JSON.parse(localStorage.getItem(RTIMER_KEY)||'null');
 if(rt&&(rt.id||rt.title)&&rt.start)rTimer=rt;
}catch(e){}
function saveRTimer(){
 try{if(rTimer)localStorage.setItem(RTIMER_KEY,JSON.stringify(rTimer));else localStorage.removeItem(RTIMER_KEY)}catch(e){}
}
function rTimerText(){
 if(!rTimer)return '';
 const s=Math.max(0,Math.floor((Date.now()-rTimer.start)/1000));
 const m=Math.floor(s/60),sec=s%60;
 return `${m}:${String(sec).padStart(2,'0')}`;
}
setInterval(()=>{
 if(!rTimer)return;
 const t=rTimerText();
 document.querySelectorAll('[data-rtimer-display]').forEach(el=>{
  el.textContent=(el.dataset.rtimerMode==='pill'?`${rTimer.title} · `:'Stop · ')+t;
 });
},1000);

function allQuotes(){
 const out=[];
 (S.library||[]).forEach((b,bi)=>{
  (b.quotes||[]).forEach((q,qi)=>out.push({bi,qi,b,q}));
 });
 return out.sort((a,b)=>(b.q.d||'').localeCompare(a.q.d||''));
}
function yearInReadingHTML(){
 const y=String(new Date().getFullYear());
 const lib=S.library||[];
 const finDated=lib.filter(b=>b.st=='Finished'&&b.finDate&&b.finDate.startsWith(y));
 const finUndated=lib.filter(b=>b.st=='Finished'&&!b.finDate);
 const finYear=[...finDated,...finUndated];
 const logEntries=Object.entries(S.readingLog||{}).filter(([k])=>k.startsWith(y));
 const loggedPages=logEntries.reduce((s,[,v])=>s+(+v.pages||0),0);
 const loggedMins=logEntries.reduce((s,[,v])=>s+(+v.mins||0),0);
 const finPages=finYear.reduce((s,b)=>s+(+b.p||+b.tot||0),0);
 const totalPages=Math.max(loggedPages,finPages);
 const hrs=(loggedMins/60).toFixed(loggedMins%60?1:0);
 const tagCounts={};
 finYear.forEach(b=>(b.tags||[]).forEach(tg=>{tagCounts[tg]=(tagCounts[tg]||0)+1}));
 const topTag=Object.entries(tagCounts).sort((a,b)=>b[1]-a[1])[0];
 const topBooks=[...lib].filter(b=>(b.r||0)>0).sort((a,b)=>(b.r||0)-(a.r||0)).slice(0,3);
 const quotes=allQuotes();
 const doy=Math.floor((new Date()-new Date(new Date().getFullYear(),0,0))/864e5);
 const feat=quotes.length?quotes[doy%quotes.length]:null;
 return `<p style="margin-top:0">Your ${y} reading life, kept locally in Bloom.${finUndated.length?` <small>(Includes ${finUndated.length} undated finished book${finUndated.length==1?'':'s'}.)</small>`:''}</p>
  <div class="yr-read-grid">
   <div class="modal-stat"><b>${finYear.length}</b><small>books finished</small></div>
   <div class="modal-stat"><b>${totalPages.toLocaleString('en')}</b><small>pages read</small></div>
   <div class="modal-stat"><b>${hrs}h</b><small>time logged</small></div>
  </div>
  ${topTag?`<p style="font-size:13px"><b>Top collection:</b> ${esc(topTag[0])} (${topTag[1]} book${topTag[1]==1?'':'s'})</p>`:''}
  ${topBooks.length?`<p style="font-size:13px"><b>Highest rated:</b> ${topBooks.map(b=>`${esc(b.t)} (${'★'.repeat(b.r)})`).join(', ')}</p>`:''}
  ${feat?`<blockquote class="yr-read-quote">“${esc(feat.q.text)}”<cite>— ${esc(feat.b.t)}${feat.b.a?`, ${esc(feat.b.a)}`:''}${feat.q.page?` · p.${esc(feat.q.page)}`:''}</cite></blockquote>`:`<p class="empty-state">Save a quote inside any book to feature it here.</p>`}`;
}
function renderQuoteVault(){
 const list=allQuotes();
 const q=rQuery.trim().toLowerCase();
 const filtered=q?list.filter(x=>x.q.text.toLowerCase().includes(q)||(x.q.note||'').toLowerCase().includes(q)||x.b.t.toLowerCase().includes(q)||(x.b.a||'').toLowerCase().includes(q)):list;
 if(!filtered.length)return `<p class="empty-state">${list.length?'No quotes match your search.':'Your quote vault is quiet. Expand any book and add a favorite passage.'}</p>`;
 return filtered.map(({bi,qi,b,q:item})=>`<blockquote class="quote-vault-item" style="--spine:${esc(b.spine||'#c9a96e')}">
  <p class="quote-text">“${esc(item.text)}”</p>
  ${item.note?`<div class="quote-ref">${esc(item.note)}</div>`:''}
  <div class="quote-foot">
   <span class="quote-attr">${esc(b.t)}${b.a?` · ${esc(b.a)}`:''}${item.page?` · p.${esc(item.page)}`:''}</span>
   <div class="row" style="margin:0">
    <button type="button" class="book-tab" data-a="qcopy" data-bi="${bi}" data-qi="${qi}">Copy</button>
    <button type="button" class="tx-del" data-a="qdel" data-bi="${bi}" data-qi="${qi}" aria-label="Delete quote">×</button>
   </div>
  </div>
 </blockquote>`).join('');
}
function bookDrawerHTML(b,i,openTab){
 if(!openTab)return '';
 if(openTab==='quotes'){
  const qs=b.quotes||[];
  return `<div class="book-drawer">
   ${qs.length?qs.map((q,qi)=>`<div class="book-entry"><div class="book-entry-body"><div class="book-entry-meta">${q.color?`<span class="hl-dot" style="background:${esc(q.color)}" aria-hidden="true"></span>`:''}${q.page?`p.${esc(q.page)} · `:''}${esc(q.d||'')}</div><div style="font-family:var(--serif);font-style:italic;font-size:17px">“${esc(q.text)}”</div>${q.note?`<small>${esc(q.note)}</small>`:''}</div><button type="button" class="tx-del" data-a="qdel" data-bi="${i}" data-qi="${qi}" aria-label="Delete quote">×</button></div>`).join(''):'<p class="empty-state" style="padding:4px 0">No saved passages yet.</p>'}
   <form class="book-subform" data-f="bquote" data-i="${i}">
    <textarea name="text" rows="2" required placeholder="Save a passage or quote…" aria-label="Quote text for ${esc(b.t)}"></textarea>
    <div class="row"><input type="text" name="page" placeholder="Page (opt.)" aria-label="Page number" style="flex:0 0 96px"><input type="text" name="note" placeholder="Short reflection (opt.)" aria-label="Quote reflection"><button type="submit" class="on">Save quote</button></div>
   </form>
  </div>`;
 }
 if(openTab==='journal'){
  const js=b.journal||[];
  return `<div class="book-drawer">
   ${js.length?js.map((j,ji)=>`<div class="book-entry"><div class="book-entry-body"><div class="book-entry-meta">${esc(j.d||'')}</div><div>${esc(j.note)}</div></div><button type="button" class="tx-del" data-a="bjdel" data-bi="${i}" data-ji="${ji}" aria-label="Delete journal entry">×</button></div>`).join(''):'<p class="empty-state" style="padding:4px 0">No reading notes yet.</p>'}
   <form class="book-subform" data-f="bjournal" data-i="${i}">
    <textarea name="note" rows="2" required placeholder="Chapter reflection or session note…" aria-label="Journal note for ${esc(b.t)}"></textarea>
    <div class="row" style="justify-content:flex-end"><button type="submit" class="on">Add entry</button></div>
   </form>
  </div>`;
 }
 if(openTab==='words'){
  const ws=b.words||[];
  return `<div class="book-drawer">
   ${ws.length?ws.map((w,wi)=>`<div class="book-entry"><div class="book-entry-body"><b>${esc(w.word)}</b>${w.def?` — <span style="color:var(--dim)">${esc(w.def)}</span>`:''}</div><button type="button" class="tx-del" data-a="bwdel" data-bi="${i}" data-wi="${wi}" aria-label="Delete word ${esc(w.word)}">×</button></div>`).join(''):'<p class="empty-state" style="padding:4px 0">No vocabulary saved yet.</p>'}
   <form class="book-subform" data-f="bword" data-i="${i}">
    <div class="row"><input type="text" name="word" required placeholder="Word" aria-label="New word" style="flex:0 0 130px"><input type="text" name="def" placeholder="Meaning or context" aria-label="Meaning or context"><button type="submit" class="on">Save word</button></div>
   </form>
  </div>`;
 }
 return '';
}
function renderBookCard(b,i){
 const bid=bookId(b);
 const pct=b.tot?Math.min(100,Math.round(100*(+b.p||0)/b.tot)):b.st=='Finished'?100:0;
 const badge=b.st=='Finished'?'<span class="book-badge fin">Finished</span>':b.st=='Want to read'?'<span class="book-badge q">Queue</span>':'<span class="book-badge">Reading</span>';
 const stars=[1,2,3,4,5].map(n=>`<button type="button" class="star-btn ${(b.r||0)>=n?'lit':''}" data-a="brate" data-i="${i}" data-v="${n}" aria-label="Rate ${n} stars">★</button>`).join('');
 const isTiming=rTimer&&(rTimer.id===bid||(!rTimer.id&&rTimer.title===b.t));
 const openTab=rBookTab[bid]||'';
 const tagsHTML=(b.tags||[]).length?`<div class="book-tags">${b.tags.map(tg=>`<span class="book-tag">${esc(tg)}</span>`).join('')}</div>`:'';
 const qc=(b.quotes||[]).length,jc=(b.journal||[]).length,wc=(b.words||[]).length;
 if(editBookId===bid){
  return `<div class="book-card" style="--spine:${esc(b.spine||'#c9a96e')}">
   <span class="book-spine" aria-hidden="true"></span>
   <form class="book-edit-form" data-f="bedit" data-i="${i}">
    <input type="text" name="t" required value="${esc(b.t)}" placeholder="Book title" aria-label="Edit book title">
    <div class="row"><input type="text" name="a" value="${esc(b.a||'')}" placeholder="Author" aria-label="Edit author"><input type="number" name="tot" min="1" max="9999" value="${b.tot||''}" placeholder="Total pages" aria-label="Edit total pages" style="width:110px"></div>
    <input type="text" name="tags" value="${esc((b.tags||[]).join(', '))}" placeholder="Tags (comma-separated)" aria-label="Edit tags">
    <div class="spine-picker" role="group" aria-label="Spine accent color">
     <small>Spine</small>
     ${SPINES.map(([hex,label])=>`<button type="button" class="spine-swatch ${(b.spine||'#c9a96e')===hex?'on':''}" style="--sw:${hex}" data-a="rspine" data-i="${hex}" aria-label="${label}" aria-pressed="${(b.spine||'#c9a96e')===hex}" title="${label}"></button>`).join('')}
     <input type="hidden" name="spine" value="${esc(b.spine||'#c9a96e')}">
    </div>
    <div class="row" style="justify-content:flex-end"><button type="button" data-a="cancel-bedit">Cancel</button><button type="submit" class="on">Save</button></div>
   </form>
  </div>`;
 }
 return `<div class="book-card" style="--spine:${esc(b.spine||'#c9a96e')}">
  <span class="book-spine" aria-hidden="true"></span>
  <div class="book-head"><div><div class="book-title">${esc(b.t)}</div>${b.a?`<div class="book-author">${esc(b.a)}</div>`:''}${tagsHTML}</div><div class="row" style="margin:0;gap:6px;flex:0 0 auto"><button type="button" class="star-btn ${b.fav?'lit':''}" data-a="bfav" data-i="${i}" aria-label="${b.fav?'Remove from':'Add to'} favorites" aria-pressed="${!!b.fav}" title="Favorite">${b.fav?'♥':'♡'}</button>${badge}</div></div>
  ${b.tot?`<div class="prog-track ${b.st=='Finished'?'sage':''}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Reading progress for ${esc(b.t)}"><i style="width:${pct}%"></i></div><div class="book-meta"><span>${+b.p||0} of ${b.tot} pages</span><span>${pct}%</span></div>`:`<div class="book-meta" style="margin-top:8px"><span>${+b.p||0} pages read</span></div>`}
  <div class="stars">${stars}</div>
  <div class="book-actions">
   ${b.hasFile?`<button type="button" class="on" data-a="bopen" data-i="${i}">Open ${esc((b.fileType||'').toUpperCase()||'file')}</button>`:''}
   ${b.st=='Want to read'?`<button type="button" ${b.hasFile?'':'class="on"'} data-a="bstat" data-i="${i}" data-v="Reading">Start reading</button>`:''}
   ${b.st=='Reading'?`<button type="button" class="read-timer-btn ${isTiming?'running':''}" data-a="rtimer" data-i="${i}" ${isTiming?'data-rtimer-display':''}>${isTiming?'Stop · '+rTimerText():'▶ Read'}</button><button type="button" data-a="badd" data-i="${i}" data-v="10">+10p</button><button type="button" ${b.hasFile?'':'class="on"'} data-a="bstat" data-i="${i}" data-v="Finished">Mark finished</button>`:''}
   ${b.st=='Finished'?`<button type="button" data-a="bstat" data-i="${i}" data-v="Reading">Re-read</button>`:''}
   <details class="book-more">
    <summary aria-label="More actions for ${esc(b.t)}">⋯</summary>
    <div class="book-more-menu">
     ${b.st=='Reading'?`<div class="row"><button type="button" data-a="badd" data-i="${i}" data-v="25">+25p</button><input type="number" min="0" max="${b.tot||9999}" value="${+b.p||0}" data-bpage="${i}" aria-label="Current page for ${esc(b.t)}"></div>`:''}
     <div class="row"><button type="button" data-a="battach" data-i="${i}">${b.hasFile?'Replace file':'Attach PDF/EPUB'}</button>${b.hasFile?`<button type="button" data-a="bfileremove" data-i="${i}">Detach</button>`:''}</div>
     <div class="row"><button type="button" data-a="start-bedit" data-i="${i}" aria-label="Edit ${esc(b.t)}">Edit</button><button type="button" class="tx-del" data-a="bdel" data-i="${i}" aria-label="Delete ${esc(b.t)}">Delete</button></div>
    </div>
   </details>
  </div>
  <div class="book-tabs" aria-label="Notes for ${esc(b.t)}">
   <button type="button" class="book-tab ${openTab==='journal'?'on':''}" data-a="btab" data-i="${i}" data-v="journal" aria-expanded="${openTab==='journal'}">Journal${jc?` (${jc})`:''}</button>
   <button type="button" class="book-tab ${openTab==='quotes'?'on':''}" data-a="btab" data-i="${i}" data-v="quotes" aria-expanded="${openTab==='quotes'}">Quotes${qc?` (${qc})`:''}</button>
   <button type="button" class="book-tab ${openTab==='words'?'on':''}" data-a="btab" data-i="${i}" data-v="words" aria-expanded="${openTab==='words'}">Words${wc?` (${wc})`:''}</button>
  </div>
  ${bookDrawerHTML(b,i,openTab)}
 </div>`;
}
function renderShelfBody(){
 const lib=S.library=S.library||[];
 if(rFilter==='Quotes')return renderQuoteVault();
 const q=rQuery.trim().toLowerCase();
 let shown=rFilter=='All'?[...lib]:rFilter=='Fav'?lib.filter(b=>!!b.fav):lib.filter(b=>b.st==rFilter);
 if(rTag)shown=shown.filter(b=>(b.tags||[]).includes(rTag));
 if(q)shown=shown.filter(b=>b.t.toLowerCase().includes(q)||(b.a||'').toLowerCase().includes(q)||(b.tags||[]).some(tg=>tg.toLowerCase().includes(q)));
 if(rSort==='title')shown.sort((a,b)=>a.t.localeCompare(b.t));
 else if(rSort==='author')shown.sort((a,b)=>(a.a||'').localeCompare(b.a||''));
 else if(rSort==='rating')shown.sort((a,b)=>(b.r||0)-(a.r||0)||a.t.localeCompare(b.t));
 else shown.sort((a,b)=>(b.upd||0)-(a.upd||0));
 return shown.length?shown.map(b=>renderBookCard(b,lib.indexOf(b))).join(''):`<p class="empty-state">${lib.length?'No books match your filter.':'Your shelf is quiet. Add a book to begin.'}</p>`;
}
function readView(){
 if(S.libraryPin&&!rUnlocked){
  return `<div class="eyebrow">Personal Library</div><h1>Reading <i>library</i></h1><section style="max-width:380px;margin:24px auto;text-align:center"><h2>Library locked</h2><p>Enter your local privacy PIN to unlock your shelf.</p><button type="button" class="on" data-a="bunlock">Unlock library</button></section>`;
 }
 const lib=S.library=S.library||[];
 lib.forEach(bookId);
 const bookGoal=S.bookGoal||12;
 const fin=lib.filter(b=>b.st=='Finished');
 const reading=lib.filter(b=>b.st=='Reading');
 const pagesTotal=lib.reduce((s,b)=>s+(+b.p||0),0);
 const gPct=Math.min(100,Math.round(100*fin.length/Math.max(1,bookGoal)));
 const rStreak=readingStreak();
 const allTags=[...new Set(lib.flatMap(b=>b.tags||[]))].sort();
 if(rTag&&!allTags.includes(rTag))rTag='';
 const totalQuotes=allQuotes().length;
 const isQuotes=rFilter==='Quotes';
 const chips=[['All','All'],['Fav','Favorites'],['Reading','Reading'],['Want to read','Queue'],['Finished','Finished']]
  .map(([k,l])=>`<button type="button" class="${rFilter==k?'on':''}" data-a="rfilt" data-i="${k}" aria-pressed="${rFilter==k}">${l}</button>`).join('');

 const topReading=reading.slice(0,3);
 const topSpines=fin.slice(0,6);
 const botSpines=fin.slice(6,18);
 const visualShelf=`<div class="wood-shelf" role="group" aria-label="2-tier wooden bookshelf">
  <div class="wood-shelf-row">
   ${topReading.length?topReading.map(b=>{const idx=lib.indexOf(b);return `<button type="button" class="wood-front" data-a="bspine-open" data-i="${idx}" title="${esc(b.t)}"><span class="wood-cover" style="--sp:${esc(b.spine||'#c9a96e')}"><b>${esc(b.t)}</b>${b.a?`<small>${esc(b.a)}</small>`:''}</span><span class="wood-meta"><b>${esc(b.t)}</b><small>p.${+b.p||0}${b.tot?` / ${b.tot}`:''}</small></span></button>`}).join(''):`<button type="button" class="shelf-add-wide" data-a="bfocus-add">+ Add your first book</button>`}
   <div class="wood-spines" style="margin-left:auto">${topSpines.map((b,si)=>{const idx=lib.indexOf(b);return `<button type="button" class="shelf-spine" style="--sp:${esc(b.spine||'#c9a96e')};height:${84+(si%3)*12}px" data-a="bspine-open" data-i="${idx}" title="${esc(b.t)}">${esc(b.t)}</button>`}).join('')}</div>
  </div>
  <div class="wood-plank"></div>
  <div class="wood-shelf-row wood-bottom">
   <div class="wood-spines">${botSpines.map((b,si)=>{const idx=lib.indexOf(b);return `<button type="button" class="shelf-spine" style="--sp:${esc(b.spine||'#c9a96e')};height:${78+(si%4)*10}px" data-a="bspine-open" data-i="${idx}" title="${esc(b.t)}">${esc(b.t)}</button>`}).join('')}<button type="button" class="shelf-add" data-a="bimport" aria-label="Import PDF or EPUB file" title="Import PDF/EPUB file">+</button></div>
   <div class="wood-props" aria-hidden="true">
    <div class="shelf-goal-frame"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="14" fill="none" stroke="#e4d8c5" stroke-width="3"/><circle cx="18" cy="18" r="14" fill="none" stroke="#b95642" stroke-width="3" stroke-dasharray="88" stroke-dashoffset="${(88*(1-gPct/100)).toFixed(1)}" stroke-linecap="round"/></svg><b>${fin.length}</b><small>of ${bookGoal}</small></div>
    <div class="shelf-candle"><i class="shelf-flame"></i><u></u></div>
    <svg class="shelf-cat" viewBox="0 0 48 52"><path d="M12 48C10 34 12 24 16 18L14 8L22 14C25 13 29 13 32 14L40 8L38 18C42 24 42 36 40 48Z" fill="#181822"/><path d="M39 44C46 42 46 34 42 32" fill="none" stroke="#181822" stroke-width="3.5" stroke-linecap="round"/><circle class="shelf-cat-eye" cx="22" cy="22" r="2.2" fill="#facc15"/><circle class="shelf-cat-eye" cx="31" cy="22" r="2.2" fill="#facc15"/></svg>
   </div>
  </div>
  <div class="wood-plank"></div>
 </div>`;
 return `<div class="eyebrow">Personal Library</div><h1>Reading <i>library</i></h1><p>A shelf of stories — keep track of books, passages, and words shaping your year.</p>
 ${visualShelf}
 <section class="read-kpi">
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(135px,1fr))">
   <div class="tile"><b>${fin.length}</b><small>books finished</small></div>
   <div class="tile"><b>${reading.length}</b><small>currently reading</small></div>
   <div class="tile"><b>${pagesTotal.toLocaleString('en')}</b><small>pages read</small></div>
   <div class="tile"><b>${rStreak}d</b><small>reading streak</small></div>
   <div class="tile"><b>${gPct}%</b><small>${fin.length} of ${bookGoal} goal</small><div class="prog-track read-tile-bar" role="progressbar" aria-valuenow="${gPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Annual reading goal progress"><i style="width:${gPct}%"></i></div></div>
  </div>
  <div class="read-kpi-foot">
   <label class="row read-goal-row"><small class="read-goal-lbl">Annual reading goal</small><input type="number" min="1" max="365" value="${bookGoal}" data-bgoal aria-label="Annual reading goal"><small class="read-goal-lbl">books</small></label>
   <button type="button" class="link-toggle" data-a="yr-reading">Year in reading ›</button>
   <button type="button" class="link-toggle" data-a="bpin">${S.libraryPin?'PIN lock on':'Set PIN lock'}</button>
   ${S.libraryPin?'<button type="button" class="link-toggle" data-a="block-now">Lock now</button>':''}
  </div>
 </section>
 <div class="read-grid">
  <section class="read-add">
   <h2>Add a book</h2>
   <form class="read-form" data-f="book">
    <input type="text" name="t" required placeholder="Book title" aria-label="Book title">
    <input type="text" name="a" placeholder="Author" aria-label="Author">
    <input type="number" name="tot" min="1" max="9999" placeholder="Total pages (optional)" aria-label="Total pages (optional)">
    <input type="text" name="tags" placeholder="Tags (e.g. Philosophy, Fiction)" aria-label="Genre or collection tags">
    <select name="st" aria-label="Status"><option>Reading</option><option value="Want to read">Queue</option><option>Finished</option></select>
    <div class="spine-picker" role="group" aria-label="Spine accent color">
     <small>Spine</small>
     ${SPINES.map(([hex,label])=>`<button type="button" class="spine-swatch ${rNewSpine===hex?'on':''}" style="--sw:${hex}" data-a="rspine" data-i="${hex}" aria-label="${label}" aria-pressed="${rNewSpine===hex}" title="${label}"></button>`).join('')}
     <input type="hidden" name="spine" value="${rNewSpine}">
    </div>
    <button type="submit" class="on">Add book</button>
    <button type="button" data-a="bimport" style="width:100%">Import books (PDF, EPUB, TXT, MD, FB2, CBZ)</button>
   </form>
  </section>
  <section class="read-shelf">
   <div class="read-view-switch" role="group" aria-label="Library view">
    <button type="button" class="${!isQuotes?'on':''}" data-a="rfilt" data-i="All" aria-pressed="${!isQuotes}">Books (${lib.length})</button>
    <button type="button" class="${isQuotes?'on':''}" data-a="rfilt" data-i="Quotes" aria-pressed="${isQuotes}">Quote vault${totalQuotes?` (${totalQuotes})`:''}</button>
   </div>
   <div class="read-toolbar">
    <input type="search" id="rsearch" placeholder="${isQuotes?'Search quotes, books, authors…':'Search title, author, or tag…'}" aria-label="Search library" value="${esc(rQuery)}">
    ${!isQuotes?`<select data-rsort aria-label="Sort books">
     <option value="updated" ${rSort==='updated'?'selected':''}>Recently updated</option>
     <option value="title" ${rSort==='title'?'selected':''}>Title</option>
     <option value="author" ${rSort==='author'?'selected':''}>Author</option>
     <option value="rating" ${rSort==='rating'?'selected':''}>Rating</option>
    </select>`:''}
   </div>
   ${!isQuotes?`<div class="chips">${chips}</div>`:''}
   ${!isQuotes&&allTags.length?`<div class="read-tags-filter"><button type="button" class="tag-chip ${!rTag?'on':''}" data-a="rtag" data-i="" aria-pressed="${!rTag}">All tags</button>${allTags.map(tg=>`<button type="button" class="tag-chip ${rTag===tg?'on':''}" data-a="rtag" data-i="${esc(tg)}" aria-pressed="${rTag===tg}">${esc(tg)}</button>`).join('')}</div>`:''}
   <div id="read-shelf-body">${renderShelfBody()}</div>
  </section>
 </div>`}

/* ── Budget Tracker ────────────────────────────────────────────── */
let bOff=0;

function budgetView(){
 const tx=S.budget=S.budget||[];
 const curr=S.currency||'₱';
 const limit=S.budgetLimit==null?25000:Number(S.budgetLimit);
 const now=new Date(),mDate=new Date(now.getFullYear(),now.getMonth()+bOff,1);
 const mKey=mDate.getFullYear()+'-'+String(mDate.getMonth()+1).padStart(2,'0');
 const mLabel=mDate.toLocaleDateString('en',{month:'long',year:'numeric'});
 const monthTx=tx.map((t,i)=>({...t,i})).filter(t=>(t.d||'').startsWith(mKey)).sort((a,b)=>(b.d||'').localeCompare(a.d||'')||b.i-a.i);
 const inc=monthTx.filter(t=>t.type=='inc').reduce((s,t)=>s+(+t.amt||0),0);
 const exp=monthTx.filter(t=>t.type!='inc').reduce((s,t)=>s+(+t.amt||0),0);
 const net=inc-exp;
 const left=limit-exp;
 const spentPct=limit>0?Math.min(100,Math.round(100*exp/limit)):0;
 const byCat={};
 monthTx.filter(t=>t.type!='inc').forEach(t=>{byCat[t.cat]=(byCat[t.cat]||0)+(+t.amt||0)});
 const catEntries=Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
 const catRows=catEntries.map(([c,v])=>`<div class="cat-bar"><div class="row"><span>${esc(c)}</span><b>${fmtMoney(v,curr)}</b><small>${exp?Math.round(100*v/exp):0}%</small></div><u><i style="width:${exp?Math.round(100*v/exp):0}%"></i></u></div>`).join('');
 const donutColors=['#c9a96e','#8ca389','#b87a68','#8c9dad','#a68c9b','#b89b6e','#7d968d','#9e8772'];
 let dOff=0;
 const donutSegs=exp>0?catEntries.map(([c,v],i)=>{const pct=v/exp*100,s=`<circle cx="21" cy="21" r="15.915" fill="none" stroke="${donutColors[i%donutColors.length]}" stroke-width="5.2" stroke-dasharray="${pct.toFixed(2)} ${(100-pct).toFixed(2)}" stroke-dashoffset="${(-dOff).toFixed(2)}"/>`;dOff+=pct;return s}).join(''):'';
 const donutHTML=exp>0?`<div class="donut-wrap"><svg class="donut" viewBox="0 0 42 42" role="img" aria-label="Spending breakdown"><circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--ring-bg)" stroke-width="5.2"/>${donutSegs}<text x="21" y="21" text-anchor="middle" dominant-baseline="central" font-size="5.5" fill="var(--ink)" font-weight="600">${fmtMoney(exp,curr)}</text></svg><div class="donut-legend">${catRows}</div></div>`:'<p class="empty-state">No expenses recorded for this month yet.</p>';
 const jars=S.jars=S.jars||[];
 const jarsHTML=jars.length?`<div class="jar-grid">${jars.map((j,ji)=>{const curAmt=+j.cur||0,tgt=Math.max(1,+j.target||1),jp=Math.min(100,Math.round(100*curAmt/tgt));return `<div class="jar-card"><div class="jar-head"><b>${esc(j.name)}</b><button type="button" class="tx-del" data-a="jar-del" data-i="${ji}" aria-label="Delete ${esc(j.name)}">×</button></div><div class="jar-amt">${fmtMoney(curAmt,curr)} <small style="font-size:12px;color:var(--dim);font-weight:400">of ${fmtMoney(tgt,curr)}</small></div><div class="prog-track ${jp>=100?'sage':''}" role="progressbar" aria-valuenow="${jp}" aria-valuemin="0" aria-valuemax="100"><i style="width:${jp}%"></i></div><small style="color:var(--dim)">${jp>=100?'Goal reached':jp+'% saved'}</small><div class="row" style="margin:2px 0 0;gap:6px"><button type="button" data-a="jar-wd" data-i="${ji}">Withdraw</button><button type="button" class="on" data-a="jar-dep" data-i="${ji}">+ Deposit</button></div></div>`}).join('')}</div>`:'<p class="empty-state">Start a savings jar for a trip, rainy day, or goal.</p>';
 const rows=monthTx.map(t=>`<div class="tx-row">
  <div class="tx-info"><div class="tx-title">${esc(t.t)}</div><div class="tx-sub"><span>${new Date((t.d||iso(new Date()))+'T00:00').toLocaleDateString('en',{month:'short',day:'numeric'})}</span><span class="cat-pill">${esc(t.cat||'Other')}</span></div></div>
  <div class="tx-amt ${t.type=='inc'?'inc':'exp'}">${t.type=='inc'?'+':'−'}${fmtMoney(t.amt,curr)}</div>
  <button type="button" class="tx-del" data-a="btxdel" data-i="${t.i}" aria-label="Delete ${esc(t.t)}">×</button>
 </div>`).join('');
  const defaultDate=bOff===0?iso(now):iso(new Date(mDate.getFullYear(),mDate.getMonth(),Math.min(now.getDate(),new Date(mDate.getFullYear(),mDate.getMonth()+1,0).getDate())));
  return `<div class="eyebrow">Private Ledger</div><h1>Budget <i>ledger</i></h1><p>An intentional monthly record of what comes in and what goes out.</p>
 <section>
  <div class="row" style="margin-top:0;justify-content:space-between">
   <button type="button" data-a="bmon" data-i="-1" aria-label="Previous month" style="min-height:34px;padding:4px 12px">‹</button>
   <span style="text-align:center;font-family:var(--serif);font-size:23px">${mLabel}</span>
   <button type="button" data-a="bmon" data-i="1" aria-label="Next month" style="min-height:34px;padding:4px 12px">›</button>
   <select class="curr-sel" data-curr aria-label="Currency">${['₱','$','€','£','¥'].map(c=>`<option ${curr==c?'selected':''}>${esc(c)}</option>`).join('')}</select>
  </div>
  <div class="ledger-hero"><small>Monthly Net Balance</small><b class="${net>0?'pos':net<0?'neg':''}">${fmtMoney(net,curr)}</b></div>
  <div class="budget-grid">
   <div class="tile"><b style="color:var(--sage)">${fmtMoney(inc,curr)}</b><small>income</small></div>
   <div class="tile"><b>${fmtMoney(exp,curr)}</b><small>expenses</small></div>
   <div class="tile"><b style="color:${left<0?'var(--terracotta)':'var(--acc)'}">${fmtMoney(left,curr)}</b><small>${left<0?'over budget':'left in budget'}</small></div>
  </div>
  <div class="prog-track ${exp>limit&&limit>0?'over':''}" style="margin-top:14px"><i style="width:${spentPct}%"></i></div>
  <label class="row" style="margin-top:4px"><small>MONTHLY SPENDING LIMIT (${spentPct}% used)</small><input type="number" min="0" step="100" value="${limit}" data-blimit aria-label="Monthly spending limit" style="width:105px"></label>
 </section>
 <section>
  <h2>Log entry</h2>
  <form class="row" data-f="tx" style="margin-top:0">
   <select name="type" data-btype aria-label="Type"><option value="exp">Expense</option><option value="inc">Income</option></select>
   <input type="number" name="amt" min="0.01" step="any" required placeholder="Amount" aria-label="Amount" style="width:106px">
   <select name="cat" aria-label="Category">${B_CATS.map(c=>`<option>${esc(c)}</option>`).join('')}</select>
   <input type="text" name="t" required placeholder="Description" aria-label="Description">
   <input type="date" name="d" value="${defaultDate}" aria-label="Date">
   <button type="submit" class="on">Add</button>
  </form>
 </section>
 <section>
  <h2>Where it went</h2>
  ${donutHTML}
 </section>
 <section>
  <div class="row" style="margin:0;justify-content:space-between"><h2 style="margin:0">Savings jars</h2><button type="button" class="on" data-a="jar-add" style="min-height:34px;padding:4px 12px">+ New jar</button></div>
  ${jarsHTML}
 </section>
 <section>
  <h2>Transactions</h2>
  ${rows||'<p class="empty-state">No entries logged for '+mLabel+'.</p>'}
 </section>`}

function yearX(){
 const now=new Date(),y0=String(now.getFullYear()),ks=Object.keys(S.days).filter(k=>k.startsWith(y0)),goals=S.goals||[];
 const libFin=(S.library||[]).filter(b=>b.st=='Finished').length;
 const booksCount=(S.library||[]).length?libFin:(+S.books||0);
 const txYear=(S.budget||[]).filter(t=>(t.d||'').startsWith(y0));
 const moneySaved=txYear.length?(txYear.filter(t=>t.type=='inc').reduce((s,t)=>s+(+t.amt||0),0)-txYear.filter(t=>t.type!='inc').reduce((s,t)=>s+(+t.amt||0),0)):(+S.money||0);
 const curr=S.currency||'₱';
 const tile=(v,l)=>`<div class="tile"><b>${v}</b><small>${l}</small></div>`;
 const num=(k,l)=>`<label class="row"><span>${l}</span><input type="number" min="0" inputmode="numeric" data-num="${k}" value="${S[k]||0}"></label>`;
 const weeks=[...Array(52).keys()].map(w=>{const v=[...Array(7).keys()].map(i=>get(iso(new Date(+y0,0,1+w*7+i))).e).filter(x=>x!=null);const avg=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null;const lbl=`Week ${w+1}: ${avg==null?'no energy logged':avg+'% avg'}`;return `<button type="button" class="day-sq ${v.length?'f':''}" style="opacity:${v.length?.25+avg/134:1}" title="${lbl}" aria-label="${lbl}" data-wk-energy="${lbl}"></button>`}).join('');
 const hJar=S.happyJar=S.happyJar||[];
 const happyCard=card(`Happiness jar (${hJar.length})`,`<form class="row" data-f="happy" style="margin-top:0"><input type="text" required name="t" placeholder="What made you smile today?" aria-label="Happy moment"><button type="submit" class="on">Add</button>${hJar.length?'<button type="button" data-a="happy-pick">Pick a memory</button>':''}</form>${hJar.slice(0,4).map((m,mi)=>`<div class="happy-item"><div><small>${esc(m.d)}</small><span>${esc(m.t)}</span></div><button type="button" class="tx-del" data-a="happy-del" data-i="${mi}" aria-label="Delete memory">×</button></div>`).join('')||'<p class="empty-state">Keep small joyful moments to revisit on quiet days.</p>'}`);
 const letters=S.letters=S.letters||[];
 const todayIso=iso(new Date()),defOpen=iso(plus(new Date(),30));
 const letterCard=card(`Letters to future self (${letters.length})`,`<form data-f="letter" style="display:flex;flex-direction:column;gap:8px"><div class="row" style="margin:0"><label style="font-size:12px;color:var(--dim)">Open on</label><input type="date" name="openOn" value="${defOpen}" min="${todayIso}" required></div><textarea name="body" rows="2" required placeholder="Dear future me…" aria-label="Letter to future self"></textarea><button type="submit" class="on" style="align-self:flex-end">Seal letter</button></form>${letters.map((l,li)=>{const locked=(l.openOn||'')>todayIso;return `<div class="letter-item"><div><small>Written ${esc(l.d)} · Opens ${esc(l.openOn)}</small>${locked?'<span style="color:var(--dim)">🔒 Sealed until '+esc(l.openOn)+'</span>':`<p style="margin:4px 0 0;font-family:var(--serif);font-style:italic;font-size:17px">${esc(l.body)}</p>`}</div><button type="button" class="tx-del" data-a="letter-del" data-i="${li}" aria-label="Delete letter">×</button></div>`}).join('')}`);
 return card(`${y0} in numbers`,`<div class="grid">${tile(S.tasks.filter(t=>t.d).length,'tasks done')+tile(goals.filter(g=>pc(g)>=100).length,'goals reached')+tile(ks.reduce((a,k)=>a+keptCount(k),0),'habits done')+tile(fmtMoney(moneySaved,curr),'net saved')+tile(booksCount,'books read')+tile(ks.filter(k=>get(k).j).length,'journal entries')}</div>${txYear.length?'<p style="margin-top:8px;font-size:12px">Net saved syncs automatically from your Budget ledger.</p>':num('money','Money saved')}${(S.library||[]).length?'<p style="font-size:12px">Books read syncs automatically from your Reading library.</p>':num('books','Books read')}`)
 +goalsCard()
 +happyCard
 +letterCard
 +card(`${y0} energy by week`,`<div class="weeks" role="img" aria-label="Weekly average energy heatmap for ${y0}">${weeks}</div><div class="energy-legend"><span>Low</span><i style="opacity:.25"></i><i style="opacity:.55"></i><i style="opacity:.95"></i><span>High</span></div>`)}

function wheel(){
 const names=Object.keys(S.areas),n=names.length,step=2*Math.PI/n,vals=names.map(k=>S.areas[k]),avg=(vals.reduce((a,b)=>a+b,0)/n).toFixed(1),low=names.reduce((a,b)=>S.areas[b]<S.areas[a]?b:a);
 const at=(a,r)=>`${(150+r*Math.cos(a)).toFixed(1)} ${(125+r*Math.sin(a)).toFixed(1)}`;
 const slice=(a,r)=>{const s=a-step/2+.025,e=a+step/2-.025;return `M${at(s,26)}L${at(s,r)}A${r} ${r} 0 0 1 ${at(e,r)}L${at(e,26)}A26 26 0 0 0 ${at(s,26)}Z`};
 const parts=names.map((k,i)=>{const a=i*step-Math.PI/2,c=AREA[i%8],r=26+S.areas[k]*6.6,[x,y]=at(a,109).split(' ');
  return `<path d="${slice(a,92)}" fill="${c}" opacity=".11"/><path class="petal" style="animation-delay:${i*.05}s" d="${slice(a,r)}" fill="${c}" fill-opacity=".82" stroke="${c}" stroke-width="1"/><text x="${x}" y="${+y}" text-anchor="middle" font-size="9.5" letter-spacing=".06em" fill="currentColor">${esc(k)}</text><text x="${x}" y="${+y+12}" text-anchor="middle" font-size="11.5" font-weight="600" fill="var(--ink)">${esc(S.areas[k])}</text>`}).join('');
 return card('Life wheel',`<svg viewBox="0 0 300 250" role="img" aria-label="Life wheel, average ${avg} of 10">${[48,70,92].map(r=>`<circle cx="150" cy="125" r="${r}" fill="none" stroke="currentColor" opacity=".11" stroke-dasharray="2 4"/>`).join('')}${parts}<circle cx="150" cy="125" r="23" fill="var(--hub-core)" stroke="var(--acc)" stroke-opacity=".55"/><text x="150" y="128" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="18" font-weight="500" fill="var(--hub-text)">${avg}</text><text x="150" y="138" text-anchor="middle" font-size="6.5" letter-spacing=".14em" fill="var(--acc)">AVG</text></svg>
 <p style="text-align:center">Tap a slice to adjust. Give <b>${esc(low)}</b> quiet attention next.</p><div class="areas">${names.map((k,i)=>`<label style="--c:${AREA[i%8]};--v:${(S.areas[k]-1)/9*100}%"><span>${esc(k)}</span><b>${esc(S.areas[k])}</b><input type="range" min="1" max="10" value="${esc(S.areas[k])}" data-area="${esc(k)}" aria-label="${esc(k)}"></label>`).join('')}</div>`)}

function goalItem(g,i){
 const dueTxt=g.due?`<span class="goal-due">by ${new Date(g.due+'T00:00').toLocaleDateString('en',{month:'short',year:'numeric'})}</span>`:'';
 const body=g.target
  ?`<div class="goal-counter"><span><b>${+g.val||0}</b> of ${esc(g.target)} ${esc(g.unit||'sessions')}</span><button type="button" data-a="gstep" data-i="${i}" data-v="-1" aria-label="Decrease">−1</button><button type="button" class="on" data-a="gstep" data-i="${i}" data-v="1">+1</button>${g.target>=20?`<button type="button" data-a="gstep" data-i="${i}" data-v="5">+5</button>`:''}</div>`
  :`${(g.steps||[]).map((x,j)=>`<div class="row"><label class="check-lbl"><input type="checkbox" data-step="${i}:${j}" ${x.d?'checked':''} aria-label="Mark ${esc(x.t)} done"><span class="${x.d?'done':''}">${esc(x.t)}</span></label>${x.d?'':`<button type="button" data-today="${i}:${j}">+ Today</button>`}</div>`).join('')}${g.steps?.length?'':`<input type="range" min="0" max="100" step="5" value="${+g.p||0}" data-gp="${i}" aria-label="Progress for ${esc(g.t)}">`}<form class="row" data-f="step" data-i="${i}"><input type="text" required placeholder="Add a milestone" aria-label="Add a milestone"><button type="submit">Add</button></form>`;
 return `<div class="goal"><div class="row"><span class="mini" style="--p:${pc(g)}%">${pc(g)}%</span><span><div class="goal-tags"><small style="text-transform:uppercase;letter-spacing:.12em;font-size:11px">${esc(g.c)}</small>${dueTxt}</div><b>${esc(g.t)}</b>${g.why?`<p class="goal-why">“${esc(g.why)}”</p>`:''}</span><button type="button" class="tx-del" data-a="xgoal" data-i="${i}" aria-label="Delete ${esc(g.t)}">×</button></div>${body}</div>`;
}
function goalsCard(){
 const G=S.goals||[],chips=['All',...CATS].map(c=>`<button type="button" class="${c==cat?'on':''}" data-cat="${c}" aria-pressed="${c==cat}">${c}</button>`).join('');
 return card('Goals of the year',`<div class="chips">${chips}</div>`+(G.map((g,i)=>cat!='All'&&g.c!=cat?'':goalItem(g,i)).join('')||'<p>Set a meaningful goal below — give it a why so it holds on hard days.</p>')+`<form class="goal-form" data-f="goal">
  <div class="row"><input type="text" required placeholder="New goal (e.g. Meditate 100 times)" aria-label="New goal"><select name="c" aria-label="Area">${CATS.map(c=>`<option>${c}</option>`).join('')}</select></div>
  <div class="row"><input type="text" name="why" placeholder="Why it matters — helps on hard days (optional)" aria-label="Why it matters"></div>
  <div class="row"><input type="date" name="due" aria-label="Optional deadline" title="Optional deadline"><select name="mode" data-gmode aria-label="How will you measure it?"><option value="milestones">Measure: Milestones</option><option value="number">Measure: A number</option></select><button class="on">Add goal</button></div>
  <div class="goal-mode-extra" hidden><input type="number" name="target" min="1" max="10000" value="30" placeholder="Target" aria-label="Target number" style="width:90px"><input type="text" name="unit" value="sessions" placeholder="Unit (e.g. sessions, km, books)" aria-label="Unit"></div>
 </form>`)}

function xpStats(){
 const dayEntries=Object.entries(S.days||{});
 const habitTicks=dayEntries.reduce((a,[k])=>a+keptCount(k),0);
 const days=dayEntries.map(([,d])=>d);
 const waterDays=days.filter(d=>(d.w||0)>=goal()).length;
 const journals=days.filter(d=>d.j&&d.j.trim()).length;
 const tasksDone=(S.tasks||[]).filter(t=>t.d).length;
 const booksFin=(S.library||[]).filter(b=>b.st=='Finished').length;
 const goalsDone=(S.goals||[]).filter(g=>pc(g)>=100).length;
 const reviewsDone=Object.values(S.reviews||{}).filter(r=>r&&(r.well?.trim()||r.dump?.trim()||r.heavy?.trim())).length;
 const total=habitTicks*20+tasksDone*15+waterDays*25+journals*15+booksFin*50+goalsDone*100+reviewsDone*30;
 let idx=0;
 for(let i=0;i<RANKS.length;i++)if(total>=RANKS[i][0])idx=i;
 const rank=RANKS[idx],next=RANKS[idx+1]||null;
 const pct=next?Math.min(100,Math.round(100*(total-rank[0])/(next[0]-rank[0]))):100;
 return {total,idx,rank,next,pct,habitTicks,waterDays,journals,tasksDone,booksFin,goalsDone,reviewsDone};
}
function badgesView(){
 const x=xpStats();
 const dayKeys=Object.keys(S.days||{});
 const perfectDays=dayKeys.filter(k=>S.habits.length&&score(k)==100).length;
 const maxSt=Math.max(0,...S.habits.map(h=>Math.max(streak(h),bestStreak(h))));
 const hasWhyGoal=(S.goals||[]).some(g=>g.why&&g.why.trim());
 const budgetEntries=(S.budget||[]).length;
 const B=[
  ['Showed up','Tick your first daily habit',x.habitTicks>=1,`${Math.min(x.habitTicks,1)}/1`,'M12 20v-7m0 2c0-3 2-5 5-5 0 3-2 5-5 5z'],
  ['Perfect day','Keep 100% of habits in one day',perfectDays>=1,`${Math.min(perfectDays,1)}/1`,'M12 3l2.4 5.2L20 9l-4 3.9.9 5.6L12 15.8 7.1 18.5 8 12.9 4 9l5.6-.8z'],
  ['Still waters','Reach your daily hydration goal',x.waterDays>=1,`${Math.min(x.waterDays,1)}/1`,'M12 3s6 6.5 6 11a6 6 0 11-12 0c0-4.5 6-11 6-11z'],
  ['Unshakeable','Hold a 7-day habit streak',maxSt>=7,`${Math.min(maxSt,7)}/7d`,'M12 2l7 4v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-4z'],
  ['Habit formed','Hold a 21-day habit streak',maxSt>=21,`${Math.min(maxSt,21)}/21d`,'M12 20v-9m0 0c-4-1-6-4-6-7 4 0 6 3 6 7zm0 0c4-1 6-4 6-7-4 0-6 3-6 7z'],
  ['Dear diary','Write 3 journal entries',x.journals>=3,`${Math.min(x.journals,3)}/3`,'M4 5h13a3 3 0 013 3v11H7a3 3 0 00-3 3V5zm4 4h7m-7 4h5'],
  ['Visionary','Set a goal with a personal “why”',hasWhyGoal,hasWhyGoal?'Unlocked':'0/1','M12 5c5 0 9 7 9 7s-4 7-9 7-9-7-9-7 4-7 9-7zm0 4a3 3 0 100 6 3 3 0 000-6z'],
  ['Money aware','Log your first budget entry',budgetEntries>=1,`${Math.min(budgetEntries,1)}/1`,'M12 3v18m4-14H9.5a3 3 0 000 6h5a3 3 0 010 6H8'],
  ['Bookworm','Finish a book in your library',x.booksFin>=1,`${Math.min(x.booksFin,1)}/1`,'M4 6c2-1 5-1 8 1 3-2 6-2 8-1v13c-2-1-5-1-8 1-3-2-6-2-8-1V6z'],
  ['Gentle closer','Complete a weekly review',x.reviewsDone>=1,`${Math.min(x.reviewsDone,1)}/1`,'M21 12.8A9 9 0 1111.2 3 7 7 0 0021 12.8z'],
  ['Task finisher','Complete 10 to-do tasks',x.tasksDone>=10,`${Math.min(x.tasksDone,10)}/10`,'M5 13l4 4L19 7'],
  ['Centurion','Complete 100 total habits',x.habitTicks>=100,`${Math.min(x.habitTicks,100)}/100`,'M12 3a9 9 0 100 18 9 9 0 000-18zm0 4v5l3 2']
 ];
 const earned=B.filter(b=>b[2]).length;
 const pills=RANKS.map((r,i)=>`<span class="rank-pill ${i<x.idx?'past':i==x.idx?'cur':''}">${i+1}. ${r[1]}</span>`).join('');
 return `<div class="eyebrow">Botanical Journey</div><h1>Ranks &amp; <i>badges</i></h1><p>Quiet milestones earned through steady rituals — ${earned} of ${B.length} unlocked.</p>
 <section>
  <div class="tree-stage"><b>${x.rank[1]}</b><small>${earned}/${B.length} milestones</small></div>
  <div class="prog-track" style="margin:10px 0 6px"><i style="width:${x.pct}%"></i></div>
  <small>${x.next?`Keep tending your daily rituals to grow into ${x.next[1]}`:'Highest botanical rank reached'}</small>
  <div class="rank-strip" style="margin-top:12px">${pills}</div>
 </section>
 <section>
  <h2>Milestones</h2>
  <div class="badge-grid">${B.map(([name,desc,ok,prog,path])=>`<div class="badge-card ${ok?'earned':'locked'}"><div class="badge-med"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></div><b>${name}</b><small>${desc}</small><span class="badge-tag">${ok?'✦ Unlocked':prog}</span></div>`).join('')}</div>
 </section>`;
}

/* ── Guided Weekly Review ("Close the week gently") ────────────── */
let revStep=0,revOff=0;
function revWeekDates(){
 const start=plus(mon(),revOff*7);
 return [...Array(7).keys()].map(i=>plus(start,i));
}
function revWeekKey(){return iso(revWeekDates()[0])}
function revObj(){
 const wk=revWeekKey();
 S.reviews=S.reviews||{};
 return S.reviews[wk]||(S.reviews[wk]={well:'',dump:'',heavy:'',prios:['','','']});
}
function reviewView(){
 const ds=revWeekDates(),ks=ds.map(iso),wk=ks[0],r=revObj();
 const span=`${nice(ds[0],{month:'short',day:'numeric'})} – ${nice(ds[6],{month:'short',day:'numeric'})}`;
 const steps=['Look back','Clear your head','Goals','Plan the week'];
 const stepper=steps.map((l,i)=>`<button type="button" class="rev-step ${i==revStep?'on':i<revStep?'past':''}" data-a="rstep" data-i="${i}" ${i==revStep?'aria-current="step"':''}><small>Step ${i+1}</small><b>${l}</b><u><i></i></u></button>`).join('');
 let body='';
 if(revStep===0){
  const avg=Math.round(ks.reduce((a,k)=>a+score(k),0)/7);
  const ticks=ks.reduce((a,k)=>a+keptCount(k),0);
  const tDone=S.tasks.filter(t=>t.d&&t.on&&ks.includes(t.on)).length;
  const wAvg=(ks.reduce((a,k)=>a+(get(k).w||0),0)/7).toFixed(1);
  const rows=S.habits.map(h=>{const c=ks.filter(k=>get(k).h.includes(h)).length;return `<div class="rev-habit"><div class="row"><span>${esc(h)}</span><b>${c}/7</b></div><u><i style="width:${Math.round(100*c/7)}%"></i></u></div>`}).join('');
  body=`<h2>1. Look back</h2>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr));margin-bottom:14px">
   <div class="tile"><b>${avg}%</b><small>weekly rhythm</small></div>
   <div class="tile"><b>${ticks}</b><small>habits kept</small></div>
   <div class="tile"><b>${tDone}</b><small>tasks finished</small></div>
   <div class="tile"><b>${wAvg}</b><small>avg water / day</small></div>
  </div>
  ${rows}
  <label style="display:block;margin-top:16px"><small style="text-transform:uppercase;letter-spacing:.14em">What went well this week?</small><textarea data-rev="well" rows="3" style="margin-top:6px" placeholder="Even small things. Especially small things.">${esc(r.well||'')}</textarea></label>`;
 }else if(revStep===1){
  body=`<h2>2. Clear your head</h2>
  <p>Set down any loose thoughts before stepping into the new week.</p>
  <label style="display:block;margin-top:12px"><small style="text-transform:uppercase;letter-spacing:.14em">Brain dump &amp; loose ends</small><textarea data-rev="dump" rows="4" style="margin-top:6px" placeholder="Tasks, errands, ideas, or reminders floating in your mind…">${esc(r.dump||'')}</textarea></label>
  <label style="display:block;margin-top:14px"><small style="text-transform:uppercase;letter-spacing:.14em">What felt heavy or needs gentleness?</small><textarea data-rev="heavy" rows="3" style="margin-top:6px" placeholder="Name what drained you so you can adjust next week…">${esc(r.heavy||'')}</textarea></label>`;
 }else if(revStep===2){
  const G=S.goals||[];
  body=`<h2>3. Check in on your goals</h2>
  <p>Update progress or notice which goals deserve a little extra love next week.</p>
  ${G.length?G.map((g,i)=>goalItem(g,i)).join(''):'<p style="margin-top:10px">No goals set yet. Visit the <b>Year</b> tab to plant your first goal with a personal “why”.</p>'}`;
 }else{
  const done=(S.reset||{})[wk]||[];
  const prios=r.prios||['','',''];
  body=`<h2>4. Plan the week</h2>
  <p>Choose up to three calm priorities for the week ahead. Send any of them straight to Today.</p>
  ${[0,1,2].map(i=>`<div class="rev-prio"><b>${i+1}</b><input type="text" data-rprio="${i}" placeholder="Priority ${i+1}…" value="${esc(prios[i]||'')}" aria-label="Priority ${i+1}"><button type="button" data-a="rpush" data-i="${i}">+ Today</button></div>`).join('')}
  <h2 style="margin-top:20px">Sunday reset</h2>
  ${['Review last week','Plan next week','Tidy my space','Prep meals and clothes'].map((t,i)=>`<label class="check-lbl"><input type="checkbox" data-reset="${i}" ${done.includes(i)?'checked':''}><span>${t}</span></label>`).join('')}`;
 }
 const navBtns=`<div class="rev-nav">${revStep>0?`<button type="button" data-a="rstep" data-i="${revStep-1}">‹ Previous</button>`:'<span></span>'}${revStep<3?`<button type="button" class="on" data-a="rstep" data-i="${revStep+1}">Next step ›</button>`:`<button type="button" class="on" data-a="tab" data-i="Today">Begin the week ✦</button>`}</div>`;
 return `<div class="eyebrow">Weekly Ritual</div><h1>Close the week <i>gently</i></h1>
 <div class="rev-head"><p style="margin:0">Four unhurried steps — about ten minutes. Pour a cup of tea.</p>
  <div class="row" style="margin-top:0"><button type="button" data-a="rwk" data-i="-1" aria-label="Previous week" style="min-height:34px;padding:4px 12px">‹</button><small style="text-transform:uppercase;letter-spacing:.14em;padding:0 6px">${span}</small><button type="button" data-a="rwk" data-i="1" aria-label="Next week" style="min-height:34px;padding:4px 12px">›</button></div>
 </div>
 <div class="rev-steps">${stepper}</div>
 <section>${body}${navBtns}</section>`;
}
document.addEventListener('input',e=>{const t=e.target;
 if(t.dataset.rev){revObj()[t.dataset.rev]=t.value;save()}
 if(t.dataset.rprio!=null){const r=revObj();r.prios=r.prios||['','',''];r.prios[+t.dataset.rprio]=t.value;save()}
});
