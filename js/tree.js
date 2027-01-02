/* ── Bloom Living Tree: 14-day momentum, SVG tiers, in-place patch */

let treeSpan=30,selLimb=-1,selHabit='',treeMode='live';
function syncSelLimb(){
 if(selHabit){
  const idx=S.habits.indexOf(selHabit);
  selLimb=idx;
  if(idx<0)selHabit='';
 }else selLimb=-1;
}
function bestStreak(h){
 const ks=Object.keys(S.days).filter(k=>get(k).h.includes(h)).sort();
 let best=0,run=0,prev='';
 for(const k of ks){
  const diff=prev?Math.round((new Date(k+'T00:00')-new Date(prev+'T00:00'))/864e5):0;
  run=diff===1?run+1:1;if(run>best)best=run;prev=k
 }
 return best;
}
function growthStats(){
 const tk=iso(new Date()),d=get(tk);
 const hDone=S.habits.filter(h=>d.h.includes(h)).length;
 const hTarget=d.gentle?Math.min(3,S.habits.length):S.habits.length;
 const tAll=S.tasks.filter(t=>!t.d||!t.on||t.on===tk);
 const tDone=tAll.filter(t=>t.d).length;
 const done=hDone+tDone,total=Math.max(1,hTarget+tAll.length);
 const liveRatio=Math.min(1,done/total);
 const first=Object.keys(S.days).sort()[0];
 const prevDays=last(14).slice(0,-1).filter(k=>first&&k>=first);
 const hasHistory=prevDays.length>0;
 const momentum=hasHistory?prevDays.reduce((s,k)=>s+score(k),0)/(prevDays.length*100):0;
 const blended=hasHistory?Math.min(1,momentum*0.55+liveRatio*0.45):liveRatio;
 const ratio=treeMode==='shed'?0:treeMode==='bloom'?1:blended;
 return {tk,hDone,tDone,tAll,done,total,liveRatio,momentum,hasHistory,blended,ratio};
}
const TREE_STAGES=[
 [0,'Resting Autumn','Leaves are drifting down — complete a task or ritual to awaken the canopy'],
 [1,'First Buds','New life is stirring along the branches'],
 [30,'Awakening','Steady sage leaves are spreading across your limbs'],
 [60,'In Bloom','Ivory-champagne blossoms are opening across the crown'],
 [90,'Radiant Canopy','Full bloom — golden petals drift upward from a thriving day']
];
function treeStageInfo(displayPct){
 let level=0,stg=TREE_STAGES[0],nxt=TREE_STAGES[1];
 for(let i=0;i<TREE_STAGES.length;i++){if(displayPct>=TREE_STAGES[i][0]){level=i;stg=TREE_STAGES[i];nxt=TREE_STAGES[i+1]||null}}
 const stgPct=nxt?Math.min(100,Math.round(100*(displayPct-stg[0])/(nxt[0]-stg[0]))):100;
 return {level,stg,nxt,stgPct};
}
function art(all,ratio){
 let seed=7,wood='',rim='',veins='',backT1='',backT2='',front='',grooves='',grass='',fallen='',sky='',fallDrift='',riseDrift='';
 const R=()=>(seed=seed*16807%2147483647)/2147483647,f=v=>v.toFixed(1),R2=(a,b)=>a+R()*(b-a),days=all.slice(-32),n=Math.max(1,S.habits.length);
 const hr=new Date().getHours(),night=hr<6||hr>=19;
 const TONES={grow:['#324a42','#446358','#5c8071','#7c9e8d'],done:['#6c8c5e','#8aa876','#b2c996','#d7e5be'],miss:['#783f35','#9e5745','#bd7356','#d49674'],autumn:['#8f4a32','#b8693e','#d4924c','#c97a57']};
 const leaf=(x,y,c,size,o)=>`<use href="#lf" transform="translate(${f(x)} ${f(y)}) rotate(${Math.round(R()*360)}) scale(${f(size)})" fill="${c}" opacity="${o}"/>`;
 const limb=(x,y,cx,cy,x2,y2,w0,w1)=>{const A=[],B=[];for(let k=0;k<=10;k++){const t=k/10,u=1-t,px=u*u*x+2*u*t*cx+t*t*x2,py=u*u*y+2*u*t*cy+t*t*y2,dx=u*(cx-x)+t*(x2-cx),dy=u*(cy-y)+t*(y2-cy),l=Math.hypot(dx,dy)||1,w=(w0+(w1-w0)*t)/2;A.push(f(px-dy/l*w)+' '+f(py+dx/l*w));B.unshift(f(px+dy/l*w)+' '+f(py-dx/l*w))}wood+=`<path d="M${A.join('L')}L${B.join('L')}Z"/><circle cx="${f(x2)}" cy="${f(y2)}" r="${f(w1/2)}"/>`;if(w0>2.5)rim+=`<path d="M${f(x-w0*.25)} ${f(y)}Q${f(cx-w0*.25)} ${f(cy)} ${f(x2-w1*.25)} ${f(y2)}"/>`};
 const W=[.4,1.4,2.6,4.1,6,8.5];
 const initLevel=treeMode==='shed'?0:treeMode==='bloom'?4:treeStageInfo(Math.round(ratio*100)).level;
 // Pre-render full canopy once into GPU-composited tier layers (data-tier 1..4)
 S.habits.forEach((h,i)=>{
  let j=0,t1='',t2='',t3='',t4='';const st=streak(h);
  const a0=(-168+156*(i+.5)/n)*Math.PI/180,o=i-(n-1)/2,sx=180+o*2.6,fx=180+62*Math.cos(a0),fy=262+62*Math.sin(a0);
  limb(sx,348,180+o*5,235,fx,fy,7,W[5]);
  const grow=(x,y,a,len,d)=>{const x2=x+len*Math.cos(a),y2=y+len*Math.sin(a),b=(R()-.5)*len*.5,cx=(x+x2)/2-b*Math.sin(a),cy=(y+y2)/2+b*Math.cos(a);
   limb(x,y,cx,cy,x2,y2,W[d],W[d-1]);
   const histHit=j<days.length?get(days[days.length-1-j]).h.includes(h):null;
   const kind=histHit===null?'grow':histHit?'done':'miss';
   const t=TONES[kind];
   if(d<4&&d>1)veins+=`<path d="M${f(x)} ${f(y)}Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}" stroke="${t[2]}" opacity="${kind=='grow'?.28:.62}"/>`;
   if(d<4&&d>1)for(let k=0;k<(d==2?5:4);k++){
    const bl=leaf(x2+R2(-13,13),y2+R2(-13,13),['#1f302c','#293e38','#344d44','#415e51'][k%4],R2(.9,1.65),.88);
    if(k%2)backT1+=bl;else backT2+=bl;
   }
   if(d>1)for(const q of [-1,1])grow(x2,y2,Math.max(-3.3,Math.min(.16,a+q*(.24+R()*.34))),len*(.7+R()*.13),d-1);
   else{
    for(let k=0;k<8;k++){
     const lf=leaf(x2+R2(-10,10),y2+R2(-10,10),t[Math.min(3,Math.floor(k/2.1+R()*.8))],R2(.65,1.15),f(R2(.8,1)));
     if(k<2)t1+=lf;else if(k<5)t2+=lf;else t3+=lf;
    }
    if(R()>.45||st>=7){
     const b1=`<g transform="translate(${f(x2+R2(-5,5))} ${f(y2+R2(-5,5))})"><circle r="3.4" fill="#e9d8b8" opacity=".92"/><circle r="1.4" fill="#c9a96e"/></g>`;
     t3+=b1;
    }
    if(R()>.35){
     t4+=`<g transform="translate(${f(x2+R2(-6,6))} ${f(y2+R2(-6,6))})"><circle r="4.2" fill="#f7ead0" opacity=".94"/><circle r="1.5" fill="#c9a96e"/></g>`;
    }
    j++}};
  for(const q of [-1,1])grow(fx,fy,a0+q*.34,38,5);
  const cls=selLimb<0?'':selLimb===i?' sel':' dim';
  front+=`<g class="limb${cls}" data-limb="${i}" role="button" tabindex="0" aria-label="${esc(h)}" aria-pressed="${selLimb===i}" style="animation-delay:-${i*.7}s"><g data-tier="1">${t1}</g><g data-tier="2">${t2}</g><g data-tier="3">${t3}</g><g data-tier="4">${t4}</g></g>`});

 // Pre-render falling autumn leaves & rising champagne petals in GPU-toggled drift groups
 for(let k=0;k<22;k++){
  const fx=f(R2(52,308)),fy=f(R2(118,225)),dur=f(R2(5.2,9.8)),del=f(-R2(0,9)),c=TONES.autumn[k%4];
  fallDrift+=`<g transform="translate(${fx} ${fy})"><g class="fall-leaf" style="animation-duration:${dur}s;animation-delay:${del}s"><path d="M0-4.2C2.8-2.4 2.8 1.8 0 4.2C-2.8 1.8-2.8-2.4 0-4.2Z" fill="${c}" opacity=".9"/></g></g>`;
 }
 for(let k=0;k<16;k++){
  const rx=f(R2(60,300)),ry=f(R2(180,320)),dur=f(R2(5.5,9.5)),del=f(-R2(0,8));
  riseDrift+=`<g transform="translate(${rx} ${ry})"><g class="rise-petal" style="animation-duration:${dur}s;animation-delay:${del}s"><circle r="${f(R2(1.4,2.8))}" fill="${k%2?'#f5e6c8':'#c9a96e'}" opacity=".8"/></g></g>`;
 }

 // Sculpted roots
 for(const q of [-1,1]){const x=v=>180+q*v;
  limb(x(8),358,x(20),394,x(78),408,15,1);limb(x(3),368,x(10),398,x(38),420,13,1);
  limb(x(36),398,x(52),400,x(62),418,5,.6);limb(x(16),395,x(14),408,x(20),424,6,.6)}
 limb(180,372,177,400,184,424,12,1);
 for(let k=-5;k<=5;k++){const x=180+k*2.6;grooves+=`<path d="M${f(x)} ${f(R2(285,315))}C${f(x+R2(-2,2))} 340 ${f(x+k*.4+R2(-2,2))} 370 ${f(180+k*6.5)} ${f(R2(386,396))}"/>`}
 for(let k=0;k<220;k++){const x=R2(18,342),base=394+Math.pow((x-180)/170,2)*28+R2(-2,14),h=R2(4,14),b=R2(-4,4);grass+=`<path d="M${f(x)} ${f(base)}q${f(b*.3)} ${f(-h*.6)} ${f(b)} ${f(-h)}" stroke="${['#294735','#3a5e44','#527854'][k%3]}"/>`}
 for(let k=0;k<52;k++){const x=R2(48,312);fallen+=leaf(x,R2(394,424),k%6===0?'#ead7b1':TONES.autumn[k%4],R2(.58,1.08),f(R2(.65,.92)))}
 for(let k=0;k<(night?72:28);k++)sky+=`<circle cx="${f(R2(0,360))}" cy="${f(R2(54,320))}" r="${f(R2(.3,.9))}" fill="#f3ede2" opacity="${f(R2(night?.15:.05,night?.65:.18))}"/>`;
 const orbC=night?'#f3ede2':'#f2d8a2',orbX=night?316:64,orbY=night?92:102;
 const flies=[...Array(14).keys()].map(()=>{const x=f(R2(28,332)),y=f(R2(130,385));return `<g class="tw"><circle cx="${x}" cy="${y}" r="4.2" fill="#d9b97e" opacity=".24"/><circle cx="${x}" cy="${y}" r="1.15" fill="#f7e6c4"/></g>`}).join('');
 const astrolabe=`<g fill="none" stroke="#c9a96e" stroke-opacity=".09" stroke-width=".6"><circle cx="180" cy="245" r="142" stroke-dasharray="2 5"/><circle cx="180" cy="245" r="176"/><path d="M180 62V74M180 416V428M10 245H22M338 245H350"/></g>`;
 return `<svg id="tree-svg" data-level="${initLevel}" data-mode="${treeMode}" viewBox="-18 48 396 402" role="img" aria-label="Living habit tree"><defs><path id="lf" d="M0-5C3.4-3 3.6 2 0 5C-3.6 2-3.4-3 0-5Z"/><radialGradient id="glow"><stop stop-color="#c9a96e" stop-opacity=".32"/><stop offset="1" stop-color="#c9a96e" stop-opacity="0"/></radialGradient><linearGradient id="bark" gradientUnits="userSpaceOnUse" x1="140" x2="220" y1="0" y2="0"><stop stop-color="#4d3b32"/><stop offset=".42" stop-color="#785c4b"/><stop offset=".62" stop-color="#4f3b31"/><stop offset="1" stop-color="#2e231e"/></linearGradient><linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#27382d"/><stop offset="1" stop-color="#0c0b09"/></linearGradient></defs>${astrolabe}<ellipse data-glow-orb cx="180" cy="205" rx="185" ry="155" fill="url(#glow)"/><circle cx="${orbX}" cy="${orbY}" r="36" fill="url(#glow)"/><circle cx="${orbX}" cy="${orbY}" r="11" fill="${orbC}" opacity="${night?.96:.88}"/>${sky}<g data-tier="1">${backT1}</g><g data-tier="2">${backT2}</g><path d="M-12 418Q90 368 180 388Q270 368 372 418V450H-12Z" fill="#18221c" opacity=".45"/><path d="M10 450Q20 420 70 408Q180 376 290 408Q340 420 350 450Z" fill="url(#soil)"/><g fill="url(#bark)"><path d="M132 400C160 390 165 362 164 325C164 300 162 284 166 268H194C198 284 196 300 196 325C195 362 200 390 228 400Q205 394 180 404Q155 394 132 400Z"/>${wood}</g><g fill="none" stroke-linecap="round"><g stroke="#211815" stroke-width=".8" opacity=".4">${grooves}</g><g stroke="#c9a982" stroke-width=".55" opacity=".44">${rim}</g><g stroke-width=".8">${veins}</g></g>${front}<g fill="none" stroke-width="1.1" stroke-linecap="round">${grass}</g>${fallen}<g data-drift="fall">${fallDrift}</g><g data-drift="rise">${riseDrift}</g>${flies}</svg>`}

function treeInspectorHTML(first,ks){
 syncSelLimb();
 if(selLimb<0||selLimb>=S.habits.length)return '';
 const selH=S.habits[selLimb],tk=iso(new Date()),selDone=get(tk).h.includes(selH);
 const rate=ks.length?Math.round(100*ks.filter(k=>get(k).h.includes(selH)).length/ks.length):0;
 const strip=last(14).map(k=>`<i class="${get(k).h.includes(selH)?'d':(first&&k>=first?'m':'')}" title="${k}"></i>`).join('');
 return `<div class="specimen"><div class="specimen-head"><b>${esc(selH)}</b><button type="button" data-a="tree-tick" data-i="${selLimb}" class="${selDone?'on':''}" aria-pressed="${selDone}" style="min-height:32px;padding:4px 12px;font-size:11.5px">${selDone?'Kept today ✓':'Tick today'}</button></div><div class="chips" style="margin:8px 0 2px">${[7,30,90].map(r=>`<button type="button" class="${treeSpan==r?'on':''}" data-a="tspan" data-i="${r}" aria-pressed="${treeSpan==r}">${r}d</button>`).join('')}</div><div class="row" style="margin-top:8px"><span><small>CURRENT</small><br><b>${streak(selH)}d</b></span><span><small>BEST</small><br><b>${bestStreak(selH)}d</b></span><span><small>${treeSpan}D RATE</small><br><b>${rate}%</b></span></div><div class="dot-strip">${strip}</div><small>Last 14 days</small></div>`;
}
function patchTree(){
 const svg=document.getElementById('tree-svg');
 if(!svg){draw();return}
 const first=Object.keys(S.days).sort()[0],ks=last(treeSpan).filter(k=>first&&k>=first);
 const gs=growthStats();
 const pctToday=Math.round(gs.liveRatio*100),displayPct=Math.round(gs.ratio*100);
 const {level,stg,nxt,stgPct}=treeStageInfo(displayPct);
 const top=Math.max(0,...S.habits.map(streak));
 const modeNote=treeMode==='shed'?'Autumn preview · all leaves shedding':treeMode==='bloom'?'Full bloom preview · golden canopy':`Live · ${gs.done}/${gs.total} today`+(gs.hasHistory?` · ${Math.round(gs.momentum*100)}% 14d rhythm`:'');
 svg.dataset.level=treeMode==='shed'?0:treeMode==='bloom'?4:level;
 svg.dataset.mode=treeMode;
 const setT=(k,v)=>{const el=app.querySelector(`[data-t="${k}"]`);if(el)el.textContent=v};
 setT('mode-note',modeNote);
 setT('plate-stage',`${stg[1]} · ${displayPct}%`);
 setT('stage-name',stg[1]);
 setT('today-pct',`${pctToday}% today`);
 setT('stage-desc',stg[2]+'.');
 setT('stage-next',nxt?`${Math.max(0,nxt[0]-displayPct)}% more to reach ${nxt[1]}`:'Radiant full bloom reached');
 setT('canopy-note',treeMode==='live'&&gs.hasHistory?`Canopy blends ${Math.round(gs.momentum*100)}% recent rhythm with ${pctToday}% today.`:'');
 setT('grown-today',`${gs.done}/${gs.total}`);
 setT('top-streak',`${top}${top==1?' day':' days'}`);
 const bar=app.querySelector('[data-t="stage-bar"]');if(bar)bar.style.width=stgPct+'%';
 app.querySelectorAll('[data-a="tmode"]').forEach(b=>b.classList.toggle('on',b.dataset.i===treeMode));
 const tk=gs.tk,dToday=get(tk);
 app.querySelectorAll('.fuel-item[data-a="tree-tick"]').forEach(b=>{
  const done=dToday.h.includes(S.habits[+b.dataset.i]);
  b.classList.toggle('done',done);
  b.setAttribute('aria-pressed',String(done));
  const dot=b.querySelector('.fuel-dot');if(dot)dot.textContent=done?'✓':'';
 });
 app.querySelectorAll('.fuel-item[data-a="tree-task"]').forEach(b=>{
  const t=S.tasks[+b.dataset.i],done=!!(t&&t.d);
  b.classList.toggle('done',done);
  b.setAttribute('aria-pressed',String(done));
  const dot=b.querySelector('.fuel-dot');if(dot)dot.textContent=done?'✓':'';
  const lbl=b.querySelector('span:nth-child(2)');if(lbl)lbl.classList.toggle('done',done);
 });
 syncSelLimb();
 app.querySelectorAll('[data-limb]').forEach(g=>{
  const idx=+g.dataset.limb;
  g.classList.toggle('sel',selLimb===idx);
  g.classList.toggle('dim',selLimb>=0&&selLimb!==idx);
 });
 const insp=document.getElementById('tree-inspector');if(insp)insp.innerHTML=treeInspectorHTML(first,ks);
 const hint=app.querySelector('[data-t="tree-hint"]');if(hint)hint.hidden=selLimb>=0;
 if(typeof updateTree3D==='function')updateTree3D(gs.ratio);
}
function tree(){
 syncSelLimb();
 const first=Object.keys(S.days).sort()[0],ks=last(treeSpan).filter(k=>first&&k>=first);
 const gs=growthStats();
 const pctToday=Math.round(gs.liveRatio*100);
 const displayPct=Math.round(gs.ratio*100);
 const {stg,nxt,stgPct}=treeStageInfo(displayPct);
 const top=Math.max(0,...S.habits.map(streak));

 const fuelHabits=S.habits.map((h,i)=>{const d=get(gs.tk).h.includes(h);return `<button type="button" class="fuel-item ${d?'done':''}" data-a="tree-tick" data-i="${i}" aria-pressed="${d}"><span class="fuel-dot">${d?'✓':''}</span><span>${esc(h)}</span><span class="fuel-kind">Habit</span></button>`}).join('');
 const fuelTasks=gs.tAll.map(t=>{const idx=S.tasks.indexOf(t);return `<button type="button" class="fuel-item ${t.d?'done':''}" data-a="tree-task" data-i="${idx}" aria-pressed="${!!t.d}"><span class="fuel-dot">${t.d?'✓':''}</span><span class="${t.d?'done':''}">${esc(t.t)}</span><span class="fuel-kind">Task</span></button>`}).join('');

 const modeNote=treeMode==='shed'?'Autumn preview · all leaves shedding':treeMode==='bloom'?'Full bloom preview · golden canopy':`Live · ${gs.done}/${gs.total} today`+(gs.hasHistory?` · ${Math.round(gs.momentum*100)}% 14d rhythm`:'');
 const canopyNote=treeMode==='live'&&gs.hasHistory?`Canopy blends ${Math.round(gs.momentum*100)}% recent rhythm with ${pctToday}% today.`:'';
 const curModel=typeof currentTreeModel==='function'?currentTreeModel():'sakura';
 const modelBar=typeof TREE_MODELS!=='undefined'?`<div class="tree-mode-bar" role="group" aria-label="Tree model" style="margin-bottom:6px">${TREE_MODELS.map(([k,l])=>`<button type="button" class="${curModel===k?'on':''}" data-a="tmodel" data-i="${k}" aria-pressed="${curModel===k}">${l}</button>`).join('')}</div>`:'';
 const plateContent=curModel!=='svg'&&typeof window.THREE!=='undefined'?`<div id="tree3d-host" class="tree3d-host" role="img" aria-label="Interactive 3D ${curModel} tree — drag to rotate"></div>`:art(ks,gs.ratio);
 return `<div class="eyebrow">Living Canopy</div><h1>Your <i>tree</i></h1><p>Your canopy holds your 14-day rhythm — every ritual and task you finish today adds fresh leaves and blossoms.</p>
 ${modelBar}
 <div class="tree-mode-bar" role="group" aria-label="Canopy preview mode">
  ${[['live','Live'],['shed','Shed leaves'],['bloom','Full bloom']].map(([m,l])=>`<button type="button" class="${treeMode==m?'on':''}" data-a="tmode" data-i="${m}" aria-pressed="${treeMode==m}">${l}</button>`).join('')}
 </div>
 <div class="tree-layout">
  <div class="tree-frame">${plateContent}<div class="tree-plate-cap"><span data-t="mode-note">${modeNote}</span><span data-t="plate-stage">${stg[1]} · ${displayPct}%</span></div><p class="tree-hint" data-t="tree-hint" ${selLimb>=0?'hidden':''}>${curModel==='svg'?'Tap or focus any branch to inspect its streak and 14-day rhythm.':'Drag to rotate your 3D tree. Switch species above anytime.'}</p></div>
  <div class="tree-side">
   <section>
    <div class="tree-stage"><b data-t="stage-name">${stg[1]}</b><small data-t="today-pct">${pctToday}% today</small></div>
    <p style="font-size:12.5px" data-t="stage-desc">${stg[2]}.</p>
    <div class="prog-track" role="progressbar" aria-valuenow="${stgPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Stage progress"><i data-t="stage-bar" style="width:${stgPct}%"></i></div>
    <small data-t="stage-next">${nxt?`${Math.max(0,nxt[0]-displayPct)}% more to reach ${nxt[1]}`:'Radiant full bloom reached'}</small><small data-t="canopy-note" style="display:block;margin-top:6px">${canopyNote}</small>
    <div class="legend-row"><span><i style="background:#8aa876"></i>New leaves</span><span><i style="background:#c97a57"></i>Falling leaves</span><span><i style="background:#f3e5c8"></i>Blossoms</span></div>
   </section>
   <section>
    <h2>Growth fuel</h2>
    <p style="font-size:12.5px;margin-top:-4px">Tick habits or tasks here to watch the canopy respond live.</p>
    <div class="fuel-list">${fuelHabits}${fuelTasks||''}</div>
   </section>
   <section>
    <div class="grid">
     <div class="tile"><b data-t="grown-today">${gs.done}/${gs.total}</b><small>grown today</small></div>
     <div class="tile"><b data-t="top-streak">${top}${top==1?' day':' days'}</b><small>top streak</small></div>
    </div>
    <div id="tree-inspector">${treeInspectorHTML(first,ks)}</div>
   </section>
  </div>
 </div>`}
