'use strict';
const $ = q => document.querySelector(q);
const page = $('#page'), info = $('#info');
const games = [
 ['sort','回收接力赛','Sorting Relay',25,'垃圾分类','Recycling'],
 ['carbon','火锅拼盘','Hotpot Picks',30,'饮食减碳','Food & carbon'],
 ['waste','冰箱救援',"Fridge Rescue",30,'珍惜食物','Food waste']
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
 $('#refs').onclick=()=>popup('知识来源','Sources',games.map(([id,z,e])=>`<details><summary>${bi(z,e)}</summary>${id==='sort'?sourceLinks([...science.sort.sources,...items]):sourceLinks(science[id].sources)}</details>`).join('')+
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
// Original instrumental loop and three recorded effects. No sound until the first gesture.
const sound={music:true,sfx:true}, decoded={}, tracks={};
let ctx, loop, musicGain, active=false;
try{Object.assign(sound,JSON.parse(localStorage.getItem('lab2-audio')||'{}'))}catch{}
function soundStatus(){
 for(const k of ['music','sfx'])$('#'+k).setAttribute('aria-pressed',sound[k])
}
function music(){
 if(!ctx)return;
 if(loop&&(!sound.music||document.hidden)){loop.stop();loop=null}
 if(!loop&&active&&sound.music&&!document.hidden&&decoded.garden){
  loop=play('garden',.32,1,true)
 }
}
function play(name,volume,rate=1,repeating=false){
 if(!ctx||!decoded[name]||(!sound.sfx&&!repeating)||document.hidden)return;
 let source=ctx.createBufferSource(), gain=ctx.createGain();
 source.buffer=decoded[name];source.loop=repeating;source.playbackRate.value=rate;
 if(repeating){musicGain=gain; volume=lesson.open ? .12 : .32} gain.gain.value=volume;source.connect(gain).connect(ctx.destination);source.start();return source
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

const lesson=$('#lesson');
const food=k=>science.carbon.foods[k];
const icon=k=>image('items/'+k);
const readTime=2500;
const choose=a=>a[Math.floor(Math.random()*a.length)];
const boxes={
 blue:['蓝桶 · 混合回收','Blue recycling bin'],
 general:['一般垃圾','General waste'],
 cloth:['旧衣回收箱','Textile bin'],
 device:['手机回收点','Phone recycling'],
 battery:['电池回收点','Battery recycling'],
 return:['饮料容器退押机','Deposit return machine']
};
const blueGuide=['可混投干净、干燥且可回收的纸、塑料、玻璃和金属。','Mix accepted paper, plastic, glass and metal. Keep clean and dry.'];
function deep(){
 if(game==='sort')return pair('社区蓝桶 · '+blueGuide[0],'Blue recycling bin · '+blueGuide[1])+sourceLinks([...science.sort.sources,...round]);
 if(game==='waste')return pair('菜单、时间和先用标签是游戏设定。实际备餐先看库存、日期和储存要求，再按日程配菜。','The times and priorities are fictional. Plan meals around real labels, storage instructions and your schedule.')+sourceLinks(science.waste.sources);
 return pair('每份 100 克，只算食材。采用 Poore 与 Nemecek 全球均值，用禽肉估算鸡肉。不含汤底和烹调。等重的食材营养和口味各异。','Per 100 g of ingredient, using Poore & Nemecek global averages and poultry for chicken. Excludes broth and cooking. Equal weight does not mean equal nutrition or taste.')+
 Object.values(science.carbon.foods).sort((a,b)=>a.grams-b.grams).map(x=>`<div class="data"><span>${x.name.join(' · ')}</span><b>${x.grams} g CO₂e</b></div>`).join('')+sourceLinks(science.carbon.sources)
}
$('#help').onclick=()=>popup('怎么玩 · 版本三','How to play · V3',
 pair('回收接力赛 · 拖拽或点选去处，4 件分对 3 件就过关。每次讲解出现 2.5 秒后可以继续。','Sorting Relay · Drag or tap. Get 3 of 4 right. Next unlocks after 2.5 seconds.')+pair('社区蓝桶 · '+blueGuide[0],'Blue recycling bin · '+blueGuide[1])+
 pair('火锅拼盘 · 先选爱吃的，再搭两道配菜。翻牌看碳足迹，超出目标可以换菜。','Hotpot Picks · Keep a favourite. Pick two sides and reveal their footprints. Change your sides if over budget.')+
 pair('冰箱救援 · 看看哪样要先用。今晚搭两样，余下两样要能在明天的空档里做完。','Fridge Rescue · Pick two ingredients for tonight. Save a recipe that fits tomorrow’s schedule.')+
 pair('♫ 音乐、喇叭音效、AA 字号。默认大字。','♫ music, speaker for effects, AA for text size. Large by default.'));
function duck(on){
 if(musicGain&&ctx)musicGain.gain.setTargetAtTime(on ? .12 : .32,ctx.currentTime,.13)
}
let unlock;
lesson.oncancel=e=>e.preventDefault();
lesson.onclose=()=>{clearTimeout(unlock);duck(false)};
function teach(ok,title,body,buttons){
 clearTimeout(unlock);
 lesson.innerHTML=`<div class="lessonText" tabindex="-1" autofocus><div class="stamp ${ok?'yes':'no'}">${ok?'✓':'!'}</div><h2 id="feedbackTitle">${bi(...title)}</h2>${body}</div>
 <div class="lessonFoot"><div class="reading"></div>${buttons.map(([id,z,e])=>`<button disabled id="${id}" class="primary">${z} · ${e}</button>`).join('')}</div>`;
 lesson.showModal();lesson.querySelector('.lessonText').scrollTop=0;duck(true);
 const readyAt=performance.now()+readTime;
 function enableNext(){
  if(!lesson.open)return;
  if(performance.now()<readyAt){unlock=setTimeout(enableNext,readyAt-performance.now());return}
  lesson.querySelectorAll('button').forEach(x=>x.disabled=false);
  lesson.querySelector('.reading').classList.add('done');
 }
 unlock=setTimeout(enableNext,readTime);
}
function start(){
 game=location.hash.slice(1);state={};
 if(game==='sort'){
  const draw=bin=>choose(items.filter(x=>x.bin===bin));
  const core=[draw('blue'),draw('general'),draw(choose(['battery','return','cloth','device']))];
  round=shuffle([...core,choose(items.filter(x=>!core.some(y=>x.id===y.id||(!['blue','general'].includes(x.bin)&&x.bin===y.bin))))]);
  state={i:0,score:0,combo:0,best:0,miss:[]};sorting()
 }else if(game==='carbon'){
  state={favorites:shuffle(['chick','shrimp','tofu','fish']),picks:[],shown:new Set(),attempts:0};hotpot();
 }else if(game==='waste'){newFridge()}else home()
}
function binPic(k){
 if(k==='blue'||k==='general')return svg(`<path d="M5 8h14l-1 13H6z" fill="${k==='blue'?'#5abeff':'#9ebd9c'}"/><path d="M3 5h18M9 5V3h6v2M10 11v6m4-6v6"/>`)
 return icon(({cloth:'shirt',device:'phone',battery:'battery',return:'can'})[k])
}
function sorting(){
 const s=state,x=round[s.i];s.busy=false;
 const extra=choose(['cloth','device','battery','return']);
 const options=['blue','general',['blue','general'].includes(x.bin)?extra:x.bin];
 if(s.i&&options[2]===s.last&&['blue','general'].includes(x.bin))options[2]=choose(['cloth','device','battery','return'].filter(k=>k!==s.last));
 s.last=options[2];
 show(`<div class="meter"><b>${s.i+1} / 4</b><span>★ ${s.score} / 4</span><b>连对 Streak ×${s.combo}</b></div>
 <div class="belt"><div id="parcel">${icon(x.id)}</div>${heading(x.zh,x.en)}</div>
 <div class="how">${bi(...(x.question||['拖到正确去处，或点选','Drag or tap a destination']))}</div>
 <div class="bins">${options.map(k=>`<button data-bin="${k}">${binPic(k)}<span>${bi(...boxes[k])}</span>${k==='blue'?'<div class="blueguide">'+bi(...blueGuide)+'</div>':''}</button>`).join('')}</div>

 <small>答对 3 件就过关 · Get 3 right to win</small>`);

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
 teach(ok,[ok?'答对了！':'应该去这里',ok?'That’s right!':'Here’s where it goes'],
 `<div class="route">${icon(x.id)}<div>${bi(...boxes[x.bin])}</div></div>`+pair(x.whyZh,x.whyEn),
 [s.i===3?['next','看成绩','Results']:['next','下一件','Next']])
}
function nextItem(){
 const s=state;if(++s.i<4)return sorting();
 finish(s.score>=3,`分对 ${s.score}/4 · 最长连对 ${s.best}`,`${s.score}/4 correct · Best streak ${s.best}`,
 note('社区蓝桶 · '+blueGuide[0],'Blue recycling bin · '+blueGuide[1])+s.miss.map(x=>`<div class="recap">${icon(x.id)}${pair(x.whyZh,x.whyEn)}</div>`).join('')+
 pair('看物品，也看收集点的标志。电池、手机和旧衣要找相应专收点。','Check the signs. Batteries, phones and clothes have separate collection routes.'))
}
function badgeFood(k){
 return `<span class="ing">${icon(k)}<span>${bi(...food(k).name)}</span></span>`
}
const total=keys=>keys.reduce((sum,k)=>sum+food(k).grams,0);
const pairs=keys=>keys.flatMap((a,i)=>keys.slice(i+1).map(b=>[a,b]));
function sideCard(k){
 const s=state,i=s.picks.indexOf(k),selected=i>=0;
 return `<button class="ingredient" data-food="${k}" aria-pressed="${selected}" ${!selected&&s.picks.length===2?'disabled':''}>
 ${badgeFood(k)}${game==='carbon'?`<em>${s.shown.has(k)?food(k).grams+' g':'? g'}</em>`:
 k===s.first?`<em class="urgent">今天用 · Today</em>`:''}
 ${selected?`<b class="tick">✓</b>`:''}</button>`
}
function hotpot(){
 const s=state;
 if(!s.main)return show(`<div class="scene">${image('carbon')}${heading('朋友约吃火锅，你必点哪道？','Hotpot with friends. What’s your must-have?')}</div>
 <div class="grid2">${s.favorites.map(k=>`<button class="ingredient" data-main="${k}">${badgeFood(k)}</button>`).join('')}</div>`+
 note('保留你最爱的一盘。下一步，试着搭两盘碳足迹较低的配菜。','Keep your favourite. Next, try adding two sides with a small carbon footprint.','plain'));
 const full=s.picks.length===2;
 const markup=`<div class="keep">${icon(s.main)}<b>${bi('保留'+food(s.main).name[0]+' · '+food(s.main).grams+' g CO₂e','Keeping '+food(s.main).name[1])}</b></div>
 ${heading(`选两道配菜，共不超过 ${s.cap} g CO₂e`,`Pick two sides within ${s.cap} g CO₂e combined`)}
 <div class="units">每盘 100 克 · ？是排放量<br>100 g per plate · ? = emissions</div>
 <div class="grid3">${s.menu.map(sideCard).join('')}</div>
 <button id="order" class="primary wide" ${full?'':'disabled'}>${full?'开锅看结果 · Reveal':'已选 '+s.picks.length+'/2 · Pick two'}</button>
 <small>再次点选可撤回 · Tap again to deselect</small>`;
 if($('#order'))shell(markup);else show(markup)
}
function chooseMain(k){
 const s=state;s.main=k;
 const plants=shuffle(['tofu','tom','corn','spud'].filter(x=>x!==k)).slice(0,3);
 s.menu=shuffle([...plants,'egg',...shuffle(['chick','fish','shrimp'].filter(x=>x!==k)).slice(0,2)]);
 s.cap=choose([450,550,650,750]);s.best=pairs(s.menu).sort((a,b)=>total(a)-total(b))[0];
 hotpot()
}
function rollup(ks){
 const max=Math.max(...ks.map(k=>food(k).grams));
 return `<div class="compare">${ks.map((k,i)=>bar(...food(k).name,food(k).grams,max,i)).join('')}</div>`
}
function order(){
 const s=state;if(s.picks.length!==2)return;
 const amount=total(s.picks),ok=amount<=s.cap;
 s.picks.forEach(k=>s.shown.add(k));s.attempts++;
 const meal=[s.main,...s.picks];
 const high=s.picks.slice().sort((a,b)=>food(b).grams-food(a).grams)[0];
 const reason=s.picks.some(k=>['chick','shrimp','fish'].includes(k))?['饲料生产也会增加养殖排放。','Producing feed for livestock and farmed seafood adds emissions.']:['两道配菜各重 100 克，生产时的排放却不同。CO₂e 是二氧化碳当量，方便比较不同温室气体。','Both plates weigh 100 g. Their production footprints differ. CO₂e puts different greenhouse gases on one scale.'];
 const sideLabel=`${amount} / ${s.cap} g CO₂e`;
 if(!ok&&s.attempts===1){
  play('oops',.65);
  return teach(false,['配菜超出目标','Sides over budget'],`<strong>${sideLabel}</strong>`+rollup(s.picks)+
   pair(`${food(high).name[0]}这盘排放较高。先看看蔬菜，主菜照旧。`,
   `${food(high).name[1]} has the larger footprint. Try vegetables. Keep your favourite.`)+pair('同样重量，种植和养殖的排放不同。','Farming footprints vary even at equal weights.'),
   [['change','再搭一次','Try again']])
 }
 const bestSum=total(s.best),bestNames=i=>s.best.map(k=>food(k).name[i]).join(' + ');
 finish(ok,`配菜 ${sideLabel}`,`Sides · ${s.attempts===1?'first try':'second try'}`,
 note(`三盘合计约 ${total(meal)} g CO₂e。${amount===bestSum?'这两道是菜单里排放最低的组合！':`保留主菜，搭配${bestNames(0)}，比这次少约 ${amount-bestSum} g CO₂e。`}`,
 `All three ≈ ${total(meal)} g CO₂e. ${amount===bestSum?'You found the lowest pair!':`Keeping your favourite with ${bestNames(1)} cuts another ${amount-bestSum} g CO₂e.`}`,ok?'good':'warn')+
 rollup(meal)+pair(...reason)+`<small>全球平均估算，仅计食材。目标为游戏设定。<br>Global ingredient averages. The target is a game rule.</small>`,
 action('same','同桌再配','Same menu','undo'))
}
function dish(ks){return science.waste.meals.find(m=>ks.includes(m[0])&&ks.includes(m[1]))}
function newFridge(){
 const s=state;
 s.menu=shuffle(['tom','egg','tofu','spud','corn']).slice(0,4);
 s.first=choose(s.menu);
 const times=pairs(s.menu.filter(k=>k!==s.first)).map(p=>dish(p)[4]).sort((a,b)=>a-b);
 s.limit=times[0];s.picks=[];s.tries=0;fridge()
}
function recipe(keys){
 let m=dish(keys);
 return `<div class="recipe">${icon(m[0])}${icon(m[1])}<div>${bi(m[2],m[3])}</div><b>${m[4]} min</b></div>`
}
function fridge(){
 const s=state,full=s.picks.length===2;
 const left=s.menu.filter(k=>!s.picks.includes(k));
 const plan=full?`<div class="plans"><b>今晚 · Tonight</b>${recipe(s.picks)}<b>明晚 · Tomorrow</b>${recipe(left)}</div>`:'';
 const markup=`<div class="agenda">${icon(s.first)}${bi(`${food(s.first).name[0]}今天要用。明晚只有 ${s.limit} 分钟做饭。`,`Use ${food(s.first).name[1].toLowerCase()} today. Only ${s.limit} minutes to cook tomorrow.`)}</div>
 ${heading('今晚选两样，剩下的留给明晚','Pick two tonight. Save the rest.')}
 <div class="grid2 pantry">${s.menu.map(sideCard).join('')}</div>
 <div id="plan">${plan}</div>
 <button class="wide primary" id="cook" ${full?'':'disabled'}>${full?'敲定菜单 · Lock in':'已选 '+s.picks.length+'/2 · Pick two'}</button>
 <small>点选可换菜 · 用时为游戏设定<br>Tap to change. Times are illustrative.</small>`;
 if($('#cook'))shell(markup);else show(markup)
}
function cook(){
 const s=state;if(s.picks.length!==2)return;
 const left=s.menu.filter(k=>!s.picks.includes(k)),late=left.includes(s.first),minutes=dish(left)[4],ok=!late&&minutes<=s.limit;
 const best=pairs(s.menu.filter(k=>k!==s.first)).find(a=>dish(a)[4]<=s.limit);
 const solution=s.menu.filter(k=>!best.includes(k));
 const feedback=late?[`${food(s.first).name[0]}要先用，却被留到了明晚。先看哪样最急，再把能搭快手菜的留给忙碌那天。`,
 `You left ${food(s.first).name[1].toLowerCase()} for tomorrow. Use the earliest-dated food first and save a quick pair for the busy night.`]:
 [`明晚这道菜要 ${minutes} 分钟，超出 ${minutes-s.limit} 分钟。今晚多花点时间，把快手菜留到明天。`,
 `Tomorrow’s dish takes ${minutes} minutes, ${minutes-s.limit} too many. Cook the slower dish tonight and save time tomorrow.`];
 s.tries++;
 if(!ok&&s.tries===1){
  play('oops',.65);
  return teach(false,late?['有食材等不及了','Use it sooner']:['明晚来不及','Too slow for tomorrow'],recipe(left)+pair(...feedback),[['replan','重新安排','Replan']])
 }
 const today=ok?s.picks:solution,tomorrow=ok?left:best;
 finish(ok,ok?'四样都派上了用场！':'试试这样安排',ok?'All four put to use!':'A plan that works',
 note(...(ok?['先用快到期的，再把快手菜留给忙碌那天。购物前这样配好两顿，能少买重复的食材。','Use earlier-dated food first and save quick recipes for busy nights. Planning before shopping can prevent duplicate purchases.']:feedback),ok?'good':'warn')+
 `<div class="plans"><b>今晚 · Tonight</b>${recipe(today)}<b>明晚 · Tomorrow</b>${recipe(tomorrow)}</div>`+
 pair('还没用的食材，只有最后丢掉才算浪费。','Unused food is surplus until it is discarded.'),action('replan','同题再试','Same fridge','undo'))
}
function resetPicks(id){
 state.picks=[];state.ended=false;
 if(game==='carbon'){if(id==='same')state.attempts=0;hotpot()}
 else{if(state.tries>=2||id==='same')state.tries=0;fridge()}
}
lesson.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 lesson.close();
 if(b.id==='next')nextItem();else resetPicks(b.id)
});
page.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled||lesson.open)return;
 const d=b.dataset,s=state;
 if(b.id==='replay')return start();
 if(b.id==='same'||b.id==='replan')return resetPicks('same');
 if(s.ended)return;
 if(d.bin)return sortPick(b);
 if(d.main)return chooseMain(d.main);
 if(d.food){
  const k=d.food;
  if(s.picks.includes(k))s.picks=s.picks.filter(a=>a!==k);
  else if(s.picks.length<2)s.picks.push(k);
  if(game==='carbon')hotpot();else fridge();
  if(s.picks.length===2)$(game==='carbon'?'#order':'#cook').scrollIntoView({block:'nearest'});
  return
 }
 if(b.id==='order')order();
 if(b.id==='cook')cook()
});


async function init(){
 try{
  if(window.bundled){({items,science}=window.bundled);offline=true}
  else [items,science]=await Promise.all(['items.json','science.json'].map(async u=>{let res=await fetch(u);if(!res.ok)throw Error(u);return res.json()}));
  window.onhashchange=()=>{info.close();lesson.close();start()};start();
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
