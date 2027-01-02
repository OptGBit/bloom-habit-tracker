/* ── Bloom Today View: garden SVG, habits, water, timer, tasks ── */

function garden(){
 const W=Math.max(360,Math.round(innerWidth/2.2)),n=S.habits.length,hr=new Date().getHours(),night=hr<6||hr>=19;
 let seed=11;const R=()=>(seed=seed*16807%2147483647)/2147483647,f=v=>v.toFixed(1),R2=(a,b)=>a+R()*(b-a);
 const [top,mid,low]=night?['#0c0d14','#222129','#5c4d42']:hr<10?['#475264','#9f8e82','#e2c39e']:hr<16?['#566b7a','#9fb0b8','#e8e2d5']:['#232533','#6d524c','#c99e75'];
 const stop=(o,c,a=1)=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`,lg=(id,a,b)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stop(0,a)+stop(1,b)}</linearGradient>`,rg=(id,a,b,c)=>`<radialGradient id="${id}" cy=".8" r=".9">${stop(0,a)+stop(.55,b)+stop(1,c)}</radialGradient>`;
 const HUES=[['#78464c','#c4888e','#efd6d2'],['#8f6532','#c9a05d','#f0dfc0'],['#a8a298','#e6e0d4','#fbf8f2'],['#5f5169','#9c8aa6','#dfd6e2'],['#7a3a2d','#bc6f5a','#e8c4b5']];
 const defs=`<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${stop(0,top)+stop(.45,mid)+stop(.7,low)}</linearGradient>`+lg('m1','#5d5a63','#8e837c')+lg('m2','#37393f','#555859')+lg('field','#3e5440','#141d17')+lg('leaf','#8da87d','#284231')+HUES.map((c,i)=>rg('p'+i,c[0],c[1],c[2])).join('')+`<radialGradient id="halo">${stop(0,'#fff3d4',.72)+stop(1,'#fff3d4',0)}</radialGradient><filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter><filter id="far"><feGaussianBlur stdDeviation="1"/></filter>`;
 const sx=W*(night?.24:hr<12?.2:.76),sy=night?38:hr<10||hr>=16?70:34;
 let sky=night?[...Array(70).keys()].map(()=>`<circle cx="${f(R()*W)}" cy="${f(R()*80)}" r="${f(R2(.3,.95))}" fill="#f7efe0" opacity="${f(R2(.2,.85))}"/>`).join(''):'';
 sky+=`<circle cx="${sx}" cy="${sy}" r="36" fill="url(#halo)"/><circle cx="${sx}" cy="${sy}" r="11" fill="${night?'#f3ede2':'#fae6bc'}"/>`+(night?`<g fill="#bdb4a6" opacity=".45"><circle cx="${sx-4}" cy="${sy-2}" r="2.6"/><circle cx="${sx+4}" cy="${sy+4}" r="1.8"/><circle cx="${sx+3}" cy="${sy-5}" r="1.2"/></g>`:'');
 sky+=`<g filter="url(#soft)" fill="#f5efe6" opacity="${night?.08:.38}">`+[.12,.48,.86].map((q,i)=>[...Array(6).keys()].map(k=>`<ellipse cx="${f(W*q+k*13-36+R()*8)}" cy="${f(34+i*11%23+R()*7)}" rx="${f(R2(12,24))}" ry="${f(R2(4,9))}"/>`).join('')).join('')+'</g>';
 const ridge=(y,a,step,fill,o=1)=>{let d=`M0 200V${y}`,last=y;for(let x=0;x<=W+step;x+=step){const v=y+R2(-a,a);d+=`Q${f(x-step/2)} ${f((last+v)/2+R2(-a,a)/2)} ${x} ${f(v)}`;last=v}return `<path d="${d}V200Z" fill="${fill}" opacity="${o}"/>`};
 let trees='';for(let x=-4;x<W+8;x+=R2(5,11)){const h=R2(14,34),b=R2(128,134);let d=`M${f(x)} ${f(b-h)}`;for(let k=1;k<=5;k++)d+=`L${f(x+k*1.5+1.5)} ${f(b-h+h*k/5)}L${f(x+k*.6)} ${f(b-h+h*k/5-1)}`;d+=`L${f(x)} ${f(b)}`;for(let k=5;k>0;k--)d+=`L${f(x-k*.6)} ${f(b-h+h*k/5-1)}L${f(x-k*1.5-1.5)} ${f(b-h+h*k/5)}`;trees+=`<path d="${d}Z" fill="${R()>.5?'#1f2e2b':'#293a35'}"/>`}
 const blades=(count,y0,y1,len,cols,o=1)=>{const g=cols.map(()=>'');for(let k=0;k<count*W/360;k++){const x=R()*W,y=R2(y0,y1),h=R2(len*.5,len),b=R2(-7,7),c=k%cols.length;g[c]+=`M${f(x-1)} ${f(y)}Q${f(x+b*.3)} ${f(y-h*.6)} ${f(x+b)} ${f(y-h)}Q${f(x+b*.3+1)} ${f(y-h*.5)} ${f(x+1.2)} ${f(y)}Z`}return g.map((d,c)=>`<path d="${d}" fill="${cols[c]}" opacity="${o}"/>`).join('')};
 let specks='';for(let k=0;k<W/4;k++){const y=R2(136,166);specks+=`<circle cx="${f(R()*W)}" cy="${f(y)}" r="${f((y-128)/28)}" fill="${['#e8d1cf','#e2c997','#d8d1e0','#f3ede2'][k%4]}" opacity=".7"/>`}
 const leaf=(x,y,a,l)=>`<g transform="translate(${f(x)} ${f(y)}) rotate(${a})"><path d="M0 0C${l*.3} ${-l*.34} ${l*.75} ${-l*.26} ${l} 0C${l*.7} ${l*.2} ${l*.3} ${l*.22} 0 0Z" fill="url(#leaf)"/><path d="M0 0Q${l*.5} ${-l*.06} ${l*.93} 0M${l*.3} -1l${l*.16} ${-l*.12}M${l*.52} -1l${l*.14} ${-l*.1}M${l*.3} 0l${l*.15} ${l*.09}M${l*.52} 0l${l*.13} ${l*.08}" stroke="#c8d9b8" stroke-width=".45" fill="none" opacity=".7"/></g>`;
 const petal=(x,y,a,l,w,i)=>`<path transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})" d="M0 0C${f(-w)} ${f(-l*.3)} ${f(-w)} ${f(-l*.95)} 0 ${f(-l)}C${f(w)} ${f(-l*.95)} ${f(w)} ${f(-l*.3)} 0 0Z" fill="url(#p${i})" stroke="${HUES[i][0]}" stroke-width=".35" stroke-opacity=".6"/>`;
 const ring=(count,l,w,i,turn=0,x=0,y=0)=>[...Array(count).keys()].map(k=>petal(x,y,k*360/count+turn+R2(-6,6),l*R2(.9,1.08),w,i)).join('');
 const dots=(count,r,c,size)=>[...Array(count).keys()].map(k=>{const a=k*2.4,d=r*Math.sqrt(k/count);return `<circle cx="${f(d*Math.cos(a))}" cy="${f(d*Math.sin(a))}" r="${size}" fill="${c}"/>`}).join('');
 const bloom=[
  ()=>ring(7,15,8,0)+ring(6,11.5,7,0,26)+ring(5,8,5.5,0,10)+ring(3,5,3.6,0,50)+`<circle r="1.6" fill="#6e363c"/>`,
  ()=>petal(-2,8,-22,23,8,1)+petal(2,8,22,23,8,1)+petal(0,9,0,23,9.5,1)+petal(-3,9,-12,15,6,1),
  ()=>`<g transform="scale(1 .82)">${ring(17,16,2.8,2)+ring(13,13,2.6,2,12)}<circle r="5" fill="#b89049"/>${dots(34,4.6,'#e8cc8f',.8)}</g>`,
  ()=>[...Array(34).keys()].map(k=>{const t=k/34,x=(k%3-1)*(1.5+t*3.6),y=-20+t*34;return petal(x,y,(k%3-1)*48+R2(-12,12),R2(5,7),3,3)}).join(''),
  ()=>`<g transform="scale(1 .86)">${ring(5,16,13,4)+ring(5,9,8,4,36)}<circle r="4.6" fill="#2a1d19"/>${dots(16,7,'#3d2820',1)+dots(10,3.5,'#e0c285',.6)}</g>`];
 let front='';S.habits.forEach((name,i)=>{const on=get(cur()).h.includes(name),k=i%5,x=W*(i+.5)/n+R2(-4,4),g=Math.min(streak(name),14),y=146-g*3.6-(i%3)*9,lean=R2(-9,9),size=Math.min(1.15,W/n/40)*(.85+g/45);
  const stem=`<path d="M${f(x-1.8)} 188C${f(x+lean-1.6)} 172 ${f(x-lean-1)} ${f(y+26)} ${f(x-.6)} ${f(y)}L${f(x+.8)} ${f(y)}C${f(x-lean+1.4)} ${f(y+26)} ${f(x+lean+2)} 172 ${f(x+1.8)} 188Z" fill="url(#leaf)"/>`;
  const head=on?bloom[k]():`<path d="M0 -13C7 -7 7 3 0 6C-7 3 -7 -7 0 -13Z" fill="url(#p${k})"/><path d="M0 7C-9 3 -6 -5 -4 -8C-3 -1 -1 0 0 -4C1 0 3 -1 4 -8C6 -5 9 3 0 7Z" fill="url(#leaf)"/>`;
  front+=`<g class="plant" style="animation-delay:-${i*.8}s">${stem+leaf(x,170,-150+R2(-8,8),R2(19,25))+leaf(x+lean*.2,162,-32+R2(-8,8),R2(18,24))}<g transform="translate(${f(x)} ${f(y)}) rotate(${f(lean)}) scale(${f(size)})">${head}</g></g>`});
 const flies=night?[...Array(14).keys()].map(()=>{const x=f(R()*W),y=f(R2(95,170));return `<g class="tw"><circle cx="${x}" cy="${y}" r="4" fill="url(#halo)"/><circle cx="${x}" cy="${y}" r="1" fill="#f3dfb0"/></g>`}).join(''):'';
 const wing=(c,y,d)=>`<g class="fly" style="animation-delay:-${d}s"><g transform="translate(${W*.3+d*20} ${y})"><g class="flap"><path d="M0 0C-9 -11 -14 -2 -2 1C-10 6 -5 11 0 3C5 11 10 6 2 1C14 -2 9 -11 0 0Z" fill="${c}"/></g><path d="M0 -3V5" stroke="#2a221c" stroke-width="1.2"/></g></g>`;
 const alive=night?`<path class="comet" d="M${W*.55} 14l34 13" stroke="#f3e6cc" stroke-width="1.1" stroke-linecap="round"/>`:wing('#d4b072',92,2)+wing('#b5c1c9',70,9);
 return `<svg viewBox="0 0 ${W} 200" role="img" aria-label="Your habit garden showing ${score(cur())}% in bloom"><defs>${defs}</defs><rect width="${W}" height="200" fill="url(#sky)"/>${sky}<g filter="url(#far)">${ridge(100,15,46,'url(#m1)',.8)+ridge(115,9,38,'url(#m2)')}</g>${trees}${ridge(134,3,60,'url(#field)')}${specks}${blades(240,146,184,13,['#3d5e43','#2b4733','#537352'])}${front}${blades(230,190,204,30,['#193022','#24402d','#12241a'])}<g filter="url(#far)">${blades(22,203,206,46,['#0d1a12'],.9)}</g>${flies}${alive}${night?`<rect width="${W}" height="200" fill="#171411" opacity=".18" style="pointer-events:none"/>`:''}</svg>`}

/* ── Persistent Focus Timer (F11) ──────────────────────────────── */
const TIMER_KEY=KEY+'-timer';
let edit=false,editTask=-1,editHabit=-1,showWaterGoal=false;
let timerDur=1500,end=0,left=1500,shown=0;
try{
 const t=JSON.parse(localStorage.getItem(TIMER_KEY)||'null');
 if(t&&typeof t==='object'){
  timerDur=Math.max(60,+t.dur||1500);
  end=+t.end||0;
  left=t.left!=null?Math.max(0,+t.left):timerDur;
  if(end&&Date.now()>=end){end=0;left=timerDur}
 }
}catch(e){}
function saveTimer(){
 try{localStorage.setItem(TIMER_KEY,JSON.stringify({dur:timerDur,end,left}))}catch(e){}
}
const goal=()=>S.goal||8;
const level=()=>Math.min(100,Math.round(100*get(cur()).w/goal()));
const secs=()=>end?Math.max(0,Math.ceil((end-Date.now())/1000)):left;
const clock=()=>String(secs()/60|0).padStart(2,'0')+':'+String(secs()%60).padStart(2,'0');
const pct=()=>Math.max(0,Math.min(100,100*(1-secs()/Math.max(1,timerDur))));
setInterval(()=>{
 if(!end)return;
 const over=Date.now()>=end,c=document.getElementById('clock'),fr=document.getElementById('fring');
 if(c){c.textContent=clock();if(fr)fr.style.setProperty('--p',pct()+'%')}
 if(over){
  end=0;left=timerDur;saveTimer();
  if(navigator.vibrate)navigator.vibrate(400);
  toast('Focus session complete — take a slow breath.');
  if(c){c.textContent='Done';const go=document.getElementById('go');if(go){go.textContent='Start';go.classList.add('on')}}
 }
},500);

const MOODS=[['😞','Rough'],['😕','Low'],['😐','Okay'],['🙂','Good'],['😄','Great']];
function datebar(){return `<div class="row top datebar"><button type="button" data-a="day" data-i="-1" aria-label="Previous day">‹</button><button type="button" data-a="day" data-i="0">${off?'Back to today':'Today'}</button><button type="button" data-a="day" data-i="1" aria-label="Next day">›</button></div>`}

function today(){
 const d=get(cur()),done=S.habits.filter(h=>d.h.includes(h)).length;
 const targetCount=d.gentle?Math.min(3,S.habits.length):S.habits.length;
 const gentlePill=`<button type="button" class="gentle-pill ${d.gentle?'on':''}" data-gentle aria-pressed="${!!d.gentle}" style="margin-left:10px">${d.gentle?'✦ Gentle day · 3 count':'Make today gentle'}</button>`;
 const ev=(S.events||[]).map((e,i)=>({...e,i})).filter(e=>e.d>=cur()).sort((a,b)=>a.d.localeCompare(b.d));
 const isSunday=shownDay().getDay()===0;
 const wk=thisWeek()[0],rDone=(S.reset||{})[wk]||[];

 const habitsCard=`<section id="habits"><h2>Habits</h2>
  <div class="grid">${S.habits.map((h,i)=>{
   const st=streak(h),on=d.h.includes(h);
   return `<div class="habit-wrap" data-drag="habit:${i}"><button type="button" class="habit ${on?'on':''}" data-a="habit" data-i="${i}" aria-pressed="${on}">${esc(h)}<div class="habit-meta">${habitStage(st)}<small>${st}d streak</small></div></button><button type="button" class="grip" aria-label="Drag to reorder ${esc(h)}">⠿</button></div>`;
  }).join('')}</div>
  <form class="row" data-f="habit"><input type="text" required aria-label="New habit" placeholder="Plant another habit…"><button type="submit">Plant</button></form>
  ${S.habits.length?`<div class="row"><span></span><button type="button" data-a="edit">${edit?'Done managing':'Manage habits'}</button></div>`:''}
  ${edit?S.habits.map((h,i)=>editHabit===i
   ?`<form class="row" data-f="ren-habit" data-i="${i}"><input type="text" class="task-edit-input" required value="${esc(h)}" aria-label="Rename habit"><button type="submit" class="on">Save</button><button type="button" data-a="cancel-edit">Cancel</button></form>`
   :`<div class="row"><span>${esc(h)}</span><button type="button" class="edit-mini" data-a="start-h-edit" data-i="${i}" aria-label="Rename ${esc(h)}">Edit</button><button type="button" data-a="drop" data-i="${i}">Remove</button></div>`).join(''):''}
 </section>`;

 const tasksCard=`<section><h2>To-do</h2>
  <div id="today-tasks">${S.tasks.map((t,i)=>t.d&&t.on&&t.on<cur()?'':editTask===i
   ?`<form class="row" data-f="ren-task" data-i="${i}" data-drag="task:${i}"><input type="text" class="task-edit-input" required value="${esc(t.t)}" aria-label="Edit task"><button type="submit" class="on">Save</button><button type="button" data-a="cancel-edit">Cancel</button></form>`
   :`<div class="row" data-drag="task:${i}"><button type="button" class="grip" aria-label="Drag to reorder ${esc(t.t)}">⠿</button><label class="check-lbl"><input type="checkbox" data-a="task" data-i="${i}" ${t.d?'checked':''} aria-label="Mark ${esc(t.t)} done"><span class="${t.d?'done':''}">${esc(t.t)}</span></label><button type="button" class="edit-mini" data-a="start-t-edit" data-i="${i}" aria-label="Edit ${esc(t.t)}">✎</button><button type="button" class="tx-del" data-a="del" data-i="${i}" aria-label="Delete ${esc(t.t)}">×</button></div>`).join('')||'<p class="empty-state">Add the first thing on your mind.</p>'}
  <form class="row" data-f="task"><input type="text" required aria-label="New task" placeholder="New task"><select aria-label="Time of day"><option>Morning</option><option>Afternoon</option><option>Evening</option></select><button type="submit">Add task</button></form></div>
 </section>`;

 const waterCard=`<section><h2>Water: ${d.w} of ${goal()} glasses</h2>
  <div class="cup" role="img" aria-label="${d.w} of ${goal()} glasses (${level()}%)"><i id="water" style="height:${shown}%"></i><b>${level()}%</b></div>
  <p style="text-align:center">${d.w>=goal()?'Goal reached. Well done.':goal()-d.w+' to go'}</p>
  <div class="row center"><button type="button" data-a="water" data-i="-1">Undo</button><button type="button" class="on" data-a="water" data-i="1">Drink a glass</button></div>
  <div class="row center" style="margin-top:6px"><button type="button" class="link-toggle" data-a="toggle-wgoal" aria-expanded="${showWaterGoal}">${showWaterGoal?'Hide goal':'Edit daily goal'}</button></div>
  ${showWaterGoal?`<label class="row center">Daily goal <input type="number" inputmode="numeric" min="1" max="30" value="${goal()}" data-goal> glasses</label>`:''}
 </section>`;

 const moodCard=`<section><h2>How do you feel?</h2>
  <div class="row">${MOODS.map(([m,label])=>`<button type="button" class="${d.m==m?'on':''}" data-a="mood" data-i="${m}" aria-label="Mood: ${label}" aria-pressed="${d.m==m}" title="${label}">${m}</button>`).join('')}</div>
  <label class="row" style="margin-top:14px"><small style="text-transform:uppercase;letter-spacing:.12em;min-width:56px">Energy</small><input type="range" min="0" max="100" step="5" value="${d.e??50}" data-energy aria-label="Energy"><b>${d.e==null?'–':d.e+'%'}</b></label>
 </section>`;

 const timerCard=`<section><h2>Focus timer</h2>
  <div class="ring" id="fring" style="--a:#d6a98a;--b:#8f6048;--p:${pct()}%"><b id="clock">${clock()}</b><small>Deep work</small></div>
  <div class="timer-presets" role="group" aria-label="Timer duration">${[15,25,45].map(m=>`<button type="button" class="${timerDur===m*60?'on':''}" data-a="tdur" data-i="${m}">${m}m</button>`).join('')}</div>
  <div class="row center"><button type="button" id="go" data-a="timer" class="${end?'':'on'}">${end?'Pause':'Start'}</button><button type="button" data-a="reset">Reset</button></div>
 </section>`;

 const affCard=`<details class="fold-card"><summary>Daily affirmation</summary><div class="fold-body">
  <div class="row" style="margin-top:0"><input type="text" id="aff" aria-label="Daily affirmation" placeholder="I show up consistently." value="${esc(S.aff||'')}"></div>
  <div class="row" style="margin-top:8px"><button type="button" class="link-toggle" data-aff>New affirmation</button></div>
 </div></details>`;

 const journalCard=card('Journal',`<textarea data-journal rows="4" aria-label="Journal" placeholder="How did today go?">${esc(d.j||'')}</textarea>`);

 const comingUpCard=`<details class="fold-card" ${ev.length?'open':''}><summary>Coming up${ev.length?` (${ev.length})`:''}</summary><div class="fold-body">${ev.slice(0,5).map(e=>`<div class="row"><b>${new Date(e.d+'T00:00').toLocaleDateString('en',{month:'short',day:'numeric'})}</b><span>${esc(e.t)}</span><button type="button" class="tx-del" data-a="xev" data-i="${e.i}" aria-label="Delete ${esc(e.t)}">×</button></div>`).join('')}<form class="row" data-f="event"><input type="date" required value="${cur()}" aria-label="Date"><input type="text" required placeholder="Event" aria-label="Event"><button type="submit">Add</button></form></div></details>`;

 const careItems=['Slow morning','Quiet stretch','Read for pleasure','Evening reset'];
 const careDone=(S.care=S.care||{})[cur()]||[];
 const careCard=`<details class="fold-card" ${careDone.length?'open':''}><summary>Your care tray${careDone.length?` (${careDone.length}/${careItems.length})`:''}</summary><div class="fold-body"><div class="care-tray">${careItems.map(c=>`<button type="button" class="care-tile ${careDone.includes(c)?'on':''}" data-a="care-toggle" data-i="${esc(c)}" aria-pressed="${careDone.includes(c)}"><b>${esc(c)}</b><small>${careDone.includes(c)?'Completed':'Make time'}</small></button>`).join('')}</div><div class="row center" style="margin-top:10px"><button type="button" class="link-toggle" data-a="care-pick">Pick one for me</button></div></div></details>`;

 const sl=+(d.s||0),slPct=Math.min(1,sl/8),slLen=Math.round(slPct*126);
 const sleepArc=`<div class="sleep-arc"><svg viewBox="0 0 120 72" role="img" aria-label="Sleep ${sl} of 8 hours"><path d="M12 62 A48 48 0 0 1 108 62" fill="none" stroke="var(--ring-bg)" stroke-width="8" stroke-linecap="round"/><path d="M12 62 A48 48 0 0 1 108 62" fill="none" stroke="var(--acc)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${slLen} 160"/><text x="60" y="54" text-anchor="middle" font-family="var(--serif)" font-size="24" fill="var(--ink)">${sl?sl+'h':'–'}</text><text x="60" y="68" text-anchor="middle" font-size="9" fill="var(--dim)">${sl>=8?'Goal reached':'8h goal'}</text></svg></div>`;
 const paceCard=`<details class="fold-card" ${d.gentle||d.s?'open':''}><summary>Sleep and pace</summary><div class="fold-body">${sleepArc}<div class="row" style="margin-top:4px"><button type="button" data-sleep="-0.5" aria-label="Less sleep">−</button><span style="text-align:center">${d.s?d.s+' hours slept':'Log your sleep'}</span><button type="button" data-sleep="0.5" aria-label="More sleep">+</button></div><div class="row center"><button type="button" class="${d.gentle?'on':''}" data-gentle aria-pressed="${!!d.gentle}">${d.gentle?'Gentle day active':'Make it a gentle day'}</button></div>${d.gentle?'<p style="text-align:center">Gentle day: 3 habits bloom today and streaks are protected.</p>':''}</div></details>`;

 const resetCard=isSunday?card('Sunday reset',['Review last week','Plan next week','Tidy my space','Prep meals and clothes'].map((t,i)=>`<label class="check-lbl"><input type="checkbox" data-reset="${i}" ${rDone.includes(i)?'checked':''}><span>${t}</span></label>`).join('')+`<div class="row center"><button type="button" class="link-toggle" data-a="go-review">Open full weekly review ›</button></div>`):'';

 return `<div class="eyebrow">Daily Rituals</div><h1>${off?shownDay().toLocaleDateString('en',{weekday:'long'}):new Date().getHours()<12?'Good morning':new Date().getHours()<18?'Good afternoon':'Good evening'}</h1><p>${shownDay().toLocaleDateString('en',{weekday:'long',month:'long',day:'numeric'})} — ${done} of ${targetCount} in bloom.${gentlePill}</p><div class="today-bar" role="progressbar" aria-valuenow="${score(cur())}" aria-valuemin="0" aria-valuemax="100" aria-label="Daily progress"><i style="width:${score(cur())}%"></i></div><div id="garden">${garden()}</div>
 <div class="today-grid">
  <div class="today-col">${habitsCard}${tasksCard}${waterCard}</div>
  <div class="today-col">${moodCard}${timerCard}${journalCard}${careCard}${affCard}${comingUpCard}${paceCard}${resetCard}</div>
 </div>`;
}
function todayX(){return ''}
const extras=()=>'';
