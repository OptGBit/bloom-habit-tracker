/* ── Bloom Horizon: Yearly (Harada 64) · Monthly · Daily 30-Day ─ */

const HZ_DEFAULT_PILLARS=[
 {id:1,name:'Health',color:'#8ca389'},
 {id:2,name:'Craft',color:'#c9a96e'},
 {id:3,name:'Money',color:'#8c9dad'},
 {id:4,name:'Mind',color:'#a68c9b'},
 {id:5,name:'Love',color:'#b87a68'},
 {id:6,name:'Family',color:'#b89b6e'},
 {id:7,name:'Adventure',color:'#7d968d'},
 {id:8,name:'Joy',color:'#9e8772'}
];
const HZ_MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const HZ_MOODS=[['','Mood…'],['😄','😄 Great'],['🙂','🙂 Good'],['😐','😐 Okay'],['😕','😕 Low'],['😞','😞 Rough']];
const HZ_MOOD_LEGACY={great:'😄',good:'🙂',ok:'😐',low:'😕',rough:'😞'};
const hzNormMood=m=>HZ_MOOD_LEGACY[m]||m||'';
const HZ_HOURS=[...Array(19).keys()].map(i=>String(i+5).padStart(2,'0')+':00');
const HZ_EIS=[
 ['q1','Do First','Urgent & Important'],
 ['q2','Schedule','Important, Not Urgent'],
 ['q3','Delegate / Batch','Urgent, Less Important'],
 ['q4','Limit / Drop','Neither']
];
// Harada 9x9 block mapping: index 0..8 -> pillar index 0..7 (block 4 is center North Star)
const HZ_BLK_TO_P=[0,1,2,3,-1,4,5,6,7];
const HZ_CELL_TO_A=[0,1,2,3,-1,4,5,6,7];

let hzMode='yearly'; // 'yearly' | 'monthly' | 'daily'
let hzYear=new Date().getFullYear();
let hzMonth=new Date().toISOString().slice(0,7); // YYYY-MM
let hzBlock=0; // active 5-day block index in Daily 30-day log (0..6 or -1 for all)
let hzFocusDay=''; // open single-day deep-work date YYYY-MM-DD
let hzHaradaFull=false; // progressive disclosure: Center 3x3 + Active Pillar by default
let hzActivePillar=0; // 0..7
let hzPomo={day:'',end:0,left:1500,dur:1500};
let hzPomoTimer=0;
let hzDragEis=null;

function hzDefaultYear(){
 return {theme:'',identity:'',quarters:[1,2,3,4].map(q=>({q,text:'',pillar:0,done:false})),months:Array.from({length:12},()=>[]),standards:[],learning:[],finance:[],circle:[],review:{wins:'',lessons:'',drop:'',carry:''}};
}
function hzDefaultMonth(){
 return {
  big3:[0,1,2].map(()=>({text:'',pillar:0,due:'',done:false})),
  projects:[],
  deadlines:[],
  budgetPlan:B_CATS.slice(0,6).map(cat=>({cat,plan:0,actual:0})),
  eisenhower:{q1:[],q2:[],q3:[],q4:[]},
  shields:[],
  people:[],
  retro:{wins:'',worked:'',blocked:'',next:''}
 };
}
function hzDefaultDay(){
 return {
  focus:[false,false,false,false],
  mood:'',
  oneThing:'',
  onePillar:0,
  top3:[0,1,2].map(()=>({text:'',done:false,pillar:0})),
  note:'',
  win:'',
  blocks:{},
  vitals:{water:0,eAM:0,eMid:0,ePM:0,move:'',meals:''},
  morning:'',
  shutdown:'',
  cornell:{cue:'',notes:''},
  blockers:[],
  scratch:''
 };
}

function hzReadHorizon(){
 const raw=S.horizon&&typeof S.horizon==='object'?S.horizon:{};
 const pillars=HZ_DEFAULT_PILLARS.map((d,i)=>({
  id:i+1,
  name:typeof raw.pillars?.[i]?.name==='string'?raw.pillars[i].name:d.name,
  color:typeof raw.pillars?.[i]?.color==='string'?raw.pillars[i].color:d.color
 }));
 const harada=Array.isArray(raw.harada)&&raw.harada.length===8
  ?raw.harada.map(r=>Array.isArray(r)?[...Array(8)].map((_,j)=>String(r[j]||'')):Array(8).fill(''))
  :Array.from({length:8},()=>Array(8).fill(''));
 const y=raw.year&&typeof raw.year==='object'?raw.year:{};
 const dy=hzDefaultYear();
 const year={
  theme:typeof y.theme==='string'?y.theme:'',
  identity:typeof y.identity==='string'?y.identity:'',
  quarters:Array.isArray(y.quarters)&&y.quarters.length===4?y.quarters:dy.quarters,
  months:Array.isArray(y.months)&&y.months.length===12?y.months:dy.months,
  standards:Array.isArray(y.standards)?y.standards:[],
  learning:Array.isArray(y.learning)?y.learning:[],
  finance:Array.isArray(y.finance)?y.finance:[],
  circle:Array.isArray(y.circle)?y.circle:[],
  review:y.review&&typeof y.review==='object'?y.review:dy.review
 };
 return {
  northStar:typeof raw.northStar==='string'?raw.northStar:'',
  pillars,
  harada,
  habitPillars:raw.habitPillars&&typeof raw.habitPillars==='object'?raw.habitPillars:{},
  year,
  months:raw.months&&typeof raw.months==='object'?raw.months:{},
  daily:raw.daily&&typeof raw.daily==='object'?raw.daily:{}
 };
}

function ensureHorizon(){
 if(!S.horizon||typeof S.horizon!=='object')S.horizon={};
 const H=S.horizon;
 const r=hzReadHorizon();
 H.northStar=r.northStar;
 H.pillars=r.pillars;
 H.harada=r.harada;
 H.habitPillars=r.habitPillars;
 H.year=r.year;
 H.months=r.months;
 H.daily=r.daily;
 return H;
}

function hzReadMonth(mk){
 const H=hzReadHorizon(),k=mk||hzMonth,raw=H.months[k];
 if(!raw||typeof raw!=='object')return hzDefaultMonth();
 const dm=hzDefaultMonth();
 return {
  big3:Array.isArray(raw.big3)&&raw.big3.length===3?raw.big3:dm.big3,
  projects:Array.isArray(raw.projects)?raw.projects:[],
  deadlines:Array.isArray(raw.deadlines)?raw.deadlines:[],
  budgetPlan:Array.isArray(raw.budgetPlan)?raw.budgetPlan:dm.budgetPlan,
  eisenhower:{
   q1:Array.isArray(raw.eisenhower?.q1)?raw.eisenhower.q1:[],
   q2:Array.isArray(raw.eisenhower?.q2)?raw.eisenhower.q2:[],
   q3:Array.isArray(raw.eisenhower?.q3)?raw.eisenhower.q3:[],
   q4:Array.isArray(raw.eisenhower?.q4)?raw.eisenhower.q4:[]
  },
  shields:Array.isArray(raw.shields)?raw.shields:[],
  people:Array.isArray(raw.people)?raw.people:[],
  retro:raw.retro&&typeof raw.retro==='object'?raw.retro:dm.retro
 };
}

function hzMonthObj(mk){
 const H=ensureHorizon();
 const k=mk||hzMonth;
 if(!H.months[k]||typeof H.months[k]!=='object')H.months[k]=hzDefaultMonth();
 const M=H.months[k];
 const dm=hzDefaultMonth();
 if(!Array.isArray(M.big3)||M.big3.length!==3)M.big3=dm.big3;
 if(!Array.isArray(M.projects))M.projects=[];
 if(!Array.isArray(M.deadlines))M.deadlines=[];
 if(!Array.isArray(M.budgetPlan))M.budgetPlan=dm.budgetPlan;
 if(!M.eisenhower||typeof M.eisenhower!=='object')M.eisenhower={q1:[],q2:[],q3:[],q4:[]};
 ['q1','q2','q3','q4'].forEach(q=>{if(!Array.isArray(M.eisenhower[q]))M.eisenhower[q]=[]});
 if(!Array.isArray(M.shields))M.shields=[];
 if(!Array.isArray(M.people))M.people=[];
 if(!M.retro||typeof M.retro!=='object')M.retro=dm.retro;
 return M;
}

function hzReadDay(dk){
 const H=hzReadHorizon(),raw=H.daily[dk];
 if(!raw||typeof raw!=='object')return hzDefaultDay();
 const dd=hzDefaultDay();
 return {
  focus:Array.isArray(raw.focus)&&raw.focus.length===4?raw.focus:dd.focus,
  mood:raw.mood||'',
  oneThing:raw.oneThing||'',
  onePillar:+raw.onePillar||0,
  top3:Array.isArray(raw.top3)&&raw.top3.length===3?raw.top3:dd.top3,
  note:raw.note||'',
  win:raw.win||'',
  blocks:raw.blocks&&typeof raw.blocks==='object'?raw.blocks:{},
  vitals:raw.vitals&&typeof raw.vitals==='object'?raw.vitals:dd.vitals,
  morning:raw.morning||'',
  shutdown:raw.shutdown||'',
  cornell:raw.cornell&&typeof raw.cornell==='object'?raw.cornell:dd.cornell,
  blockers:Array.isArray(raw.blockers)?raw.blockers:[],
  scratch:raw.scratch||''
 };
}

function hzDayObj(dk){
 const H=ensureHorizon();
 if(!H.daily[dk]||typeof H.daily[dk]!=='object')H.daily[dk]=hzDefaultDay();
 const D=H.daily[dk];
 const dd=hzDefaultDay();
 if(!Array.isArray(D.focus)||D.focus.length!==4)D.focus=[0,1,2,3].map(i=>!!D.focus?.[i]);
 if(!Array.isArray(D.top3)||D.top3.length!==3)D.top3=dd.top3;
 if(!D.blocks||typeof D.blocks!=='object')D.blocks={};
 if(!D.vitals||typeof D.vitals!=='object')D.vitals=dd.vitals;
 if(!D.cornell||typeof D.cornell!=='object')D.cornell=dd.cornell;
 if(!Array.isArray(D.blockers))D.blockers=[];
 return D;
}

function hzPillar(id){
 const H=hzReadHorizon();
 const n=+id||0;
 return n>=1&&n<=8?H.pillars[n-1]:null;
}

function hzPillarSelect(attr,val){
 const H=hzReadHorizon();
 const v=+val||0;
 return `<select class="hz-psel" ${attr} aria-label="Pillar tag" style="${v?`--pc:${esc(H.pillars[v-1].color)}`:''}"><option value="0">Pillar…</option>${H.pillars.map(p=>`<option value="${p.id}" ${v===p.id?'selected':''}>#${p.id} ${esc(p.name)}</option>`).join('')}</select>`;
}

function hzPillarBadge(id){
 const p=hzPillar(id);
 if(!p)return '';
 return `<span class="hz-pbadge" style="--pc:${esc(p.color)}"><i></i>#${p.id} ${esc(p.name)}</span>`;
}

function hzDaysInMonth(mk){
 const [y,m]=mk.split('-').map(Number);
 return new Date(y,m,0).getDate();
}

function hzShiftMonth(mk,delta){
 const [y,m]=mk.split('-').map(Number);
 const d=new Date(y,m-1+delta,1);
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
}

function hzMonthLabel(mk){
 const [y,m]=mk.split('-').map(Number);
 return new Date(y,m-1,1).toLocaleDateString('en',{month:'long',year:'numeric'});
}

function hzLiveBudgetActual(mk,cat,fallback){
 const target=String(cat||'').trim().toLowerCase();
 let sum=0,found=false;
 for(const tx of S.budget||[]){
  if(tx&&tx.type!=='inc'&&(tx.d||'').startsWith(mk)&&String(tx.cat||'').trim().toLowerCase()===target){
   sum+=+tx.amt||0;found=true;
  }
 }
 return {amt:found?sum:(+fallback||0),synced:found};
}

function hzPillarRollup(pillarId){
 const H=hzReadHorizon();
 const M=hzReadMonth(hzMonth);
 let done=0,total=0;
 M.big3.forEach(x=>{if(+x.pillar===pillarId&&x.text.trim()){total++;if(x.done)done++}});
 M.projects.forEach(p=>{if(+p.pillar===pillarId){total+=100;done+=Math.max(0,Math.min(100,+p.pct||0))}});
 const dim=hzDaysInMonth(hzMonth);
 S.habits.forEach(h=>{
  if(+(H.habitPillars[h]||0)===pillarId){
   total+=dim;
   for(let i=1;i<=dim;i++){
    if(get(`${hzMonth}-${String(i).padStart(2,'0')}`).h.includes(h))done++;
   }
  }
 });
 for(let i=1;i<=dim;i++){
  const dk=`${hzMonth}-${String(i).padStart(2,'0')}`;
  const d=H.daily[dk];
  if(!d)continue;
  (d.top3||[]).forEach(t=>{if(+t.pillar===pillarId&&t.text.trim()){total++;if(t.done)done++}});
 }
 return {done,total,pct:total?Math.round(100*done/total):0};
}

/* ── Bidirectional Harada 64 sync & One-click promotion ────────── */
function hzSetNorthStar(val){
 ensureHorizon().northStar=String(val||'');
}
function hzSetPillarName(idx,val){
 const H=ensureHorizon();
 if(idx>=0&&idx<8)H.pillars[idx].name=String(val||'');
}
function hzSetHaradaCell(pIdx,aIdx,val){
 const H=ensureHorizon();
 if(pIdx>=0&&pIdx<8&&aIdx>=0&&aIdx<8)H.harada[pIdx][aIdx]=String(val||'');
}
function hzPromoteAction(pIdx,aIdx,target){
 const H=ensureHorizon();
 const txt=(H.harada[pIdx]?.[aIdx]||'').trim();
 if(!txt){toast('Write an action in this cell first.');return}
 const pid=pIdx+1;
 if(target==='project'){
  const M=hzMonthObj(hzMonth);
  M.projects.push({name:txt,milestone:'First milestone',due:'',pct:0,pillar:pid});
  save();draw();toast(`Promoted to ${hzMonthLabel(hzMonth)} projects`);
 }else if(target==='habit'){
  if(!S.habits.includes(txt))S.habits.push(txt);
  H.habitPillars[txt]=pid;
  save();draw();toast(`Added to Bloom Habits (#${pid})`);
 }else if(target==='daily'){
  const dk=iso(new Date());
  const D=hzDayObj(dk);
  if(!D.oneThing.trim()){D.oneThing=txt;D.onePillar=pid;toast(`Set as today’s ★ One Thing`)}
  else{
   const slot=D.top3.findIndex(t=>!t.text.trim());
   if(slot>=0){D.top3[slot]={text:txt,done:false,pillar:pid};toast(`Added to today’s Top 3`)}
   else{S.tasks.push({t:txt,d:false,when:'Morning'});toast('Today’s Top 3 full — added to Today tasks')}
  }
  save();draw();
 }
}
function hzRolloverDay(dk){
 const D=hzDayObj(dk);
 const nextD=new Date(dk+'T00:00');nextD.setDate(nextD.getDate()+1);
 const nextKey=iso(nextD);
 const N=hzDayObj(nextKey);
 let moved=0;
 D.top3.forEach(t=>{
  if(t.text.trim()&&!t.done){
   const slot=N.top3.findIndex(x=>!x.text.trim());
   if(slot>=0){N.top3[slot]={text:t.text,done:false,pillar:t.pillar||0};t.done=false;moved++}
  }
 });
 if(moved){save();draw();toast(`Rolled ${moved} unfinished task${moved===1?'':'s'} to ${nextKey}`)}
 else toast('No open Top 3 slots tomorrow or no unfinished tasks.');
}

/* ── Built-in Pomodoro Timer for Deep-Work Mode ────────────────── */
function hzFmtClock(s){
 s=Math.max(0,Math.floor(s));
 return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function hzPomoLeft(){
 return hzPomo.end?Math.max(0,Math.ceil((hzPomo.end-Date.now())/1000)):hzPomo.left;
}
function hzStartPomo(dk){
 hzPomo.day=dk;
 if(hzPomo.end){hzPomo.left=hzPomoLeft();hzPomo.end=0;clearInterval(hzPomoTimer);hzPomoTimer=0;hzSyncPomoUI();return}
 if(hzPomo.left<=0)hzPomo.left=hzPomo.dur;
 hzPomo.end=Date.now()+hzPomo.left*1000;
 clearInterval(hzPomoTimer);
 hzPomoTimer=setInterval(()=>{
  const rem=hzPomoLeft();
  if(rem<=0){
   clearInterval(hzPomoTimer);hzPomoTimer=0;hzPomo.end=0;hzPomo.left=hzPomo.dur;
   const D=hzDayObj(hzPomo.day||iso(new Date()));
   const slot=D.focus.findIndex(x=>!x);
   if(slot>=0)D.focus[slot]=true;
   save();
   if(hzFocusDay)draw();else hzSyncPomoUI();
   toast('Focus sprint complete — circle filled!');
   return;
  }
  hzSyncPomoUI();
 },500);
 hzSyncPomoUI();
}
function hzSyncPomoUI(){
 const el=document.getElementById('hz-pomo-clock');
 if(el)el.textContent=hzFmtClock(hzPomoLeft());
 const btn=document.getElementById('hz-pomo-btn');
 if(btn)btn.textContent=hzPomo.end?'Pause':'Start sprint';
}

/* ── Renderers ─────────────────────────────────────────────────── */
function hzHeader(){
 const H=hzReadHorizon();
 const ns=H.northStar.trim();
 return `<div class="hz-toolbar">
   <div class="seg-toggle" role="tablist" aria-label="Planning horizon">
    ${[['yearly','Yearly'],['monthly','Monthly'],['daily','Daily 30-Day']].map(([k,l])=>`<button type="button" role="tab" aria-selected="${hzMode===k}" class="${hzMode===k?'on':''}" data-hz="mode" data-i="${k}">${l}</button>`).join('')}
   </div>
   <div class="hz-toolbar-right">
    ${hzMode==='yearly'
     ?`<div class="hz-mnav"><button type="button" data-hz="yr" data-i="-1" aria-label="Previous year">‹</button><span>${hzYear}</span><button type="button" data-hz="yr" data-i="1" aria-label="Next year">›</button></div>`
     :`<div class="hz-mnav"><button type="button" data-hz="mo" data-i="-1" aria-label="Previous month">‹</button><span>${hzMonthLabel(hzMonth)}</span><button type="button" data-hz="mo" data-i="1" aria-label="Next month">›</button></div>`}
    <button type="button" data-hz="print">Print A4 PDF</button>
   </div>
  </div>
  <div class="hz-north">
   <label><span>★ North Star</span><input type="text" data-hz-ns value="${esc(H.northStar)}" placeholder="Your defining main goal for ${hzYear}…" aria-label="North Star goal"></label>
   ${ns?`<small class="hz-ns-hint">Synced to Harada 64 center</small>`:''}
  </div>
  <div class="hz-pillars-bar" aria-label="8 Pillars key">
   ${H.pillars.map((p,i)=>{
    const ru=hzPillarRollup(p.id);
    return `<div class="hz-pchip" style="--pc:${esc(p.color)}" title="${ru.total?ru.pct+'% monthly roll-up':'No tagged items yet'}">
     <input type="color" data-hz-pcolor="${i}" value="${esc(p.color)}" aria-label="Pillar ${p.id} color">
     <b>#${p.id}</b>
     <input type="text" data-hz-pname="${i}" value="${esc(p.name)}" aria-label="Pillar ${p.id} name">
     ${ru.total?`<span class="hz-ppct">${ru.pct}%</span>`:''}
    </div>`;
   }).join('')}
  </div>`;
}

function hzYearlyHTML(){
 const H=hzReadHorizon(),Y=H.year;
 const ap=Math.max(0,Math.min(7,hzActivePillar));
 const activeP=H.pillars[ap];
 const compassCenter=`<div class="hz-hblock center">${[...Array(9).keys()].map(ci=>{
  if(ci===4)return `<textarea class="hz-hcell north" data-hz-ns placeholder="★ North Star" aria-label="Harada North Star">${esc(H.northStar)}</textarea>`;
  const pi=HZ_CELL_TO_A[ci],p=H.pillars[pi];
  const filled=H.harada[pi].filter(x=>x.trim()).length;
  return `<button type="button" class="hz-hcell ${pi===ap?'psel':'pbtn'}" style="--pc:${esc(p.color)}" data-hz="hpillar" data-i="${pi}"><span>#${p.id} ${esc(p.name)}</span><small>${filled}/8</small></button>`;
 }).join('')}</div>`;
 const activeBlock=`<div class="hz-hblock" style="--pc:${esc(activeP.color)}">${[...Array(9).keys()].map(ci=>{
  if(ci===4)return `<textarea class="hz-hcell pcenter" style="--pc:${esc(activeP.color)}" data-hz-pname="${ap}" placeholder="Pillar ${ap+1}" aria-label="Active pillar ${ap+1} name">${esc(activeP.name)}</textarea>`;
  const ai=HZ_CELL_TO_A[ci],val=H.harada[ap][ai];
  return `<div class="hz-hwrap"><textarea class="hz-hcell" data-hz-hcell="${ap}:${ai}" placeholder="Action ${ai+1}" aria-label="Pillar ${esc(activeP.name)} action ${ai+1}">${esc(val)}</textarea><button type="button" class="hz-promo-btn" data-hz="promote-menu" data-p="${ap}" data-a="${ai}" title="Promote action" aria-label="Promote action ${ai+1} in ${esc(activeP.name)}">↗</button></div>`;
 }).join('')}</div>`;
 const fullGrid=[...Array(9).keys()].map(bi=>{
  if(bi===4){
   return `<div class="hz-hblock center">${[...Array(9).keys()].map(ci=>{
    if(ci===4)return `<textarea class="hz-hcell north" data-hz-ns placeholder="★ North Star" aria-label="Harada North Star">${esc(H.northStar)}</textarea>`;
    const pi=HZ_CELL_TO_A[ci],p=H.pillars[pi];
    return `<textarea class="hz-hcell pcenter" style="--pc:${esc(p.color)}" data-hz-pname="${pi}" placeholder="Pillar ${pi+1}" aria-label="Harada center pillar ${pi+1}">${esc(p.name)}</textarea>`;
   }).join('')}</div>`;
  }
  const pi=HZ_BLK_TO_P[bi],p=H.pillars[pi];
  return `<div class="hz-hblock" style="--pc:${esc(p.color)}">${[...Array(9).keys()].map(ci=>{
   if(ci===4)return `<textarea class="hz-hcell pcenter" style="--pc:${esc(p.color)}" data-hz-pname="${pi}" placeholder="Pillar ${pi+1}" aria-label="Harada block ${pi+1} center">${esc(p.name)}</textarea>`;
   const ai=HZ_CELL_TO_A[ci],val=H.harada[pi][ai];
   return `<div class="hz-hwrap"><textarea class="hz-hcell" data-hz-hcell="${pi}:${ai}" placeholder="Action ${ai+1}" aria-label="Pillar ${esc(p.name)} action ${ai+1}">${esc(val)}</textarea><button type="button" class="hz-promo-btn" data-hz="promote-menu" data-p="${pi}" data-a="${ai}" title="Promote action" aria-label="Promote action ${ai+1} in ${esc(p.name)}">↗</button></div>`;
  }).join('')}</div>`;
 }).join('');

 return `<div class="hz-grid-print">
  <section class="hz-sec hz-span-all">
   <div class="hz-sec-head">
    <div><h2>Harada 64 · Open Window</h2><small>${hzHaradaFull?'Full 9×9 matrix synced with North Star &amp; Pillars':'Select any pillar on the compass to edit its 8 actions. Click ↗ to promote.'}</small></div>
    <button type="button" class="hz-mini" data-hz="harada-view">${hzHaradaFull?'Focused 3×3 view':'Full 9×9 grid'}</button>
   </div>
   ${hzHaradaFull
    ?`<div class="hz-harada">${fullGrid}</div>`
    :`<div class="hz-pnav">${H.pillars.map((p,pi)=>`<button type="button" class="${pi===ap?'on':''}" data-hz="hpillar" data-i="${pi}">#${p.id} ${esc(p.name)}</button>`).join('')}</div><div class="hz-harada-focus">${compassCenter}${activeBlock}</div>`}
  </section>

  <section class="hz-sec">
   <h2>Theme &amp; Identity Shift</h2>
   <label class="hz-field"><span>Word / Theme of ${hzYear}</span><input type="text" data-hz-y="theme" value="${esc(Y.theme)}" placeholder="e.g. Steady Depth"></label>
   <label class="hz-field"><span>Identity I am building</span><textarea rows="3" data-hz-y="identity" placeholder="I am the kind of person who…">${esc(Y.identity)}</textarea></label>
  </section>

  <section class="hz-sec">
   <h2>Quarterly Anchor Goals (Q1–Q4)</h2>
   <div class="hz-stack">${Y.quarters.map((q,i)=>`<div class="hz-row">
    <input type="checkbox" ${q.done?'checked':''} data-hz-qdone="${i}" aria-label="Q${q.q} done">
    <b class="hz-tag">Q${q.q}</b>
    <input type="text" data-hz-qtext="${i}" value="${esc(q.text)}" placeholder="Primary Q${q.q} milestone…">
    ${hzPillarSelect(`data-hz-qpil="${i}"`,q.pillar)}
   </div>`).join('')}</div>
  </section>

  <section class="hz-sec hz-span-all">
   <h2>12-Month Horizon Map (${hzYear})</h2>
   <div class="hz-12m">${HZ_MONTHS.map((mn,mi)=>{
    const list=Y.months[mi]||[];
    return `<div class="hz-mcell">
     <div class="hz-mcell-head"><b>${mn}</b><button type="button" class="hz-mini" data-hz="ym-add" data-i="${mi}" aria-label="Add milestone to ${mn}">+</button></div>
     ${list.map((it,ii)=>`<div class="hz-mitem" style="--pc:${esc(hzPillar(it.pillar)?.color||'var(--acc)')}">
      <span>${esc(it.text)}</span>
      <button type="button" class="hz-x" data-hz="ym-del" data-m="${mi}" data-i="${ii}" aria-label="Remove milestone">×</button>
     </div>`).join('')||'<small class="hz-empty">—</small>'}
    </div>`;
   }).join('')}</div>
  </section>

  <section class="hz-sec">
   <div class="hz-sec-head"><h2>Annual Non-Negotiable Standards</h2><button type="button" class="hz-mini" data-hz="std-add">+ Add</button></div>
   ${Y.standards.map((st,i)=>`<div class="hz-row">
    <input type="text" data-hz-stdt="${i}" value="${esc(st.text)}" placeholder="Year-round standard…">
    <div class="hz-qchecks">${[0,1,2,3].map(qi=>`<label><input type="checkbox" ${st.q?.[qi]?'checked':''} data-hz-stdq="${i}:${qi}">Q${qi+1}</label>`).join('')}</div>
    <button type="button" class="hz-x" data-hz="std-del" data-i="${i}" aria-label="Delete standard">×</button>
   </div>`).join('')||'<p class="hz-empty">Add your core rules with quarterly audits.</p>'}
  </section>

  <section class="hz-sec">
   <div class="hz-sec-head"><h2>Skill, Book &amp; Course Stack</h2><button type="button" class="hz-mini" data-hz="learn-add">+ Add</button></div>
   ${Y.learning.map((it,i)=>`<div class="hz-row">
    <input type="text" data-hz-lrn="${i}:item" value="${esc(it.item)}" placeholder="Skill / book / course">
    <input type="text" data-hz-lrn="${i}:source" value="${esc(it.source)}" placeholder="Source" class="hz-sm">
    <select data-hz-lrn="${i}:status" aria-label="Status">${['Planned','In Progress','Completed'].map(s=>`<option ${it.status===s?'selected':''}>${s}</option>`).join('')}</select>
    <button type="button" class="hz-x" data-hz="learn-del" data-i="${i}" aria-label="Delete item">×</button>
   </div>`).join('')||'<p class="hz-empty">Track high-leverage skills, books, and courses.</p>'}
  </section>

  <section class="hz-sec">
   <div class="hz-sec-head"><h2>Financial, Savings &amp; Big Purchases</h2><button type="button" class="hz-mini" data-hz="fin-add">+ Add</button></div>
   ${Y.finance.map((it,i)=>`<div class="hz-row">
    <input type="text" data-hz-fin="${i}:item" value="${esc(it.item)}" placeholder="Goal or purchase">
    <input type="number" data-hz-fin="${i}:target" value="${esc(it.target)}" placeholder="Target" class="hz-xs">
    <input type="date" data-hz-fin="${i}:date" value="${esc(it.date)}" class="hz-date">
    <select data-hz-fin="${i}:status" aria-label="Status">${['Saving','Planned','Funded','Done'].map(s=>`<option ${it.status===s?'selected':''}>${s}</option>`).join('')}</select>
    <button type="button" class="hz-x" data-hz="fin-del" data-i="${i}" aria-label="Delete goal">×</button>
   </div>`).join('')||'<p class="hz-empty">List annual savings targets and planned purchases.</p>'}
  </section>

  <section class="hz-sec">
   <div class="hz-sec-head"><h2>Key Relationships &amp; Mentor Circle</h2><button type="button" class="hz-mini" data-hz="cir-add">+ Add</button></div>
   ${Y.circle.map((it,i)=>`<div class="hz-row">
    <input type="text" data-hz-cir="${i}:name" value="${esc(it.name)}" placeholder="Name" class="hz-sm">
    <input type="text" data-hz-cir="${i}:exchange" value="${esc(it.exchange)}" placeholder="Ask / give / invest">
    <input type="text" data-hz-cir="${i}:cadence" value="${esc(it.cadence)}" placeholder="Monthly" class="hz-xs">
    <button type="button" class="hz-x" data-hz="cir-del" data-i="${i}" aria-label="Remove person">×</button>
   </div>`).join('')||'<p class="hz-empty">Keep mentors, peers, and loved ones intentional.</p>'}
  </section>

  <section class="hz-sec hz-span-all">
   <h2>Year-End Review &amp; Lessons Archive</h2>
   <div class="hz-quad">
    <label class="hz-field"><span>Biggest wins</span><textarea rows="3" data-hz-yrev="wins">${esc(Y.review.wins||'')}</textarea></label>
    <label class="hz-field"><span>Hardest lessons</span><textarea rows="3" data-hz-yrev="lessons">${esc(Y.review.lessons||'')}</textarea></label>
    <label class="hz-field"><span>What to drop</span><textarea rows="3" data-hz-yrev="drop">${esc(Y.review.drop||'')}</textarea></label>
    <label class="hz-field"><span>Momentum to carry forward</span><textarea rows="3" data-hz-yrev="carry">${esc(Y.review.carry||'')}</textarea></label>
   </div>
  </section>
 </div>`;
}

function hzMonthlyHTML(){
 const M=hzReadMonth(hzMonth),H=hzReadHorizon();
 const [yy,mm]=hzMonth.split('-').map(Number);
 const dim=hzDaysInMonth(hzMonth);
 const firstDow=(new Date(yy,mm-1,1).getDay()+6)%7; // Mon=0
 const dlByDate={};
 M.deadlines.forEach(d=>{if(d.date)(dlByDate[d.date]=dlByDate[d.date]||[]).push(d)});

 const calCells=[];
 for(let b=0;b<firstDow;b++)calCells.push('<div class="hz-cal-cell empty"></div>');
 for(let d=1;d<=dim;d++){
  const dk=`${hzMonth}-${String(d).padStart(2,'0')}`;
  const dls=dlByDate[dk]||[];
  const dd=H.daily[dk];
  const hasOne=dd?.oneThing?.trim();
  const isToday=dk===iso(new Date());
  calCells.push(`<button type="button" class="hz-cal-cell ${isToday?'today':''}" data-hz="open-day" data-i="${dk}">
   <b>${d}</b>
   ${dls.slice(0,2).map(x=>`<span class="hz-cal-ev" style="--pc:${esc(hzPillar(x.pillar)?.color||'var(--acc)')}">${esc(x.text)}</span>`).join('')}
   ${hasOne?`<span class="hz-cal-hi">★ ${esc(hasOne)}</span>`:''}
  </button>`);
 }

 const totalPlan=M.budgetPlan.reduce((a,r)=>a+(+r.plan||0),0);
 const totalAct=M.budgetPlan.reduce((a,r)=>a+hzLiveBudgetActual(hzMonth,r.cat,r.actual).amt,0);
 const varTot=totalPlan-totalAct;
 const cur=S.currency||'₱';

 return `<div class="hz-grid-print">
  <section class="hz-sec hz-span-all">
   <div class="hz-sec-head"><h2>Monthly Calendar · ${hzMonthLabel(hzMonth)}</h2><small>Tap any day to open its Deep-Work Focus Mode</small></div>
   <div class="hz-cal-dow">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(w=>`<span>${w}</span>`).join('')}</div>
   <div class="hz-cal-grid">${calCells.join('')}</div>
  </section>

  <section class="hz-sec">
   <h2>Monthly Big 3 Outcomes</h2>
   <div class="hz-stack">${M.big3.map((b,i)=>`<div class="hz-row">
    <input type="checkbox" ${b.done?'checked':''} data-hz-b3d="${i}" aria-label="Big 3 outcome ${i+1} done">
    <input type="text" data-hz-b3t="${i}" value="${esc(b.text)}" placeholder="Outcome #${i+1}…">
    <input type="date" data-hz-b3due="${i}" value="${esc(b.due||'')}" class="hz-date">
    ${hzPillarSelect(`data-hz-b3p="${i}"`,b.pillar)}
   </div>`).join('')}</div>
  </section>

  <section class="hz-sec">
   <div class="hz-sec-head"><h2>Key Deadlines &amp; Events</h2><button type="button" class="hz-mini" data-hz="dl-add">+ Add</button></div>
   ${M.deadlines.map((d,i)=>`<div class="hz-row">
    <input type="date" data-hz-dl="${i}:date" value="${esc(d.date)}" class="hz-date">
    <input type="text" data-hz-dl="${i}:text" value="${esc(d.text)}" placeholder="Deadline or event">
    ${hzPillarSelect(`data-hz-dl="${i}:pillar"`,d.pillar)}
    <button type="button" class="hz-x" data-hz="dl-del" data-i="${i}" aria-label="Delete deadline">×</button>
   </div>`).join('')||'<p class="hz-empty">Dates added here appear on the Monthly Calendar.</p>'}
  </section>

  <section class="hz-sec hz-span-all">
   <div class="hz-sec-head"><h2>Active Projects &amp; Sprints</h2><button type="button" class="hz-mini" data-hz="prj-add">+ Add project</button></div>
   ${M.projects.map((p,i)=>`<div class="hz-row">
    <input type="text" data-hz-prj="${i}:name" value="${esc(p.name)}" placeholder="Project name">
    <input type="text" data-hz-prj="${i}:milestone" value="${esc(p.milestone)}" placeholder="Next milestone">
    <input type="date" data-hz-prj="${i}:due" value="${esc(p.due)}" class="hz-date">
    <label class="hz-pct-in"><input type="number" min="0" max="100" data-hz-prj="${i}:pct" value="${+p.pct||0}">%</label>
    ${hzPillarSelect(`data-hz-prj="${i}:pillar"`,p.pillar)}
    <button type="button" class="hz-x" data-hz="prj-del" data-i="${i}" aria-label="Delete project">×</button>
   </div>`).join('')||'<p class="hz-empty">Add a sprint or promote an action from your Harada 64 grid.</p>'}
  </section>

  <section class="hz-sec hz-span-all">
   <div class="hz-sec-head"><h2>31-Day Habit Consistency (synced with Today)</h2><small>${S.habits.length} active</small></div>
   ${S.habits.length?`<div class="hz-hgrid-wrap">
    <table class="hz-hgrid">
     <thead><tr><th>Habit</th><th>Pillar</th>${[...Array(dim)].map((_,i)=>`<th>${i+1}</th>`).join('')}<th>Sum</th></tr></thead>
     <tbody>${S.habits.map((hName,hi)=>{
      const pil=H.habitPillars?.[hName]||0;
      const pcCol=hzPillar(pil)?.color||'var(--acc)';
      let cnt=0;
      const cells=[...Array(dim)].map((_,di)=>{
       const dn=di+1,dk=`${hzMonth}-${String(dn).padStart(2,'0')}`;
       const on=(S.days[dk]?.h||[]).includes(hName);
       if(on)cnt++;
       return `<td><button type="button" class="hz-dot ${on?'on':''}" data-hz="h6-tog" data-h="${hi}" data-d="${dn}" aria-label="${esc(hName)} day ${dn}" aria-pressed="${on}"></button></td>`;
      }).join('');
      return `<tr style="--pc:${esc(pcCol)}">
       <td><span class="hz-hname">${esc(hName)}</span></td>
       <td>${hzPillarSelect(`data-hz-hpil="${hi}"`,pil)}</td>
       ${cells}
       <td class="hz-hsum">${cnt}/${dim}</td>
      </tr>`;
     }).join('')}</tbody>
    </table>
   </div>`:'<p class="hz-empty">Add habits in Today or promote an action from your Harada 64 grid.</p>'}
  </section>

  <section class="hz-sec hz-span-all">
   <div class="hz-sec-head"><h2>Eisenhower Priority Quadrants (drag or move)</h2><button type="button" class="hz-mini" data-hz="eis-add">+ Add task</button></div>
   <div class="hz-quad">${HZ_EIS.map(([qk,title,sub])=>`<div class="hz-eis-q" data-hz-q="${qk}">
    <div class="hz-eis-head"><b>${title}</b><small>${sub}</small></div>
    ${(M.eisenhower[qk]||[]).map((t,ti)=>`<div class="hz-eis-item" draggable="true" data-hz-eitem="${qk}:${ti}" style="--pc:${esc(hzPillar(t.pillar)?.color||'var(--acc)')}">
     <span>${esc(t.text)}</span>
     <div class="hz-eis-acts">
      <select data-hz-emove="${qk}:${ti}" aria-label="Move task">${HZ_EIS.map(([k,l])=>`<option value="${k}" ${k===qk?'selected':''}>${l}</option>`).join('')}</select>
      <button type="button" class="hz-x" data-hz="eis-del" data-q="${qk}" data-i="${ti}" aria-label="Delete task">×</button>
     </div>
    </div>`).join('')||'<p class="hz-empty">Drop tasks here</p>'}
   </div>`).join('')}</div>
  </section>

  <section class="hz-sec">
   <div class="hz-sec-head"><h2>Monthly Budget Snapshot (synced with Budget)</h2><button type="button" class="hz-mini" data-hz="bud-add">+ Category</button></div>
   <table class="hz-btab">
    <thead><tr><th>Category</th><th>Budget</th><th>Actual</th><th>Var</th><th></th></tr></thead>
    <tbody>${M.budgetPlan.map((r,i)=>{
     const act=hzLiveBudgetActual(hzMonth,r.cat,r.actual);
     const v=(+r.plan||0)-act.amt;
     return `<tr>
      <td><input type="text" data-hz-bud="${i}:cat" value="${esc(r.cat)}"></td>
      <td><input type="number" data-hz-bud="${i}:plan" value="${+r.plan||0}"></td>
      <td>${act.synced?`<span class="hz-bud-live" title="Live total from Budget ledger">${fmtMoney(act.amt,cur)}</span>`:`<input type="number" data-hz-bud="${i}:actual" value="${+r.actual||0}">`}</td>
      <td class="${v<0?'hz-neg':'hz-pos'}">${fmtMoney(v,cur)}</td>
      <td><button type="button" class="hz-x" data-hz="bud-del" data-i="${i}" aria-label="Remove category">×</button></td>
     </tr>`;
    }).join('')}</tbody>
    <tfoot><tr><td><b>Total</b></td><td>${fmtMoney(totalPlan,cur)}</td><td>${fmtMoney(totalAct,cur)}</td><td class="${varTot<0?'hz-neg':'hz-pos'}"><b>${fmtMoney(varTot,cur)}</b></td><td></td></tr></tfoot>
   </table>
  </section>

  <section class="hz-sec">
   <div class="hz-sec-head"><h2>Distraction &amp; Trigger Shield</h2><button type="button" class="hz-mini" data-hz="sh-add">+ Add</button></div>
   ${M.shields.map((s,i)=>`<div class="hz-row">
    <input type="text" data-hz-sh="${i}:trigger" value="${esc(s.trigger)}" placeholder="If trigger happens…">
    <input type="text" data-hz-sh="${i}:action" value="${esc(s.action)}" placeholder="Then I will…">
    <button type="button" class="hz-x" data-hz="sh-del" data-i="${i}" aria-label="Delete rule">×</button>
   </div>`).join('')||'<p class="hz-empty">Write “If → Then” guardrails to protect focus.</p>'}
  </section>

  <section class="hz-sec">
   <div class="hz-sec-head"><h2>People, Follow-Ups &amp; Waiting On</h2><button type="button" class="hz-mini" data-hz="ppl-add">+ Add</button></div>
   ${M.people.map((p,i)=>`<div class="hz-row">
    <input type="text" data-hz-ppl="${i}:name" value="${esc(p.name)}" placeholder="Person" class="hz-sm">
    <input type="text" data-hz-ppl="${i}:topic" value="${esc(p.topic)}" placeholder="Topic / deliverable">
    <input type="date" data-hz-ppl="${i}:due" value="${esc(p.due)}" class="hz-date">
    <button type="button" class="hz-x" data-hz="ppl-del" data-i="${i}" aria-label="Delete follow-up">×</button>
   </div>`).join('')||'<p class="hz-empty">Track follow-ups and deliverables owed.</p>'}
  </section>

  <section class="hz-sec hz-span-all">
   <h2>End-of-Month Retrospective</h2>
   <div class="hz-quad">
    <label class="hz-field"><span>Top 3 wins</span><textarea rows="3" data-hz-mret="wins">${esc(M.retro.wins||'')}</textarea></label>
    <label class="hz-field"><span>What worked</span><textarea rows="3" data-hz-mret="worked">${esc(M.retro.worked||'')}</textarea></label>
    <label class="hz-field"><span>What drained energy / blocked progress</span><textarea rows="3" data-hz-mret="blocked">${esc(M.retro.blocked||'')}</textarea></label>
    <label class="hz-field"><span>Adjustments for next month</span><textarea rows="3" data-hz-mret="next">${esc(M.retro.next||'')}</textarea></label>
   </div>
  </section>
 </div>`;
}

function hzDailyCardHTML(dk){
 const D=hzReadDay(dk);
 const mVal=hzNormMood(get(dk).m||D.mood);
 const dt=new Date(dk+'T00:00');
 const lbl=dt.toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric'});
 const isToday=dk===iso(new Date());
 return `<article class="hz-dcard ${isToday?'today':''}" data-hz-day="${dk}">
  <header class="hz-dcard-head">
   <b>${lbl}</b>
   <div class="hz-dfocus" role="group" aria-label="Focus circles">
    ${D.focus.map((on,fi)=>`<button type="button" class="hz-fc ${on?'on':''}" data-hz="fc-tog" data-d="${dk}" data-i="${fi}" aria-label="Focus sprint ${fi+1}" aria-pressed="${on}"></button>`).join('')}
   </div>
   <select class="hz-mood" data-hz-dmood="${dk}" aria-label="Mood">${HZ_MOODS.map(([k,l])=>`<option value="${k}" ${mVal===k?'selected':''}>${l}</option>`).join('')}</select>
  </header>
  <div class="hz-done-row">
   <span class="hz-star" aria-hidden="true">★</span>
   <input type="text" data-hz-done="${dk}" value="${esc(D.oneThing)}" placeholder="One Thing priority…">
   ${hzPillarSelect(`data-hz-dpil="${dk}"`,D.onePillar)}
  </div>
  <div class="hz-top3">${D.top3.map((t,ti)=>`<div class="hz-t3row">
   <input type="checkbox" ${t.done?'checked':''} data-hz-t3d="${dk}:${ti}" aria-label="Action ${ti+1} done">
   <input type="text" data-hz-t3t="${dk}:${ti}" value="${esc(t.text)}" placeholder="Action ${ti+1}…">
   ${hzPillarSelect(`data-hz-t3p="${dk}:${ti}"`,t.pillar)}
  </div>`).join('')}</div>
  <input type="text" class="hz-dnote" data-hz-dnote="${dk}" value="${esc(D.note)}" placeholder="Quick notes…">
  <div class="hz-dwin-row">
   <input type="text" data-hz-dwin="${dk}" value="${esc(D.win)}" placeholder="Win: one-line evening highlight…">
   <button type="button" class="hz-mini" data-hz="rollover" data-i="${dk}" title="Roll unfinished Top 3 to tomorrow">Roll →</button>
   <button type="button" class="hz-mini on" data-hz="open-day" data-i="${dk}">Focus</button>
  </div>
 </article>`;
}

function hzDeepWorkHTML(dk){
 const D=hzReadDay(dk);
 const wVal=get(dk).w||D.vitals.water||0;
 const wGoal=goal();
 const dt=new Date(dk+'T00:00');
 const lbl=dt.toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
 const running=hzPomo.end&&hzPomo.day===dk;
 return `<section class="hz-deep">
  <div class="hz-deep-head">
   <div><div class="eyebrow">Single-Day Deep-Work Mode</div><h2>${lbl}</h2></div>
   <div class="hz-deep-actions">
    <div class="hz-pomo">
     <span id="hz-pomo-clock">${hzFmtClock(hzPomo.day===dk?hzPomoLeft():hzPomo.dur)}</span>
     <button type="button" id="hz-pomo-btn" class="on" data-hz="pomo-tog" data-i="${dk}">${running?'Pause':'Start sprint'}</button>
     <button type="button" data-hz="pomo-rst">Reset</button>
    </div>
    <button type="button" data-hz="close-day">← 30-Day Log</button>
   </div>
  </div>
  <div class="hz-deep-grid">
   <div class="hz-deep-col">
    <h3>Hourly Time-Blocking (05:00–23:00)</h3>
    <div class="hz-hours">${HZ_HOURS.map(hr=>`<label><span>${hr}</span><input type="text" data-hz-blk="${dk}:${hr}" value="${esc(D.blocks[hr]||'')}" placeholder="—"></label>`).join('')}</div>
   </div>
   <div class="hz-deep-col">
    <h3>Focus Circles &amp; Daily Vitals</h3>
    <div class="hz-row" style="justify-content:space-between">
     <div class="hz-dfocus lg">${D.focus.map((on,fi)=>`<button type="button" class="hz-fc ${on?'on':''}" data-hz="fc-tog" data-d="${dk}" data-i="${fi}" aria-label="Focus sprint ${fi+1}" aria-pressed="${on}"></button>`).join('')}</div>
     <small>${D.focus.filter(Boolean).length}/4 sprints</small>
    </div>
    <div class="hz-water-row">
     <span>Water (${wVal}/${wGoal})</span>
     <div>${[...Array(wGoal)].map((_,wi)=>`<button type="button" class="hz-cup ${(wi<wVal)?'on':''}" data-hz="water-set" data-d="${dk}" data-i="${wi+1}" aria-label="Water cup ${wi+1}"></button>`).join('')}</div>
    </div>
    <div class="hz-energy-row">
     ${[['eAM','AM'],['eMid','Mid'],['ePM','PM']].map(([ek,el])=>`<label>${el} energy<input type="number" min="0" max="10" data-hz-vit="${dk}:${ek}" value="${+D.vitals[ek]||0}"></label>`).join('')}
    </div>
    <label class="hz-field"><span>Movement / workout</span><input type="text" data-hz-vit="${dk}:move" value="${esc(D.vitals.move||'')}" placeholder="30m walk, lifting…"></label>
    <label class="hz-field"><span>Meals</span><input type="text" data-hz-vit="${dk}:meals" value="${esc(D.vitals.meals||'')}" placeholder="Protein, hydration, notes…"></label>
    <h3>Morning Launch &amp; Evening Shutdown</h3>
    <label class="hz-field"><span>Morning gratitude / intention</span><textarea rows="2" data-hz-df="${dk}:morning">${esc(D.morning||'')}</textarea></label>
    <label class="hz-field"><span>Today’s win &amp; tomorrow’s #1 priority</span><textarea rows="2" data-hz-df="${dk}:shutdown">${esc(D.shutdown||'')}</textarea></label>
   </div>
   <div class="hz-deep-col hz-span-all">
    <div class="hz-quad">
     <div class="hz-field"><span>Cornell Cues</span><textarea rows="4" data-hz-corn="${dk}:cue" placeholder="Questions, keywords, triggers…">${esc(D.cornell.cue||'')}</textarea></div>
     <div class="hz-field"><span>Cornell Notes</span><textarea rows="4" data-hz-corn="${dk}:notes" placeholder="Main ideas & takeaways…">${esc(D.cornell.notes||'')}</textarea></div>
    </div>
    <div class="hz-sec-head" style="margin-top:12px"><h3>Blockers → Next Step</h3><button type="button" class="hz-mini" data-hz="blk-add" data-i="${dk}">+ Add</button></div>
    ${D.blockers.map((b,bi)=>`<div class="hz-row">
     <input type="text" data-hz-bkr="${dk}:${bi}:blocker" value="${esc(b.blocker)}" placeholder="Blocker…">
     <input type="text" data-hz-bkr="${dk}:${bi}:next" value="${esc(b.next)}" placeholder="Next step…">
     <button type="button" class="hz-x" data-hz="blk-del" data-d="${dk}" data-i="${bi}" aria-label="Delete blocker">×</button>
    </div>`).join('')||'<p class="hz-empty">No blockers logged.</p>'}
    <label class="hz-field" style="margin-top:12px"><span>Dot-Grid Scratchpad</span><textarea rows="5" class="hz-dotpad" data-hz-df="${dk}:scratch" placeholder="Brain dump, sketches, quick thoughts…">${esc(D.scratch||'')}</textarea></label>
   </div>
  </div>
 </section>`;
}

function hzDailyHTML(){
 if(hzFocusDay)return hzDeepWorkHTML(hzFocusDay);
 const dim=hzDaysInMonth(hzMonth);
 const numBlocks=Math.ceil(dim/5);
 const blocks=[...Array(numBlocks)].map((_,bi)=>{
  const s=bi*5+1,e=Math.min(dim,s+4);
  return [bi,`${s}–${e}`];
 });
 const showBlocks=hzBlock<0?blocks:blocks.filter(([bi])=>bi===Math.min(hzBlock,numBlocks-1));
 return `<div class="hz-blk-bar" role="tablist" aria-label="5-day blocks">
  ${blocks.map(([bi,lbl])=>`<button type="button" class="${hzBlock===bi?'on':''}" data-hz="blk" data-i="${bi}">Days ${lbl}</button>`).join('')}
  <button type="button" class="${hzBlock<0?'on':''}" data-hz="blk" data-i="-1">All ${dim}</button>
 </div>
 <div class="hz-daily-grid">
  ${showBlocks.flatMap(([bi])=>{
   const s=bi*5+1,e=Math.min(dim,s+4);
   const cards=[];
   for(let d=s;d<=e;d++)cards.push(hzDailyCardHTML(`${hzMonth}-${String(d).padStart(2,'0')}`));
   return cards;
  }).join('')}
 </div>`;
}

function horizonView(){
 return `<div class="eyebrow">Multi-Horizon System</div><h1>Horizon <i>planner</i></h1><div class="hz-shell" data-hz-mode="${hzMode}">
  ${hzHeader()}
  ${hzMode==='yearly'?hzYearlyHTML():hzMode==='monthly'?hzMonthlyHTML():hzDailyHTML()}
 </div>`;
}

/* ── Scoped Event Listeners (kept out of js/app.js) ────────────── */
document.addEventListener('click',e=>{
 const el=e.target.closest?.('[data-hz]');
 if(!el)return;
 const act=el.dataset.hz,i=el.dataset.i;
 const H=ensureHorizon(),Y=H.year,M=hzMonthObj(hzMonth);
 if(act==='mode'){hzMode=i;hzFocusDay='';draw();return}
 if(act==='yr'){hzYear+=+i;draw();return}
 if(act==='mo'){hzMonth=hzShiftMonth(hzMonth,+i);hzBlock=0;hzFocusDay='';draw();return}
 if(act==='print'){window.print();return}
 if(act==='harada-view'){hzHaradaFull=!hzHaradaFull;draw();return}
 if(act==='hpillar'){hzActivePillar=+i;draw();return}
 if(act==='blk'){hzBlock=+i;draw();return}
 if(act==='open-day'){hzMode='daily';hzFocusDay=i;scrollTo(0,0);draw();return}
 if(act==='close-day'){hzFocusDay='';draw();return}
 if(act==='promote-menu'){
  const pi=+el.dataset.p,ai=+el.dataset.a;
  const txt=(H.harada[pi]?.[ai]||'').trim();
  if(!txt){toast('Write an action in this cell first.');return}
  openModal({
   title:`Promote “${txt.slice(0,40)}”`,
   bodyHTML:`<p style="margin-top:0">Send this Harada action from <b>#${pi+1} ${esc(H.pillars[pi].name)}</b> to:</p>
    <div class="hz-promo-opts">
     <button type="button" data-hz-do="project">Monthly Project (${hzMonthLabel(hzMonth)})</button>
     <button type="button" data-hz-do="habit">Monthly 31-Day Habit Grid</button>
     <button type="button" data-hz-do="daily">Today’s ★ One Thing / Top 3</button>
    </div>`,
   confirmText:'Close',
   cancelText:null,
   onConfirm:()=>{}
  });
  document.querySelectorAll('[data-hz-do]').forEach(b=>b.addEventListener('click',()=>{closeModal();hzPromoteAction(pi,ai,b.dataset.hzDo)}));
  return;
 }
 if(act==='ym-add'){
  const mi=+i;
  openModal({
   title:`Add ${HZ_MONTHS[mi]} milestone`,
   bodyHTML:`<label class="hz-field"><span>Launch, deadline, or event</span><input type="text" id="hz-ym-t" placeholder="Ship v2.0…"></label>
    <label class="hz-field" style="margin-top:8px"><span>Pillar</span>${hzPillarSelect('id="hz-ym-p"',0)}</label>`,
   confirmText:'Add',
   onConfirm:()=>{
    const t=document.getElementById('hz-ym-t')?.value.trim();
    if(!t)return;
    Y.months[mi].push({text:t,pillar:+document.getElementById('hz-ym-p')?.value||0});
    save();draw();
   }
  });
  setTimeout(()=>document.getElementById('hz-ym-t')?.focus?.(),40);
  return;
 }
 if(act==='ym-del'){Y.months[+el.dataset.m].splice(+i,1);save();draw();return}
 if(act==='std-add'){Y.standards.push({text:'',q:[false,false,false,false]});save();draw();return}
 if(act==='std-del'){Y.standards.splice(+i,1);save();draw();return}
 if(act==='learn-add'){Y.learning.push({item:'',source:'',status:'Planned'});save();draw();return}
 if(act==='learn-del'){Y.learning.splice(+i,1);save();draw();return}
 if(act==='fin-add'){Y.finance.push({item:'',target:'',date:'',status:'Saving'});save();draw();return}
 if(act==='fin-del'){Y.finance.splice(+i,1);save();draw();return}
 if(act==='cir-add'){Y.circle.push({name:'',exchange:'',cadence:'Monthly'});save();draw();return}
 if(act==='cir-del'){Y.circle.splice(+i,1);save();draw();return}
 if(act==='dl-add'){M.deadlines.push({date:`${hzMonth}-01`,text:'',pillar:0});save();draw();return}
 if(act==='dl-del'){M.deadlines.splice(+i,1);save();draw();return}
 if(act==='prj-add'){M.projects.push({name:'',milestone:'',due:'',pct:0,pillar:0});save();draw();return}
 if(act==='prj-del'){M.projects.splice(+i,1);save();draw();return}
 if(act==='h6-tog'){
  const hName=S.habits[+el.dataset.h];if(!hName)return;
  const dk=`${hzMonth}-${String(+el.dataset.d).padStart(2,'0')}`;
  const day=S.days[dk]||(S.days[dk]={h:[],w:0,m:''});
  const idx=day.h.indexOf(hName);
  if(idx>=0)day.h.splice(idx,1);else day.h.push(hName);
  save();draw();return;
 }
 if(act==='eis-add'){
  openModal({
   title:'Add Eisenhower task',
   bodyHTML:`<label class="hz-field"><span>Task</span><input type="text" id="hz-eis-t" placeholder="Task…"></label>
    <label class="hz-field" style="margin-top:8px"><span>Quadrant</span><select id="hz-eis-q">${HZ_EIS.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select></label>
    <label class="hz-field" style="margin-top:8px"><span>Pillar</span>${hzPillarSelect('id="hz-eis-p"',0)}</label>`,
   confirmText:'Add task',
   onConfirm:()=>{
    const t=document.getElementById('hz-eis-t')?.value.trim();if(!t)return;
    const q=document.getElementById('hz-eis-q')?.value||'q1';
    M.eisenhower[q].push({text:t,pillar:+document.getElementById('hz-eis-p')?.value||0});
    save();draw();
   }
  });
  setTimeout(()=>document.getElementById('hz-eis-t')?.focus?.(),40);
  return;
 }
 if(act==='eis-del'){M.eisenhower[el.dataset.q].splice(+i,1);save();draw();return}
 if(act==='bud-add'){M.budgetPlan.push({cat:'New category',plan:0,actual:0});save();draw();return}
 if(act==='bud-del'){M.budgetPlan.splice(+i,1);save();draw();return}
 if(act==='sh-add'){M.shields.push({trigger:'',action:''});save();draw();return}
 if(act==='sh-del'){M.shields.splice(+i,1);save();draw();return}
 if(act==='ppl-add'){M.people.push({name:'',topic:'',due:''});save();draw();return}
 if(act==='ppl-del'){M.people.splice(+i,1);save();draw();return}
 if(act==='fc-tog'){const D=hzDayObj(el.dataset.d);D.focus[+i]=!D.focus[+i];save();draw();return}
 if(act==='water-set'){
  const D=hzDayObj(el.dataset.d),n=+i,day=S.days[el.dataset.d]||(S.days[el.dataset.d]={h:[],w:0,m:''});
  const curW=day.w||D.vitals.water||0;
  const nextW=curW===n?n-1:n;
  D.vitals.water=nextW;day.w=nextW;
  save();draw();return;
 }
 if(act==='rollover'){hzRolloverDay(i);return}
 if(act==='blk-add'){hzDayObj(i).blockers.push({blocker:'',next:''});save();draw();return}
 if(act==='blk-del'){hzDayObj(el.dataset.d).blockers.splice(+i,1);save();draw();return}
 if(act==='pomo-tog'){hzStartPomo(i);return}
 if(act==='pomo-rst'){clearInterval(hzPomoTimer);hzPomoTimer=0;hzPomo.end=0;hzPomo.left=hzPomo.dur;hzSyncPomoUI();return}
});

document.addEventListener('input',e=>{
 const t=e.target,d=t.dataset;
 if(!t.closest?.('.hz-shell'))return;
 const H=ensureHorizon(),Y=H.year,M=hzMonthObj(hzMonth);
 if(t.hasAttribute('data-hz-ns')){
  hzSetNorthStar(t.value);
  document.querySelectorAll('[data-hz-ns]').forEach(x=>{if(x!==t)x.value=t.value});
  save();return;
 }
 if(d.hzPname!==undefined){
  const pi=+d.hzPname;hzSetPillarName(pi,t.value);
  document.querySelectorAll(`[data-hz-pname="${pi}"]`).forEach(x=>{if(x!==t)x.value=t.value});
  save();return;
 }
 if(d.hzPcolor!==undefined){H.pillars[+d.hzPcolor].color=t.value;save();return}
 if(d.hzHcell){const [pi,ai]=d.hzHcell.split(':').map(Number);hzSetHaradaCell(pi,ai,t.value);save();return}
 if(d.hzY){Y[d.hzY]=t.value;save();return}
 if(d.hzQtext!==undefined){Y.quarters[+d.hzQtext].text=t.value;save();return}
 if(d.hzStdt!==undefined){Y.standards[+d.hzStdt].text=t.value;save();return}
 if(d.hzLrn){const [i,f]=d.hzLrn.split(':');Y.learning[+i][f]=t.value;save();return}
 if(d.hzFin){const [i,f]=d.hzFin.split(':');Y.finance[+i][f]=t.value;save();return}
 if(d.hzCir){const [i,f]=d.hzCir.split(':');Y.circle[+i][f]=t.value;save();return}
 if(d.hzYrev){Y.review[d.hzYrev]=t.value;save();return}
 if(d.hzB3t!==undefined){M.big3[+d.hzB3t].text=t.value;save();return}
 if(d.hzDl){const [i,f]=d.hzDl.split(':');M.deadlines[+i][f]=t.value;save();return}
 if(d.hzPrj){const [i,f]=d.hzPrj.split(':');M.projects[+i][f]=f==='pct'?Math.max(0,Math.min(100,+t.value||0)):t.value;save();return}
 if(d.hzH6name!==undefined){M.habits6[+d.hzH6name].name=t.value;save();return}
 if(d.hzBud){const [i,f]=d.hzBud.split(':');M.budgetPlan[+i][f]=f==='cat'?t.value:(+t.value||0);save();return}
 if(d.hzSh){const [i,f]=d.hzSh.split(':');M.shields[+i][f]=t.value;save();return}
 if(d.hzPpl){const [i,f]=d.hzPpl.split(':');M.people[+i][f]=t.value;save();return}
 if(d.hzMret){M.retro[d.hzMret]=t.value;save();return}
 if(d.hzDone){hzDayObj(d.hzDone).oneThing=t.value;save();return}
 if(d.hzT3t){const [dk,ti]=d.hzT3t.split(':');hzDayObj(dk).top3[+ti].text=t.value;save();return}
 if(d.hzDnote){hzDayObj(d.hzDnote).note=t.value;save();return}
 if(d.hzDwin){hzDayObj(d.hzDwin).win=t.value;save();return}
 if(d.hzBlk){const idx=d.hzBlk.indexOf(':');hzDayObj(d.hzBlk.slice(0,idx)).blocks[d.hzBlk.slice(idx+1)]=t.value;save();return}
 if(d.hzVit){const [dk,f]=d.hzVit.split(':');hzDayObj(dk).vitals[f]=f.startsWith('e')?Math.max(0,Math.min(10,+t.value||0)):t.value;save();return}
 if(d.hzDf){const [dk,f]=d.hzDf.split(':');hzDayObj(dk)[f]=t.value;save();return}
 if(d.hzCorn){const [dk,f]=d.hzCorn.split(':');hzDayObj(dk).cornell[f]=t.value;save();return}
 if(d.hzBkr){const [dk,bi,f]=d.hzBkr.split(':');hzDayObj(dk).blockers[+bi][f]=t.value;save();return}
});

document.addEventListener('change',e=>{
 const t=e.target,d=t.dataset;
 if(!t.closest?.('.hz-shell'))return;
 const H=ensureHorizon(),Y=H.year,M=hzMonthObj(hzMonth);
 if(d.hzPcolor!==undefined){H.pillars[+d.hzPcolor].color=t.value;save();draw();return}
 if(d.hzQdone!==undefined){Y.quarters[+d.hzQdone].done=t.checked;save();draw();return}
 if(d.hzQpil!==undefined){Y.quarters[+d.hzQpil].pillar=+t.value||0;save();draw();return}
 if(d.hzStdq){const [i,qi]=d.hzStdq.split(':').map(Number);Y.standards[i].q[qi]=t.checked;save();return}
 if(d.hzB3d!==undefined){M.big3[+d.hzB3d].done=t.checked;save();draw();return}
 if(d.hzB3due!==undefined){M.big3[+d.hzB3due].due=t.value;save();return}
 if(d.hzB3p!==undefined){M.big3[+d.hzB3p].pillar=+t.value||0;save();draw();return}
 if(d.hzHpil!==undefined){const hn=S.habits[+d.hzHpil];if(hn){ensureHorizon().habitPillars[hn]=+t.value||0;save();draw()}return}
 if(d.hzEmove){
  const [fromQ,idx]=d.hzEmove.split(':'),toQ=t.value;
  if(fromQ!==toQ){const [item]=M.eisenhower[fromQ].splice(+idx,1);if(item)M.eisenhower[toQ].push(item);save();draw()}
  return;
 }
 if(d.hzDmood){hzDayObj(d.hzDmood).mood=t.value;(S.days[d.hzDmood]||(S.days[d.hzDmood]={h:[],w:0,m:''})).m=t.value;save();return}
 if(d.hzDpil){hzDayObj(d.hzDpil).onePillar=+t.value||0;save();draw();return}
 if(d.hzT3d){const [dk,ti]=d.hzT3d.split(':');hzDayObj(dk).top3[+ti].done=t.checked;save();draw();return}
 if(d.hzT3p){const [dk,ti]=d.hzT3p.split(':');hzDayObj(dk).top3[+ti].pillar=+t.value||0;save();draw();return}
 if(d.hzPrj&&d.hzPrj.endsWith(':pillar')){M.projects[+d.hzPrj.split(':')[0]].pillar=+t.value||0;save();draw();return}
 if(d.hzDl&&d.hzDl.endsWith(':pillar')){M.deadlines[+d.hzDl.split(':')[0]].pillar=+t.value||0;save();draw();return}
 if(d.hzBud){save();draw();return}
});

/* ── Eisenhower 2x2 Drag & Drop ────────────────────────────────── */
document.addEventListener('dragstart',e=>{
 const it=e.target.closest?.('[data-hz-eitem]');
 if(!it)return;
 hzDragEis=it.dataset.hzEitem;
 e.dataTransfer?.setData('text/plain',hzDragEis);
});
document.addEventListener('dragover',e=>{
 const q=e.target.closest?.('[data-hz-q]');
 if(q&&hzDragEis){e.preventDefault();q.classList.add('drop')}
});
document.addEventListener('dragleave',e=>{
 const q=e.target.closest?.('[data-hz-q]');
 if(q)q.classList.remove('drop');
});
document.addEventListener('drop',e=>{
 const q=e.target.closest?.('[data-hz-q]');
 if(!q||!hzDragEis)return;
 e.preventDefault();
 q.classList.remove('drop');
 const [fromQ,idx]=hzDragEis.split(':'),toQ=q.dataset.hzQ;
 hzDragEis=null;
 if(fromQ===toQ)return;
 const M=hzMonthObj(hzMonth);
 const [item]=M.eisenhower[fromQ].splice(+idx,1);
 if(item){M.eisenhower[toQ].push(item);save();draw()}
});
