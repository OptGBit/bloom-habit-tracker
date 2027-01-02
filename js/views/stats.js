/* ── Bloom Stats View: SVG charts, scrubbing, heatmaps ────────── */

let chartSeq=0;
function chart(v,l,unit,max){
 const top=Math.max(max,1,...v),P=v.map((x,i)=>[10+i*300/Math.max(1,v.length-1),112-x/top*100]);
 const line=P.map((q,i)=>{if(!i)return`M${q}`;const a=P[i-1],m=(a[0]+q[0])/2;return`C${m},${a[1]} ${m},${q[1]} ${q}`}).join('');
 const gid='ag_'+(++chartSeq);
 return `<div class="chart" tabindex="0" role="slider" aria-label="Trend chart, use arrow keys to inspect points" aria-valuemin="1" aria-valuemax="${v.length}" aria-valuenow="${v.length}" data-idx="${v.length-1}" data-v="${v}" data-l="${esc(l.join('|'))}" data-u="${esc(unit)}" data-p="${P.join(' ')}"><p class="read"><b>${esc(v.at(-1))}${esc(unit)}</b> ${esc(l.at(-1))}</p><svg viewBox="0 0 320 120" role="img" aria-label="Trend chart ending at ${esc(v.at(-1))}${esc(unit)}"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--chart-fill)"/><stop offset="1" stop-color="var(--chart-stroke)" stop-opacity="0"/></linearGradient></defs><path d="M10 12H310M10 62H310M10 112H310" stroke="currentColor" opacity=".09" stroke-dasharray="2 4"/><path class="fill" d="${line}L310 112L10 112Z" fill="url(#${gid})"/><path class="line" pathLength="1" d="${line}" fill="none" stroke="var(--chart-stroke)" stroke-width="2" stroke-linecap="round"/><line class="cur" x1="310" x2="310" y1="6" y2="112" stroke="var(--acc)" opacity=".35" stroke-dasharray="2 3"/><circle class="pt" cx="${P.at(-1)[0]}" cy="${P.at(-1)[1]}" r="4.5" fill="var(--bg-elevated)" stroke="var(--chart-stroke)" stroke-width="2"/></svg></div>`;
}
function setChartPoint(c,rawIdx){
 const v=c.dataset.v.split(','),labels=c.dataset.l.split('|'),P=c.dataset.p.split(' ').map(q=>q.split(','));
 const i=Math.max(0,Math.min(v.length-1,rawIdx));
 c.dataset.idx=String(i);
 c.setAttribute('aria-valuenow',String(i+1));
 c.setAttribute('aria-valuetext',`${v[i]}${c.dataset.u} on ${labels[i]}`);
 c.querySelector('.read').innerHTML=`<b>${esc(v[i])}${esc(c.dataset.u)}</b> ${esc(labels[i])}`;
 const k=c.querySelector('.cur'),d=c.querySelector('.pt');
 k.setAttribute('x1',P[i][0]);k.setAttribute('x2',P[i][0]);d.setAttribute('cx',P[i][0]);d.setAttribute('cy',P[i][1]);
}
function scrub(e){
 const c=e.target.closest&&e.target.closest('.chart');if(!c)return;
 const r=c.querySelector('svg').getBoundingClientRect(),v=c.dataset.v.split(','),x=(e.clientX-r.left)/r.width*320;
 setChartPoint(c,Math.round((x-10)/300*(v.length-1)));
}

function habitGridCard(){
 const ks=last(7);
 if(!S.habits.length)return card('Habit grid',`<p class="empty-state">Add a habit on Today to see your 7-day grid.</p>`);
 return `<section><h2>Habit grid</h2><p>Tap a circle to fill in a missed day.</p><div class="wide"><table><tr><th></th>${[6,5,4,3,2,1,0].map(n=>`<th>${ago(n).toLocaleDateString('en',{weekday:'narrow'})}</th>`).join('')}<th>%</th></tr>${S.habits.map((h,i)=>`<tr><td>${esc(h)}</td>${ks.map(k=>{const on=get(k).h.includes(h);return `<td><button type="button" class="dot ${on?'on':''}" data-a="back" data-i="${i}" data-k="${k}" aria-label="${esc(h)} ${k}" aria-pressed="${on}">${on?'✓':''}</button></td>`}).join('')}<td>${Math.round(100*ks.filter(k=>get(k).h.includes(h)).length/7)}%</td></tr>`).join('')}</table></div></section>`;
}

function weekX(){
 const ks=thisWeek(),n=ks.map(k=>S.tasks.filter(t=>t.d&&t.on==k).length),max=Math.max(1,...n),es=ks.map(k=>get(k).e),have=es.filter(v=>v!=null);
 const col=(h,l,i)=>`<div>${l}<i style="height:${h*.8}px"></i>${'MTWTFSS'[i]}</div>`;
 return card('Tasks done this week',n.some(v=>v>0)?`<div class="bars seg">${n.map((v,i)=>col(100*v/max,v,i)).join('')}</div>`:`<p class="empty-state">Complete a task on Today to see weekly momentum.</p>`)
 +card('Energy this week',have.length?`<p>${Math.round(have.reduce((a,b)=>a+b,0)/have.length)}% average</p>${chart(es.map(v=>v||0),['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],'%',100)}`:`<p class="empty-state">Slide today’s energy on Today to track your rhythm.</p>`);
}

let range=30,heatWeeks=12;
function stats(){
 const habitKeys=Object.keys(S.days).filter(k=>keptCount(k)>0);
 const hasHabitData=habitKeys.length>0;
 const first=habitKeys.sort()[0]||iso(new Date()),ks=last(range),mine=ks.filter(k=>k>=first),prev=[...Array(range).keys()].map(i=>iso(ago(range*2-1-i))).filter(k=>k>=first);
 const mean=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0,now=hasHabitData?mean(mine.map(score)):0,diff=hasHabitData&&prev.length?now-mean(prev.map(score)):null;
 const names=ks.map(k=>nice(new Date(k+'T00:00'),{month:'short',day:'numeric'}));
 const tile=(v,u,l)=>`<div class="tile"><b><span data-n="${v}">${v}</span>${u}</b><small>${l}</small></div>`;
 const wd=[1,2,3,4,5,6,0].map(d=>mean(mine.filter(k=>new Date(k+'T00:00').getDay()==d).map(score))),best=Math.max(...wd),day7=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
 const rank=S.habits.map((h,i)=>[h,hasHabitData&&mine.length?Math.round(100*mine.filter(k=>get(k).h.includes(h)).length/mine.length):0,streak(h),i]).sort((a,b)=>b[1]-a[1]);
 const start=plus(mon(),-(heatWeeks-1)*7),heatDays=heatWeeks*7;
 const heat=[...Array(heatDays).keys()].map(i=>{const k=iso(plus(start,i)),sc=score(k);return `<button type="button" class="day-sq ${k==iso(new Date())?'td':''}" style="opacity:${.12+.88*sc/100}" title="${k}: ${sc}%" aria-label="${k}: ${sc}% of habits" data-heat="${k}"></button>`}).join('');
 const hasWater=ks.some(k=>(get(k).w||0)>0);
 const hasMood=last(7).some(k=>!!get(k).m);
 const emptyLine=`<p class="empty-state">Log your first check-in on Today to see trends.</p>`;
 return `<div class="eyebrow">Insights &amp; Trends</div><h1>Stats</h1><p>${!hasHabitData?'Log your first check-in on Today to see trends.':diff==null?'Keep ticking habits each day to build your comparison.':diff>0?`Up ${diff} points on the ${range} days before.`:diff<0?`Down ${-diff} points on the ${range} days before.`:`Level with the ${range} days before.`}</p><div class="row top">${[7,30,90].map(r=>`<button type="button" class="${r==range?'on':''}" data-a="range" data-i="${r}" aria-pressed="${r==range}">${r} days</button>`).join('')}</div>
<section class="grid">${tile(now,'%','consistency')+tile(hasHabitData?mine.filter(k=>score(k)==100).length:0,'','perfect days')+tile(hasHabitData?mine.reduce((a,k)=>a+keptCount(k),0):0,'','habits done')+tile(Math.max(0,...S.habits.map(streak)),'','best streak')}</section>
${card('Habit consistency',hasHabitData?chart(ks.map(score),names,'%',100):emptyLine)}
${card('Your habits, ranked',hasHabitData?rank.map(([h,v,st,i])=>`<div class="rank" style="--f:${FLOWERS[i%5]}"><div class="row"><span>${esc(h)}</span><small>${st}d streak</small><b>${v}%</b></div><u><i style="width:${v}%"></i></u></div>`).join(''):emptyLine)}
${card('Best day of the week',hasHabitData?`<div class="bars week">${wd.map((v,i)=>`<div class="${v&&v==best?'top1':''}">${v}<i style="height:${v*.8}px"></i>${day7[i]}</div>`).join('')}</div>`:emptyLine)}
${card('Your rhythm',`<div class="row" style="margin:0 0 8px;justify-content:space-between"><p style="margin:0">Tap a square to see that day.</p><div class="seg-toggle" role="group" aria-label="Rhythm span"><button type="button" class="${heatWeeks===12?'on':''}" data-a="hweeks" data-i="12" aria-pressed="${heatWeeks===12}">12w</button><button type="button" class="${heatWeeks===24?'on':''}" data-a="hweeks" data-i="24" aria-pressed="${heatWeeks===24}">24w</button></div></div><div class="days heat">${heat}</div><div class="energy-legend"><span>0%</span><i style="opacity:.14"></i><i style="opacity:.5"></i><i style="opacity:.95"></i><span>100%</span></div>`)}
${card('Water',hasWater?chart(ks.map(k=>get(k).w),names,' glasses',goal()):`<p class="empty-state">Log a glass of water on Today to see hydration trends.</p>`)}
${weekX()}
${card('Mood in colors',`<p>Your recent emotional palette across the last 84 days.</p><div class="mood-mosaic">${[...Array(84).keys()].map(i=>{const k=iso(plus(start,i)),m=get(k).m||'';const cls=m=='😄'?'m-great':m=='🙂'?'m-good':m=='😐'?'m-ok':m=='😕'?'m-low':m=='😣'?'m-rough':'';return `<span class="mood-dot ${cls}" title="${k}: ${m||'not logged'}" aria-label="${k}: ${m||'not logged'}"></span>`}).join('')}</div>`)}
${card('Mood',hasMood?`<div class="row">${last(7).map(k=>`<span style="text-align:center;font-size:22px">${esc(get(k).m||'·')}<br><small>${nice(new Date(k+'T00:00'),{weekday:'narrow'})}</small></span>`).join('')}</div>`:`<p class="empty-state">Rate your mood on Today to see your weekly tone.</p>`)}
${habitGridCard()}`;
}
