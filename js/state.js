/* ── Bloom State: store S, localStorage, constants, cloud sync ─── */

const KEY='bloom-v1';
const PRE_IMPORT_KEY=KEY+'-pre-import';
let S={habits:['Gym / workout','Sleep 8 hours','Meditate','Read 20 pages','Deep work','Skincare','No-spend day','Call family'],days:{},tasks:[],areas:{Body:5,Mind:5,Work:5,Money:5,Love:5,Family:5,Fun:5,Growth:5},word:''};
let saved=true;
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
let storageWarned=false;
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){saved=false;if(!storageWarned&&typeof toast==='function'){storageWarned=true;toast('Storage is full or blocked — export a JSON backup to save your work.',{ms:6500})}}};

const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return d};
const get=k=>S.days[k]||{h:[],w:0,m:''};
let off=0;
const shownDay=()=>{const d=new Date();if(tab=='Today')d.setDate(d.getDate()+off);return d},cur=()=>iso(shownDay());
const day=()=>S.days[cur()]||(S.days[cur()]={h:[],w:0,m:''});

function streak(h){
 let n=0,i=get(iso(new Date())).h.includes(h)?0:1,guard=0;
 while(guard<365){
  const dk=iso(ago(i)),d=get(dk);
  if(d.h.includes(h)){n++;i++;guard++}
  else if(d.gentle){i++;guard++}
  else break;
 }
 return n;
}
function keptCount(k){
 return get(k).h.filter(h=>S.habits.includes(h)).length;
}
function targetCount(k){
 if(!S.habits.length)return 0;
 return get(k).gentle?Math.min(3,S.habits.length):S.habits.length;
}
function score(k){
 if(!S.habits.length)return 0;
 return Math.min(100,Math.round(100*keptCount(k)/Math.max(1,targetCount(k))));
}
const FLOWERS=['#c9a96e','#8ca389','#b87a68','#8c9dad','#a68c9b'];
const CATS=['Health','Life','Money','Travel','Creative'];
const B_CATS=['Living','Dining','Transport','Health','Shopping','Leisure','Savings','Other'];
const fmtMoney=(v,cur)=>{const s=cur||S.currency||'₱',n=Number(v)||0;return (n<0?'−':'')+s+Math.abs(n).toLocaleString('en',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})};
const AREA=['#c9a96e','#8ca389','#b87a68','#8c9dad','#a68c9b','#b89b6e','#7d968d','#9e8772'];
const AFFS=['Good things are on their way to me.','I show up, even in small ways.','I am building a quiet, enduring life.','Rest is part of the plan.','I keep the promises I make to myself.'];
const pc=g=>g.target?Math.min(100,Math.round(100*(+g.val||0)/Math.max(1,+g.target))):g.steps?.length?Math.round(100*g.steps.filter(x=>x.d).length/g.steps.length):g.p;
const RANKS=[[0,'Seed'],[120,'Sprout'],[300,'Meadow'],[600,'Grove'],[1050,'Orchard'],[1650,'Woodland'],[2400,'Canopy'],[3400,'Evergreen']];

const SPINES=[
 ['#c9a96e','Champagne'],
 ['#8ca389','Sage'],
 ['#b87a68','Terracotta'],
 ['#8c9dad','Slate'],
 ['#a68c9b','Dusty Plum']
];
function logReading(pages,mins,dateKey){
 const k=dateKey||iso(new Date());
 S.readingLog=S.readingLog||{};
 const e=S.readingLog[k]||(S.readingLog[k]={pages:0,mins:0});
 e.pages=Math.max(0,(+e.pages||0)+Math.max(0,Math.round(+pages||0)));
 e.mins=Math.max(0,(+e.mins||0)+Math.max(0,Math.round(+mins||0)));
}
function readingStreak(){
 const rl=S.readingLog||{};
 const hit=k=>{const e=rl[k];return !!(e&&((+e.pages||0)>0||(+e.mins||0)>0))};
 let n=0,i=hit(iso(new Date()))?0:1;
 while(i<365&&hit(iso(ago(i)))){n++;i++}
 return n;
}
function bookId(b){
 if(!b)return '';
 if(!b.id)b.id='b_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6);
 return b.id;
}
function parseTags(str){
 return [...new Set(String(str||'').split(',').map(s=>s.trim()).filter(Boolean))];
}

/* ── Safe Import Validation & Rollback Snapshot (F2) ───────────── */
const VALID_KEYS=['habits','days','tasks','events','goals','library','budget','jars','happyJar','letters','care','areas','word','aff','vision','reset','goal','money','books','board','bookGoal','currency','budgetLimit','reviews','light','theme','font','textSize','accent','customAccent','bgStyle','bgFit','bgOpacity','bgBlur','hasBg','hasAvatar','calm','readerPrefs','libraryPin','treeModel','readingLog','horizon'];
function validateImportData(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {ok:false,error:'Expected a JSON object exported from Bloom.'};
 const hasKnown=VALID_KEYS.some(k=>k in raw);
 if(!hasKnown)return {ok:false,error:'This JSON file does not contain any recognizable Bloom data.'};
 if(raw.habits!==undefined&&(!Array.isArray(raw.habits)||!raw.habits.every(x=>typeof x==='string')))return {ok:false,error:'Field "habits" must be an array of habit names.'};
 if(raw.days!==undefined&&(typeof raw.days!=='object'||raw.days===null||Array.isArray(raw.days)))return {ok:false,error:'Field "days" must be an object.'};
 for(const lk of ['tasks','events','goals','library','budget']){
  if(raw[lk]!==undefined&&!Array.isArray(raw[lk]))return {ok:false,error:`Field "${lk}" must be an array.`};
 }
 if(raw.areas!==undefined&&(typeof raw.areas!=='object'||raw.areas===null||Array.isArray(raw.areas)))return {ok:false,error:'Field "areas" must be an object.'};
 const clean={};
 for(const k of VALID_KEYS)if(k in raw)clean[k]=raw[k];
 return {ok:true,data:clean};
}
function snapshotBeforeImport(){
 try{localStorage.setItem(PRE_IMPORT_KEY,JSON.stringify(S))}catch(e){}
}
function restorePreImport(){
 try{
  const prev=localStorage.getItem(PRE_IMPORT_KEY);
  if(!prev)return false;
  S=JSON.parse(prev);
  save();draw();
  return true;
 }catch(e){return false}
}
function renameHabit(idx,nextName){
 const oldName=S.habits[idx],trimmed=String(nextName||'').trim();
 if(!oldName||!trimmed||trimmed===oldName)return false;
 if(S.habits.includes(trimmed)){toast('That habit already exists');return false}
 S.habits[idx]=trimmed;
 for(const dk in S.days){
  const h=S.days[dk]?.h;
  if(Array.isArray(h)){
   const pos=h.indexOf(oldName);
   if(pos>=0)h[pos]=trimmed;
  }
 }
 save();
 return true;
}

let status='Saved locally',col=null,seen={},flushT,dirtyView=false,sending=Promise.resolve();
const BASE=KEY+'-base',LISTS=['habits','tasks','events','goals','library','budget'],FIELDS=[...LISTS,'areas','word','aff','vision','reset','goal','money','books','board','bookGoal','currency','budgetLimit','reviews','readingLog','horizon'];
try{seen=JSON.parse(localStorage.getItem(BASE)||'{}')}catch(e){}
const DEFAULTS=Object.fromEntries(FIELDS.map(k=>[k,JSON.stringify(S[k])]));
function setStatus(t){status=t;const el=document.getElementById('sync');if(el)el.textContent=t}
const parts=()=>{const o={};for(const k of FIELDS)if(S[k]!==undefined)o[k]=JSON.stringify(S[k]);for(const d in S.days)o['d_'+d]=JSON.stringify(S.days[d]);return o};
const remember=()=>{try{localStorage.setItem(BASE,JSON.stringify(seen))}catch(e){}};
function queue(){if(!col)return;setStatus('Saving…');clearTimeout(flushT);flushT=setTimeout(flush,500)}
function flush(){if(!col)return;clearTimeout(flushT);const now=parts();
 sending=sending.then(async()=>{for(const k in now)if(seen[k]!==now[k]&&!(seen[k]===undefined&&DEFAULTS[k]===now[k])){const was=seen[k];seen[k]=now[k];sent.set(k+now[k],Date.now());try{await col.doc(k).set({j:now[k]})}catch(e){seen[k]=was;throw e}}remember();setStatus('Synced')}).catch(()=>setStatus('Not synced, will retry'))}
const sent=new Map();
function apply(k,j){const v=JSON.parse(j);if(k.startsWith('d_'))S.days[k.slice(2)]=v;else if(FIELDS.includes(k))S[k]=v}
function receive(docs){const first=!Object.keys(seen).length,local=parts();let changed=false;
 for(const doc of docs){const k=doc.id,j=doc.data().j;if(typeof j!='string'||seen[k]===j||Date.now()-(sent.get(k+j)||0)<15000)continue;
  const mine=local[k],edited=!first&&mine!==undefined&&mine!==seen[k];
  if(edited)continue;
  if(first&&k.startsWith('d_')&&mine){const x=JSON.parse(j),y=JSON.parse(mine);S.days[k.slice(2)]={...x,...y,h:[...new Set([...x.h,...y.h])],w:Math.max(x.w,y.w)}}else if(first&&LISTS.includes(k)&&mine&&mine!==DEFAULTS[k]){const all=[...JSON.parse(j),...JSON.parse(mine)].map(x=>JSON.stringify(x));S[k]=[...new Set(all)].map(x=>JSON.parse(x))}else apply(k,j);
  seen[k]=j;changed=true}
 if(changed){keep();remember();redraw()}
 flush()}
function redraw(){const a=document.activeElement;if(drag||a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)&&a.type!='checkbox'&&a.type!='range'){dirtyView=true;return}dirtyView=false;draw()}
document.addEventListener('focusout',()=>setTimeout(()=>{if(dirtyView)redraw()},50));
addEventListener('online',()=>flush());
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
async function connect(){
 if(!window.claude?.use)return;
 try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
  const c=db.collection('data/users/'+await user.id());setStatus('Connecting…');
  c.onSnapshot(snap=>{if(snap.metadata?.fromCache)return;col=c;receive(snap.docs)},()=>{col=null;setStatus('Saved locally')})}
 catch(e){setStatus('Saved locally')}}
