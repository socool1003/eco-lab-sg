'use strict';
const $ = q => document.querySelector(q);
const page = $('#page'), info = $('#info');
const games = [
 ['sort','回收接力赛','Sorting Relay',25,'垃圾分类','Recycling'],
 ['carbon','火锅拼盘','Hotpot Picks',30,'饮食减碳','Food & carbon'],
 ['dinner','一人晚餐','Dinner for One',30,'珍惜食物','Save food']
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
 <span class="time">${medals.has(id)?(id==='carbon'?'✓ 已品尝 · Tasted':id==='dinner'?'✓ 已体验 · Played':'★ 已通关 · Cleared'):clock+' '+sec+' 秒 · '+sec+'s'}</span>${image(id,'art')}
 <div class="name">${bi(zh,en)}</div>
 <div class="play"><span>开玩 <span lang="en">Play</span></span>${arrow}</div>
 </a>`).join('')}</div>
 <div class="foot"><button id="refs">${book} 知识来源 <span lang="en">Sources</span></button></div>`;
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
const sound={music:true,sfx:true},decoded={},tracks={};

let ctx,loop,musicGain,active=true,offset=0,started=0;
try{
 const saved=JSON.parse(localStorage.getItem('lab7-sound')||'{}');
 for(const k of ['music','sfx'])if(typeof saved[k]==='boolean')sound[k]=saved[k];

}catch{}
function soundStatus(){
 const waiting=sound.music&&ctx?.state!=='running';
 for(const k of ['music','sfx'])$('#'+k).setAttribute('aria-pressed',sound[k]);
 $('#music').classList.toggle('waiting',waiting);
 $('#music').title=waiting?'轻触页面播放 · Tap anywhere to start':sound.music?'关闭音乐 · Music off':'打开音乐 · Music on';
 $('#music').setAttribute('aria-label',$('#music').title);

}
function remember(){
 try{localStorage.setItem('lab7-sound',JSON.stringify(sound))}catch{}
 soundStatus()
}
function stopMusic(){
 if(!loop)return;
 const t=ctx.currentTime;
 offset=(offset+Math.max(0,t-started))%(loop.loopEnd?loop.loopEnd-loop.loopStart:loop.buffer.duration);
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
 const buffer=decoded['firelight'];
 if(loop||ctx.state!=='running'||!buffer)return;
 loop=ctx.createBufferSource();loop.buffer=buffer;loop.loop=true;
 // The MP3 encoder adds delay and padding. Use the original 135-second length.
 const extra=buffer.duration-135;
 if(extra>0.001&&extra<.12){loop.loopStart=Math.min(1105/48000,extra);loop.loopEnd=loop.loopStart+135}
 musicGain=ctx.createGain();musicGain.gain.value=0;
 started=ctx.currentTime;offset%=buffer.duration;
 musicGain.gain.setValueAtTime(0,started);
 musicGain.gain.linearRampToValueAtTime(.30,started+3);
 loop.connect(musicGain).connect(ctx.destination);loop.start(started,offset+loop.loopStart)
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
 if(sound.music)loadAudio('firelight');
 for(const name of ['tap','oops','win'])loadAudio(name);
 music()
}
function wake(e){
 if(e.target?.closest?.('#music,#sfx'))return;
 enable()
}
for(const evt of ['pointerdown','pointerup','touchend','keydown'])document.addEventListener(evt,wake,{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>document.hidden?stopMusic():enable());
window.addEventListener('pagehide',()=>{active=false;stopMusic()});
window.addEventListener('pageshow',()=>{active=true;enable()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a,summary');
 if(b?.id==='music'||b?.id==='sfx'){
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
 if(game==='dinner')return dinnerHelp();
 return pair('采用 Poore 与 Nemecek 的全球平均数据。每公斤食材的千克 CO₂e 数值乘 100，得到每 100 克食材的克 CO₂e。未计汤底和烹调。','Using Poore & Nemecek global means, multiply kg CO₂e per kg by 100 to get g CO₂e per 100 g. Broth and cooking are excluded.')+
 pair('牛肉采用肉牛群均值，奶牛群来源的牛肉数值不同。部分食材使用同类平均值。','Beef uses the beef-herd average. Dairy-herd beef differs. Some foods use group averages.')+
 Object.values(science.carbon.foods).filter(x=>x.proxy).map(x=>`<div class="data proxy"><b>${x.name.join(' ')}</b><span>${x.proxy}</span></div>`).join('')+sourceLinks(science.carbon.sources);
}
$('#help').onclick=()=>popup('怎么玩 · 版本七','How to play · V7',
 pair('回收接力赛 · 每局 4 件，拖动或点选去处，分对 3 件过关。阅读 2.5 秒后可以继续。每题提供官方链接。','Sorting Relay · Drag or tap. Get 3 of 4 right. Next unlocks after 2.5 seconds. Each item links to official guidance.')+
 pair('火锅拼盘 · 点一道主菜、两道配菜。翻页找食材，随时能改。开锅后点任意一盘试着换菜，看看排放差多少。','Hotpot Picks · Choose a main and two sides. Change any plate before or after serving to see how the footprint changes.')+
 pair('一人晚餐 · 周一下班买菜，可买多种。点格子排每晚的菜单，再逐份点选冷藏或冷冻。留空的晚餐用家中食材。','Dinner for One · Shop for several foods. Tap the grid to plan each dinner. Chill or freeze individual portions. Empty home nights use pantry food.')+
 pair('♫ 音乐、喇叭音效、AA 字号。','♫ music, speaker for effects, AA for text size.'));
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
 }else if(game==='dinner')openWeek(step);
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



// Dinner for One • each purchased portion owns a dinner slot and a storage choice.
const nights=[['周一','Mon'],['周二','Tue'],['周三','Wed'],['周四','Thu'],['周五','Fri']];
const dollars=c=>'S$'+(c/100).toFixed(2);
const veg=x=>x.kind==='leaf'||x.kind==='fungi';
const newPortion=()=>({day:-1,ice:false});
const newLine=x=>({x,portions:[],method:'basket'});
function priceFor(x,n){
 const [one,two,three]=x.prices;
 return [0,one,two,three,Math.min(three+one,two*2),three+two][n]
}
function billLine(line,compare='chosen'){
 const {x,portions,method}=line,produce=veg(x);
 const booked=portions.filter(p=>p.day>=0);
 const each=method==='later',split=method==='split';
 const units=each||split?booked.slice():portions.slice();
 if(split&&!units.length)units.push(portions[0]);
 const price=each?units.length*x.prices[0]:split?x.prices[1]/2:priceFor(x,units.length);
 const cost=i=>Math.round(price*(i+1)/units.length)-Math.round(price*i/units.length);
 let expired=0,loss=0,extra=0,stock=0,frozen=0;
 const slots=units.map(({day,ice},i)=>{
  const late=day<0||day>x.end;
  const cold=!each&&!produce&&day!==0&&(compare==='protect'?late:compare==='plain'?false:ice);
  let status='fresh';
  if(each)status='shop';
  else if(cold){status=day<0?'stored':'thaw';frozen++}
  else if(produce&&late)status=day<0?'left':'check';
  else if(late){
   status=day<0?'expired':'replace';expired++;loss+=cost(i);
   if(day>=0)extra+=x.prices[0]
  }
  if(status==='stored'||status==='left')stock++;
  return {day,status,ice:cold}
 });
 const monday=each?units.filter(p=>p.day===0).length*x.prices[0]:price;
 return {x,slots,price,monday,total:price+extra,extra,expired,loss,stock,frozen,method}
}
function weekBill(lines,compare='chosen'){
 const rows=lines.map(l=>billLine(l,compare));
 const sum=k=>rows.reduce((a,b)=>a+b[k],0);
 const menus=nights.map((_,day)=>rows.flatMap(r=>r.slots.filter(t=>t.day===day).map(t=>({...t,x:r.x}))));
 return {rows,menus,total:sum('total'),monday:sum('monday'),expired:sum('expired'),loss:sum('loss'),stock:sum('stock'),extra:sum('extra'),frozen:sum('frozen')}
}
function bookDinner(line,p,day){
 p.day=day;
 if(day===0)p.ice=false;
 if(line.method==='split'&&line.portions.filter(t=>t.day>=0).length>1)line.method='basket';
 if(line.method==='later'&&!line.portions.some(t=>t.day>=0))line.method='basket'
}
function stableOrder(line){
 return line.portions.map((p,i)=>({p,i})).sort((a,b)=>(a.p.day<0?5:a.p.day)-(b.p.day<0?5:b.p.day))
}
const groceries=()=>science.dinner.products;
const shopping=()=>state.lines.filter(l=>l.portions.length);
const quantity=()=>shopping().reduce((a,l)=>a+l.portions.length,0);
const groceryTotal=()=>shopping().reduce((v,l)=>v+(state.step===0?priceFor(l.x,l.portions.length):billLine(l).price),0);
const dayList=()=>state.home.flatMap((h,i)=>h?[i]:[]);
const steps=[['买菜','Shop'],['排晚餐','Plan'],['保鲜','Store'],['看结果','Recap']];
const stepNames=['','plan','store','result'];
const methods={basket:['周一买齐','Buy Monday'],split:['同事拼单','Share deal'],later:['分次买','Buy daily']};
const mealGroup=[['精选','Picks'],['鱼虾','Seafood'],['肉类','Meat'],['蔬菜','Greens']];
const stageTitle=()=>`<div class="mealSteps">${steps.map(([z,e],i)=>`<button data-stage="${i}" ${i===state.step?'aria-current="step"':''} ${i>state.step?'disabled':''}>${bi(z,e)}</button>`).join('')}</div>`;
let playNumber=0;
function resetWeek(){
 const first=playNumber++===0;
 const picks=first?[0,8,4,11]:[choose([0,1,2,3]),choose([8,9,10,12]),choose([4,5,6,7]),choose([11,10,9,12])];
 if(picks[3]===picks[1])picks[3]=11;
 state={week:true,step:0,group:0,picks,lines:groceries().map(newLine),home:first?[true,false,true,false,true]:[...choose(['11010','10011','01101','10110','11001'])].map(x=>x==='1')};
}
function openWeek(step){
 if(!state?.week)resetWeek();
 let stage=stepNames.indexOf(step||'');
 if(stage<0||!quantity())stage=0;
 if(stage===3&&!shopping().some(l=>l.portions.some(p=>p.day>=0)))stage=1;
 state.step=stage;
 const hash='#dinner'+(stage?'/'+stepNames[stage]:'');
 if(location.hash!==hash)history.replaceState(null,'',hash);
 drawWeek()
}
function switchStage(to){
 const hash='#dinner'+(to?'/'+stepNames[to]:'');
 if(location.hash===hash)openWeek(stepNames[to]);else location.hash=hash
}
function drawWeek(focus){
 const body=[marketView,plannerView,fridgeView,reportView][state.step]();
 const content=`<div class="mealWeek">${stageTitle()}${body}</div>`;
 if(!focus)return show(content);
 const scroll=window.scrollY;
 shell(content);
 const target=$(focus);
 target?.focus({preventScroll:true});
 window.scrollTo(0,scroll)
}
function dinnerHelp(){
 return pair('每个选中的格子用一份本周买的食材。一晚可以选多种，也能只吃家里的存货。数量是本局的包装设定，不是建议食量。','Each cell uses one purchased portion. Combine different foods at dinner or use your pantry. Pack sizes are for play, not dietary advice.')+
 pair('默认周一买菜，价格和日期均为模拟。单份、双包优惠、三份家庭装按数量计价。四份取两组双包与家庭装加一份中的低价，五份按家庭装加双包。','Monday shopping, sample prices and dates. Counts use single, twin and family prices. Four uses the cheaper of two twins or a family plus a single. Five uses a family plus a twin.')+
 pair('同事拼单各付一半、各取一包。分次买只按排好的晚餐当天买单份。冷藏肉类和海鲜过了模拟期限停用，已排餐的按单包价补买。到期成本已含在支出中。其余库存、家中食物、交通和电费不另计。','Shared deals split two packs and the price equally. Daily purchases cover scheduled portions only. Expired meat or seafood cannot be used. Scheduled portions are replaced at single price. Expired value is already in the bill. Pantry, travel and electricity are excluded.')+
 pair('模拟的鱼虾和肉类均新鲜、从未冷冻且适合分冻。生鲜装入防漏盒，和熟食分开。冷藏 0–4°C，冷冻 −18°C 或以下。解冻时提前移到冷藏室，解冻后及时彻底煮熟，勿复冻。实物按标签和开封说明处理。','This game assumes fresh, never-frozen meat and seafood suitable for freezing. Seal separately from cooked food. Chill at 0–4°C or freeze at −18°C or below. Thaw in the fridge. Cook promptly and thoroughly. Do not refreeze. Follow the actual label.')+
 pair('叶菜和菇类的日期是趁鲜目标。超过目标需检查，模拟假设检查后仍可用。不要吃已腐烂或过期的食物。','Produce dates are freshness goals. The example assumes produce passes a check. Never use spoiled or expired food.')+
 sourceLinks(science.dinner.sources)
}
function stepFooter(next,z,e,summary,disabled=false){
 return `<div class="mealFoot"><div aria-live="polite">${summary}</div><button class="primary" data-stage="${next}" ${disabled?'disabled':''}>${bi(z,e)}${arrow}</button></div>`
}
function marketView(){
 const group=state.group;
 const list=group?state.lines.map((l,i)=>i).filter(i=>[null,i<4,i>=4&&i<8,i>=8][group]):state.picks;
 const cards=list.map(i=>{
  const l=state.lines[i],x=l.x,n=l.portions.length;
  const tag=n===2?['双包价','Twin']:n===3?['家庭装','Family']:n>3?['组合价','Bundle']:['单包价','Single'];
  const add=`data-plus="${i}" aria-label="加一份 Add ${x.name.join(' ')}" ${n===5?'disabled':''}`;
  return `<div class="grocery ${n?'picked':''}">
  <button class="produce" ${add}>${icon(x.id)}<b>${bi(...x.name)}</b></button>
  <div class="unitText">${n>1?n+' × ':''}${x.weight} g · ${tag[0]} <span lang="en">${tag[1]}</span></div>
  <div class="addLine"><strong>${dollars(priceFor(x,n||1))}</strong>
  ${n?`<button data-minus="${i}" aria-label="减一份 Remove ${x.name.join(' ')}">−</button><b>${n}</b>`:''}<button ${add}>+</button></div></div>`
 }).join('');
 const basket=shopping().map(l=>`<button class="basketItem" data-editfood="${state.lines.indexOf(l)}" aria-label="${l.x.name.join(' ')} × ${l.portions.length}">${icon(l.x.id)}<b>${l.portions.length}</b></button>`).join('');
 return `<div class="shopIntro7">${image('dinner')}<div>${heading('下班了，买点什么？','What’s for dinner?')}<span>${bi('点 ＋ 加一份，可选多种','Mix & match. Tap + to add.')}</span></div></div>
 <div class="shopTabs">${mealGroup.map(([z,e],i)=>`<button data-category="${i}" aria-pressed="${group===i}">${bi(z,e)}</button>`).join('')}</div>
 <div class="groceries">${cards}</div>
 ${basket?`<div class="basket7">${basket}</div>`:''}
 <div class="small7">整篮模拟价 · 两包优惠，三份家庭装<br>Basket estimate · Twin deals & family packs</div>
 ${stepFooter(1,'排晚餐','Plan meals',`<b>${dollars(groceryTotal())}</b>${bi(`${shopping().length} 种 · ${quantity()} 份`,`${quantity()} portions`)}`,!quantity())}`
}
function plannerView(){
 const grid=shopping().map(l=>{
  const x=l.x,i=state.lines.indexOf(l),spare=l.portions.filter(p=>p.day<0).length;
  return `<div class="scheduleRow"><div class="mealName">${bi(...x.name)}<small>余 ${spare} · ${spare} left</small></div>${nights.map(([z,e],d)=>{
   const placed=l.portions.some(p=>p.day===d);
   return `<button class="dSlot ${state.home[d]?'':'away'}" data-slotday="${i}-${d}" aria-pressed="${placed}" aria-label="${z} ${e} ${x.name.join(' ')}">${placed?icon(x.id):state.home[d]?'＋':'·'}</button>`
  }).join('')}</div>`
 }).join('');
 const assigned=shopping().reduce((a,l)=>a+l.portions.filter(p=>p.day>=0).length,0);
 const meals=dayList().filter(d=>shopping().some(l=>l.portions.some(p=>p.day===d))).length;
 return `${heading('哪天吃什么？','What goes on each plate?')}
 <div class="mealHint">${bi('点格子配菜，可多选，再点撤回。','Tap to add or remove. Mix foods each night.')}</div>
 <div class="table7"><div class="scheduleRow weekDays"><div class="mealName">${bi('在家','Home')}</div>${nights.map(([z,e],d)=>`<button data-home="${d}" aria-pressed="${!!state.home[d]}">${bi(z,e)}<strong>${state.home[d]?'✓':'–'}</strong></button>`).join('')}</div>${grid}</div>
 <div class="small7">${bi('点星期切换在家或外食。留空可用家里存货。','Tap a day to eat in or out. Empty home nights use pantry food.')}</div>
 <div class="lowActions"><button class="outline" data-stage="0">‹ 买菜 · Shop</button><button class="outline" id="clearPlan" ${!assigned?'disabled':''}>清空 · Clear</button></div>
 ${stepFooter(2,'分装保鲜','Store food',bi(`已排 ${meals} 晚 · ${quantity()-assigned} 份未排`,`${meals} nights · ${quantity()-assigned} spare`),!assigned)}`
}

function label7(x){
 const [z,e]=nights[x.end];
 return veg(x)?bi(`趁鲜目标 · ${z}`,`Freshness goal · ${e}`):bi(`冷藏用至 · ${z}`,`Use by ${e} if chilled`)
}
function storageLine(l){
 const i=state.lines.indexOf(l),{x,method}=l;
 const choices=stableOrder(l),isVeg=veg(x);
 const allowed=choices.filter(t=>t.p.day>=0);
 const shown=method==='later'?allowed:method==='split'?choices.slice(0,1):choices;
 const slots=shown.map(({p,i:k})=>{
  const [z,e]=nights[p.day]||['未安排','Spare'];
  const fixed=isVeg||p.day===0||method==='later';
  const risky=!fixed&&!p.ice&&(p.day<0||p.day>x.end);
  const mode=method==='later'?['当天买','Buy daily']:p.day===0?['今晚用','Tonight']:isVeg?['蔬果格','Chiller']:p.ice?['冷冻','Freeze']:['冷藏','Chill'];
  const img=method==='later'||p.day===0?icon(x.id):image(isVeg?'fresh':p.ice?'freeze':'chill');
  return `<button data-box="${i}-${k}" aria-label="${x.name.join(' ')} ${z} ${e} ${mode.join(' ')}" aria-pressed="${p.ice&&method!=='later'}" ${fixed?'disabled':''} class="iceSlot ${risky?'warning7':''}">
   <b>${z} ${e}</b>${img}<span>${mode[0]} ${mode[1]} ${fixed?'':'⇄'}</span></button>`
 }).join('');
 return `<section class="foodPanel">
 <div class="lineHead">${icon(x.id)}<strong>${bi(...x.name)}</strong><div>${method==='later'?bi('分次买','Buy daily'):label7(x)}</div></div>
 <div class="iceList">${slots}</div>
 ${isVeg?`<div class="vegText">${x.kind==='leaf'?bi('整棵冷藏，和成熟水果分开。','Chill whole, away from ripe fruit.'):bi('整朵冷藏，准备煮时再切。','Chill whole. Slice when cooking.')}</div>`:''}
 ${(allowed.length||choices.length===2)?`<button class="methodLink" data-method="${i}">${methods[method].join(' · ')}　${dollars(billLine(l).price)} ▾</button>`:''}
 </section>`
}
function fridgeView(){
 // Keep later portions that can be frozen close to the top, even after a tap.
 const priority=l=>Number(!veg(l.x)&&l.portions.some(p=>p.day<0||p.day>l.x.end));
 const lines=shopping().sort((a,b)=>priority(b)-priority(a)),count=weekBill(lines).frozen;
 return `${heading('周一到家，哪些先冷冻？','Which portions will you freeze?')}
 <div class="mealHint">${bi('点盒子改冷藏或冷冻。橙框表示会超过模拟冷藏期限。','Tap to chill or freeze. Orange means past the sample use-by date if chilled.')}</div>
 ${lines.map(storageLine).join('')}
 <div class="small7">${bi('日期为模拟。只用适合冷冻、未解冻过的新鲜鱼虾和肉。实际按包装储存。','Sample dates. Only fresh, never-frozen meat and seafood suitable for freezing. Follow the label.')}</div>
 ${stepFooter(3,'看看这周','Play week',bi(`冷冻 ${count} 份 · ${dollars(groceryTotal())}`,`${count} frozen · subtotal`))}`
}
function mealLesson(b){
 const warnings=b.rows.filter(r=>r.expired);
 if(warnings.length){
  const first=warnings[0],name=first.x.name,[z,e]=nights[first.x.end];
  const issue=first.slots.find(t=>t.status==='replace');
  return issue?bi(`${name[0]}本局冷藏到${z}，${nights[issue.day][0]}这份得补买。可先分冻，或提早吃。`,
   `${name[1]} keeps until ${e} in this example. The ${nights[issue.day][1]} portion needs replacing. Freeze it on Monday or eat it earlier.`):
   bi(`没排进晚餐的${name[0]}过了模拟食用期限。保鲜盒能防漏，不能延长食用期限。可趁新鲜分冻或少买。`,`Unplanned ${name[1].toLowerCase()} passed the use-by date. A box stops leaks, not expiry. Freeze extras promptly or buy less.`)
 }
 const thaw=b.rows.find(r=>r.slots.some(t=>t.status==='thaw'));
 if(thaw){
  const d=thaw.slots.find(t=>t.status==='thaw').day;
  return bi(`${nights[d][0]}吃的${thaw.x.name[0]}已在周一分冻。提前移到冷藏室解冻，解冻后及时煮熟，不要复冻。`,`${nights[d][1]}’s ${thaw.x.name[1].toLowerCase()} went into the freezer on Monday. Thaw in the fridge and cook thoroughly right away. Do not refreeze.`)
 }
 if(b.frozen)return bi('给冷冻留存的每一份标上食材和日期。下次买菜前先查库存。','Label frozen portions with the food and date. Check your freezer before the next shop.');
 if(b.rows.some(r=>veg(r.x)))return bi('先用叶菜和鲜菇。趁鲜目标只提醒检查，不代表当天就坏了。实际按标签处理。','Use greens and mushrooms early. The freshness goal is a reminder to check, not an expiry date. Follow the label.');
 return bi('按晚餐分装，生鲜防漏加盖放下层，和熟食分开。保鲜盒不会延长食用期限。','Pack by meal. Seal raw food on a lower shelf away from cooked food. A container does not extend a use-by date.')
}
function reportView(){
 medals.add('dinner');
 const lines=shopping(),b=weekBill(lines),better=weekBill(lines,'protect');
 const codes={thaw:['先解冻','Thaw'],fresh:['用上','Cook'],replace:['补买','Replace'],shop:['当天买','Buy'],check:['检查','Check']};
 const nightsWithFood=b.menus.filter(m=>m.length).length;
 const mealRows=b.menus.map((menu,d)=>`<div class="menuRow" style="--delay:${d*.35}s">
 <b>${bi(...nights[d])}</b><div>${menu.length?menu.map(t=>`<div class="bite ${t.status}">${icon(t.x.id)}<div>${bi(...t.x.name)}${t.status!=='fresh'?`<small>${codes[t.status].join(' · ')}</small>`:''}</div></div>`).join(''):`<span class="vacant7">${state.home[d]?'家中存货 · Pantry':'外食 · Out'}</span>`}</div></div>`).join('');
 const chosen=b.rows.map(r=>`<div class="receiptLine"><span>${bi(...r.x.name)}<small>${methods[r.method].join(' · ')}</small></span><div>${[
 r.expired?bi(`到期 ${r.expired*r.x.weight} g`,`${r.expired} expired`):'',
 r.stock?bi(`留存 ${r.stock*r.x.weight} g`,`${r.stock} kept`):'',
 r.extra?bi('含补买 '+dollars(r.extra),'Incl. top-up'):'',
 r.slots.some(t=>t.status==='check')?bi('趁鲜检查','Check quality'):''].join('')||bi('用完','Used up')}</div><b>${dollars(r.total)}</b></div>`).join('');
 const shift=b.menus.findIndex((m,i)=>m.length&&b.menus.slice(i+1).some(y=>!y.length));
 const empty=b.menus.findLastIndex(m=>!m.length);
 const move=state.beforeShift?['撤回加班安排','Undo shift']:shift>=0?[`${nights[shift][0]}加班，挪到${nights[empty][0]}？`,`Work late ${nights[shift][1]}? Move dinner to ${nights[empty][1]}`]:null;
 const saved=b.total-better.total;
 const benefit=saved?[`试试分冻，省 ${dollars(saved)}`,`Freeze early · save ${dollars(saved)}`]:[`试试分冻，多留 ${b.expired} 份`,`Freeze early · keep ${b.expired} more`];
 const suggested=b.expired?`<button class="tryFreeze" id="saveExtra">${image('freeze')}<b>${bi(...benefit)}</b>${arrow}</button>`:'';
 return `<div class="total7"><div>${bi(`${nightsWithFood} 晚用到新食材`,`${nightsWithFood} dinners · Spent`)}</div><strong>${dollars(b.total)}</strong></div>
 <div class="weekDishes">${mealRows}</div>
 <div class="expense7">${bi(`到期未用 ${b.expired} 份 · 留存 ${b.stock} 份`,`${b.expired} expired · ${b.stock} kept`)}${b.loss?bi('到期未用的 '+dollars(b.loss)+' 已计入支出','Includes '+dollars(b.loss)+' of expired food'):''}</div>
 <div class="learning7">${mealLesson(b)}</div>
 ${suggested}
 <div class="actions7"><button data-stage="1">${bi('改菜单','Plan')}</button><button data-stage="2">${bi('改保鲜','Storage')}</button><button id="another7">${bi('新一周','Replay')}</button></div>
 ${move?`<button class="move7" id="late7" data-move="${shift}-${empty}">${bi(...move)}</button>`:''}
 <div class="receipt7">${heading('这周的买菜钱','Grocery bill')}${chosen}<div class="billEnd">${bi(`周一 ${dollars(b.monday)} ＋ 后续 ${dollars(b.total-b.monday)}`,`Monday + later · ${dollars(b.total)}`)}</div></div>
 <details><summary>${bi('规则和资料来源','Rules & sources')}</summary>${dinnerHelp()}</details>`
}

function addPortion(i){
 const line=state.lines[i];if(line.portions.length===5)return;
 line.portions.push(newPortion());line.method='basket'
}
function adjustCount(i){
 const {x,portions}=state.lines[i];
 const n=portions.length;
 popup(x.name[0],x.name[1],`<div class="sheet7">${icon(x.id)}
  <p>${bi(`购物篮 ${n} 份 · 每份 ${x.weight} 克`,`${n} in basket · ${x.weight} g each`)}</p>
  ${[1,2,3,4,5].map(k=>`<button data-resize7="${i}-${k}" aria-pressed="${k===n}">${k} 份 · ${k*x.weight} g　${dollars(priceFor(x,k))}</button>`).join('')}
  <button data-resize7="${i}-0">移出购物篮 · Remove</button></div>`)
}
function resizeLine(i,n,confirmed=false){
 const l=state.lines[i],old=l.portions.length;
 if(n===old){if(info.open)info.close();return}
 const parts=stableOrder(l).map(o=>o.p);
 if(!confirmed&&parts.slice(n).some(p=>p.day>=0)){
  if(info.open)info.close();
  return popup('减少已排好的食材？','Remove scheduled portions?',`<div class="sheet7">${pair('以下晚餐将移除'+l.x.name[0]+'。'+parts.slice(n).filter(p=>p.day>=0).map(p=>nights[p.day][0]).join('、'), 'Remove '+l.x.name[1]+' from '+parts.slice(n).filter(p=>p.day>=0).map(p=>nights[p.day][1]).join(', ')+'?')}<button data-cut7="${i}-${n}">确认移除 · Remove</button><button data-cancel7>取消 · Cancel</button></div>`)
 }
 if(info.open)info.close();
 if(n<old)l.portions=parts.slice(0,n);else while(l.portions.length<n)addPortion(i);
 l.method='basket';state.beforeShift=null;drawWeek('[data-category="'+state.group+'"]')
}
function chooseMethod(i){
 const l=state.lines[i],n=l.portions.length,booked=l.portions.filter(p=>p.day>=0).length;
 const options=['basket'];if(booked)options.push('later');if(n===2&&booked<=1)options.push('split');
 const hints={basket:['保留所有已选份数。','Keep all selected portions.'],later:['只按菜单当天买单份，不买未安排的。','Single packs on the assigned days only.'],split:['同事确认要一包，各取一包、各付一半。','A colleague agrees to take one pack and pay half.']};
 popup(l.x.name[0]+'怎么买？','Buying '+l.x.name[1],`<div class="sheet7">${options.map(k=>`<button data-buyway="${i}-${k}" aria-pressed="${l.method===k}">${methods[k].join(' · ')}　${dollars(billLine({...l,method:k}).price)}<small>${bi(...hints[k])}</small></button>`).join('')}</div>`)
}
function assignFood(i,d,from){
 const l=state.lines[i],parts=l.portions;
 const chosen=parts.find(p=>p.day===d);
 const spare=parts.find(p=>p.day<0);
 if(chosen)bookDinner(l,chosen,-1);
 else if(spare||from!==undefined){
  state.home[d]=true;
  bookDinner(l,spare||parts.find(p=>p.day===from),d)
 }else{
  const diff=priceFor(l.x,parts.length+1)-priceFor(l.x,parts.length);
  return popup(l.x.name[0]+'已排完','All portions assigned',`<div class="sheet7">${pair('挪一份到'+nights[d][0]+'，或加购一份。','Move one to '+nights[d][1]+' or add another to your basket.')}
  ${stableOrder(l).map(({p})=>`<button data-move7="${i}-${d}-${p.day}">${nights[p.day].join(' ')} → ${nights[d].join(' ')}</button>`).join('')}
  <button data-more7="${i}-${d}">加一份 · Add one (${diff>=0?"+":"−"}${dollars(Math.abs(diff))})</button></div>`)
 }
 state.beforeShift=null;
 drawWeek('[data-slotday="'+i+'-'+d+'"]')
}
info.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||game!=='dinner'||!state.week)return;
 const d=b.dataset;
 if(d.cancel7!==undefined)return info.close();
 if(d.resize7)return resizeLine(...d.resize7.split('-').map(Number));
 if(d.cut7)return resizeLine(...d.cut7.split('-').map(Number),true);
 if(d.buyway){
  const [i,k]=d.buyway.split('-');info.close();state.lines[i].method=k;state.beforeShift=null;
  return drawWeek('[data-method="'+i+'"]')
 }
 if(d.move7){info.close();return assignFood(...d.move7.split('-').map(Number))}
 if(d.more7){
  const [i,day]=d.more7.split('-').map(Number);info.close();addPortion(i);assignFood(i,day)
 }
});
function dinnerClick(b){
 const d=b.dataset;
 if(d.stage!==undefined){
  const next=+d.stage;if(next===state.step)return;
  if(next===3)play('win',.26);
  return switchStage(next)
 }
 if(d.category!==undefined){state.group=+d.category;return drawWeek('[data-category="'+state.group+'"]')}
 if(d.plus!==undefined){
  const i=+d.plus;addPortion(i);state.beforeShift=null;
  return drawWeek('.addLine [data-plus="'+i+'"]')
 }
 if(d.minus!==undefined)return resizeLine(+d.minus,state.lines[+d.minus].portions.length-1);
 if(d.editfood!==undefined)return adjustCount(+d.editfood);
 if(d.slotday)return assignFood(...d.slotday.split('-').map(Number));
 if(d.home!==undefined){
  state.beforeShift=null;
  const day=+d.home;state.home[day]=!state.home[day];
  if(!state.home[day])for(const l of shopping())for(const p of l.portions)if(p.day===day)bookDinner(l,p,-1);
  return drawWeek('[data-home="'+day+'"]')
 }
 if(b.id==='clearPlan'){
  state.beforeShift=null;
  for(const l of shopping())for(const p of l.portions)bookDinner(l,p,-1);
  return drawWeek('.mealSteps button')
 }
 if(d.box!==undefined){
  const [i,k]=d.box.split('-').map(Number),p=state.lines[i].portions[k];
  p.ice=!p.ice;state.beforeShift=null;drawWeek('[data-box="'+d.box+'"]');
  const a=$('[data-box="'+d.box+'"] img');
  if(a&&!matchMedia('(prefers-reduced-motion: reduce)').matches)a.animate([{transform:'scale(.75) translateY(-7px)'},{transform:'scale(1)'}],{duration:260});
  return
 }
 if(d.method!==undefined)return chooseMethod(+d.method);
 if(b.id==='another7'){resetWeek();return switchStage(0)}
 if(b.id==='saveExtra'){
  for(const l of shopping())if(!veg(l.x)&&l.method!=='later')for(const p of l.portions)if(p.day<0||p.day>l.x.end)p.ice=true;
  state.beforeShift=null;return drawWeek()
 }
 if(b.id==='late7'){
  if(state.beforeShift){
   state.home=state.beforeShift.home;state.lines=state.beforeShift.lines;state.beforeShift=null
  }else{
   state.beforeShift=JSON.parse(JSON.stringify({home:state.home,lines:state.lines}));
   const [from,to]=d.move.split('-').map(Number);
   state.home[from]=false;state.home[to]=true;
   for(const l of shopping())for(const p of l.portions)if(p.day===from)bookDinner(l,p,to)
  }
  return drawWeek()
 }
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
 if(game==='dinner')dinnerClick(b)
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
