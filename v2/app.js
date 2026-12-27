'use strict';
const $ = q => document.querySelector(q);
const page = $('#page'), info = $('#info');
const games = [
 ['sort','回收接力赛','Sorting Relay',30,'垃圾分类','Recycling'],
 ['carbon','两步减碳挑战','Carbon Challenge',20,'蔬食减碳','Plant-based meals'],
 ['waste','邻里小饭堂',"Neighbourhood Café",40,'珍惜食物','Food waste']
];
const svg = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${path}</svg>`;
const arrow=svg('<path d="M4 12h16M13 5l7 7-7 7"/>');
const clock=svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>');
const book=svg('<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1V20"/>');
const check=svg('<path d="M4 12l5 5L20 6"/>');
const bi=(z,e)=>`<span>${z}</span><span lang="en">${e}</span>`;
const image=(src,cls='')=>`<img class="${cls}" alt="" src="${window.bundled?.images[src]||'assets/'+src+'.svg'}">`;
const pair=(z,e)=>`<p>${bi(z,e)}</p>`;
const sourceLinks=arr=>arr.map(x=>`<a class="reference" target="_blank" rel="noopener noreferrer" href="${x.url}"><span>${bi(x.zh,x.en)}</span>↗</a>`).join('');
let items, science, game, round=[],  offline=false;
const routes={blue:['混合回收','Blue bin'],general:['一般垃圾','General waste'],battery:['电池回收点','Battery point']};
function popup(z,e,content){
 $('#dialogbody').innerHTML=`<h2 id="dialog-title">${bi(z,e)}</h2>${content}`;
 info.showModal();info.scrollTop=0;
}
info.onclick=e=>{if(e.target===info){let b=info.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)info.close()}};
$('#zoom').onclick=()=>$('#zoom').setAttribute('aria-pressed',document.documentElement.classList.toggle('large'));
function focusPage(){window.scrollTo(0,0);page.focus({preventScroll:true})}
function home(){
 document.body.className='home';
 page.innerHTML=`<div class="intro"><h1>永续生活小实验室</h1><div lang="en">Sustainable Living Lab</div></div>
 <div class="cards">${games.map(([id,zh,en,sec])=>`<a class="card ${id}" href="#${id}">
 <span class="time">${medals.has(id)?'★ 已通关 · Cleared':clock+' '+sec+' 秒 · '+sec+'s'}</span>${image(id,'art')}
 <div class="name">${bi(zh,en)}</div>
 <div class="play"><span>开玩 <span lang="en">Play</span></span>${arrow}</div>
 </a>`).join('')}</div>
 <div class="foot"><button id="refs">${book} 知识来源 <span lang="en">Sources</span></button></div>`;
 $('#refs').onclick=()=>popup('知识来源','Sources',games.map(([id,z,e])=>`<details><summary>${bi(z,e)}</summary>${id==='sort'?sourceLinks(items):sourceLinks(science[id].sources)}</details>`).join('')+
 pair('独立社区科普试作 · 新加坡','Independent community project · Singapore')+
 `<p id="offline">${offlineStatus()}</p>`);
}
function offlineStatus(){return offline?bi('已可离线玩 · 外部资料需联网','Ready offline · Source links require internet'):bi('首次打开请保持联网，等候离线缓存。','Stay connected on first visit to cache all games.')}
function shuffle(xs){
 let a=xs.slice();
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
function shell(content){
 let [,zh,en,,topic,subject]=games.find(g=>g[0]===game);
 document.body.className='inside '+game;
 page.innerHTML=`<section class="board"><div class="gamebar"><a href="#home">${arrow} 首页 Home</a><strong>${topic} · ${subject}</strong></div>
 <h1 class="title">${bi(zh,en)}</h1>${content}</section>`;
}
function bar(z,e,num,max,index){
 return `<div class="bar"><div><span>${z} <span lang="en">${e}</span></span><b>${num} g</b></div><div class="track"><i style="width:${100*num/max}%;animation-delay:${index*560}ms"></i></div></div>`
}
function deep(){
 if(game==='sort')return pair('新加坡的普通蓝桶混合收集纸张、塑料、金属和玻璃。每种物品还有不同的要求。本题假设社区没有厨余专收。','Singapore’s blue bins take suitable paper, plastic, metal and glass together. Check each item. Assume no separate food waste collection here.')+sourceLinks(round);
 if(game==='waste')return pair('勺数来自模拟聚餐。买菜前看看库存，开饭前先问食量。分批准备，提供大小份，能减少多备和吃不完的饭菜。','These scoop counts are illustrative. Check supplies before shopping, ask about appetites, cook in batches and offer different portions.')+sourceLinks(science.waste.sources);
 const c=science.carbon;
 return pair('从农业投入到零售，比较 100 克主料，不含烹调和配菜。运输归零只是假设，其他环节不变。不是本地实测。','Global estimates from agricultural inputs to retail, excluding cooking and sides. Zero transport is hypothetical, with all else fixed. No local measurements.')+
 `<h3>${bi('禽肉足迹从哪里来？','Poultry footprint per 100 g')}</h3>${c.stages.map(x=>`<div class="data"><span>${x.zh} · ${x.en}</span> <b>${Math.round(x.value*100)} g</b></div>`).join('')}`+
 pair('各项取整后合计与总表相差 1 克。CO₂e 将不同温室气体的影响换算成二氧化碳当量。','Rounding gives a 1 g difference. CO₂e compares the warming effect of different gases in equivalent amounts of CO₂.')+
 `<h3>${bi('同样提供 20 克蛋白质呢？','For 20 g of protein each')}</h3>${bar('禽肉','Poultry',Math.round(c.per100gProtein.poultry*200),1140,0)+bar('豆腐','Tofu',Math.round(c.per100gProtein.tofu*200),1140,1)}<small>g CO₂e · Poore &amp; Nemecek (2018), processed by Our World in Data</small>`+sourceLinks(c.sources);
}

// Original instrumental loop and three recorded effects. No sound until the first gesture.
const sound={music:true,sfx:true}, decoded={}, tracks={};
let ctx, loop, active=false;
try{Object.assign(sound,JSON.parse(localStorage.getItem('lab2-audio')||'{}'))}catch{}
function soundStatus(){
 for(const k of ['music','sfx'])$('#'+k).setAttribute('aria-pressed',sound[k])
}
function music(){
 if(!ctx)return;
 if(loop&&(!sound.music||document.hidden)){loop.stop();loop=null}
 if(!loop&&active&&sound.music&&!document.hidden&&decoded.garden){
  loop=play('garden',.26,1,true)
 }
}
function play(name,volume,rate=1,repeating=false){
 if(!ctx||!decoded[name]||(!sound.sfx&&!repeating)||document.hidden)return;
 let source=ctx.createBufferSource(), gain=ctx.createGain();
 source.buffer=decoded[name];source.loop=repeating;source.playbackRate.value=rate;
 gain.gain.value=volume;source.connect(gain).connect(ctx.destination);source.start();return source
}
function enable(){
 if(!ctx){
  const Engine=window.AudioContext||window.webkitAudioContext;
  if(!Engine)return;
  ctx=new Engine();
  for(const name of ['tap','oops','win','garden']){
   tracks[name]=fetch(window.bundled?.audio[name]||'assets/'+name+'.mp3').then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(buf=>{decoded[name]=buf;music()}).catch(()=>null);
  }
 }
 if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 active=true;music()
}
soundStatus();
document.addEventListener('visibilitychange',music);
window.addEventListener('pagehide',()=>{active=false;music()});
window.addEventListener('pageshow',e=>{if(e.persisted&&ctx){active=true;music()}});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#music,#sfx'))enable()},{passive:true});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a,summary');if(!b)return;
 if(['music','sfx'].includes(b.id)){
  sound[b.id]=!sound[b.id];soundStatus();
  try{localStorage.setItem('lab2-audio',JSON.stringify(sound))}catch{}
 }
 enable();
 if(!b.matches('[data-bin],#serve,[data-tray]'))tracks.tap?.then(()=>play('tap',.44));
},true);
$('#help').onclick=()=>popup('玩法 · 版本二','How to play · V2',
 pair('回收接力赛：拖到正确去处，或点下方按钮。6 件分对 5 件就过关。','Sorting Relay · Drag or tap a destination. Sort 5 out of 6 correctly.')+
 pair('两步减碳：四盘鸡饭各有不同分量。一次换豆腐，一次让另一盘运输零排放，想办法达标。','Carbon · Swap one portion to tofu and remove transport emissions from another. Beat the target.')+
 pair('邻里小饭堂：记下每位客人的饭量，点碗加饭。三桌中配对两桌过关，不限时。','Café · Remember each order and tap bowls to serve. Match 2 of 3 tables. No timer.')+
 pair('♫ 控制音乐，喇叭控制音效。只在这台设备保存声音偏好。','♫ controls music. The speaker controls effects. Only sound preferences are saved locally.'));
let state;
const medals=new Set();
const note=(z,e,kind='good')=>`<div class="notice ${kind}" role="status">${bi(z,e)}</div>`;
const heading=(z,e)=>`<h2>${bi(z,e)}</h2>`;
function action(id,z,e,cls='primary'){return `<button id="${id}" class="${cls}">${z} · ${e}</button>`}
function show(body){
 shell(body);focusPage()
}
function finish(won,z,e,learn,extra=''){
 state.ended=true;if(won)medals.add(game);
 play(won?'win':'oops',.62);
 show(`<div class="badge ${won?'':'try'}">${won?'★ 挑战成功 · You did it!':'再试一次 · Try again'}</div>${heading(z,e)}${learn}
 <div class="again">${action('replay','再玩','Replay')}<a class="primary secondary" href="#home">换一款 · Games</a></div>${extra}
 <details><summary>${bi('资料来源与延伸阅读','Sources and further reading')}</summary>${deep()}</details>`)
}
function start(){
 game=location.hash.slice(1);
 if(game==='sort'){
  round=shuffle(['blue','general','battery'].map(bin=>shuffle(items.filter(x=>x.bin===bin))[0]));
  round=shuffle([...round,...shuffle(items.filter(x=>!round.includes(x))).slice(0,3)]);
  state={i:0,score:0,combo:0,best:0,miss:[]};sorting()
 }else if(game==='carbon'){
  const sizes=shuffle([60,80,100,120,140]).slice(0,4);
  state={sizes,swaps:[],stock:sizes.slice().sort((a,b)=>b-a)[Math.floor(Math.random()*3)]};puzzle()
 }else if(game==='waste'){
  state={i:0,score:0,over:0,under:0};newTable()
 }else{state={};home()}
}
const bins=['blue','general','battery'];
function binPic(k){
 if(k==='battery')return image('items/battery');
 return svg(`<path d="M5 8h14l-1 13H6z" fill="${k==='blue'?'#5abeff':'#9ebd9c'}"/><path d="M3 5h18M9 5V3h6v2M10 11v6m4-6v6"/>`)
}
function sorting(){
 const s=state,x=round[s.i];s.busy=false;
 show(`<div class="meter"><b>${s.i+1} / 6</b><span>★ ${s.score} / 6</span><b>连对 Streak ×${s.combo}</b></div>
 <div class="belt"><div id="parcel">${image('items/'+x.id)}</div>
 ${heading(x.zh,x.en)}</div>
 <div id="event"><div class="hint">拖到正确去处，或点选 · Drag or tap</div></div>
 <div class="bins">${bins.map(k=>`<button data-bin="${k}">${binPic(k)}${bi(...routes[k])}</button>`).join('')}</div>
 <div id="follow"><small>分对 5 件就过关 · Get 5 right to win</small></div>`);
 const box=$('#parcel');let origin,over;
 box.onpointerdown=e=>{
  if(s.busy||origin)return;
  box.setPointerCapture(e.pointerId);origin=[e.clientX,e.clientY,e.pointerId];box.classList.add('held')
 };
 box.onpointermove=e=>{
  if(!origin||origin[2]!==e.pointerId)return;
  box.style.transform=`translate(${e.clientX-origin[0]}px,${e.clientY-origin[1]}px) rotate(6deg)`;
  over?.classList.remove('target');over=document.elementsFromPoint(e.clientX,e.clientY).find(t=>t.matches('[data-bin]'));over?.classList.add('target')
 };
 box.onpointercancel=box.onpointerup=e=>{
  if(!origin||origin[2]!==e.pointerId)return;
  const b=e.type==='pointerup'&&document.elementsFromPoint(e.clientX,e.clientY).find(t=>t.matches('[data-bin]'));
  origin=null;box.style.transform='';box.classList.remove('held');over?.classList.remove('target');if(b)sortPick(b)
 }
}
function sortPick(b){
 const s=state;if(s.busy)return;s.busy=true;
 const x=round[s.i],ok=b.dataset.bin===x.bin;
 s.combo=ok?s.combo+1:0;s.best=Math.max(s.best,s.combo);
 if(ok)s.score++;else s.miss.push(x);
 const good=$('[data-bin="'+x.bin+'"]');
 good.classList.add('right');if(!ok)b.classList.add('wrong');
 document.querySelectorAll('.bins button').forEach(el=>el.disabled=true);
 play(ok?'tap':'oops',.7,ok?1+s.combo*.11:.86);
 $('#event').innerHTML=note((ok?'✓ 答对了！':'应投')+routes[x.bin][0],(ok?'Correct · ':'Use ')+routes[x.bin][1],ok?'good':'warn');
 $('#follow').innerHTML=note(x.whyZh,x.whyEn,ok?'good':'warn')+action('next',s.i===5?'看成绩':'下一件',s.i===5?'Results':'Next');
 $('.meter').innerHTML=`<b>${s.i+1} / 6</b><span>★ ${s.score} / 6</span><b>连对 Streak ×${s.combo}</b>`;
 const obj=$('#parcel'),a=obj.getBoundingClientRect(),to=good.getBoundingClientRect();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)obj.animate([{transform:'none'},{transform:`translate(${to.x+to.width/2-a.x-a.width/2}px,${to.y-a.y}px) scale(.46)`,opacity:.12}],{duration:470,easing:'ease-in-out'});
 $('#event').scrollIntoView({block:'nearest'});$('#follow').scrollIntoView({block:'nearest'})
}
function nextItem(){
 const s=state;if(!s.busy||s.ended)return;
 if(++s.i<6)return sorting();
 const tip=s.miss[0]||round.find(x=>x.bin==='battery');
 finish(s.score>=5,`分对 ${s.score}/6 · 最长连对 ${s.best}`,`${s.score}/6 correct · Best streak ${s.best}`,
 note('同样是塑料，洗净的洗发水瓶可投蓝桶，小塑料勺太小，难以分拣。','A clean shampoo bottle can go in the blue bin. A small plastic spoon is too small to sort.')+
 `<div class="recap">${image('items/'+tip.id)}${pair(tip.whyZh,tip.whyEn)}</div>`,
 s.miss.slice(1).map(x=>`<div class="recap">${image('items/'+x.id)}${pair(x.whyZh,x.whyEn)}</div>`).join(''))
}
function carbonMath(){
 const c=science.carbon,[a,b]=state.swaps,weights=state.sizes;
 const diff=c.perKg.poultry-c.perKg.tofu,freight=c.stages.find(x=>x.en==='Transport').value;
 const best=[state.stock,Math.max(...weights.filter(w=>w!==state.stock))];
 return {limit:Math.round(best[0]*diff+best[1]*freight),saved:Math.round((weights[a]||0)*diff+(weights[b]||0)*freight),best,diff,freight}
}
function puzzle(){
 const s=state,{limit,saved}=carbonMath(),next=s.swaps.length;
 show(`<div class="meter">${bi('减排目标','Target cut')}<b>${saved} / ${limit} g CO₂e</b></div>
 <div class="track progress"><i style="width:${saved*100/limit}%"></i></div>
 <div class="task">${image(next?'truck':'tofu')}${heading(next?'再选一盘，假设运输零排放':`有 ${s.stock} g 豆腐，换哪一盘？`,next?'Zero transport emissions for another plate':`${s.stock} g of tofu. Swap one portion without changing its weight.`)}</div>
 <div id="stock"></div>
 <div class="trays">${s.sizes.map((w,i)=>`<button data-tray="${i}" style="--portion:${Math.sqrt(w/140)}" ${s.swaps.includes(i)?'disabled':''}>${image(s.swaps.includes(i)?'tofu':'carbon')}<b>${w} g</b>${s.swaps.includes(i)?'豆腐 Tofu':'鸡肉 Chicken'}</button>`).join('')}</div>
 ${next&&s.sizes[s.swaps[0]]<s.stock?note("这份太小，靠运输已追不上目标。每百克换豆腐约少排 671 克 CO₂e，运输归零仅少约 38 克。","That swap is too small. Per 100 g, tofu cuts about 671 g CO₂e, transport only 38 g. Try a bigger portion.","warn")+action("undo","重选","Undo","undo"):next?note(`换豆腐已少约 ${saved} 克。运输只影响一段，每 100 克鸡肉约少 38 克。`,`Tofu cut about ${saved} g. Transport alone cuts about 38 g per 100 g of chicken.`)+action('undo','重选','Undo','undo'):note('选一盘鸡肉换成等重豆腐，再让另一盘运输零排放。试试怎样减得最多。','One tofu swap and one transport change. Portion sizes matter.','plain')}
 <small>只比主料，运输归零是假设 · Global ingredient averages. Zero transport is hypothetical.</small>`)
}
function tray(i){
 const s=state;if(s.swaps.includes(i)||s.ended)return;
 if(!s.swaps.length&&s.sizes[i]>s.stock){
  play('oops',.65);
  $('#stock').innerHTML=note(`豆腐不够！同重比较要用 ${s.sizes[i]} 克。减少份量会把少吃的效果也算进去。`,`Not enough tofu. Match the ${s.sizes[i]} g portion to compare foods fairly without changing the amount.`,'warn');
  $('#stock').scrollIntoView({block:'nearest'});return
 }
 s.swaps.push(i);
 const {limit,saved,best}=carbonMath();
 if(s.swaps.length===1){play(s.sizes[i]===best[0]?'tap':'oops',.7,1.1);return puzzle()}
 const win=saved>=limit;
 finish(win,`估算少 ${saved} 克，目标 ${limit} 克`,`Estimated cut ${saved} g · Target ${limit} g CO₂e`,
 note(`${win?'成功！':'差 '+(limit-saved)+' 克。'}把 ${best[0]} 克那份换豆腐，再给 ${best[1]} 克那份运输归零。种饲料、养鸡也有排放，换主料影响更多环节。`,
 `Swap the ${best[0]} g portion to tofu. Use zero-emission transport on ${best[1]} g. Changing food also affects feed and farming.`,win?'good':'warn')+
 `<div class="mini">每 100 克主料估算排放 · Per 100 g, in g CO₂e</div>
 <div class="compare">${bar('鸡肉','Chicken',987,987,0)+bar('鸡肉运输归零','No transport emissions',949,987,1)+bar('豆腐','Tofu',316,987,2)}</div>
 <small>按全球禽肉均值估算。运输归零是假设，等重不代表营养相同。<br>Global poultry averages. Zero transport is hypothetical. Equal weight, different nutrition.</small>`,
 (win?'':action('retry','原题再挑战','Same puzzle','undo'))+`<button class="farm farmTip">${image('farm')}养殖场 · Inside the farm ＋</button>`)
}

const letters=['A','B','C'];
function newTable(){
 const s=state;
 s.need=shuffle(s.i===0?[1,2]:s.i===1?[3,Math.random()<.5?1:2]:[1,2,3]);
 s.total=s.need.reduce((a,b)=>a+b);
 s.portions=s.need.map(()=>0);s.order=true;s.graded=false;s.hint=false;serveView()
}
function bowl(n){
 return svg(`<path d="M1 11h22q-1 9-11 9T1 11" fill="#6edbbf" stroke-width="1.1"/><path d="M9 21h6" stroke-width="1.6"/>${Array.from({length:n},(_,i)=>`<ellipse cx="12" cy="${10-i*2.7}" rx="${9-i*2}" ry="2.6" stroke-width=".8" fill="#fffce9"/>`).join('')}`)
}
function serveView(){
 const s=state,left=s.total-s.portions.reduce((a,b)=>a+b,0);
 const known=s.hint||s.order||s.graded;
 const seats=s.need.map((v,i)=>{
  const n=s.order?v:s.portions[i];
  return `<div class="seat ${s.graded?(n===v?'match':'mismatch'):''}"><b>${letters[i]} ${known?'· '+v+' 勺':''}</b>
  <button data-add="${i}" aria-label="${letters[i]} 加一勺 Add a scoop" ${s.order||s.graded||!left||n>=3?'disabled':''}>${bowl(n)}<strong>${n} ${s.order?'勺':s.graded||!left||n===3?'':'＋'}</strong></button>
  ${known?`<small>${s.graded?'想要 Wanted ':''}${v} scoop${v===1?'':'s'} ${s.graded?n===v?'✓':'✗':''}</small>`:''}${!s.order&&!s.graded?`<button data-take="${i}" ${n?'':'disabled'}>− 1</button>`:''}</div>`
 }).join('');
 const meal=s.graded?note(s.feedback[0],s.feedback[1],s.ok?'good':'warn')+action('table',s.i===2?'看成绩':'下一桌',s.i===2?'Results':'Next table'):
 s.order?note('记住每人要几勺，再盖住订单来盛饭。','Remember the scoops each diner wants. Hide the order and serve.','plain')+action('hide','记好了，开饭','Serve'):
 `<div class="remaining">${image('pot')}<span>锅里剩 ${left} 勺 · ${left} left</span>${action('peek',s.hint?'收起':'再问',s.hint?'Hide':'Ask','undo')}</div>${action('serve','上菜','Serve now')}`;
 shell(`<div class="meter"><b>第 ${s.i+1} 桌 · Table ${s.i+1}/3</b><b>★ ${s.score} / 3</b></div>
 <div class="diners">${image(s.i===1?'table-b':s.i===2?'waste':'table-a')}${heading(s.order?'记住大家的饭量':s.graded?'对照订单':'点碗加饭，每次一勺',s.order?'Take the order':s.graded?'Check the order':'Tap a bowl to add a scoop')}</div>
 <div class="seats">${seats}</div>${meal}
 ${s.order?'<small>配对两桌就过关 · Match 2 tables to win</small>':''}`);
 if(s.graded)$('#table').scrollIntoView({block:'nearest'})
}
function grade(){
 const s=state;if(s.graded||s.order)return;s.graded=true;
 const over=s.need.reduce((t,n,i)=>t+Math.max(s.portions[i]-n,0),0);
 const under=s.need.reduce((t,n,i)=>t+Math.max(n-s.portions[i],0),0);
 s.ok=!over&&!under;
 s.over+=over;s.under+=under;
 if(s.ok)s.score++;
 s.feedback=s.ok?['刚刚好！先问食量，大家都能吃够，盘里也不多剩。','Just right! Asking about portions helps everyone get enough without excess.']:
 [`多给 ${over} 勺，少给 ${under} 勺。${over?'总量合适也可能分得不均。先盛小份，再按需添饭。':'锅里还有饭。问问哪位没吃够，再添饭。'}`,
 `${over} extra, ${under} short. Start with small servings and offer seconds where needed.`];
 play(s.ok?'win':'oops',.5);serveView()
}
function nextTable(){
 const s=state;if(!s.graded)return;
 if(++s.i<3){newTable();focusPage();return}
 finish(s.score>=2,`${s.score}/3 桌刚刚好`,`${s.score} of 3 tables matched`,
 note(`累计多盛 ${s.over} 勺，少盛 ${s.under} 勺。多出来的饭最后被丢掉才算浪费。提前问食量，备餐和分饭都更准。`,
 `${s.over} extra scoops and ${s.under} short. Surplus only goes to waste if thrown away. Ask about portions before cooking and serving.`)+
 `<div class="twins pots">${science.waste.tables.map(({prepared,eaten},i)=>`<div><b>${i?'B':'A'} 桌 · Table ${i?'B':'A'}</b><div class="pot">${image('pot')+(i?'':image('rice'))+image('lid','lid')}</div>${bi(`煮 ${prepared} 吃 ${eaten} 剩 ${prepared-eaten}`,`${prepared} cooked, ${eaten} eaten`)}</div>`).join('')}</div>`+pair('光盘也可能有锅底剩饭。','Empty plates can hide a surplus in the kitchen.'))
}
page.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset,s=state;
 if(b.id==='replay')return start();
 if(s.ended&&b.id!=='retry')return;
 if(d.bin)sortPick(b);
 if(b.id==='next')nextItem();
 if(d.tray!==undefined)tray(+d.tray);
 if(['retry','undo'].includes(b.id)){s.swaps=[];s.ended=false;puzzle()}
 if(b.id==='hide'){s.order=false;serveView();focusPage()}
 if(b.id==='peek'){s.hint=!s.hint;serveView();$('#peek').scrollIntoView({block:'nearest'})}
 if(d.add!==undefined||d.take!==undefined){
  const i=+(d.add??d.take);
  s.portions[i]+=d.add!==undefined?1:-1;
  serveView();
  const btn=page.querySelector('[data-add="'+i+'"]');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)btn.animate([{transform:'scale(.92)'},{transform:'scale(1.06)'},{transform:'none'}],{duration:220})
 }
 if(b.id==='serve')grade();
 if(b.id==='table')nextTable();
});


page.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return; if(b.matches('[data-stage]')){
  const i=Number(b.dataset.stage),step=science.carbon.stages[i];
  const reasons=[
   ['土地用途改变时，土壤和植被中储存的碳可能被释放。无法从一餐推算实际砍伐面积。','Changes in land use can release carbon stored in soil and plants. A single meal cannot tell us how much land was cleared.'],
   ['养殖场需要能源。处理动物粪便也会产生温室气体。','Farms use energy, and managing manure can release greenhouse gases.'],
   ['饲料作物需要土地、肥料和能源。','Growing feed crops uses land, fertiliser and energy.'],
   ['加工设备需要能源。用电来源也会影响碳足迹。','Processing uses energy. The source of electricity affects the footprint.'],
   ['运输会使用燃料。这里假设仅移除这部分排放，其他环节照旧。','Transport uses fuel. Here we remove only this stage’s emissions, leaving all others unchanged.']
  ];
  popup(step.zh,step.en,'<h3>≈ '+Math.round(step.value*100)+' g CO₂e</h3>'+pair('每 100 克禽肉 · 全球均值','Per 100 g of poultry · Global average')+pair(...reasons[i])+sourceLinks([science.carbon.sources[1]]))
 }else if(b.matches('.farm'))popup('养殖场的秘密','Inside the farm',image('farm','specimen')+pair('鸡要吃饲料。种饲料作物需要土地、肥料和能源，所以排放早在运送鸡肉前就开始了。','Chickens need feed. Growing feed takes land, fertiliser and energy, so emissions start long before the chicken is transported.')+sourceLinks([science.carbon.sources[1]]));
});
async function init(){
 try{
  if(window.bundled){({items,science}=window.bundled);offline=true}
  else [items,science]=await Promise.all(['items.json','science.json'].map(async u=>{let res=await fetch(u);if(!res.ok)throw Error(u);return res.json()}));
  window.onhashchange=()=>{info.close();start()};start();
 }catch(err){console.error(err);page.innerHTML='<p>加载失败，请联网重试。<br>Connect to reload the games.</p><button class="primary" onclick="location.reload()">重试 Retry</button>';return}
 if(!window.bundled&&'serviceWorker' in navigator){
  try{const reg=await navigator.serviceWorker.register('sw.js');
   const ready=await navigator.serviceWorker.ready;
   if(ready.scope!==reg.scope||reg.active?.state!=='activated'){
    const sw=reg.installing||reg.waiting||reg.active;
    if(!sw)return;
    await new Promise((resolve,reject)=>{
     const check=()=>{
      if(sw.state==='activated')resolve();
      else if(sw.state==='redundant')reject(new Error('Cache failed'));
     };
     sw.addEventListener('statechange',check);check();
    })
   }
   offline=true;if($('#offline'))$('#offline').innerHTML=offlineStatus()}catch(err){console.warn(err)}
 }
}
init();
