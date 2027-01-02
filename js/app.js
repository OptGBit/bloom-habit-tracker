/* ── Bloom App Shell: routing, Home Hub, draw(), event bus ────── */

let tab='Home';
let planSub='Calendar',lifeSub='Read';
let cat='All';
let lastDay=iso(new Date());
let deferredInstallPrompt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e});
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
}
const GROUP={Calendar:'Plan',Horizon:'Plan',Year:'Plan',Review:'Plan',Read:'Life',Budget:'Life',Week:'Life',Badges:'Life'};
const ICONS={Home:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 3v6M12 15v6M3 12h6M15 12h6',Today:'M3 11l9-8 9 8v10H3z',Tree:'M12 21v-9M12 14L7 9M12 12l5-5M7 9a2 2 0 100-4 2 2 0 000 4zm10-2a2 2 0 100-4 2 2 0 000 4z',Plan:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',Life:'M2 6c2-1 6-1 10 1 4-2 8-2 10-1v13c-2-1-6-1-10 1-4-2-8-2-10-1V6zm10 1v13',Horizon:'M3 17l6-6 4 4 8-8M17 7h4v4',Calendar:'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',Read:'M4 19.5A2.5 2.5 0 016.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z',Budget:'M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6',Week:'M18 20V10M12 20V4M6 20v-6',Year:'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z',Review:'M9 11l3 3L22 4M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11',Badges:'M12 15a6 6 0 100-12 6 6 0 000 12zm-3.8 5.4L9.5 14h5l1.3 6.4L12 18.2l-3.8 2.2z'};

function subBar(t){
 const g=GROUP[t];if(!g)return '';
 const items=g==='Plan'?[['Calendar','Calendar'],['Horizon','Horizon'],['Year','Year'],['Review','Review']]:[['Read','Read'],['Budget','Budget'],['Week','Stats'],['Badges','Badges']];
 return `<div class="subtabs" role="tablist" aria-label="${g} sections">${items.map(([k,l])=>`<button type="button" role="tab" aria-selected="${t==k}" tabindex="${t==k?'0':'-1'}" class="${t==k?'on':''}" data-a="subtab" data-i="${k}">${l}</button>`).join('')}</div>`;
}

function home(){
 const y=new Date().getFullYear(),d=get(iso(new Date())),open=S.tasks.filter(t=>!t.d).length,done=S.habits.filter(h=>d.h.includes(h)).length;
 const items=[['Review','weekly','Review'],['Today',open+' to do','Today'],['Read',(S.library||[]).filter(b=>b.st=='Reading').length+' reading','Read'],['Goals',(S.goals||[]).length+' set','Year'],['Calendar',(S.events||[]).filter(e=>e.d>=iso(new Date())).length+' ahead','Calendar'],['Tree','growth','Tree']];
 const pt=(a,r)=>`${(160+r*Math.cos(a)).toFixed(1)} ${(160+r*Math.sin(a)).toFixed(1)}`;
 const wheel=items.map(([n,sub,go],i)=>{
  const a=i*Math.PI/3-Math.PI/2-Math.PI/6+.018,b=a+Math.PI/3-.036,m=(a+b)/2,[x,yy]=pt(m,108).split(' ');
  return `<g class="seg" data-go="${go}" tabindex="0" role="button" aria-label="Open ${n}" style="animation-delay:${i*.04}s"><path d="M${pt(a,66)}L${pt(a,148)}A148 148 0 0 1 ${pt(b,148)}L${pt(b,66)}A66 66 0 0 0 ${pt(a,66)}Z" fill="${i%2?'var(--acc)':'var(--acc-hi)'}" fill-opacity="${i%2?'.92':'.86'}" stroke="var(--bg)" stroke-opacity=".35" stroke-width=".9"/><text x="${x}" y="${yy}" class="sn" style="fill:var(--acc-ink)">${n}</text><text x="${x}" y="${+yy+15}" class="ss" style="fill:var(--acc-ink);opacity:.8">${sub}</text></g>`;
 }).join('');
 const ticks=[...Array(24).keys()].map(k=>{const a=k*Math.PI/12,r1=k%4===0?152:154;return `<line x1="${pt(a,r1).split(' ')[0]}" y1="${pt(a,r1).split(' ')[1]}" x2="${pt(a,157).split(' ')[0]}" y2="${pt(a,157).split(' ')[1]}" stroke="var(--acc)" stroke-opacity="${k%4===0?.55:.22}" stroke-width="${k%4===0?1.1:.6}"/>`}).join('');
 const wk=thisWeek().filter(k=>k<=iso(new Date())),shownDays=wk.filter(k=>keptCount(k)>0).length,ticksDone=wk.reduce((a,k)=>a+keptCount(k),0),top=[...S.habits].sort((a,b)=>streak(b)-streak(a))[0];
 const letter=shownDays?`Dear self — this week you showed up on ${shownDays} of ${wk.length} days and kept ${ticksDone} ritual${ticksDone==1?'':'s'}. ${top&&streak(top)>1?`${esc(top)} is on a ${streak(top)} day run. `:''}Keep it unhurried, and keep going.`:'Dear self — this week is still a quiet blank page. Tend to one small ritual today and I will have something to tell you.';
 const now=new Date(),todayLabel=now.toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'});
 const readingNow=(S.library||[]).filter(b=>b.st=='Reading').length;
 const xp=xpStats();
 const pillars=[
  ['Health','#8ca389','#e7ebe5'],
  ['Love','#b87a68','#efe6e2'],
  ['Money','#c9a96e','#f1eadc'],
  ['Travel','#8c9dad','#e6eaee'],
  ['Joy','#a68c9b','#ede8eb']
 ];
 return `<div class="home-shell">
  <div class="home-hero">
   <div class="home-hero-left">
    <div class="eyebrow center">Personal Journal</div>
    <h1 style="text-align:center">Your <i>${y}</i></h1>
    <div style="text-align:center;margin-top:8px"><button type="button" class="rank-inline" data-a="go-badges">✦ ${esc(xp.rank[1])}</button></div>
    <div class="hub"><svg viewBox="0 0 320 320" role="group" aria-label="Chapters of your year"><circle cx="160" cy="160" r="158" fill="none" stroke="var(--acc)" stroke-opacity=".22" stroke-width=".7"/>${ticks}${wheel}<circle cx="160" cy="160" r="59" fill="var(--hub-core)" stroke="var(--acc)" stroke-opacity=".7" stroke-width="1"/><circle cx="160" cy="160" r="53" fill="none" stroke="var(--acc)" stroke-opacity=".28" stroke-width=".6" stroke-dasharray="1.5 3"/><text x="160" y="162" class="hubt">Bloom</text><text x="160" y="180" class="ss" style="fill:var(--hub-sub)">${y}</text></svg></div>
    <p class="home-caption">Select a chapter of your year</p>
   </div>
   <div class="home-hero-right">
    ${card('From your future self',`<p class="letter">${letter}</p>`)}
    <section class="glance-card">
     <h2>Today at a glance</h2>
     <p class="glance-date">${todayLabel}</p>
     <div class="glance-stats">
      <div class="glance-stat"><b>${done}/${targetCount(iso(new Date()))}</b><small>Habits</small></div>
      <div class="glance-stat"><b>${open}</b><small>Tasks left</small></div>
      <div class="glance-stat"><b>${readingNow}</b><small>Reading</small></div>
     </div>
     <button type="button" class="on glance-cta" data-a="tab" data-i="Today">Begin today →</button>
     <div class="rooms-row" role="group" aria-label="Little rooms of your life">
      <button type="button" data-a="subtab" data-i="Budget">Budget</button>
      <button type="button" data-a="subtab" data-i="Week">Stats</button>
      <button type="button" data-a="subtab" data-i="Year">Letters</button>
      <button type="button" data-a="subtab" data-i="Badges">Badges</button>
     </div>
    </section>
   </div>
  </div>
  ${card('What I’m calling in',`<div class="board">${pillars.map(([n,dot,paper],i)=>`<label style="--dot:${dot};--paper:${paper}"><b><i class="pillar-dot" aria-hidden="true"></i>${n}</b><textarea data-board="${i}" aria-label="${n}" placeholder="Write your intention">${esc((S.board||[])[i]||'')}</textarea></label>`).join('')}</div>`)}
 </div>`;
}

function syncRTimerPill(){
 let pill=document.getElementById('rtimer-pill');
 if(!rTimer){if(pill)pill.remove();return}
 if(!pill&&typeof document.createElement==='function'&&document.body?.appendChild){
  pill=document.createElement('button');
  pill.id='rtimer-pill';
  pill.type='button';
  pill.className='rtimer-pill';
  pill.dataset.a='rtimer-stop';
  pill.dataset.rtimerDisplay='';
  pill.dataset.rtimerMode='pill';
  document.body.appendChild(pill);
 }
 if(pill){
  pill.textContent=`${rTimer.title} · ${rTimerText()}`;
  pill.setAttribute('aria-label',`Stop reading timer for ${rTimer.title}`);
 }
}

function stopRTimerFor(bk){
 if(!rTimer)return;
 const mins=Math.max(1,Math.round((Date.now()-rTimer.start)/60000));
 const title=bk?bk.t:rTimer.title;
 rTimer=null;saveRTimer();draw();
 if(typeof syncReaderTimerBtn==='function')syncReaderTimerBtn();
 openModal({
  title:'Log reading session',
  bodyHTML:`<p>You read <b>${esc(title)}</b> for <b>${mins} min</b>. How many pages did you finish?</p><label class="row" style="margin-top:10px"><span>Pages read</span><input type="number" id="rt-pages" min="0" max="999" value="0" style="width:96px"></label>`,
  confirmText:'Log session',
  cancelText:'Skip',
  onConfirm:()=>{
   const pg=Math.max(0,Math.round(+document.getElementById('rt-pages')?.value||0));
   logReading(pg,mins);
   if(bk&&pg>0){
    bk.p=Math.max(0,Math.min(bk.tot||9999,(+bk.p||0)+pg));
    bk.upd=Date.now();
    if(bk.tot&&bk.p>=bk.tot&&bk.st!=='Finished'){bk.st='Finished';bk.finDate=iso(new Date());toast(`Finished ${bk.t}!`)}
   }
   save();draw();
   toast(`Logged ${pg>0?pg+' pages in ':''}${mins} min`);
  }
 });
 setTimeout(()=>document.getElementById('rt-pages')?.select?.(),40);
}

let customBgUrl='',customAvatarUrl='';
const LIGHT_THEMES=new Set(['alabaster','minimal','pastel','retro','lavender']);

function applyAppearance(){
 const th=S.theme||(S.light?'alabaster':'obsidian');
 const isLight=LIGHT_THEMES.has(th);
 S.light=isLight;
 document.body.classList.toggle('light',isLight);
 document.body.classList.toggle('calm',!!S.calm);
 document.body.dataset.theme=th;
 document.body.dataset.font=S.font||'editorial';
 document.body.dataset.tsize=S.textSize||'md';
 document.body.dataset.bgstyle=S.bgStyle||'gradient';
 document.body.dataset.accent=S.accent||'champagne';
 if(S.customAccent){
  document.body.style.setProperty('--acc',S.customAccent);
  document.body.style.setProperty('--acc-hi',S.customAccent);
  document.body.style.setProperty('--acc-deep',S.customAccent);
  document.body.style.setProperty('--chart-stroke',S.customAccent);
 }else{
  ['--acc','--acc-hi','--acc-deep','--chart-stroke'].forEach(p=>document.body.style.removeProperty(p));
 }
 const bgEl=document.getElementById('custom-bg');
 if(bgEl){
  bgEl.style.backgroundImage=customBgUrl?`url("${customBgUrl}")`:'';
  bgEl.style.setProperty('--cbg-fit',S.bgFit||'cover');
  bgEl.style.setProperty('--cbg-op',customBgUrl?String((S.bgOpacity==null?28:S.bgOpacity)/100):'0');
  bgEl.style.setProperty('--cbg-blur',(S.bgBlur||0)+'px');
 }
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta){
  const bgMap={obsidian:'#0d0c0b',alabaster:'#f5f1e8',minimal:'#f7f7f8',pastel:'#f9f3f8',lavender:'#f5f2fa',twilight:'#12101c',cyberpunk:'#090814',retro:'#efe6cf',highcontrast:'#000000'};
  meta.setAttribute('content',bgMap[th]||'#0d0c0b');
 }
}

async function loadCustomMedia(){
 if(typeof idbGetFile!=='function')return;
 try{
  if(S.hasBg){
   const r=await idbGetFile('__bg_media__');
   if(r?.blob){if(customBgUrl)URL.revokeObjectURL(customBgUrl);customBgUrl=URL.createObjectURL(r.blob)}
  }
  if(S.hasAvatar){
   const r=await idbGetFile('__avatar_media__');
   if(r?.blob){if(customAvatarUrl)URL.revokeObjectURL(customAvatarUrl);customAvatarUrl=URL.createObjectURL(r.blob)}
  }
  applyAppearance();
  if(customAvatarUrl)draw();
 }catch(e){}
}

async function handleMediaUpload(slot,file){
 if(!file)return;
 const okType=/^image\/(png|jpeg|webp|gif)$/i.test(file.type)||/\.(png|jpe?g|webp|gif)$/i.test(file.name);
 if(!okType){toast('Choose a PNG, JPG, WebP, or GIF file.');return}
 const maxMB=slot==='bg'?8:4;
 if(file.size>maxMB*1024*1024){toast(`File too large — max ${maxMB} MB for ${slot==='bg'?'backgrounds':'avatars'}.`,{ms:4500});return}
 const key=slot==='bg'?'__bg_media__':'__avatar_media__';
 try{
  await idbPutFile(key,{blob:file,name:file.name,type:file.type,size:file.size});
  const url=URL.createObjectURL(file);
  if(slot==='bg'){
   if(customBgUrl)URL.revokeObjectURL(customBgUrl);
   customBgUrl=url;S.hasBg=true;if(S.bgOpacity==null)S.bgOpacity=28;
   const prev=document.getElementById('bg-preview');
   if(prev){prev.style.backgroundImage=`url("${url}")`;prev.textContent=''}
  }else{
   if(customAvatarUrl)URL.revokeObjectURL(customAvatarUrl);
   customAvatarUrl=url;S.hasAvatar=true;
   const prev=document.getElementById('av-preview');
   if(prev){prev.style.backgroundImage=`url("${url}")`;prev.textContent=''}
  }
  save();applyAppearance();draw();
  toast(slot==='bg'?'Custom background updated':'Custom avatar updated');
 }catch(e){toast('Could not store image in browser storage.');}
}

function draw(){
 const fresh=tab!=lastTab;
 const prevFocus=fresh?null:focusKeyOf(document.activeElement);
 const drafts=fresh?[]:captureDrafts();
 const fuelScroll=tab==='Tree'?app.querySelector('.fuel-list')?.scrollTop:0;
 lastTab=tab;
 app.dataset.tab=tab;
 app.classList.toggle('enter',fresh);
 applyAppearance();
 const activeNav=GROUP[tab]||tab;
 app.innerHTML=`<div class="row top app-topbar"><div class="brand-row"><span class="brand-mark">Bloom</span><span class="brand-sep"></span><span id="sync">${esc(status)}</span></div><div class="row" style="gap:6px;flex:0 0 auto;margin:0"><button type="button" data-a="open-backup" aria-label="Settings and backup">Settings</button><button type="button" data-a="theme" aria-label="Switch to ${S.light?'dark':'light'} theme">${S.light?'Dark':'Light'}</button></div></div>`
  +(saved?'':'<div class="top-banner" role="alert">Storage is blocked in this browser, so changes won’t be kept after closing this tab. Export a JSON backup from Settings to keep a copy.</div>')
  +subBar(tab)
  +({Today:()=>datebar()+today()+todayX(),Read:readView,Budget:budgetView,Week:stats,Badges:badgesView,Year:()=>year()+yearX(),Review:reviewView,Horizon:horizonView,Tree:tree,Calendar:cal,Home:home})[tab]();
 const themeIcon=S.light
  ?'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z'
  :'M12 3v2m0 14v2m9-9h-2M5 12H3m15.36-6.36l-1.41 1.41M7.05 16.95l-1.41 1.41m12.72 0l-1.41-1.41M7.05 7.05L5.64 5.64M12 8a4 4 0 100 8 4 4 0 000-8z';
 const isSynced=/synced/i.test(status);
 const isSyncErr=/not synced|error|retry/i.test(status);
 const brandBadge=customAvatarUrl?`<img src="${customAvatarUrl}" alt="" class="nav-avatar">`:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/></svg>`;
 nav.innerHTML=
  `<button type="button" class="nav-brand" data-a="tab" data-i="Home" aria-label="Bloom Home">${brandBadge}<span>Bloom</span></button>`
  +`<div class="nav-main">${[['Home','Home','tab',''],['Today','Today','tab',''],['Tree','Tree','tab',''],['Plan','Plan','tab','nav-mob'],['Life','Life','tab','nav-mob'],['Horizon','Horizon','subtab','nav-desk'],['Calendar','Calendar','subtab','nav-desk'],['Year','Year','subtab','nav-desk'],['Review','Review','subtab','nav-desk'],['Read','Read','subtab','nav-desk'],['Budget','Budget','subtab','nav-desk'],['Week','Stats','subtab','nav-desk'],['Badges','Badges','subtab','nav-desk']].map(([k,lbl,act,cls])=>{const on=act==='subtab'?tab===k:(cls==='nav-mob'?activeNav===k:tab===k);return `<button type="button" class="${on?'on':''} ${cls}" ${on?'aria-current="page"':''} data-a="${act}" data-i="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]}"/></svg>${lbl}</button>`}).join('')}</div>`
  +`<div class="nav-utils">`
  +`<button type="button" data-a="theme" aria-label="Switch to ${S.light?'dark':'light'} theme" title="Switch to ${S.light?'dark':'light'} theme"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${themeIcon}"/></svg>${S.light?'Dark':'Light'}</button>`
  +`<button type="button" data-a="open-backup" aria-label="Settings and backup (${esc(status)})" title="Settings & ${esc(status)}"><span class="sync-dot ${isSynced?'ok':isSyncErr?'err':''}" aria-hidden="true"></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.08a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.08a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>Settings</button>`
  +`</div>`;

 // Align sub-tab bar inline with page header on desktop (eyebrow + h1 on left, .subtabs on right)
 const subEl=app.querySelector('.subtabs');
 if(subEl){
  const eye=app.querySelector(':scope > .eyebrow');
  const h1=app.querySelector(':scope > h1');
  if(h1){
   const wrap=document.createElement('div');
   wrap.className='page-head-row';
   const left=document.createElement('div');
   left.className='page-head-left';
   subEl.parentNode.insertBefore(wrap,eye||h1);
   if(eye)left.appendChild(eye);
   left.appendChild(h1);
   wrap.appendChild(left);
   wrap.appendChild(subEl);
  }
 }

 // Group Today tasks by Morning / Afternoon / Evening
 if(tab=='Today'){
  const box=document.getElementById('today-tasks');
  if(box){
   const rows=[...box.querySelectorAll('[data-drag^="task:"]')];
   const form=box.querySelector('form[data-f="task"]');
   if(rows.length&&form){
    for(const w of ['Morning','Afternoon','Evening']){
     const mine=rows.filter(r=>(S.tasks[+r.dataset.drag.split(':')[1]]?.when||'Morning')==w);
     if(!mine.length)continue;
     const h=document.createElement('p');h.className='when';h.textContent=w;
     box.insertBefore(h,form);mine.forEach(r=>box.insertBefore(r,form));
    }
   }
  }
 }
 // Preserve Tree Growth Fuel scroll & mount/dispose 3D Tree
 if(tab==='Tree'){
  if(fuelScroll){const fl=app.querySelector('.fuel-list');if(fl)fl.scrollTop=fuelScroll}
  if(typeof mountTree3D==='function'&&currentTreeModel()!=='svg')mountTree3D(growthStats().ratio);
  else if(typeof disposeTree3D==='function')disposeTree3D();
 }else if(typeof disposeTree3D==='function'){
  disposeTree3D();
 }
 // Animate water carafe
 const w=document.getElementById('water');if(w){w.getBoundingClientRect();shown=level();w.style.height=shown+'%'}
 // Scroll current day into view on Year heatmap
 const td=app.querySelector('.days .td');if(td&&td.parentElement)td.parentElement.scrollLeft=td.offsetLeft-td.parentElement.offsetLeft-td.parentElement.clientWidth+24;
 // Sync persistent floating reading timer pill
 syncRTimerPill();
 // Restore unsaved drafts and keyboard focus (F1)
 restoreDrafts(drafts);
 restoreFocusKey(prevFocus);
 // Count-up animation on Stats tiles
 if(fresh&&!calm()&&window.requestAnimationFrame){
  app.querySelectorAll('[data-n]').forEach(el=>{const to=+el.dataset.n,t0=performance.now(),step=t=>{const q=Math.min(1,(t-t0)/850);el.textContent=Math.round(to*(1-(1-q)**3));if(q<1)requestAnimationFrame(step)};requestAnimationFrame(step)});
 }
}

/* ── Global Click Delegation ───────────────────────────────────── */
document.addEventListener('click',e=>{
 document.querySelectorAll('details.book-more[open],details.reader-aa[open]').forEach(d=>{if(!d.contains(e.target))d.open=false});
 const sq=e.target.closest?.('[data-heat]');
 if(sq){toast(`${sq.dataset.heat}: ${score(sq.dataset.heat)}% of habits`);return}
 const wke=e.target.closest?.('[data-wk-energy]');
 if(wke){toast(wke.dataset.wkEnergy);return}
 const limb=e.target.closest?.('[data-limb]');
 if(limb){const idx=+limb.dataset.limb,name=S.habits[idx];selHabit=selHabit===name?'':name;syncSelLimb();patchTree();if(selHabit)toast(`${selHabit}: ${streak(selHabit)}d streak`);return}
 const w=e.target.closest?.('svg[viewBox="0 0 300 250"]');
 if(w){const r=w.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*300-150,y=(e.clientY-r.top)/r.height*250-125,names=Object.keys(S.areas),n=names[(Math.round((Math.atan2(y,x)+Math.PI/2)/6.2832*names.length)+names.length)%names.length];S.areas[n]=Math.max(1,Math.min(10,Math.round((Math.hypot(x,y)-26)/6.6)));save();draw();toast(`${n}: ${S.areas[n]} of 10`);return}

 const b=e.target.closest('[data-a]');if(!b)return;
 const a=b.dataset.a,i=b.dataset.i,v=b.dataset.v;
 if(a=='tab'){tab=i==='Plan'?planSub:i==='Life'?lifeSub:i;scrollTo(0,0)}
 else if(a=='subtab'){tab=i;if(GROUP[i]==='Plan')planSub=i;if(GROUP[i]==='Life')lifeSub=i;scrollTo(0,0)}
 else if(a=='theme'){S.theme=S.light?'obsidian':'alabaster';S.light=!S.light;applyAppearance()}
 else if(a=='set-theme'){
  S.theme=i==='light'?'alabaster':'obsidian';
  applyAppearance();
  b.closest('.seg-toggle')?.querySelectorAll('button').forEach(btn=>{const on=btn.dataset.i===i;btn.classList.toggle('on',on);btn.setAttribute('aria-pressed',String(on))});
  save();return;
 }
 else if(a=='day'){off=+i?off+ +i:0}
 else if(a=='open'){off=Math.round((new Date(i+'T00:00')-new Date().setHours(0,0,0,0))/864e5);tab='Today';scrollTo(0,0)}
 else if(a=='wk'){wo+=+i}
 else if(a=='mon'){mo+=+i}
 else if(a=='jump'){
  const jd=new Date(i+'T00:00');
  wo=Math.floor(Math.round((jd-plus(mon(),0).setHours(0,0,0,0))/864e5)/7);
  save();draw();
  app.querySelector('.day')?.closest('section')?.scrollIntoView?.({behavior:'smooth',block:'start'});
  toast('Viewing week of '+nice(plus(mon(),wo*7),{month:'short',day:'numeric'}));
  return;
 }
 else if(a=='range'){range=+i;lastTab=''}
 else if(a=='hweeks'){heatWeeks=+i;draw();return}
 else if(a=='back'){const k=b.dataset.k,h=S.habits[i],d=S.days[k]||(S.days[k]={h:[],w:0,m:''});d.h=d.h.includes(h)?d.h.filter(x=>x!=h):[...d.h,h]}
 else if(a=='tdur'){timerDur=+i*60;end=0;left=timerDur;saveTimer()}
 else if(a=='timer'){if(end){left=secs();end=0}else end=Date.now()+left*1000;saveTimer()}
 else if(a=='reset'){end=0;left=timerDur;saveTimer()}
 else if(a=='habit'){const d=day(),h=S.habits[i],adding=!d.h.includes(h);d.h=adding?[...d.h,h]:d.h.filter(x=>x!=h);if(adding)burst(e.clientX,e.clientY);announce(`${h} ${adding?'marked done':'unchecked'} — ${keptCount(cur())} of ${targetCount(cur())}`)}
 else if(a=='water'){const d=day();d.w=Math.max(0,Math.min(30,d.w+ +i));if(+i>0)burst(e.clientX,e.clientY);announce(`Water: ${d.w} of ${goal()} glasses`)}
 else if(a=='toggle-wgoal'){showWaterGoal=!showWaterGoal;draw();return}
 else if(a=='mood'){day().m=i;announce(`Mood saved`)}
 else if(a=='task'){const t=S.tasks[i];if(t){t.d=!t.d;t.on=t.d?cur():''}}
 else if(a=='start-t-edit'){editTask=+i;draw();document.querySelector('.task-edit-input')?.focus();return}
 else if(a=='start-h-edit'){editHabit=+i;draw();document.querySelector('.task-edit-input')?.focus();return}
 else if(a=='cancel-edit'){editTask=-1;editHabit=-1;draw();return}
 else if(a=='del'){
  const idx=+i,item=S.tasks[idx];if(!item)return;
  editTask=-1;S.tasks.splice(idx,1);save();draw();
  toast('Task removed',{label:'Undo',onAction:()=>{S.tasks.splice(idx,0,item);save();draw()}});
  return;
 }
 else if(a=='xev'){
  const idx=+i,item=(S.events||[])[idx];if(!item)return;
  S.events.splice(idx,1);save();draw();
  toast('Event removed',{label:'Undo',onAction:()=>{S.events.splice(idx,0,item);save();draw()}});
  return;
 }
 else if(a=='btxdel'){
  const idx=+i,item=(S.budget||[])[idx];if(!item)return;
  S.budget.splice(idx,1);save();draw();
  toast('Entry removed',{label:'Undo',onAction:()=>{S.budget.splice(idx,0,item);save();draw()}});
  return;
 }
 else if(a=='xgoal'){
  const idx=+i,item=(S.goals||[])[idx];if(!item)return;
  openModal({
   title:'Delete goal?',
   bodyHTML:`<p>This removes <b>${esc(item.t)}</b> and all its progress/milestones.</p>`,
   confirmText:'Delete goal',
   onConfirm:()=>{S.goals.splice(idx,1);save();draw();toast('Goal deleted',{label:'Undo',onAction:()=>{S.goals.splice(idx,0,item);save();draw()}})}
  });
  return;
 }
 else if(a=='bdel'){
  const idx=+i,item=(S.library||[])[idx];if(!item)return;
  const bid=bookId(item);
  const doDel=()=>{
   if(rTimer&&(rTimer.id===bid||(!rTimer.id&&rTimer.title===item.t))){rTimer=null;saveRTimer()}
   if(editBookId===bid)editBookId='';
   S.library.splice(idx,1);save();draw();
   toast('Book removed',{
    label:'Undo',
    onAction:()=>{S.library.splice(idx,0,item);save();draw()},
    onExpire:()=>{if(item.hasFile&&typeof idbDelFile==='function')idbDelFile(bid)}
   });
  };
  if((item.note&&item.note.trim())||(item.quotes&&item.quotes.length)||(item.journal&&item.journal.length)||(item.words&&item.words.length)){
   openModal({title:'Remove book?',bodyHTML:`<p><b>${esc(item.t)}</b> includes saved notes, quotes, or vocabulary.</p>`,confirmText:'Remove',onConfirm:doDel});
  }else doDel();
  return;
 }
 else if(a=='drop'){
  const idx=+i,h=S.habits[idx];if(!h)return;
  openModal({
   title:'Remove habit?',
   bodyHTML:`<p>Remove <b>${esc(h)}</b> from your daily list? Your past day logs stay safe if you undo.</p>`,
   confirmText:'Remove',
   onConfirm:()=>{editHabit=-1;S.habits.splice(idx,1);syncSelLimb();save();draw();toast('Habit removed',{label:'Undo',onAction:()=>{S.habits.splice(idx,0,h);save();draw()}})}
  });
  return;
 }
 else if(a=='edit'){edit=!edit;if(!edit)editHabit=-1;draw();return}
 else if(a=='bfav'){const bk=(S.library||[])[+i];if(bk){bk.fav=!bk.fav;bk.upd=Date.now();toast(bk.fav?'Added to Favorites':'Removed from Favorites')}}
 else if(a=='bunlock'){
  openModal({
   title:'Unlock Reading Library',
   bodyHTML:`<label class="settings-row"><span>Enter PIN</span><input type="password" id="pin-in" inputmode="numeric" autocomplete="off" placeholder="••••" style="width:140px"></label>`,
   confirmText:'Unlock',
   onConfirm:()=>{
    const p=document.getElementById('pin-in')?.value||'';
    if(p===S.libraryPin){rUnlocked=true;draw();toast('Library unlocked')}
    else toast('Incorrect PIN');
   }
  });
  setTimeout(()=>document.getElementById('pin-in')?.focus?.(),40);
  return;
 }
 else if(a=='block-now'){rUnlocked=false;draw();toast('Library locked');return}
 else if(a=='bpin'){
  const cur=S.libraryPin||'';
  if(cur){
   openModal({
    title:'Remove library PIN',
    bodyHTML:`<p style="margin-top:0;font-size:13px">Enter your current PIN to turn off the lock.</p><label class="settings-row"><span>Current PIN</span><input type="password" id="pin-cur" inputmode="numeric" autocomplete="off" placeholder="••••" style="width:140px"></label>`,
    confirmText:'Remove PIN',
    onConfirm:()=>{
     if((document.getElementById('pin-cur')?.value||'')===cur){delete S.libraryPin;rUnlocked=true;save();draw();toast('PIN lock removed')}
     else toast('Incorrect PIN');
    }
   });
   setTimeout(()=>document.getElementById('pin-cur')?.focus?.(),40);
  }else{
   openModal({
    title:'Set library PIN',
    bodyHTML:`<p style="margin-top:0;font-size:13px">A local privacy screen for your shelf (not encryption; excluded from JSON backups).</p><label class="settings-row"><span>New PIN (4+ chars)</span><input type="password" id="pin-new" inputmode="numeric" autocomplete="off" placeholder="••••" style="width:140px"></label><label class="settings-row" style="margin-top:8px"><span>Confirm PIN</span><input type="password" id="pin-cfm" inputmode="numeric" autocomplete="off" placeholder="••••" style="width:140px"></label>`,
    confirmText:'Enable PIN',
    onConfirm:()=>{
     const p1=(document.getElementById('pin-new')?.value||'').trim();
     const p2=(document.getElementById('pin-cfm')?.value||'').trim();
     if(p1.length<4){toast('PIN must be at least 4 characters');return}
     if(p1!==p2){toast('PINs do not match');return}
     S.libraryPin=p1;rUnlocked=true;save();draw();toast('Library PIN enabled');
    }
   });
   setTimeout(()=>document.getElementById('pin-new')?.focus?.(),40);
  }
  return;
 }
 else if(a=='bspine-open'){
  const idx=+i,bk=(S.library||[])[idx];if(!bk)return;
  if(bk.hasFile&&typeof openReader==='function'){openReader(idx);return}
  const pct=bk.tot?Math.min(100,Math.round(100*(+bk.p||0)/bk.tot)):bk.st=='Finished'?100:0;
  openModal({
   title:'Reading journal',
   bodyHTML:`<div class="book-spread" style="--sp:${esc(bk.spine||'#c9a96e')}"><div class="spread-left"><b>${esc(bk.t)}</b>${bk.a?`<small>${esc(bk.a)}</small>`:''}<p>${esc(bk.st)}</p></div><div class="spread-right"><b>${+bk.p||0}</b><small>${bk.tot?`of ${bk.tot} pages (${pct}%)`:'pages read'}</small><div class="prog-track" style="margin-top:8px"><i style="width:${pct}%"></i></div></div></div><div class="row" style="gap:6px;margin-top:12px"><button type="button" id="sp-p1">+1p</button><button type="button" id="sp-p10">+10p</button><input type="number" id="sp-pg" min="0" max="${bk.tot||9999}" value="${+bk.p||0}" style="width:86px" aria-label="Current page"><button type="button" class="on" id="sp-save">Update</button></div><textarea id="sp-note" rows="2" placeholder="A scene, thought, or quote to remember…" style="margin-top:10px;width:100%" aria-label="Quick reading note"></textarea>`,
   confirmText:'Save note & close',
   cancelText:'Close',
   onConfirm:()=>{
    const pg=Math.max(0,Math.min(bk.tot||9999,Math.round(+document.getElementById('sp-pg')?.value||0)));
    if(pg>(+bk.p||0))logReading(pg-(+bk.p||0),0);
    bk.p=pg;bk.upd=Date.now();
    const note=document.getElementById('sp-note')?.value.trim();
    if(note)(bk.journal=bk.journal||[]).unshift({note,d:iso(new Date())});
    save();draw();toast('Reading journal updated');
   }
  });
  const pgIn=document.getElementById('sp-pg');
  document.getElementById('sp-p1')?.addEventListener('click',()=>{if(pgIn)pgIn.value=String((+pgIn.value||0)+1)});
  document.getElementById('sp-p10')?.addEventListener('click',()=>{if(pgIn)pgIn.value=String((+pgIn.value||0)+10)});
  document.getElementById('sp-save')?.addEventListener('click',()=>{
   const pg=Math.max(0,Math.min(bk.tot||9999,Math.round(+pgIn?.value||0)));
   if(pg>(+bk.p||0))logReading(pg-(+bk.p||0),0);
   bk.p=pg;bk.upd=Date.now();save();draw();toast(`Updated to page ${pg}`);
  });
  return;
 }
 else if(a=='jar-add'){
  openModal({
   title:'New savings jar',
   bodyHTML:`<label class="settings-row"><span>Jar name</span><input type="text" id="jar-name" placeholder="Paris trip" style="width:180px"></label><label class="settings-row" style="margin-top:8px"><span>Goal amount</span><input type="number" id="jar-tgt" min="1" step="any" placeholder="500" style="width:140px"></label>`,
   confirmText:'Create jar',
   onConfirm:()=>{
    const name=document.getElementById('jar-name')?.value.trim();
    const tgt=Math.max(1,parseFloat(document.getElementById('jar-tgt')?.value)||0);
    if(!name||!(tgt>0)){toast('Enter a name and goal amount');return}
    (S.jars=S.jars||[]).push({name,target:tgt,cur:0});save();draw();toast(`Created jar “${name}”`);
   }
  });
  setTimeout(()=>document.getElementById('jar-name')?.focus?.(),40);
  return;
 }
 else if(a=='jar-dep'||a=='jar-wd'){
  const j=(S.jars||[])[+i];if(!j)return;
  const isDep=a==='jar-dep';
  openModal({
   title:`${isDep?'Deposit into':'Withdraw from'} ${j.name}`,
   bodyHTML:`<label class="settings-row"><span>Amount (${esc(S.currency||'₱')})</span><input type="number" id="jar-amt" min="0.01" step="any" placeholder="50" style="width:140px"></label>`,
   confirmText:isDep?'Record deposit':'Withdraw',
   onConfirm:()=>{
    const amt=parseFloat(document.getElementById('jar-amt')?.value)||0;
    if(!(amt>0)){toast('Enter an amount greater than 0');return}
    j.cur=Math.max(0,(+j.cur||0)+(isDep?amt:-amt));
    save();draw();
    toast(isDep&&j.cur>=j.target?`Goal reached on ${j.name}!`:`${isDep?'Deposited':'Withdrew'} ${fmtMoney(amt,S.currency||'₱')}`);
   }
  });
  setTimeout(()=>document.getElementById('jar-amt')?.focus?.(),40);
  return;
 }
 else if(a=='jar-del'){
  const idx=+i,item=(S.jars||[])[idx];if(!item)return;
  S.jars.splice(idx,1);save();draw();
  toast('Savings jar removed',{label:'Undo',onAction:()=>{S.jars.splice(idx,0,item);save();draw()}});
  return;
 }
 else if(a=='happy-pick'){
  const h=S.happyJar||[];if(!h.length)return;
  const m=h[Math.floor(Math.random()*h.length)];
  openModal({title:'A happy moment',bodyHTML:`<p style="font-family:var(--serif);font-style:italic;font-size:21px;margin:6px 0">“${esc(m.t)}”</p><small style="color:var(--dim)">${esc(m.d)}</small>`,confirmText:'Close',cancelText:null,onConfirm:()=>{}});
  return;
 }
 else if(a=='happy-del'){
  const idx=+i,item=(S.happyJar||[])[idx];if(!item)return;
  S.happyJar.splice(idx,1);save();draw();
  toast('Memory removed',{label:'Undo',onAction:()=>{S.happyJar.splice(idx,0,item);save();draw()}});
  return;
 }
 else if(a=='letter-del'){
  const idx=+i,item=(S.letters||[])[idx];if(!item)return;
  S.letters.splice(idx,1);save();draw();
  toast('Letter removed',{label:'Undo',onAction:()=>{S.letters.splice(idx,0,item);save();draw()}});
  return;
 }
 else if(a=='care-toggle'){
  const k=cur();S.care=S.care||{};const list=S.care[k]||[];
  S.care[k]=list.includes(i)?list.filter(x=>x!==i):[...list,i];
  if(!list.includes(i))burst(e.clientX,e.clientY);
  save();draw();return;
 }
 else if(a=='care-pick'){
  const opts=['Slow morning','Quiet stretch','Read for pleasure','Evening reset'];
  const done=(S.care||{})[cur()]||[];
  const left=opts.filter(x=>!done.includes(x));
  const pick=left.length?left[Math.floor(Math.random()*left.length)]:opts[0];
  toast(`Try: ${pick}`);return;
 }
 else if(a=='bfocus-add'){const el=app.querySelector('.read-form input[name=t]');el?.scrollIntoView?.({behavior:'smooth',block:'center'});el?.focus?.();return}
 else if(a=='bimport'){pendingAttachIdx=-1;document.getElementById('bookfile')?.click();return}
 else if(a=='battach'){pendingAttachIdx=+i;document.getElementById('bookfile')?.click();return}
 else if(a=='bopen'){if(typeof openReader==='function')openReader(+i);return}
 else if(a=='bfileremove'){
  const bk=(S.library||[])[+i];if(!bk)return;
  if(typeof idbDelFile==='function')idbDelFile(bookId(bk));
  delete bk.hasFile;delete bk.fileName;delete bk.fileType;delete bk.fileSize;delete bk.bookmark;
  save();draw();toast('File detached (notes kept)');return;
 }
 else if(a=='rfilt'){rFilter=i;draw();return}
 else if(a=='rtag'){rTag=i;draw();return}
 else if(a=='rspine'){
  const f=b.closest('form');
  if(!f||f.dataset.f==='book')rNewSpine=i;
  if(f){
   f.querySelectorAll('.spine-swatch').forEach(sw=>{const on=sw.dataset.i===i;sw.classList.toggle('on',on);sw.setAttribute('aria-pressed',String(on))});
   const hid=f.querySelector('input[name=spine]');if(hid)hid.value=i;
  }
  return;
 }
 else if(a=='start-bedit'){const bk=(S.library||[])[+i];if(bk){editBookId=bookId(bk);draw();document.querySelector('.book-edit-form input[name=t]')?.focus()}return}
 else if(a=='cancel-bedit'){editBookId='';draw();return}
 else if(a=='btab'){const bk=(S.library||[])[+i];if(bk){const bid=bookId(bk);rBookTab[bid]=rBookTab[bid]===v?'':v;draw()}return}
 else if(a=='qcopy'){
  const bk=(S.library||[])[+b.dataset.bi],q=bk&&(bk.quotes||[])[+b.dataset.qi];
  if(q){
   const txt=`“${q.text}” — ${bk.t}${bk.a?', '+bk.a:''}${q.page?' (p. '+q.page+')':''}`;
   const fallbackCopy=()=>{
    try{
     const ta=document.createElement('textarea');
     ta.value=txt;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px;opacity:0';
     document.body.appendChild(ta);ta.select();
     const ok=document.execCommand&&document.execCommand('copy');
     ta.remove();
     toast(ok?'Quote copied':'Could not copy — select the quote text manually');
    }catch(err){toast('Could not copy — select the quote text manually')}
   };
   if(navigator.clipboard?.writeText){
    navigator.clipboard.writeText(txt).then(()=>toast('Quote copied')).catch(fallbackCopy);
   }else fallbackCopy();
  }
  return;
 }
 else if(a=='qdel'){
  const bi=+b.dataset.bi,qi=+b.dataset.qi,bk=(S.library||[])[bi],item=bk&&(bk.quotes||[])[qi];
  if(!item)return;
  bk.quotes.splice(qi,1);bk.upd=Date.now();save();draw();
  toast('Quote removed',{label:'Undo',onAction:()=>{bk.quotes.splice(qi,0,item);save();draw()}});
  return;
 }
 else if(a=='bjdel'){
  const bi=+b.dataset.bi,ji=+b.dataset.ji,bk=(S.library||[])[bi],item=bk&&(bk.journal||[])[ji];
  if(!item)return;
  bk.journal.splice(ji,1);bk.upd=Date.now();save();draw();
  toast('Entry removed',{label:'Undo',onAction:()=>{bk.journal.splice(ji,0,item);save();draw()}});
  return;
 }
 else if(a=='bwdel'){
  const bi=+b.dataset.bi,wi=+b.dataset.wi,bk=(S.library||[])[bi],item=bk&&(bk.words||[])[wi];
  if(!item)return;
  bk.words.splice(wi,1);bk.upd=Date.now();save();draw();
  toast('Word removed',{label:'Undo',onAction:()=>{bk.words.splice(wi,0,item);save();draw()}});
  return;
 }
 else if(a=='rtimer'){
  const bk=(S.library||[])[+i];if(!bk)return;
  const bid=bookId(bk);
  if(rTimer&&(rTimer.id===bid||(!rTimer.id&&rTimer.title===bk.t))){
   stopRTimerFor(bk);
  }else{
   rTimer={id:bid,title:bk.t,start:Date.now()};saveRTimer();draw();
   if(typeof syncReaderTimerBtn==='function')syncReaderTimerBtn();
   toast('Reading timer started');
  }
  return;
 }
 else if(a=='rtimer-stop'){
  if(!rTimer)return;
  const bk=(S.library||[]).find(b=>(rTimer.id&&b.id===rTimer.id)||(!rTimer.id&&b.t===rTimer.title))||null;
  stopRTimerFor(bk);
  return;
 }
 else if(a=='yr-reading'){
  openModal({
   title:`Year in reading · ${new Date().getFullYear()}`,
   bodyHTML:yearInReadingHTML(),
   confirmText:'Close',
   cancelText:null,
   onConfirm:()=>{}
  });
  return;
 }
 else if(a=='brate'){const bk=S.library[i];if(bk){bk.r=bk.r==+v?0:+v;bk.upd=Date.now()}}
 else if(a=='bstat'){const bk=S.library[i];if(bk){bk.st=v;bk.upd=Date.now();if(v=='Finished'){if(bk.tot){const delta=Math.max(0,bk.tot-(+bk.p||0));bk.p=bk.tot;if(delta>0)logReading(delta,0)}bk.finDate=iso(new Date())}toast(v=='Finished'?'Marked finished':v=='Reading'?'Moved to Reading':'Moved')}}
 else if(a=='badd'){const bk=S.library[i];if(bk){const prev=+bk.p||0;bk.p=Math.max(0,Math.min(bk.tot||9999,prev+ +v));const delta=Math.max(0,bk.p-prev);if(delta>0)logReading(delta,0);bk.upd=Date.now();if(bk.tot&&bk.p>=bk.tot&&bk.st!=='Finished'){bk.st='Finished';bk.finDate=iso(new Date());toast('Finished '+bk.t)}}}
 else if(a=='bmon'){bOff+=+i;draw();return}
 else if(a=='tspan'){treeSpan=+i;patchTree();return}
 else if(a=='tmode'){treeMode=i;patchTree();return}
 else if(a=='tmodel'){S.treeModel=i;save();draw();return}
 else if(a=='limb-sel'){const name=S.habits[+i];selHabit=selHabit===name?'':name;syncSelLimb();patchTree();return}
 else if(a=='limb-clear'){selHabit='';selLimb=-1;patchTree();return}
 else if(a=='tree-tick'){const h=S.habits[i],tk=iso(new Date()),d=S.days[tk]||(S.days[tk]={h:[],w:0,m:''});const adding=!d.h.includes(h);d.h=adding?[...d.h,h]:d.h.filter(x=>x!=h);treeMode='live';if(adding)burst(e.clientX,e.clientY);save();patchTree();return}
 else if(a=='tree-task'){const t=S.tasks[i];if(t){t.d=!t.d;t.on=t.d?iso(new Date()):'';treeMode='live';if(t.d)burst(e.clientX,e.clientY)}save();patchTree();return}
 else if(a=='gstep'){const g=(S.goals||[])[i];if(g&&g.target){g.val=Math.max(0,Math.min(g.target,(+g.val||0)+ +v));g.p=pc(g)}}
 else if(a=='rstep'){revStep=+i;draw();return}
 else if(a=='rwk'){revOff+=+i;draw();return}
 else if(a=='rpush'){const wk=revWeekKey(),r=(S.reviews||{})[wk],txt=(r?.prios||[])[i]?.trim();if(txt){S.tasks.push({t:txt,d:false,when:'Morning'});save();toast('Added to Today')}else toast('Write an intention first');return}
 else if(a=='go-badges'){tab='Badges';lifeSub='Badges';scrollTo(0,0);draw();return}
 else if(a=='go-review'){tab='Review';planSub='Review';scrollTo(0,0);draw();return}
 else if(a=='accent'){
  S.accent=i;delete S.customAccent;
  applyAppearance();
  b.closest('.accent-swatches')?.querySelectorAll('.accent-swatch').forEach(sw=>{const on=sw.dataset.i===i;sw.classList.toggle('on',on);sw.setAttribute('aria-pressed',String(on))});
  save();return;
 }
 else if(a=='bg-upload'){document.getElementById('bgfile')?.click();return}
 else if(a=='bg-clear'){
  if(customBgUrl){URL.revokeObjectURL(customBgUrl);customBgUrl=''}
  delete S.hasBg;if(typeof idbDelFile==='function')idbDelFile('__bg_media__');
  const prev=document.getElementById('bg-preview');if(prev){prev.style.backgroundImage='';prev.textContent='No background image/GIF'}
  save();applyAppearance();toast('Background removed');return;
 }
 else if(a=='av-upload'){document.getElementById('avfile')?.click();return}
 else if(a=='av-clear'){
  if(customAvatarUrl){URL.revokeObjectURL(customAvatarUrl);customAvatarUrl=''}
  delete S.hasAvatar;if(typeof idbDelFile==='function')idbDelFile('__avatar_media__');
  const prev=document.getElementById('av-preview');if(prev){prev.style.backgroundImage='';prev.textContent='✦'}
  save();applyAppearance();draw();toast('Avatar removed');return;
 }
 else if(a=='reset-custom'){
  openModal({
   title:'Reset customization to defaults?',
   bodyHTML:'<p style="margin-top:0">Resets theme, font, text size, accent color, background style, animations, and uploaded images/GIFs. Your habits, journal, and books stay untouched.</p>',
   confirmText:'Reset defaults',
   onConfirm:()=>{
    ['theme','light','font','textSize','accent','customAccent','bgStyle','bgFit','bgOpacity','bgBlur','hasBg','hasAvatar','calm'].forEach(k=>delete S[k]);
    if(customBgUrl){URL.revokeObjectURL(customBgUrl);customBgUrl=''}
    if(customAvatarUrl){URL.revokeObjectURL(customAvatarUrl);customAvatarUrl=''}
    if(typeof idbDelFile==='function'){idbDelFile('__bg_media__');idbDelFile('__avatar_media__')}
    save();applyAppearance();draw();toast('Customization reset to defaults');
   }
  });
  return;
 }
 else if(a=='install-app'){
  if(!deferredInstallPrompt){toast('Use your browser menu to install Bloom.');return}
  deferredInstallPrompt.prompt();
  deferredInstallPrompt.userChoice.finally(()=>{deferredInstallPrompt=null;closeModal()});
  return;
 }
 else if(a=='open-backup'){
  const th=S.theme||(S.light?'alabaster':'obsidian');
  const acc=S.accent||'champagne';
  const curFont=S.font||'editorial';
  const curSize=S.textSize||'md';
  const curBgStyle=S.bgStyle||'gradient';
  const curCurr=S.currency||'₱';
  const accents=[['champagne','Champagne','#c9a96e'],['sage','Sage','#8ca389'],['terracotta','Terracotta','#c48673'],['slate','Slate','#8fa4b8']];
  const themes=[['obsidian','Obsidian (Dark)'],['alabaster','Alabaster (Light)'],['lavender','Lavender (Bloom 2027)'],['twilight','Twilight Plum (Dark)'],['minimal','Minimal'],['pastel','Pastel'],['cyberpunk','Neon / Cyberpunk'],['retro','Retro'],['highcontrast','High Contrast']];
  const fonts=[['editorial','Editorial (Default)'],['sans','Modern Sans'],['serif','Classic Serif'],['mono','Monospace'],['playful','Playful / Display']];
  openModal({
   title:'Settings & customization',
   bodyHTML:`<div class="settings-group" style="margin-top:0;padding-top:0;border-top:0">
    <h3>Theme &amp; Typography</h3>
    <label class="settings-row"><span>Theme</span><select data-ctheme>${themes.map(([k,l])=>`<option value="${k}" ${th===k?'selected':''}>${l}</option>`).join('')}</select></label>
    <label class="settings-row"><span>Font style</span><select data-cfont>${fonts.map(([k,l])=>`<option value="${k}" ${curFont===k?'selected':''}>${l}</option>`).join('')}</select></label>
    <div class="settings-row"><span>Text size</span><div class="seg-toggle" role="group" aria-label="Text size">${[['sm','Small'],['md','Medium'],['lg','Large']].map(([k,l])=>`<button type="button" class="${curSize===k?'on':''}" data-a="tsize" data-i="${k}" aria-pressed="${curSize===k}">${l}</button>`).join('')}</div></div>
    <div class="settings-row"><span>Accent color</span><div class="accent-swatches" role="group" aria-label="Accent color">${accents.map(([k,lbl,hex])=>`<button type="button" class="accent-swatch ${!S.customAccent&&acc===k?'on':''}" style="--sw:${hex}" data-a="accent" data-i="${k}" aria-label="${lbl}" aria-pressed="${!S.customAccent&&acc===k}" title="${lbl}"></button>`).join('')}<input type="color" class="color-pick" value="${esc(S.customAccent||'#c9a96e')}" data-caccent aria-label="Custom accent color" title="Custom accent color"></div></div>
    <label class="settings-row"><span>Background style</span><select data-bgstyle><option value="gradient" ${curBgStyle==='gradient'?'selected':''}>Soft gradient</option><option value="solid" ${curBgStyle==='solid'?'selected':''}>Solid</option><option value="pattern" ${curBgStyle==='pattern'?'selected':''}>Subtle dots</option></select></label>
    <label class="settings-row"><span>Reduce motion</span><input type="checkbox" data-calm ${S.calm?'checked':''}></label>
   </div>
   <div class="settings-group">
    <h3>Custom Images &amp; GIFs</h3>
    <div id="bg-preview" class="media-preview" style="${customBgUrl?`background-image:url(&quot;${customBgUrl}&quot;)`:''}">${customBgUrl?'':'No background image/GIF'}</div>
    <div class="row" style="margin:0;gap:6px"><button type="button" data-a="bg-upload">${S.hasBg?'Replace background':'Upload background (PNG/JPG/WebP/GIF)'}</button>${S.hasBg?'<button type="button" data-a="bg-clear">Remove</button>':''}</div>
    <label class="settings-row"><span>Fit</span><select data-bgfit><option value="cover" ${(S.bgFit||'cover')==='cover'?'selected':''}>Cover</option><option value="contain" ${S.bgFit==='contain'?'selected':''}>Contain</option></select></label>
    <label class="settings-row"><span>Opacity</span><input type="range" min="10" max="100" value="${S.bgOpacity==null?28:S.bgOpacity}" data-bgop style="width:120px"></label>
    <label class="settings-row"><span>Blur</span><input type="range" min="0" max="16" value="${S.bgBlur||0}" data-bgblur style="width:120px"></label>
    <div class="settings-row" style="margin-top:4px">
     <div id="av-preview" class="media-preview avatar" style="${customAvatarUrl?`background-image:url(&quot;${customAvatarUrl}&quot;)`:''}">${customAvatarUrl?'':'✦'}</div>
     <div class="row" style="margin:0;gap:6px"><button type="button" data-a="av-upload">${S.hasAvatar?'Replace avatar':'Upload avatar / GIF'}</button>${S.hasAvatar?'<button type="button" data-a="av-clear">Remove</button>':''}</div>
    </div>
   </div>
   <div class="settings-group">
    <h3>Daily defaults</h3>
    <label class="settings-row"><span>Water goal (glasses)</span><input type="number" min="1" max="30" value="${S.goal||8}" data-goal></label>
    <label class="settings-row"><span>Annual reading goal</span><input type="number" min="1" max="365" value="${S.bookGoal||12}" data-bgoal></label>
    <label class="settings-row"><span>Currency</span><select data-curr>${['₱','$','€','£','¥'].map(c=>`<option ${curCurr==c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
    <label class="settings-row"><span>Monthly budget limit</span><input type="number" min="0" step="100" value="${S.budgetLimit==null?25000:S.budgetLimit}" data-blimit></label>
   </div>
   <div class="settings-group">
    <h3>Backup &amp; local sync</h3>
    <p style="margin:0;font-size:13px">Status: <b>${esc(status)}</b>.</p>
    <div class="modal-stats" style="margin:2px 0"><div class="modal-stat"><b>${S.habits.length}</b><small>Habits</small></div><div class="modal-stat"><b>${Object.keys(S.days||{}).length}</b><small>Days logged</small></div><div class="modal-stat"><b>${(S.goals||[]).length}</b><small>Goals</small></div><div class="modal-stat"><b>${(S.library||[]).length+(S.budget||[]).length}</b><small>Books &amp; ledger</small></div></div>
    <div class="backup-bar"><button type="button" class="on" data-a="export">Export JSON</button><button type="button" data-a="import">Import JSON</button>${deferredInstallPrompt?'<button type="button" data-a="install-app">Install app</button>':''}<button type="button" class="danger-btn" data-a="reset-custom">Reset defaults</button></div>
    ${!deferredInstallPrompt?'<p style="margin:6px 0 0;font-size:12px;color:var(--dim)">To install as an app: use your browser’s <b>Install</b> menu (on iOS Safari: <b>Share → Add to Home Screen</b>).</p>':''}
   </div>
   <details class="guide-fold"><summary>Guide &amp; shortcuts</summary><ul><li><b>Gentle Day:</b> Caps your daily habit target at 3 and protects active streaks on low-energy days.</li><li><b>14-day rhythm:</b> The Living Tree canopy reflects your rolling 14-day habit momentum plus today’s rituals, so it never resets bare every morning.</li><li><b>Keyboard shortcuts:</b> Focus a ⠿ grip and use Arrow keys to reorder; focus a Stats chart and use ArrowLeft/ArrowRight (or Home/End) to inspect days; press Esc to close modals or inline edits.</li></ul></details>`,
   confirmText:'Done',
   cancelText:null,
   onConfirm:()=>{}
  });
  return;
 }
 else if(a=='tsize'){
  S.textSize=i;applyAppearance();
  b.closest('.seg-toggle')?.querySelectorAll('button').forEach(btn=>{const on=btn.dataset.i===i;btn.classList.toggle('on',on);btn.setAttribute('aria-pressed',String(on))});
  save();return;
 }
 else if(a=='export'){const copy={...S};delete copy.libraryPin;const blob=new Blob([JSON.stringify(copy,null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download='bloom-backup-'+iso(new Date())+'.json';el.click();URL.revokeObjectURL(u);toast('Backup exported');return}
 else if(a=='import'){document.getElementById('impfile')?.click();return}
 save();draw();
});

/* ── Secondary Home Hub / Goal / Sleep / Affirmation Clicks ────── */
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-go],[data-cat],[data-today],[data-sleep],[data-gentle],[data-aff]');
 if(!t)return;
 const d=t.dataset;
 if(d.go){
  if(d.go=='Home')app.querySelector('.board')?.scrollIntoView?.({behavior:'smooth'});
  else{tab=d.go;if(GROUP[d.go]==='Plan')planSub=d.go;if(GROUP[d.go]==='Life')lifeSub=d.go;scrollTo(0,0);draw()}
  return;
 }
 if(d.cat)cat=d.cat;
 if(d.today){const [i,j]=d.today.split(':');S.tasks.push({t:S.goals[i].steps[j].t,d:false,when:'Morning'});save();toast('Added to Today')}
 if(d.sleep){const x=day();x.s=Math.max(0,Math.min(14,(x.s||7)+ +d.sleep));save()}
 if(t.hasAttribute('data-gentle')){const x=day();x.gentle=!x.gentle;save()}
 if(t.hasAttribute('data-aff')){S.aff=AFFS[(AFFS.indexOf(S.aff)+1)%AFFS.length];save()}
 draw();
});

/* ── Form Submissions ──────────────────────────────────────────── */
document.addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.target,q=x=>f.querySelector(x),k=f.dataset.f;
 if(k=='ren-task'){const v=q('input')?.value.trim();if(v&&S.tasks[f.dataset.i]){S.tasks[f.dataset.i].t=v;save()}editTask=-1;draw();return}
 if(k=='ren-habit'){const v=q('input')?.value.trim();if(v)renameHabit(+f.dataset.i,v);editHabit=-1;draw();return}
 if(k=='step'){const v=q('input').value.trim();if(!v)return;const g=S.goals[f.dataset.i];(g.steps=g.steps||[]).push({t:v,d:false});g.p=pc(g);save();q('input').value='';draw();return}
 if(k=='book'){const t=q('[name=t]').value.trim();if(!t)return;const st=q('[name=st]').value,tot=+q('[name=tot]').value||0,tags=parseTags(q('[name=tags]')?.value||''),spine=q('[name=spine]')?.value||rNewSpine;const nb={t,a:q('[name=a]').value.trim(),tot,p:st=='Finished'?tot:0,st,r:0,note:'',tags,spine,upd:Date.now(),finDate:st=='Finished'?iso(new Date()):'',quotes:[],journal:[],words:[]};bookId(nb);(S.library=S.library||[]).unshift(nb);if(st=='Finished'&&tot>0)logReading(tot,0);f.reset();save();draw();toast('Added to library');return}
 if(k=='bedit'){
  const bk=(S.library||[])[+f.dataset.i],t=q('[name=t]')?.value.trim();
  if(!bk||!t)return;
  bk.t=t;
  bk.a=q('[name=a]')?.value.trim()||'';
  bk.tot=Math.max(0,+q('[name=tot]')?.value||0);
  bk.tags=parseTags(q('[name=tags]')?.value||'');
  bk.spine=q('[name=spine]')?.value||bk.spine||'#c9a96e';
  bk.upd=Date.now();
  if(rTimer&&rTimer.id===bookId(bk)){rTimer.title=bk.t;saveRTimer()}
  editBookId='';save();draw();toast('Book updated');return;
 }
 if(k=='bquote'){const bk=(S.library||[])[+f.dataset.i],text=q('[name=text]')?.value.trim();if(!bk||!text)return;(bk.quotes=bk.quotes||[]).unshift({text,page:q('[name=page]')?.value.trim()||'',note:q('[name=note]')?.value.trim()||'',d:iso(new Date())});bk.upd=Date.now();f.reset();save();draw();toast('Quote saved to vault');return}
 if(k=='bjournal'){const bk=(S.library||[])[+f.dataset.i],note=q('[name=note]')?.value.trim();if(!bk||!note)return;(bk.journal=bk.journal||[]).unshift({note,d:iso(new Date())});bk.upd=Date.now();f.reset();save();draw();toast('Reading note added');return}
 if(k=='bword'){const bk=(S.library||[])[+f.dataset.i],word=q('[name=word]')?.value.trim();if(!bk||!word)return;(bk.words=bk.words||[]).unshift({word,def:q('[name=def]')?.value.trim()||'',d:iso(new Date())});bk.upd=Date.now();f.reset();save();draw();toast('Word saved');return}
 if(k=='happy'){const t=q('[name=t]')?.value.trim();if(!t)return;(S.happyJar=S.happyJar||[]).unshift({t,d:iso(new Date())});f.reset();save();draw();toast('Added to Happiness Jar');return}
 if(k=='letter'){const body=q('[name=body]')?.value.trim(),openOn=q('[name=openOn]')?.value||iso(plus(new Date(),30));if(!body)return;(S.letters=S.letters||[]).unshift({body,openOn,d:iso(new Date())});f.reset();save();draw();toast('Letter sealed until '+openOn);return}
 if(k=='tx'){const t=q('[name=t]').value.trim(),amt=parseFloat(q('[name=amt]').value);if(!t||!(amt>0)){toast('Enter a valid amount greater than 0');return}(S.budget=S.budget||[]).push({type:q('[name=type]').value,amt,cat:q('[name=cat]').value,t,d:q('[name=d]').value||iso(new Date())});f.reset();syncBudgetCats(f,'exp');save();draw();toast('Entry logged');return}
 const v=q('input[type=text]')?.value.trim();if(!v)return;
 if(k=='event'){const d=q('input[type=date]').value,dt=new Date(d+'T00:00'),now=new Date();(S.events=S.events||[]).push({d,t:v,h:q('input[type=time]')?.value||''});if(tab=='Calendar'){wo=Math.floor(Math.round((dt-mon().setHours(0,0,0,0))/864e5)/7);mo=(dt.getFullYear()-now.getFullYear())*12+(dt.getMonth()-now.getMonth())}f.reset();save();draw();toast('Added to '+nice(dt,{weekday:'short',month:'short',day:'numeric'}));return}
 if(k=='goal'){const g={t:v,c:q('[name=c]').value,p:0,why:q('[name=why]')?.value.trim()||'',due:q('[name=due]')?.value||''};const mode=q('[name=mode]')?.value||'milestones';if(mode=='number'){g.target=Math.max(1,+q('[name=target]')?.value||10);g.val=0;g.unit=q('[name=unit]')?.value.trim()||'sessions'}(S.goals=S.goals||[]).push(g);f.reset();const ex=f.querySelector('.goal-mode-extra');if(ex)ex.hidden=true;save();draw();toast('Goal added');return}
 if(k=='task'){S.tasks.push({t:v,d:false,when:f.querySelector('select')?.value||'Morning'});f.reset();save();draw();return}
 if(S.habits.includes(v)){toast('That habit is already in your garden');q('input[type=text]')?.focus();return}
 S.habits.push(v);f.reset();save();draw();
});

function syncBudgetCats(form,type){
 const catSel=form?.querySelector('select[name=cat]');
 if(!catSel)return;
 const opts=type==='inc'?['Income']:B_CATS;
 catSel.innerHTML=opts.map(c=>`<option>${esc(c)}</option>`).join('');
}
/* ── Change & Input Delegation ─────────────────────────────────── */
document.addEventListener('change',e=>{
 const t=e.target,d=t.dataset;
 if(t.hasAttribute('data-rsort')){rSort=t.value;draw();return}
 if(t.hasAttribute('data-btype')){syncBudgetCats(t.closest('form'),t.value);return}
 if(t.hasAttribute('data-gmode')){const ex=t.closest('form')?.querySelector('.goal-mode-extra');if(ex)ex.hidden=t.value!='number';return}
 if(t.hasAttribute('data-calm')){S.calm=t.checked;save();applyAppearance();return}
 if(t.hasAttribute('data-ctheme')){S.theme=t.value;save();applyAppearance();return}
 if(t.hasAttribute('data-cfont')){S.font=t.value;save();applyAppearance();return}
 if(t.hasAttribute('data-bgstyle')){S.bgStyle=t.value;save();applyAppearance();return}
 if(t.hasAttribute('data-bgfit')){S.bgFit=t.value;save();applyAppearance();return}
 if(t.id=='bgfile'){const f=t.files[0];t.value='';if(f)handleMediaUpload('bg',f);return}
 if(t.id=='avfile'){const f=t.files[0];t.value='';if(f)handleMediaUpload('av',f);return}
 if(t.hasAttribute('data-goal')){S.goal=Math.max(1,Math.min(30,Math.round(+t.value)||8));save();draw();return}
 if(d.area){S.areas[d.area]=+t.value;save();draw();return}
 if(d.step){const [i,j]=d.step.split(':'),g=S.goals[i];g.steps[j].d=t.checked;g.p=pc(g);save();draw();return}
 if(t.hasAttribute('data-energy'))day().e=+t.value;
 else if(d.gp)S.goals[d.gp].p=+t.value;
 else if(d.num)S[d.num]=Math.max(0,+t.value||0);
 else if(d.reset){const w=tab=='Review'?revWeekKey():thisWeek()[0];S.reset=S.reset||{};const a=S.reset[w]||[];S.reset[w]=t.checked?[...a,+d.reset]:a.filter(x=>x!=+d.reset)}
 else if(t.hasAttribute('data-bgoal'))S.bookGoal=Math.max(1,Math.min(365,Math.round(+t.value)||12));
 else if(t.hasAttribute('data-bpage')){const b=S.library[d.bpage];if(b){const prev=+b.p||0;b.p=Math.max(0,Math.min(b.tot||9999,+t.value||0));const delta=Math.max(0,b.p-prev);if(delta>0)logReading(delta,0);b.upd=Date.now();if(b.tot&&b.p>=b.tot&&b.st!=='Finished'){b.st='Finished';b.finDate=iso(new Date());toast('Finished '+b.t)}}}
 else if(t.hasAttribute('data-curr'))S.currency=t.value;
 else if(t.hasAttribute('data-blimit'))S.budgetLimit=Math.max(0,+t.value||0);
 else if(t.id=='bookfile'){
  const files=[...(t.files||[])];t.value='';
  if(files.length&&typeof handleBookFilesSelected==='function')handleBookFilesSelected(files);
  return;
 }
 else if(t.id=='impfile'){
  const file=t.files[0];t.value='';if(!file)return;
  const r=new FileReader();
  r.onload=async()=>{
   try{
    const parsed=JSON.parse(r.result);
    const invoke=window.__TAURI__?.core?.invoke;
    const res=invoke
      ? await invoke('validate_import',{data:parsed}).then(data=>({ok:true,data}),error=>({ok:false,error:String(error)}))
      : validateImportData(parsed);
    if(!res.ok){toast(res.error,{ms:4500});return}
    const inc=res.data;
    const stat=(label,nowVal,inVal)=>`<div class="modal-stat"><b>${nowVal} → ${inVal}</b><small>${label}</small></div>`;
    openModal({
     title:'Replace data from backup?',
     bodyHTML:`<p>Review before importing. A safety snapshot will be saved so you can undo.</p><div class="modal-stats">${stat('Habits',S.habits.length,(inc.habits??S.habits).length)}${stat('Days logged',Object.keys(S.days||{}).length,Object.keys(inc.days??S.days??{}).length)}${stat('Goals',(S.goals||[]).length,(inc.goals??S.goals??[]).length)}${stat('Books / Ledger',(S.library||[]).length+(S.budget||[]).length,(inc.library??S.library??[]).length+(inc.budget??S.budget??[]).length)}</div>`,
     confirmText:'Replace all data',
     onConfirm:()=>{
      snapshotBeforeImport();
      for(const k of VALID_KEYS)delete S[k];
      Object.assign(S,{habits:[],days:{},tasks:[],areas:{Body:5,Mind:5,Work:5,Money:5,Love:5,Family:5,Fun:5,Growth:5},word:''},inc);
      save();draw();
      toast('Backup imported',{label:'Undo import',ms:7000,onAction:()=>{if(restorePreImport())toast('Previous data restored')}});
     }
    });
   }catch(err){
    toast('Invalid JSON file — select a .json backup previously exported from Bloom.',{ms:5000});
   }
  };
  r.readAsText(file);
  return;
 }
 else return;
 save();draw();
});

document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id=='rsearch'){rQuery=t.value;const body=document.getElementById('read-shelf-body');if(body)body.innerHTML=renderShelfBody();else draw();return}
 if(t.hasAttribute('data-caccent')){S.customAccent=t.value;applyAppearance();save();return}
 if(t.hasAttribute('data-bgop')){S.bgOpacity=+t.value;applyAppearance();save();return}
 if(t.hasAttribute('data-bgblur')){S.bgBlur=+t.value;applyAppearance();save();return}
 if(t.id=='word'){S.word=t.value;save()}
 if(t.id=='aff'){S.aff=t.value;save()}
 if(t.dataset.s){S[t.dataset.s]=t.value;save()}
 if(t.hasAttribute('data-journal')){day().j=t.value;save()}
 if(t.dataset.bnote!=null){const b=S.library[t.dataset.bnote];if(b){b.note=t.value;save()}}
 if(t.dataset.board!=null){(S.board=S.board||['','','','',''])[t.dataset.board]=t.value;save()}
 if(t.dataset.area){const l=t.parentElement;l.style.setProperty('--v',(t.value-1)/9*100+'%');l.querySelector('b').textContent=t.value}
});

/* ── Keyboard Accessibility (Modal Esc, Hub Space/Enter, Tablist Arrows) */
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  const rr=document.getElementById('reader-root');
  if(rr&&!rr.hidden){closeReader();return}
  const root=document.getElementById('modal-root');
  if(root&&!root.hidden){closeModal();return}
  if(editTask>=0||editHabit>=0||editBookId){editTask=-1;editHabit=-1;editBookId='';draw();return}
 const openPop=document.querySelectorAll('details.book-more[open],details.reader-aa[open]');
 if(openPop.length){openPop.forEach(d=>d.open=false);return}
 }
 if(readerState&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&!/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')){
  if(readerState.type==='pdf'&&readerState.pdfDoc&&readerState.pdfLayout!=='scroll'){
   e.preventDefault();
   const step=readerState.pdfLayout==='dual'?2:1;
   renderPdfView(readerState.pdfPage+(e.key==='ArrowRight'?step:-step));
   return;
  }
  if(readerState.type!=='pdf'&&readerState.book){
   e.preventDefault();
   renderBookChapter(readerState.ch+(e.key==='ArrowRight'?1:-1),0);
   return;
  }
 }
 const chartEl=e.target.closest?.('.chart');
 if(chartEl&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
  e.preventDefault();
  const len=chartEl.dataset.v.split(',').length,cur=+chartEl.dataset.idx||0;
  setChartPoint(chartEl,e.key==='Home'?0:e.key==='End'?len-1:cur+(e.key==='ArrowRight'?1:-1));
  return;
 }
 const goEl=e.target.closest?.('[data-go]');
 if(goEl&&(e.key==='Enter'||e.key===' ')){e.preventDefault();goEl.dispatchEvent(new MouseEvent('click',{bubbles:true}));return}
 if(e.target.getAttribute?.('role')==='tab'&&(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='Home'||e.key==='End')){
  const list=[...e.target.closest('[role="tablist"]').querySelectorAll('[role="tab"]')];
  const idx=list.indexOf(e.target);if(idx<0)return;
  e.preventDefault();
  const next=e.key==='Home'?0:e.key==='End'?list.length-1:(idx+(e.key==='ArrowRight'?1:-1)+list.length)%list.length;
  list[next].focus();
  list[next].click();
 }
});

/* ── Ambient Sheen, Resize & Safe Midnight Rollover ────────────── */
document.addEventListener('pointermove',e=>{const c=e.target.closest?.('section');if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--mx',e.clientX-r.left+'px');c.style.setProperty('--my',e.clientY-r.top+'px')});
let wide=innerWidth;addEventListener('resize',()=>{if(Math.abs(innerWidth-wide)>40){wide=innerWidth;redraw()}});
function rollover(){
 const t=iso(new Date());if(t==lastDay)return;
 const a=document.activeElement;
 if(a&&/INPUT|TEXTAREA/.test(a.tagName)){toast('A new day has started — finish typing to switch over.');return}
 lastDay=t;off=wo=mo=0;draw();toast('A new day has started');
}
setInterval(rollover,20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){rollover();redraw()}});
addEventListener('focus',rollover);

window.Bloom = { S, save, keep, draw, redraw, patchTree, tree, today, cal, stats, readView, budgetView, year, reviewView, badgesView, horizonView, home, validateImportData, renameHabit };
connect();
draw();
loadCustomMedia();
