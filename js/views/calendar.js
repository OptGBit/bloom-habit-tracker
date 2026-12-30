/* ── Bloom Calendar View: week/month & pointer/keyboard DnD ───── */

let wo=0,mo=0,lastTab='',drag=null;

function cal(){
 const E=(S.events||[]).map((e,i)=>({...e,i}));
 const on=k=>E.filter(e=>e.d==k).sort((a,b)=>(a.h||'').localeCompare(b.h||''));
 const todayKey=iso(new Date()),start=plus(mon(),wo*7),endWk=plus(start,6);
 const startKey=iso(start),endWkKey=iso(endWk);
 const m=new Date(new Date().getFullYear(),new Date().getMonth()+mo,1),lead=(m.getDay()+6)%7;
 const defaultDate=iso(new Date())>=iso(m)&&iso(new Date())<=iso(new Date(m.getFullYear(),m.getMonth()+1,0))?todayKey:iso(m);

 const days=[...Array(7).keys()].map(n=>{
  const d=plus(start,n),k=iso(d);
  return `<div class="day ${k==todayKey?'now':''}" data-day="${k}"><button type="button" class="open" data-a="open" data-i="${k}">${nice(d,{weekday:'short',month:'short',day:'numeric'})} ›</button>${on(k).map(e=>`<div class="ev" data-drag="ev:${e.i}"><button type="button" class="grip" aria-label="Move ${esc(e.t)}">⠿</button><span>${e.h?`<b>${esc(e.h)}</b> `:''}${esc(e.t)}</span><button type="button" data-a="xev" data-i="${e.i}" aria-label="Delete ${esc(e.t)}">×</button></div>`).join('')}</div>`;
 }).join('');

 const cells='<span></span>'.repeat(lead)+[...Array(new Date(m.getFullYear(),m.getMonth()+1,0).getDate()).keys()].map(n=>{
  const k=iso(plus(m,n)),inWk=k>=startKey&&k<=endWkKey,cnt=on(k).length;
  return `<button type="button" class="cell ${k==todayKey?'now':''} ${inWk?'in-week':''}" data-day="${k}" data-a="jump" data-i="${k}" aria-label="${nice(plus(m,n),{month:'long',day:'numeric'})}${cnt?', '+cnt+' event'+(cnt===1?'':'s'):''}" aria-pressed="${inWk}">${n+1}<i>${'•'.repeat(Math.min(3,cnt))}</i></button>`;
 }).join('');

 const nav2=(a,t,u)=>`<div class="row"><button type="button" data-a="${a}" data-i="-1" aria-label="Previous ${u}">‹</button><span style="text-align:center;font-family:var(--serif);font-size:21px">${t}</span><button type="button" data-a="${a}" data-i="1" aria-label="Next ${u}">›</button></div>`;
 return `<div class="eyebrow">Schedule</div><h1>Calendar</h1><p>Hold ⠿ and drag a schedule to another day.</p><section><form class="row" data-f="event" style="margin:0"><input type="date" required value="${defaultDate}" aria-label="Date"><input type="time" aria-label="Time"><input type="text" required placeholder="Schedule" aria-label="Schedule"><button type="submit" class="on">Add</button></form></section><section>${nav2('wk','Week of '+nice(start,{month:'short',day:'numeric'}),'week')}${days}</section><section>${nav2('mon',nice(m,{month:'long',year:'numeric'}),'month')}<div class="month">${['M','T','W','T','F','S','S'].map(x=>`<small>${x}</small>`).join('')}${cells}</div></section>`;
}

const arr=k=>({ev:S.events,task:S.tasks,habit:S.habits,goal:S.goals})[k];
function reorder(k,i,j){const a=arr(k);if(j<0||j>=a.length)return;a.splice(j,0,a.splice(i,1)[0])}
function move(e){if(!drag)return;drag.y=e.clientY;drag.ghost.style.transform=`translate(${e.clientX-24}px,${e.clientY-24}px) rotate(1.5deg) scale(1.03)`;
 const t=document.elementFromPoint(e.clientX,e.clientY)?.closest(drag.k=='ev'?'[data-day]':`[data-drag^="${drag.k}:"]`);
 drag.over?.classList.remove('over');drag.over=t;t?.classList.add('over')}
function drop(ok){if(!drag)return;const {k,i,over,ghost,el,timer}=drag;drag=null;clearInterval(timer);ghost.remove();el.classList.remove('lifting');over?.classList.remove('over');
 if(!ok||!over)return;if(k=='ev')S.events[i].d=over.dataset.day;else reorder(k,i,+over.dataset.drag.split(':')[1]);save();draw();toast(k=='ev'?'Moved to '+nice(new Date(over.dataset.day+'T00:00'),{weekday:'long',month:'short',day:'numeric'}):'Order updated')}
document.addEventListener('pointerdown',e=>{scrub(e);const g=e.target.closest('.grip');if(!g)return;e.preventDefault();const el=g.closest('[data-drag]'),[k,i]=el.dataset.drag.split(':'),ghost=el.cloneNode(true);ghost.classList.add('ghost');ghost.style.width=el.offsetWidth+'px';document.body.append(ghost);el.classList.add('lifting');
 drag={el,ghost,k,i:+i,y:e.clientY,timer:setInterval(()=>{if(drag.y<90)scrollBy(0,-10);else if(drag.y>innerHeight-120)scrollBy(0,10)},16)};move(e)});
document.addEventListener('pointermove',e=>{scrub(e);move(e)});
document.addEventListener('pointerup',()=>drop(true));
document.addEventListener('pointercancel',()=>drop(false));
document.addEventListener('keydown',e=>{
 const limb=e.target.closest?.('[data-limb]');
 if(limb&&(e.key=='Enter'||e.key==' ')){e.preventDefault();const idx=+limb.dataset.limb;const name=S.habits[idx];selHabit=selHabit===name?'':name;syncSelLimb();patchTree();if(selHabit)toast(`${selHabit}: ${streak(selHabit)}d streak`);return}
 if(!e.target.classList.contains('grip'))return;const n={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(!n)return;e.preventDefault();const [k,i]=e.target.closest('[data-drag]').dataset.drag.split(':');if(k=='ev'){S.events[i].d=iso(plus(S.events[i].d+'T00:00',n));toast('Moved to '+nice(new Date(S.events[i].d+'T00:00'),{weekday:'short',month:'short',day:'numeric'}))}else{reorder(k,+i,+i+n);toast('Order updated')}save();draw()});
