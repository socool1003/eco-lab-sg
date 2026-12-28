'use strict';
const $ = q => document.querySelector(q);
const page = $('#page'), info = $('#info');
const games = [
 ['sort','回收接力赛','Sorting Relay',25,'垃圾分类','Recycling'],
 ['carbon','火锅拼盘','Hotpot Picks',30,'饮食减碳','Food & carbon'],
 ['waste','这单值吗？',"Worth It?",30,'珍惜食物','Food waste']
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
 <span class="time">${medals.has(id)?(id==='carbon'?'✓ 已品尝 · Tasted':id==='waste'?'✓ 已体验 · Played':'★ 已通关 · Cleared'):clock+' '+sec+' 秒 · '+sec+'s'}</span>${image(id,'art')}
 <div class="name">${bi(zh,en)}</div>
 <div class="play"><span>开玩 <span lang="en">Play</span></span>${arrow}</div>
 </a>`).join('')}</div>
 <div class="foot"><button id="tune" aria-label="更换配乐 Switch soundtrack"></button><button id="refs">${book} 知识来源 <span lang="en">Sources</span></button></div>`;
 soundStatus();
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
// Audio is optional. Try on entry and resume directly inside a trusted gesture when required.
const sound={music:true,sfx:true,track:'cafe'},decoded={},tracks={};
const soundtrack={cafe:['午后钢琴','Café piano'],guitar:['窗边吉他','Acoustic guitar']};
let ctx,loop,musicGain,active=true,offset=0,started=0;
try{
 const saved=JSON.parse(localStorage.getItem('lab5-sound')||'{}');
 for(const k of ['music','sfx'])if(typeof saved[k]==='boolean')sound[k]=saved[k];
 if(Object.hasOwn(soundtrack,saved.track))sound.track=saved.track;
}catch{}
function soundStatus(){
 const waiting=sound.music&&ctx?.state!=='running';
 for(const k of ['music','sfx'])$('#'+k).setAttribute('aria-pressed',sound[k]);
 $('#music').classList.toggle('waiting',waiting);
 $('#music').title=waiting?'轻触页面播放 · Tap anywhere to start':sound.music?'关闭音乐 · Music off':'打开音乐 · Music on';
 $('#music').setAttribute('aria-label',$('#music').title);
 if($('#tune'))$('#tune').innerHTML='♫ '+bi(...soundtrack[sound.track])+' ⇄'
}
function remember(){
 try{localStorage.setItem('lab5-sound',JSON.stringify(sound))}catch{}
 soundStatus()
}
function stopMusic(){
 if(!loop)return;
 const t=ctx.currentTime;
 offset=(offset+Math.max(0,t-started))%loop.buffer.duration;
 if(ctx.state==='running'){
  const a=musicGain.gain;
  if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);
  else{const current=a.value;a.cancelScheduledValues(t);a.setValueAtTime(current,t)}
  a.linearRampToValueAtTime(0,t+.12);loop.stop(t+.13)
 }else loop.stop();
 loop=null
}
function music(){
 if(!ctx)return;
 soundStatus();
 if(!sound.music||!active||document.hidden)return stopMusic();
 const buffer=decoded[sound.track];
 if(loop||ctx.state!=='running'||!buffer)return;
 loop=ctx.createBufferSource();loop.buffer=buffer;loop.loop=true;
 musicGain=ctx.createGain();musicGain.gain.value=0;
 started=ctx.currentTime;offset%=buffer.duration;
 musicGain.gain.setValueAtTime(0,started);
 musicGain.gain.linearRampToValueAtTime(.30,started+3);
 loop.connect(musicGain).connect(ctx.destination);loop.start(started,offset)
}
function play(name,volume,rate=1){
 if(!ctx||!sound.sfx||document.hidden||!decoded[name]||ctx.state!=='running')return;
 const source=ctx.createBufferSource(),gain=ctx.createGain();
 source.buffer=decoded[name];source.playbackRate.value=rate;
 gain.gain.value=volume;source.connect(gain).connect(ctx.destination);source.start()
}
function loadAudio(name){
 if(tracks[name])return tracks[name];
 return tracks[name]=fetch(window.bundled?.audio[name]||'assets/'+name+'.mp3')
 .then(r=>{if(!r.ok)throw Error('Audio unavailable');return r.arrayBuffer()})
 .then(data=>ctx.decodeAudioData(data)).then(buf=>{decoded[name]=buf;music()})
 .catch(()=>{delete tracks[name]})
}
function enable(){
 if(!ctx){
  const Engine=window.AudioContext||window.webkitAudioContext;
  if(!Engine)return;
  try{ctx=new Engine();ctx.onstatechange=music}catch{return}
 }
 if(active&&!document.hidden&&(ctx.state==='suspended'||ctx.state==='interrupted'))ctx.resume().then(music).catch(()=>{});
 if(sound.music)loadAudio(sound.track);
 for(const name of ['tap','oops','win'])loadAudio(name);
 music()
}
function wake(e){
 if(e.target?.closest?.('#music,#sfx,#tune'))return;
 enable()
}
for(const evt of ['pointerdown','pointerup','touchend','keydown'])document.addEventListener(evt,wake,{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>document.hidden?stopMusic():enable());
window.addEventListener('pagehide',()=>{active=false;stopMusic()});
window.addEventListener('pageshow',()=>{active=true;enable()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a,summary');
 if(b?.id==='tune'){
  stopMusic();offset=0;sound.track=sound.track==='cafe'?'guitar':'cafe';sound.music=true;remember()
 }else if(b?.id==='music'||b?.id==='sfx'){
  sound[b.id]=b.id==='music'&&ctx?.state!=='running'?true:!sound[b.id];remember()
 }
 enable();
 if(b&&!b.matches('[data-bin],#share,#order,#checkout'))tracks.tap?.then(()=>play('tap',.44));
},true);
soundStatus();enable();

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
 cloth:['纺织品回收箱','Textile bin'],
 device:['电子废物回收点','E-waste point'],
 battery:['电池回收点','Battery recycling'],
 return:['饮料容器退押机','Deposit return machine']
};
const blueGuide=['可混投干净、干燥且可回收的纸、塑料、玻璃和金属。','Mix accepted paper, plastic, glass and metal. Keep clean and dry.'];
const artSrc=k=>window.bundled?.images['items/'+k]||'assets/items/'+k+'.svg';
const itemLink=x=>`<a class="official" target="_blank" rel="noopener noreferrer" href="${x.url}">${book} 官方 · Guide · ${new URL(x.url).hostname.replace('www.','')} ↗</a>`;
function deep(){
 if(game==='sort')return sourceLinks([...round,...science.sort.sources.slice(2)]);
 if(game==='waste')return marketHelp();
 return pair('采用 Poore 与 Nemecek 的全球平均数据。每公斤食材的千克 CO₂e 数值乘 100，得到每 100 克食材的克 CO₂e。未计汤底和烹调。','Using Poore & Nemecek global means, multiply kg CO₂e per kg by 100 to get g CO₂e per 100 g. Broth and cooking are excluded.')+
 pair('牛肉采用肉牛群均值，奶牛群来源的牛肉数值不同。部分食材使用同类平均值。','Beef uses the beef-herd average. Dairy-herd beef differs. Some foods use group averages.')+
 Object.values(science.carbon.foods).filter(x=>x.proxy).map(x=>`<div class="data proxy"><b>${x.name.join(' ')}</b><span>${x.proxy}</span></div>`).join('')+sourceLinks(science.carbon.sources);
}
$('#help').onclick=()=>popup('怎么玩 · 版本五','How to play · V5',
 pair('回收接力赛 · 每局 4 件，拖动或点选去处，分对 3 件过关。阅读 2.5 秒后可以继续。每题提供官方链接。','Sorting Relay · Drag or tap. Get 3 of 4 right. Next unlocks after 2.5 seconds. Each item links to official guidance.')+
 pair('火锅拼盘 · 点一道主菜、两道配菜。翻页找食材，随时能改。开锅后点任意一盘试着换菜，看看排放差多少。','Hotpot Picks · Choose a main and two sides. Change any plate before or after serving to see how the footprint changes.')+
 pair('这单值吗？ · 看库存和计划，点选这次拿多少。周末小票能改写结局，比较不同买法。价格和情况均为模拟。','Worth It? · Check your stock and plan, then choose a quantity. Change the ending and compare receipts. All prices and events are fictional.'),
 pair('首页下方可切换钢琴或吉他。♫ 音乐、喇叭音效、AA 字号。','Switch piano or guitar below the games. ♫ music, speaker for effects, AA for text size.'));
let recentItems=[], lastSpecial='';
function makeRound(){
 // Prefer least recently seen items. Three channels per round and no repeated item.
 const pool=shuffle(items).sort((a,b)=>recentItems.indexOf(a.id)-recentItems.indexOf(b.id));
 const picked=[];
 function take(predicate){
  const x=pool.find(t=>predicate(t)&&!picked.includes(t));
  if(x)picked.push(x)
 }
 take(x=>x.bin==='blue');
 take(x=>x.bin==='general');
 take(x=>!['general','blue',lastSpecial].includes(x.bin)&&!recentItems.slice(-4).includes(x.id));
 if(picked.length<3)take(x=>!['general','blue'].includes(x.bin));
 lastSpecial=picked[2].bin;
 take(x=>x.bin!==lastSpecial);
 for(const x of picked)recentItems=[...recentItems.filter(k=>k!==x.id),x.id];
 return shuffle(picked)
}
function start(){
 const [which,step]=location.hash.slice(1).split('/');
 const resume=game==='carbon'&&which==='carbon'&&state?.pages;
 game=which;
 if(game==='sort'){
  round=makeRound();state={i:0,score:0,combo:0,best:0,miss:[]};sorting()
 }else if(game==='carbon'){
  if(!resume)state={main:null,picks:[],pages:{main:0,sides:0}};
  if(step==='bowl'&&state.main&&state.picks.length===2)return servePot();
  if(step==='sides'&&state.main)return hotpot('sides');
  if(step)history.replaceState(null,'','#carbon');
  hotpot('main')
 }else if(game==='waste')newShop();
 else{state={};home();focusPage()}
}


let unlock;
lesson.oncancel=e=>e.preventDefault();
lesson.onclose=()=>{clearTimeout(unlock);};
function teach(ok,title,body,buttons){
 clearTimeout(unlock);
 lesson.innerHTML=`<div class="lessonText" tabindex="-1" autofocus><div class="stamp ${ok?'yes':'no'}">${ok?'✓':'!'}</div><h2 id="feedbackTitle">${bi(...title)}</h2>${body}</div>
 <div class="lessonFoot"><div class="reading"></div>${buttons.map(([id,z,e])=>`<button disabled id="${id}" class="primary">${z} · ${e}</button>`).join('')}</div>`;
 lesson.showModal();lesson.querySelector('.lessonText').scrollTop=0;;
 const readyAt=performance.now()+readTime;
 function enableNext(){
  if(!lesson.open)return;
  if(performance.now()<readyAt){unlock=setTimeout(enableNext,readyAt-performance.now());return}
  lesson.querySelectorAll('button').forEach(x=>x.disabled=false);
  lesson.querySelector('.reading').classList.add('done');
 }
 unlock=setTimeout(enableNext,readTime);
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
 `<div class="route">${icon(x.id)}<div>${bi(...boxes[x.bin])}</div></div>`+pair(x.whyZh,x.whyEn)+itemLink(x),
 [s.i===3?['next','看成绩','Results']:['next','下一件','Next']])
}
function nextItem(){
 const s=state;if(++s.i<4)return sorting();
 finish(s.score>=3,`分对 ${s.score}/4 · 最长连对 ${s.best}`,`${s.score}/4 correct · Best streak ${s.best}`,
 note('社区蓝桶 · '+blueGuide[0],'Blue recycling bin · '+blueGuide[1])+s.miss.map(x=>`<div class="recap">${icon(x.id)}${pair(x.whyZh,x.whyEn)}</div>`).join('')+
 pair('先看收集标志。电池、电子产品和衣物各有接收要求。','Check the labels. Batteries, electronics and clothes have different collection rules.')+sourceLinks(science.sort.sources.slice(0,2)))
}

// Artwork for the selected menu. Ingredient pictures are the same local SVGs as the menu.
function potArt(keys) {
  const foods = keys.slice(0, 3);
  const garnish = [
    [79,94,24],[161,151,-35],[201,132,14],[108,83,-24],[211,181,25],
    [62,127,-41],[178,168,-15],[123,65,12],[208,162,43],[283,97,32]
  ].map(([x,y,a]) => `<g transform="translate(${x} ${y}) rotate(${a})" stroke-width="1.8" stroke="#548444">
      <ellipse rx="5.8" ry="3.6" fill="#91ce60"/><ellipse rx="2.1" ry="1.1" fill="#fef3a6" stroke="none"/>
    </g>`).join('');
  const bubbles = [
    [86,82,4],[96,80,2],[290,98,4],[297,110,2.6],[164,129,3.1],[173,139,5],
    [185,136,2],[143,177,4],[266,92,3],[272,88,1.8],[154,179,2.3],[68,149,3],
    [76,157,2.1],[193,150,3.1],[200,155,1.6],[128,89,3.7],[65,112,2.8],
    [192,180,4],[172,163,2.6],[195,171,4.2],[116,71,3.6],[108,72,2.5]
  ].map(([x,y,r],i) => `<circle class="pot-bubble" cx="${x}" cy="${y}" r="${r}" style="animation-delay:-${i*.23}s"/>`).join('');
  const glints = [[31,55,1],[71,27,.66],[318,190,.8],[335,167,.45],[49,218,.7]].map(([x,y,s]) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -15Q1 -2 11 0Q1 1 0 15Q-2 1 -11 0Q-1 -2 0 -15Z" stroke-width="2.5" fill="#fff588"/>`).join('');
  const steam = [132,180,228].map((x,i) =>
    `<path class="pot-steam" transform="translate(${x} ${i===1?4:12}) scale(${i===1?1.2:1})" d="M0 32Q-9 24 0 16T0 0" style="animation-delay:-${i*.72}s"/>`).join('');
  // Each group holds a separate serving. Rotate back pieces to keep the silhouettes readable.
  const placement = foods.length === 1 ? [[180,115,1.28]] :
    foods.length === 2 ? [[122,114,1.08],[238,114,1.08]] : [[180,83,1.1],[113,134,1],[247,134,1]];
  function serving(key, index) {
    const [x,y,s] = placement[index];
    const angle = [0,-9,10][index];
    const url = artSrc(key);
    const part = (dx,dy,w,a) => `<image x="${-w/2}" y="${-w*11/24}" width="${w}" height="${w*11/12}" transform="translate(${dx} ${dy}) rotate(${a})" href="${url}" xlink:href="${url}"/>`;
    const slices = {
      radish:['#fffbe5','#d9eebd','#b2cf95'], spud:['#ffdf88','#cf8a4a','#dea04d'],
      tom:['#ff9171','#ec5734','#ffcb9c'], corn:['#ffe881','#f7a824','#e8a12d']
    };
    let stack;
    if (slices[key]){
      const [f,b,c] = slices[key];
      const middle = key === 'tom' || key === 'corn';
      const cut = (dx,dy,a) => `<g transform="translate(${dx} ${dy}) rotate(${a})" stroke-width="2.3">
        <ellipse cy="5" rx="20" ry="12.5" fill="${b}"/><ellipse rx="20" ry="12.5" fill="${f}"/>
        ${middle?`<path d="M0 -11V11M-18 0H18M-13 -8 13 8M-13 8 13 -8" stroke="${c}" stroke-width="2.6"/>
          <ellipse rx="8" ry="5" fill="#fff3c6" stroke="${c}" stroke-width="1.9"/>`:
          `<path d="M-12 -4Q-4 -10 9 -6" stroke="#fff" opacity=".9"/>
          <path d="M8 5 11 4" stroke="${c}"/>`}
      </g>`;
      stack = part(0,-5,78,-13)+cut(-11,18,-10)+cut(13,21,9);
    } else if (['egg','shrimp','chick','fish','lamb','peas'].includes(key)){
      stack = part(13,-10,75,13)+part(-12,10,78,-13);
    } else {
      stack = part(-21,-10,62,-16)+part(21,-12,63,19)+part(0,8,81,-4);
    }
    return `<g data-pot-food="${key}" transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">
      <ellipse cy="24" rx="43" ry="13" fill="#b95222" opacity=".32" stroke="none"/>
      ${stack}
      <path d="M-32 28Q-15 39 4 35T34 29" stroke="#ffbb54" stroke-width="4"/>
      <path d="M-23 32Q-12 36 -4 35M11 34 22 32" stroke="#fff3ad" stroke-width="2.3"/>
    </g>`;
  }
  return `<svg class="pot-art" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 360 280" fill="none" stroke="#173f35" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" style="width:100%;height:auto;display:block" aria-hidden="true">
    <style>
      @media (prefers-reduced-motion: no-preference) {
        .pot-art .pot-bubble{animation:hotpotBubble 2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
        .pot-art .pot-steam{animation:hotpotSteam 2.6s ease-in-out infinite}
        @keyframes hotpotBubble{0%,100%{opacity:.45;transform:scale(.68)}50%{opacity:1;transform:translateY(-2px) scale(1.1)}}
        @keyframes hotpotSteam{0%,100%{opacity:.42;stroke-dasharray:26 25;stroke-dashoffset:-12}50%{opacity:1;stroke-dasharray:40 11;stroke-dashoffset:0}}
      }
    </style>
    <ellipse cx="180" cy="254" rx="127" ry="19" fill="#a86135" stroke="none" opacity=".21"/>
    ${glints}
    <g fill="#526a63">
      <path d="M50 98H22Q4 98 4 118V136Q4 151 25 151H48L46 136H25Q19 136 19 130V118Q19 113 25 113H50Z"/>
      <path d="M310 98H338Q356 98 356 118V136Q356 151 335 151H312L314 136H335Q341 136 341 130V118Q341 113 335 113H310Z"/>
    </g>
    <path d="M12 123V114Q12 106 23 106H34M328 106H338Q348 106 348 114V123" stroke="#a7c8b3" stroke-width="3.5"/>
    <path d="M36 119 45 173Q57 261 180 263Q303 261 315 173L324 119Z" fill="#d65440"/>
    <path d="M43 131 53 177Q64 250 181 252Q263 251 286 199L300 128Z" stroke="none" fill="#ff7956"/>
    <path d="M59 175Q66 196 77 205M85 212 92 217" stroke="#ffce93" stroke-width="7"/>
    <ellipse cx="180" cy="118" rx="145" ry="87" fill="#ffa56e"/>
    <ellipse cx="180" cy="118" rx="136" ry="79" fill="#9d4935" stroke-width="2.8"/>
    <ellipse cx="180" cy="122" rx="133.6" ry="74" fill="#ed8836" stroke="none"/>
    <ellipse cx="180" cy="125" rx="129" ry="69" fill="#ffc253" stroke="none"/>
    <path d="M60 118Q72 77 147 64M206 63Q287 76 297 119M92 162Q125 187 190 187" stroke="#ffdd79" stroke-width="5"/>
    <path d="M53 85Q71 57 113 46M296 168Q258 196 202 199M176 200H161" stroke="#ffe0b4" stroke-width="4.3"/>
    <path d="M236 87 303 10M255 94 334 27" stroke-width="10"/>
    <path d="M236 87 303 10M255 94 334 27" stroke="#de9353" stroke-width="5"/>
    <path d="M291 23 295 18M319 40 324 36" stroke="#ffe4a7" stroke-width="4"/>
    ${foods.map(serving).join('')}
    ${garnish}
    <g stroke="#fff3ad" fill="#ffdf76" stroke-width="1.8">${bubbles}</g>
    <g stroke="#91b7a6" stroke-width="5.2">${steam}</g>
    <g transform="translate(180 225)" stroke="none">
      <ellipse cx="-34" rx="5.8" ry="7.4" fill="#183e36"/><ellipse cx="34" rx="5.8" ry="7.4" fill="#183e36"/>
      <circle cx="-35.5" cy="-2.4" r="1.9" fill="#fff"/><circle cx="32.5" cy="-2.4" r="1.9" fill="#fff"/>
      <ellipse cx="-48" cy="7" rx="10" ry="5.3" fill="#ffb2a0"/><ellipse cx="48" cy="7" rx="10" ry="5.3" fill="#ffb2a0"/>
      <path d="M-12 2Q0 6 12 2Q12 21 0 21Q-12 21 -12 2Z" fill="#183e36"/>
      <path d="M-7 13Q0 8 7 13Q0 24 -7 13" fill="#ff9d9f"/>
    </g>
  </svg>`;
}


// Hotpot is a comparison, with no quota or failure condition.
const foods=()=>Object.keys(science.carbon.foods);
const total=ks=>ks.reduce((sum,k)=>sum+food(k).grams,0);
const orderedFoods=()=>foods().sort((a,b)=>food(a).grams-food(b).grams);
const mealKeys=()=>[state.main,...state.picks];
const digits=n=>n.toLocaleString('en-SG');
const carbon=n=>digits(n)+' g CO₂e';
const names=(ks,i)=>ks.map(k=>food(k).name[i]).join(' + ');
function goPot(step){location.hash=step==='main'?'carbon':'carbon/'+step}
function menuBtn(k,isMain){
 const active=isMain?state.main===k:state.picks.includes(k);
 return `<button class="ingredient" data-${isMain?'main':'food'}="${k}" aria-pressed="${active}">
  <span class="ing">${icon(k)}<span>${bi(...food(k).name)}</span></span>${active?'<b class="tick">✓</b>':''}</button>`
}
function hotpot(step,keepPosition=false){
 const s=state,main=step==='main';
 s.step=step;
 const menu=foods().filter(k=>main||k!==s.main);
 const count=Math.ceil(menu.length/6);
 const p=s.pages[step]=(s.pages[step]+count)%count;
 const pager=`<div class="pager">
 <button data-turn="-1" aria-label="上一页 Previous page">${arrow}</button>
 <span>${p+1} / ${count} <i>${menu.length} 款 · ${menu.length} choices</i></span>
 <button data-turn="1" aria-label="下一页 Next page">${arrow}</button></div>`;
 const selected=s.picks.map(k=>`<button class="chip" data-food="${k}" aria-label="取消 Remove ${food(k).name.join(' ')}">${icon(k)}<span>${bi(...food(k).name)}</span> ×</button>`);
 const intro=main?`<div class="potIntro">${image('carbon')}${heading('你想先点哪道主菜？','Pick your favourite main')}</div>`:
 `<div class="potMain">${icon(s.main)}<div>${bi(...food(s.main).name)}</div>${action('backMain','换主菜','Change','outline')}</div>
 ${heading('再点两道配菜','Pick two sides')}`;
 const body=`<div class="potMenu">${intro}
 <div class="grid3">${menu.slice(p*6,p*6+6).map(k=>menuBtn(k,main)).join('')}</div>${pager}
 ${main?`<div class="minor">按口味点菜，开锅后看碳足迹。<br>Choose by taste. See the footprint after serving.</div>`:
 `<div class="chipTray">${[0,1].map(i=>selected[i]||`<span class="chip emptySlot">＋ 配菜 ${i+1} · Side</span>`).join('')}</div>
 <button id="order" class="wide primary" ${s.picks.length===2?'':'disabled'}>${s.picks.length===2?'开锅！ · Serve':'已选 '+s.picks.length+'/2 · Pick two'}</button>`}</div>`;
 if(keepPosition)shell(body);else show(body)
}
function chooseMain(k){
 const s=state;
 s.main=k;
 s.picks=s.picks.filter(x=>x!==k);
 goPot('sides')
}
function changeSide(k){
 const s=state;
 if(k===s.main)return;
 if(s.picks.includes(k))s.picks=s.picks.filter(x=>x!==k);
 else if(s.picks.length===2){
  popup('想换下哪一盘？','Replace which side?',`<div class="swapSides">${s.picks.map((x,i)=>`<button class="outline" data-replace="${i}" data-with="${k}">${icon(x)}${bi(...food(x).name)}</button>`).join('')}</div>`);
  return
 }else s.picks.push(k);
 hotpot('sides',true)
}
function swapMenu(slot){
 const meal=mealKeys(),old=meal[slot];
 const choices=orderedFoods().filter(k=>!meal.includes(k));
 popup('换下'+food(old).name[0],'Swap out '+food(old).name[1],`<div class="minor">每盘同为 100 克，右边显示整锅的排放变化。<br>Change in g CO₂e for a 100 g swap</div>`+
 choices.map(k=>{
  let d=food(k).grams-food(old).grams;
  return `<button class="swapLine" data-swap="${slot}" data-with="${k}">${icon(k)}<span>${bi(...food(k).name)}</span><strong>${d>0?'+':''}${digits(d)} g</strong></button>`
 }).join(''))
}
info.addEventListener('click',e=>{
 const b=e.target.closest('button[data-with]');
 if(!b||game!=='carbon')return;
 const {swap,replace,with:k}=b.dataset;
 info.close();
 if(replace!==undefined){state.picks[+replace]=k;return hotpot('sides',true)}
 if(swap!==undefined){
  const meal=mealKeys();
  state.previous=total(meal);
  if(+swap===0)state.main=k;else state.picks[+swap-1]=k;
  servePot()
 }
});
function comparison(ks,low,idx){
 const val=total(ks);
 return `<div class="compareLine c${idx}"><div>${bi(...[['你的这锅','Your pot'],['保留主菜的最低值','Lowest with your main'],['全菜单最低组合','Lowest on this menu']][idx])}<b>${carbon(val)}</b></div>
 <div class="scale"><i style="width:${100*val/low}%"></i></div>
 <div class="recipestr">${bi(names(ks,0),names(ks,1))}</div></div>`
}
function carbonFact(meal){
 if(meal.some(k=>['lamb','beef'].includes(k)))return pair('牛羊消化饲料时会产生甲烷。这是牛羊肉平均碳足迹较高的原因之一。','Cattle and sheep release methane as they digest feed. This is one reason beef and lamb tend to have larger footprints.');
 if(meal.some(k=>['pork','chick','shrimp','fish','egg'].includes(k)))return pair('饲料从种植到加工也会产生排放。食材还没送到餐桌，生产环节就已经留下碳足迹。','Growing and processing feed adds emissions long before food reaches the table.');
 return pair('蔬菜的足迹也不为零。种植时的肥料、农机和运输都会影响排放。','Vegetables have a footprint too. Fertiliser, farm machinery and transport all contribute.')
}
function servePot(){
 const s=state,ks=mealKeys(),sum=total(ks),sorted=orderedFoods();
 const best=[s.main,...sorted.filter(k=>k!==s.main).slice(0,2)];
 const diff=sum-total(best),change=sum-(s.previous??sum);
 s.step='bowl';medals.add('carbon');
 const delta=change?`<div class="delta">${bi(`比上一锅${change>0?'多':'少'} ${carbon(Math.abs(change))}`,`${change>0?'+':''}${digits(change)} g CO₂e vs. last pot`)}</div>`:'';
 const trays=ks.map((k,i)=>`<button class="plate" data-slot="${i}" aria-label="更换 Swap ${food(k).name.join(' ')}">${icon(k)}${bi(...food(k).name)}<b>${digits(food(k).grams)} g</b><small>换 · Swap</small></button>`).join('');
 const all=sorted.map(k=>`<div class="foodrow ${ks.includes(k)?'selected':''}">${icon(k)}<div>${bi(...food(k).name)}${food(k).proxy?`<small>≈ ${food(k).proxy}</small>`:''}</div><b>${digits(food(k).grams)} g</b></div>`).join('');
 show(`<div class="bowl">
 <div class="potHero">${potArt(ks)}<div class="potTotal">${bi('这一锅约','Your pot ≈')} <strong>${carbon(sum)}</strong></div></div>
 ${delta}
 <div class="benchmarks">
 ${[[best,'主菜不变，最低约','Lowest with your main'],[sorted.slice(0,3),'全菜单最低约','Menu minimum']].map(([k,z,e])=>`<div>${bi(z,e)}<b>${carbon(total(k))}</b></div>`).join('')}
 </div>
 <div class="minor">每盘 100 克 · 下列数值为排放量<br>100 g each · Footprints in g CO₂e</div>
 <div class="plates">${trays}</div>
 <div class="buttons">${action('backMain','换主菜','Main','outline')}${action('backSides','改配菜','Sides','outline')}</div>
 <div class="insight">${carbonFact(ks)}</div>
 <h2>${bi('还有哪些搭配？','Compare combinations')}</h2>
 ${[ks,best,sorted.slice(0,3)].map((row,i)=>comparison(row,sum,i)).join('')}
 ${note(diff?`保留${food(s.main).name[0]}，只调整配菜，最多可少约 ${carbon(diff)}。`:'主菜不变时，这两道配菜的估算排放最低。',diff?`Keeping ${food(s.main).name[1].toLowerCase()}, changing only the sides could cut about ${carbon(diff)}.`:'With the same main, these sides give the lowest estimate.','plain')}
 ${pair('每锅三种不同食材，未计汤底及烹调。参考值来自全球均值，差距很小时不宜分高下。口味和营养也很重要。','Three different ingredients, excluding broth and cooking. Small gaps in global averages may not hold locally. Taste and nutrition matter too.')}
 <h2>${bi('全部食材 · 每份 100 克','All ingredients · per 100 g')}</h2>
 <div class="minor">CO₂e 是二氧化碳当量 · 黄色为已选<br>CO₂e = carbon dioxide equivalent<br>Yellow = in your pot<br>≈ 同类均值 · Food group proxy</div>${all}
 <div class="again">${action('freshPot','重新点菜','Start over')}<a class="primary secondary" href="#home">首页 · Home</a></div>
 <details><summary>${bi('数据来源与计算','Data and calculation')}</summary>${deep()}</details></div>`)
}



// Sample shelf prices in Singapore cents. Products, promotions and demand are fictional.
const dollars=cents=>'S$'+(cents/100).toFixed(2);
const deals=[
 ['买一送一','Buy 1, get 1 free'],
 ['第二件半价','2nd item half price'],
 ['买二送一','Buy 2, get 1 free']
];
const fates=[['后来丢掉','Discarded'],['下周用','Kept'],['送邻居','Shared']];
function atTill(price,deal,count){
 const group=deal===2?3:2;
 return price*count-Math.floor(count/group)*(deal===1?price/2:price)
}
function receipt(sc,count,fate){
 const price=sc.item.price;
 const paid=atTill(price,sc.deal,count);
 const needed=Math.max(0,sc.actual-sc.home);
 const boughtLater=Math.max(0,needed-count);
 const extra=Math.max(0,count-needed);
 const bin=fate===0?extra:0;
 const loss=count?Math.round(paid*bin/count):0;
 return {paid,needed,used:Math.min(needed,count),boughtLater,extra,bin,loss,total:paid+boughtLater*price}
}
let shopDeck=[],lastProduct=-1,lastDeal=-1;
function newShop(index){
 const stock=science.waste.products;
 const first=lastProduct===-1;
 if(!shopDeck.length)shopDeck=shuffle(stock.map((_,i)=>i)).filter(i=>i!==lastProduct);
 if(index===undefined)index=first?0:shopDeck.pop();
 shopDeck=shopDeck.filter(i=>i!==index);
 const home=first?1:choose([0,1,1,2]);
 const plan=home+(first?2:choose([1,2,2,3,3,4]));
 const delta=first?-1:choose([-2,-1,-1,0,0,1]);
 const actual=Math.max(home,plan+delta);
 const deal=first?0:choose([0,1,2].filter(i=>i!==lastDeal));
 lastProduct=index;lastDeal=deal;
 state={item:stock[index],home,plan,actual,deal,count:null,fate:0,roundDone:false};
 shopView()
}
function marketHelp(){
 return pair('价格和情节都是模拟。先吃家里的，缺的按原价补买。促销仅限本次结账，同一优惠可按组重复。比较时固定同一周的实际需求。','Fictional prices and events. Use home stock first. Apply the deal to each complete group at checkout only. Top up later at the regular price. The same week is used for every comparison.')+
 pair('整周支出 = 结账实付 + 后来补买。丢弃成本 = 首次实付 × 丢弃件数 ÷ 首次带回件数，四舍五入到分。它已包括在支出中，不能再加一次。','Weekly spend = checkout + top-ups. Discarded cost = checkout paid × units discarded ÷ units brought home, rounded to cents. It is already included in spending.')+
 pair('本周留着或分享出去的食物不算丢弃。比较仅计算本周购买这款食物的现金，不计已有库存、交通费或下周的价值。','Items kept or shared are not counted as discarded. The comparison covers this week’s purchases of this item only. It excludes prior stock, travel and future value.')+sourceLinks(science.waste.sources)
}
function packName(n,unit){
 return n?[`拿 ${n} ${unit}`,`Take ${n}`]:['先不买','Skip today']
}
function shopView(){
 const s=state,{item,home,plan,deal}=s;
 s.count=null;
 const cards=[1,2,3,4].map(n=>{
  const amount=atTill(item.price,deal,n);
  return `<button class="pack" data-buy="${n}"><div class="picons">${icon(item.id).repeat(n)}</div>
  <b>${packName(n,item.unit).join(' · ')}</b>
  <strong>${dollars(amount)}</strong></button>`
 }).join('');
 show(`<div class="supermarket">
 <div class="promo"><div class="promotag">${bi(...deals[deal])}</div>
 <div class="shelfLabel">${bi(...item.name)}<b>${dollars(item.price)} / ${item.unit} · each</b></div></div>
 <div class="stockline">${bi(`家里有 ${home} ${item.unit}，这周${s.roundDone?'实际'+item.verb:'预计'+item.verb[0]} ${s.roundDone?s.actual:plan} ${item.unit}。`,
 `${home} at home · ${s.roundDone?'Actually used':'Expect to use'} ${s.roundDone?s.actual:plan} this week`)}</div>
 ${heading('你会拿多少？','How many would you take?')}
 <div class="cartgrid">${cards}</div>
 <div class="minor">不够再按原价补买 · Top up at full price</div>
 <div class="shopbtns"><button data-buy="0" class="outline">先不买 · Skip</button>${action('products','换商品','Browse','outline')}</div>
 <small>模拟价格 · Sample prices</small></div>`)
}
function browseShop(){
 popup('挑一件商品','Choose a product',`<div class="grid2 storelist">${science.waste.products.map((x,i)=>`<button class="ingredient" data-product="${i}"><span class="ing">${icon(x.id)}<span>${bi(...x.name)}</span></span></button>`).join('')}</div>`)
}
info.addEventListener('click',e=>{
 const b=e.target.closest('[data-product]');
 if(b&&game==='waste'){info.close();newShop(Number(b.dataset.product))}
});
function shopTip(s,r){
 const {item,deal}=s;
 const exact=receipt(s,r.needed,s.fate);
 const delta=r.total-exact.total;
 if(r.bin>0){
  if(delta===0)return [`少拿 ${r.bin} ${item.unit}，少浪费价值 ${dollars(r.loss)} 的食物。这次同价，账单不会变。`,
   `The discarded share cost ${dollars(r.loss)}. Taking only what you used would cost the same this week. Less waste, same bill.`];
  return [`丢掉的部分合计 ${dollars(r.loss)}。如果只拿 ${r.needed} ${item.unit}，这周能少付 ${dollars(delta)}。`,
   `The discarded share cost ${dollars(r.loss)}. Taking just ${r.needed} at checkout would save ${dollars(delta)} this week.`]
 }
 if(r.extra>0)return [`${s.fate===1?'留到下周':'分享给需要的人'}的 ${r.extra} ${item.unit}没有丢掉。本周已经付的钱不变，改变的是食物的去向。`,
 `${r.extra} ${s.fate===1?'kept for later':'shared'} instead of discarded. The food has a use and this week’s bill stays the same.`];
 if(r.boughtLater>0)return [`不够时按原价补了 ${r.boughtLater} ${item.unit}。${delta>0?`如果一次拿够，能少花 ${dollars(delta)}。`:'这次分开买也花一样的钱。'}`,
 `You paid full price for ${r.boughtLater} more. ${delta>0?`Buying enough upfront would save ${dollars(delta)}.`:'Buying in stages cost the same this time.'}`];
 const saved=r.needed*item.price-r.paid;
 if(!saved&&s.count===1&&s.deal===0)return ['刚好够用。如果多拿赠品却没吃完，花的钱一样，却可能多丢一份。','Just enough. The free extra would cost no more, but it could go to waste.'];
 return [saved?`正好用完！和全部按原价买相比，这次优惠省下 ${dollars(saved)}。`:'刚好够用。先看看家里有什么，按需要买，哪怕不凑优惠也可以。',saved?`All used. The deal saved ${dollars(saved)} compared with the regular price.`:'Just enough. Check what you have at home before deciding whether to take a deal.']
}
function checkout(n,reset=true){
 const s=state,{home,plan,item,actual,deal}=s,u=item.unit;
 s.count=n;s.roundDone=true;medals.add('waste');
 const r=receipt(s,n,s.fate),left=r.extra;
 const event=actual<plan?['临时外出，用得少了','Plans changed · Out more']:actual>plan?['朋友来访，多用了一些','A friend visited']:['这一周按计划过','The week went as planned'];
 const remaining=left?`<div class="endScene">
 <div class="ending">${icon(s.fate===0?'shopbin':'shopbag')}<div>${bi(`多出 ${left} ${u}，${['忘在家里，后来丢了。','留到下周。','分享给了邻居。'][s.fate]}`,
 `${left} extra · ${['forgotten and discarded','kept for later','shared with a neighbour'][s.fate]}`)}</div></div>
 <div class="testfate">${bi('改写结局，看看钱会变吗？','Change the ending. Does the bill change?')}</div>
 <div class="fates">${fates.map((x,i)=>`<button data-fate="${i}" aria-pressed="${s.fate===i}">${bi(...x)}</button>`).join('')}</div></div>`:
 `<div class="nothing">${bi('刚好用完，没有丢弃。','All used, nothing discarded.')}</div>`;
 const row=(z,e,amount)=>`<div class="billrow"><span>${z} · ${e}</span><b>${dollars(amount)}</b></div>`;
 const table=[0,1,2,3,4].map(q=>{
  const line=receipt(s,q,s.fate);
  return `<button class="compareBuy" data-again="${q}" aria-pressed="${q===n}"><b>${q} ${u}</b><span>${dollars(line.total)}</span><span>${line.bin} ${u}</span></button>`
 }).join('');
 const html=`<div class="shoppingEnd">
 <div class="weekEvent">${icon(item.id)}<div>${bi(...event)}<strong>${bi(`预计 ${plan} ${u}，实际${item.verb} ${actual} ${u}`,`Planned ${plan} · Used ${actual}`)}</strong></div></div>
 <div class="receipt">
 <div class="billhead">${bi('本周小票 · '+item.name[0],'Weekly receipt · '+item.name[1])}</div>
 <div class="terms">${deals[deal].join(' · ')}<br>家里有 ${home} ${u} · ${home} at home</div>
 ${row(`带回 ${n} ${u}`,'Checkout',r.paid)}
 ${row(`补买 ${r.boughtLater} ${u}`,'Top-up',r.boughtLater*item.price)}
 <div class="totalBill">${row('总支出','Spent',r.total)}</div>
 <div class="wastePrice ${r.bin?'lost':''}">${bi(`丢掉 ${r.bin} ${u} · 均摊成本`,`${r.bin} discarded · Included above`)}<strong>${dollars(r.loss)}</strong></div></div>
 ${note(...shopTip(s,r),'plain')}${remaining}
 <div class="shopbtns">${action('rewind','重选','Rewind','outline')}${action('replay','换一周','New week')}</div>
 ${heading('同一周，换个买法呢？','Same week, different purchase?')}
 <div class="minor">点一行看小票 · Tap to compare</div>
 <div class="compareBuy keys">${biThree([['拿回','Taken'],['总支出','Spent'],['丢弃','Discarded']])}</div>${table}
 <div class="minor">${bi(`同一周、相同用量。多余的${fates[s.fate][0]}。`,`Same use. Extras · ${fates[s.fate][1]}`)}</div>
 <div class="shopbtns">${action('products','换商品','Browse','outline')}<a href="#home" class="outline">首页 · Home</a></div>
 <details><summary>${bi('小票怎么算？','How the receipt works')}</summary>${deep()}</details></div>`;
 if(reset)show(html);else{shell(html);$('.receipt').classList.add('revised');$('.wastePrice').scrollIntoView({block:'nearest'})}
}
function biThree(arr){return arr.map(a=>`<span>${bi(...a)}</span>`).join('')}
function shopClick(b){
 const d=b.dataset;
 if(d.buy!==undefined||d.again!==undefined){play('tap',.42);return checkout(+(d.buy??d.again))}
 if(d.fate!==undefined){state.fate=+d.fate;return checkout(state.count,false)}
 if(b.id==='rewind')return shopView();
 if(b.id==='products')return browseShop()
}

lesson.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 lesson.close();if(b.id==='next')nextItem()
});
page.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled||lesson.open)return;
 const d=b.dataset,s=state;
 if(b.id==='replay')return start();

 if(s.ended)return;
 if(d.bin)return sortPick(b);
 if(game==='carbon'){
  if(d.turn){s.pages[s.step]+=Number(d.turn);return hotpot(s.step,true)}
  if(d.main)return chooseMain(d.main);
  if(d.food)return changeSide(d.food);
  if(b.id==='order'&&s.picks.length===2){play('win',.47);return goPot('bowl')}
  if(b.id==='freshPot'){state={};return goPot('main')}
  if(b.id==='backMain'||b.id==='backSides'){
   if(s.step==='bowl')s.previous=total(mealKeys());
   return goPot(b.id==='backMain'?'main':'sides')
  }
  if(d.slot!==undefined)return swapMenu(Number(d.slot))
 }
 if(game==='waste')shopClick(b)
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
