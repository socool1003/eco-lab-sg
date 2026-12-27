'use strict';
const $ = q => document.querySelector(q);
const page = $('#page'), info = $('#info');
const games = [
 ['sort','你真的会分类吗？','Sort It Right',25,'垃圾分类','Recycling'],
 ['carbon','一顿饭的碳足迹','Carbon Detective',20,'蔬食减碳','Plant-based meals'],
 ['waste','消失的剩饭',"Where’s the Waste?",20,'珍惜食物','Food waste']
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
let items, science, game, round=[], picked, answer, timeout, endReveal, offline=false;
const routes={blue:['混合回收','Blue bin'],general:['一般垃圾','General waste'],battery:['电池回收点','Battery point']};
function popup(z,e,content){
 $('#dialogbody').innerHTML=`<h2 id="dialog-title">${bi(z,e)}</h2>${content}`;
 info.showModal();info.scrollTop=0;
}
$('#help').onclick=()=>popup('怎么玩？','How to play',
 pair('在首页任选一款游戏。没有倒计时，慢慢想。','Choose any game. Take your time. There’s no timer.')+
 pair('分类题可多选，再点「确认」。另外两款点一个答案，就能看动画。','In sorting, select all that apply and confirm. In the other two games, tap one answer to see what happens.')+
 pair('点「为什么」查资料。随时回首页换一款。','Open “Why?” for the science. Return home at any time.')+
 pair('本游戏不收集个人资料或保存答题记录。','The game does not collect personal details or save answers.'));
info.onclick=e=>{if(e.target===info){let b=info.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)info.close()}};
$('#zoom').onclick=()=>$('#zoom').setAttribute('aria-pressed',document.documentElement.classList.toggle('large'));
function focusPage(){window.scrollTo(0,0);page.focus({preventScroll:true})}
function home(){
 document.body.className='home';
 page.innerHTML=`<div class="intro"><h1>永续生活小实验室</h1><div lang="en">Sustainable Living Lab</div></div>
 <div class="cards">${games.map(([id,zh,en,sec])=>`<a class="card ${id}" href="#${id}">
 <span class="time">${clock} ${sec} 秒 · ${sec}s</span>${image(id,'art')}
 <div class="name">${bi(zh,en)}</div>
 <div class="play"><span>开始 <span lang="en">Play</span></span>${arrow}</div>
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
function draw(){
 let next;
 do {next=shuffle(items).slice(0,4)}
 while(!next.some(x=>x.bin==='blue')||next.every(x=>x.bin==='blue')||next.every(x=>round.includes(x)));
 return next;
}
function shell(content){
 let [,zh,en,,topic,subject]=games.find(g=>g[0]===game);
 document.body.className='inside '+game;
 page.innerHTML=`<section class="board"><div class="gamebar"><a href="#home">${arrow} 首页 Home</a><strong>${topic} · ${subject}</strong></div>
 <h1 class="title">${bi(zh,en)}</h1>${content}</section>`;
}
function start(){
 clearTimeout(timeout);endReveal=null;answer=null;
 game=location.hash.slice(1);
 if(!games.some(x=>x[0]===game))home();
 else if(game==='sort'){
  round=draw();picked=new Set();
  shell(`<h2>${bi('哪些能放进普通蓝色回收桶？','What belongs in the blue recycling bin?')}</h2>
  <div class="hint">可多选 · Select all that apply</div>
  <div class="options">${round.map((x,i)=>`<button class="object" aria-pressed="false" data-i="${i}"><i>${check}</i>${image('items/'+x.id)}${bi(x.zh,x.en)}</button>`).join('')}</div>
  <button class="primary" id="submit" disabled>确认答案 · Confirm ${arrow}</button>`);
 } else if(game==='carbon'){
  shell(`<div class="meal">${image('carbon')}<button class="farm">${image('farm')}<span>养殖场 Farm ＋</span></button></div>
  <h2>${bi('哪种改变能让主料减碳更多？','Which change cuts more emissions?')}</h2>
  <div class="hint">主料各 100 克 · 100 g per main ingredient</div>
  ${choice('truck','鸡肉运输零排放','Zero-emission transport for chicken','truck')}
  ${choice('tofu','把鸡肉换成豆腐','Swap chicken for tofu','tofu')}`);
 }else{
  shell(`<div class="twins">${['a','b'].map(k=>`<div>${image('table-'+k)}<b>${k.toUpperCase()} 桌 · Table ${k.toUpperCase()}</b></div>`).join('')}</div>
  <h2>${bi('两桌都光盘了，浪费一样多吗？','Both tables cleared their plates. Was the food waste the same?')}</h2>
  ${choice('same','一样多','The same')+choice('check','还要看看厨房','Check the kitchen first')}`);
 }
 focusPage();
}
function choice(id,z,e,pic){return `<button class="choice" data-answer="${id}">${pic?image(pic):''}<span>${bi(z,e)}</span>${arrow}</button>`}
function reveal(value,instant){
 if(answer!==null)return;
 answer=value;
 const before=[...page.querySelectorAll('.object img')].map(el=>el.getBoundingClientRect());
 const result=game==='sort'?sortResult():game==='carbon'?carbonResult():wasteResult();
 shell(`<div class="reveal">${result}<button id="skip">跳过动画 · Skip</button>
 <div class="later"><div class="again"><button class="primary" id="replay">再玩一次 · Replay</button><a class="primary secondary" href="#home">换一款 · Games</a></div>
 <details id="why"><summary>${bi('为什么？看看依据','Why? Explore the science')}</summary>${deep()}</details></div></div>`);
 focusPage();
 let holder=$('.reveal');
 endReveal=()=>{
  clearTimeout(timeout);holder.classList.add('done');
  holder.getAnimations?.({subtree:true}).forEach(anim=>{if(!anim.effect.target.closest(".process"))anim.finish()});
  $('#skip')?.remove();endReveal=null;
 };
 if(instant||matchMedia('(prefers-reduced-motion: reduce)').matches){endReveal();return}
 if(game==='sort')before.forEach((b,i)=>{
  const el=$('[data-explain="'+i+'"] img'),t=el.getBoundingClientRect();
  el.animate([{transform:`translate(${b.left+b.width/2-t.left-t.width/2}px,${b.top+b.height/2-t.top-t.height/2}px) scale(1.25)`},{transform:'none'}],{delay:360*i,duration:920,fill:'backwards',easing:'cubic-bezier(.77,0,.175,1)'});
 });
 if(game==='carbon')holder.classList.add('progressive');
 timeout=setTimeout(endReveal,2300);
}
function feedback(correct,z,e){return `<div class="feedback">${correct?'猜对了！ Yes!':'答案揭晓 · Reveal'}</div><h2>${bi(z,e)}</h2>`}
function sortResult(){
 let count=round.filter(x=>picked.has(x.id)===(x.bin==='blue')).length;
 let buf=feedback(count===4,`分对 ${count}/4 件，点物品看原因`,''+count+'/4 correct. Tap an item to learn why.');
 for(const [bin,label] of Object.entries(routes)){
  const buttons=round.map((x,i)=>x.bin!==bin?'':`<button data-explain="${i}" class="sorted">${image('items/'+x.id)}<span>${bi(x.zh,x.en)}</span><b>${picked.has(x.id)===(bin==='blue')?'✓':picked.has(x.id)?'误选<br>Extra':'漏选<br>Missed'}</b></button>`).join('');
  if(buttons)buf+=`<div class="lane ${bin}"><strong>${bi(...label)}</strong><div>${buttons}</div></div>`;
 }
 return buf+`<div class="later">${pair('能否回收，还得看材质、大小和清洁程度。','Material, size and cleanliness all matter.')}</div>`;
}
function bar(z,e,num,max,index){
 return `<div class="bar"><div><span>${z} <span lang="en">${e}</span></span><b>${num} g</b></div><div class="track"><i style="width:${100*num/max}%;animation-delay:${index*560}ms"></i></div></div>`
}
function carbonResult(){
 const {perKg,stages}=science.carbon,base=Math.round(perKg.poultry*100),tofu=Math.round(perKg.tofu*100),transport=Math.round(stages.find(x=>x.en==='Transport').value*100);
 return feedback(answer==='tofu','换成豆腐，估算减排更多','Swapping to tofu cuts more in this model.')+
 `<div class="chart">${bar('原来的鸡肉','Chicken',base,base,0)+bar('运输归零','Chicken, zero transport emissions',base-transport,base,1)+bar('换成豆腐','Tofu',tofu,base,2)}
 <small>每 100 克主料 · g CO₂e per 100 g of food</small></div>
 <div class="later">${pair(`运输只占约 ${transport} 克。换成豆腐，估算少 ${base-tofu} 克二氧化碳当量。`,`Transport accounts for about ${transport} g CO₂e. The tofu swap saves an estimated ${base-tofu} g CO₂e.`)}
 <small>点环节看排放 · Tap a stage for emissions</small><div class="process">${[['土地','Land'],['饲料','Feed'],['养殖','Farm'],['加工','Processing'],['运输','Transit']].map(([z,e],i)=>`<button data-stage="${[0,2,1,3,4][i]}" style="animation-delay:${i*80}ms">${bi(z,e)}</button>`).join('')}</div>
 <button class="farm farmTip">${image('farm')} 点开养殖场 · Explore the farm ＋</button>
 <small>全球均值，以禽肉估算鸡肉。只比同重主料，营养并不相同。<br>Global averages using poultry for chicken. Equal weights, different nutrition.</small></div>`;
}
function wasteResult(){
 const ts=science.waste.tables;
 return feedback(answer==='check','揭开锅盖，看看还剩多少','Lift the lids to see what’s left.')+`<div class="twins pots">${ts.map(({prepared,eaten,plate},i)=>{
 let rest=prepared-eaten-plate;return `<div><b>${i?'B':'A'} 桌 · Table ${i?'B':'A'}</b><div class="pot">${image('pot')+(rest?image('rice'):'')+image('lid','lid')}</div>
 <div class="tally">${bi(`备 ${prepared} 勺 · 吃 ${eaten} 勺`,`${prepared} cooked · ${eaten} eaten`)}<strong>锅里 ${rest} 勺<br>${rest} scoops left</strong></div></div>`}).join('')}</div>
 <div class="later">${pair('两桌盘里都剩 0 勺。B 桌先问了饭量。A 桌多备了 2 勺，最后丢掉才算浪费。','All the plates are empty. Table B asked about portions first. Table A’s two extra scoops only go to waste if discarded.')}</div>`;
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
page.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('.object')){
  let id=round[+b.dataset.i].id;
  if(picked.has(id))picked.delete(id);else picked.add(id);
  b.setAttribute('aria-pressed',picked.has(id));$('#submit').disabled=!picked.size;
 }else if(b.id==='submit'||b.dataset.answer)reveal(b.dataset.answer||'sort',e.detail===0);
 else if(b.id==='skip'){ $('.reveal').classList.remove('progressive');endReveal?.();page.focus({preventScroll:true}) }
 else if(b.id==='replay')start();
 else if(b.matches('[data-explain]')){
  endReveal?.();let x=round[+b.dataset.explain];
  popup(x.zh,x.en,image('items/'+x.id,'specimen')+`<h3>${bi(...routes[x.bin])}</h3>`+pair(x.whyZh,x.whyEn)+sourceLinks([{...x,zh:'查阅指引',en:'Read the guide'}]));
 }else if(b.matches('[data-stage]')){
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
  try{await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;offline=true;if($('#offline'))$('#offline').innerHTML=offlineStatus()}catch(err){console.warn(err)}
 }
}
init();
