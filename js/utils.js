/* ── Bloom Utils: escaping, dates, motion, feedback & focus helpers ─ */

const save=()=>{keep();queue()};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');

const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');

function habitStage(st){
 if(st>=7)return `<svg class="stage-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 20v-7m0 0c-3-1-5-3-5-6 3 0 5 2 5 6zm0 0c3-1 5-3 5-6-3 0-5 2-5 6zm0-6c0-3 0-5 0-5m-3 1c1-2 3-3 3-3s2 1 3 3"/></svg>`;
 if(st>=3)return `<svg class="stage-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 20v-8m0 2c-3 0-5-2-5-5 3 0 5 2 5 5zm0-2c3 0 5-2 5-5-3 0-5 2-5 5z"/></svg>`;
 if(st>=1)return `<svg class="stage-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 20v-7m0 2c0-3 2-5 5-5 0 3-2 5-5 5z"/></svg>`;
 return `<svg class="stage-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 18c-3 0-4-2-4-4 0-3 4-6 4-6s4 3 4 6c0 2-1 4-4 4z"/></svg>`;
}

const mon=()=>ago((new Date().getDay()+6)%7);
const thisWeek=()=>[...Array(7).keys()].map(i=>{const d=mon();d.setDate(d.getDate()+i);return iso(d)});
const card=(t,b)=>`<section><h2>${t}</h2>${b}</section>`;
const vision=()=>card('My vision',`<div class="row"><input type="text" data-s="vision" aria-label="Vision" placeholder="I deserve to enjoy the life I am building." value="${esc(S.vision||'')}"></div>`);

const last=n=>[...Array(n).keys()].reverse().map(i=>iso(ago(i)));
const plus=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x},nice=(d,o)=>d.toLocaleDateString('en',o);

let toastT=0,undoStack=[];
function announce(t){
 const live=document.getElementById('live');
 if(!live)return;
 live.textContent='';
 setTimeout(()=>{live.textContent=t},20);
}
function toast(t,opts){
 document.querySelector('.toast')?.remove();
 clearTimeout(toastT);
 if(!opts?._requeue&&opts&&opts.label==='Undo'&&typeof opts.onAction==='function'){
  undoStack.push({t,fn:opts.onAction,onExpire:opts.onExpire});
  if(undoStack.length>5){const dropped=undoStack.shift();dropped?.onExpire?.()}
 }
 const d=document.createElement('div');
 d.className='toast';
 const span=document.createElement('span');
 span.textContent=t;
 d.append(span);
 if(opts&&opts.label&&typeof opts.onAction==='function'){
  const btn=document.createElement('button');
  btn.type='button';
  btn.className='toast-btn';
  btn.textContent=opts.label==='Undo'&&undoStack.length>1?`Undo (${undoStack.length})`:opts.label;
  btn.addEventListener('click',()=>{
   clearTimeout(toastT);d.remove();
   if(opts.label==='Undo'&&undoStack.length){
    const last=undoStack.pop();last.fn();
    if(undoStack.length)toast(`Restored — ${undoStack.length} more to undo`,{label:'Undo',onAction:undoStack[undoStack.length-1].fn,_requeue:true});
   }else opts.onAction();
  });
  d.append(btn);
 }
 document.body.append(d);
 announce(t);
 const ms=opts?.ms||(opts?.label?6000:2400);
 const arm=()=>{clearTimeout(toastT);toastT=setTimeout(()=>{d.remove();undoStack.forEach(x=>x.onExpire?.());undoStack=[]},ms)};
 d.addEventListener('mouseenter',()=>clearTimeout(toastT));
 d.addEventListener('mouseleave',arm);
 d.addEventListener('focusin',()=>clearTimeout(toastT));
 d.addEventListener('focusout',arm);
 arm();
}

function burst(x,y){
 if(calm())return;
 const cols=['#e2c997','#c9a96e','#f3ede2','#a88c58'];
 for(let i=0;i<12;i++){
  const d=document.createElement('i');
  d.className='spark';
  d.style.cssText=`left:${x}px;top:${y}px;background:${cols[i%cols.length]}`;
  document.body.append(d);
  const a=i/12*6.28;
  d.animate([{transform:'none',opacity:1},{transform:`translate(${Math.cos(a)*46}px,${Math.sin(a)*46}px) scale(0)`,opacity:0}],{duration:650,easing:'cubic-bezier(.22,1,.36,1)'}).onfinish=()=>d.remove();
 }
}

const calm=()=>!!S.calm||matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ── Accessible confirmation modal with focus trap & inert bg ─── */
let modalReturnFocus=null;
function setBgInert(){
 const modalOpen=!(document.getElementById('modal-root')?.hidden??true);
 const readerOpen=!(document.getElementById('reader-root')?.hidden??true);
 [document.getElementById('app'),document.getElementById('nav')].forEach(el=>{if(el)el.inert=modalOpen||readerOpen});
 const rr=document.getElementById('reader-root');
 if(rr)rr.inert=modalOpen;
}
function closeModal(){
 const root=document.getElementById('modal-root');
 if(!root)return;
 root.hidden=true;
 root.innerHTML='';
 setBgInert(false);
 if(modalReturnFocus&&typeof modalReturnFocus.focus==='function'){
  try{modalReturnFocus.focus({preventScroll:true})}catch(e){}
 }
 modalReturnFocus=null;
}
function openModal({title,bodyHTML,confirmText='Confirm',cancelText='Cancel',onConfirm}){
 const root=document.getElementById('modal-root');
 if(!root)return;
 modalReturnFocus=document.activeElement;
 const cancelBtn=cancelText?`<button type="button" data-modal-cancel>${esc(cancelText)}</button>`:'';
 root.innerHTML=`<div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-card"><h2 id="modal-title">${esc(title)}</h2>${bodyHTML}<div class="modal-actions">${cancelBtn}<button type="button" class="on" data-modal-confirm>${esc(confirmText)}</button></div></div></div>`;
 root.hidden=false;
 setBgInert(true);
 const cardEl=root.querySelector('.modal-card');
 cardEl?.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const f=[...cardEl.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled);
  if(!f.length)return;
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 });
 root.querySelector('[data-modal-cancel]')?.addEventListener('click',closeModal);
 root.querySelector('[data-modal-confirm]')?.addEventListener('click',()=>{closeModal();onConfirm?.()});
 root.querySelector('.modal-backdrop')?.addEventListener('click',e=>{if(e.target.classList.contains('modal-backdrop'))closeModal()});
 (root.querySelector('[data-modal-cancel]')||root.querySelector('[data-modal-confirm]'))?.focus();
}

/* ── Focus & form-draft preservation across draw() ─────────────── */
function focusKeyOf(el){
 if(!el||el===document.body||el===document.documentElement)return null;
 if(el.id)return {sel:'#'+CSS.escape(el.id),pos:el.selectionStart};
 const ds=el.dataset||{};
 for(const k of ['a','go','cat','step','area','bpage','bnote','reset','rev','rprio','board','limb','s','num','gp','today','sleep','goal','bgoal','blimit','curr','energy','gentle','aff','drag','heat','btype']){
  if(ds[k]!==undefined){
   let sel=`${el.tagName.toLowerCase()}[data-${k}="${String(ds[k]).replace(/"/g,'\\"')}"]`;
   if(ds.i!==undefined)sel+=`[data-i="${String(ds.i).replace(/"/g,'\\"')}"]`;
   if(ds.k!==undefined)sel+=`[data-k="${String(ds.k).replace(/"/g,'\\"')}"]`;
   if(ds.v!==undefined)sel+=`[data-v="${String(ds.v).replace(/"/g,'\\"')}"]`;
   return {sel,pos:el.selectionStart};
  }
 }
 return null;
}
function restoreFocusKey(fk){
 if(!fk||!fk.sel)return;
 const el=document.querySelector(fk.sel);
 if(!el||typeof el.focus!=='function')return;
 try{
  el.focus({preventScroll:true});
  if(fk.pos!=null&&typeof el.setSelectionRange==='function'&&/text|search|url|tel|password/.test(el.type||'')){
   el.setSelectionRange(fk.pos,fk.pos);
  }
 }catch(e){}
}
function captureDrafts(){
 const out=[];
 app.querySelectorAll('form[data-f]').forEach(f=>{
  const key=f.dataset.f+':'+(f.dataset.i||'');
  const fields={};
  let hasVal=false;
  f.querySelectorAll('input,textarea,select').forEach((el,idx)=>{
   const k=el.name||String(idx);
   fields[k]=el.value;
   if(el.tagName!=='SELECT'&&el.value)hasVal=true;
  });
  if(hasVal)out.push({key,fields});
 });
 return out;
}
function restoreDrafts(drafts){
 if(!drafts||!drafts.length)return;
 drafts.forEach(({key,fields})=>{
  const [fk,fi]=key.split(':');
  const sel=fi?`form[data-f="${fk}"][data-i="${fi}"]`:`form[data-f="${fk}"]`;
  const f=app.querySelector(sel);
  if(!f)return;
  f.querySelectorAll('input,textarea,select').forEach((el,idx)=>{
   const k=el.name||String(idx);
   if(fields[k]!==undefined&&el.type!=='file')el.value=fields[k];
  });
 });
}
