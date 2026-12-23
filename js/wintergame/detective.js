'use strict';
const $ = selector => document.querySelector(selector);
const panel=$('#panel'), modal=$('dialog'), board=$('#case'), picture=$('#picture');
const root='images/erudit/wintergame/detective/';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const key='dobrynya.detective.v1';
let game, saved,  enabled=true, context, music;
try {
  saved=JSON.parse(localStorage.getItem(key));
  enabled=localStorage.getItem(key+'.sound')!=='off';
} catch {}
function save(){
  saved=game;
  try { localStorage.setItem(key,JSON.stringify(game)); } catch {}
}
const notes={
  click:[660], open:[523,659], correct:[659,880,1318], wrong:[392,330],
  finale:[523,659,784,1046,988,880,784,659,784,1046]
};
function play(name){
  if(!enabled || !window.AudioContext || document.hidden)return;
  context??=new AudioContext();
  context.resume();
  notes[name].forEach((freq,i)=>{
    const start = context.currentTime + i * (name==='lights'?.25:name==='finale'?.32:.14);
    const osc = context.createOscillator(), gain = context.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(.075,start+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,start+(name==='click'?.12:.85));
    osc.connect(gain).connect(context.destination);
    osc.start(start);
    osc.stop(start+1);
  });
}
function setMusicVolume(){if(music)music.volume=volume/100}
let musicOn=true, volume=12;
try {
  musicOn=localStorage.getItem(key+'.music')!=='off';
  volume=Number(localStorage.getItem(key+'.volume')??12);
} catch {}
const musicButton=$('#music');
function syncMusic(){
  musicButton.setAttribute('aria-pressed',musicOn);
  musicButton.title=musicOn?'Выключить музыку':'Включить музыку';
  if(!musicOn || document.hidden){
    music?.pause();
    return;
  }
  music ??= new Audio('music/wintermusic3.mp3');
  music.loop=true;
  setMusicVolume();
  music.play().catch(error=>{
    if(error.name==='AbortError'||error.name==='NotAllowedError')return;
    musicOn=false;
    syncMusic();
    music=null;
    const msg=document.createElement('output');
    msg.textContent='Музыка недоступна. Проверьте music/wintermusic3.mp3';
    (modal.open?modal:document.body).append(msg);
    setTimeout(()=>msg.remove(),3500);
  });
}
musicButton.onclick=()=>{
  musicOn=!musicOn;
  try { localStorage.setItem(key+'.music',musicOn?'on':'off'); } catch {}
  syncMusic();
};
// Retry playback after a user gesture when autoplay was blocked.
function resumeMusic(event){
  if(musicOn && music?.paused && !musicButton.contains(event.target))syncMusic();
}
document.addEventListener('click',resumeMusic,true);
document.addEventListener('keydown',resumeMusic,true);
function updateSound() {

  $('#sound').setAttribute('aria-pressed',enabled);
  if (!enabled || document.hidden) {
    context?.suspend();
  }
  syncMusic();
}

updateSound();
document.addEventListener('visibilitychange',updateSound);
$('#sound').onclick = ()=>{
  enabled = !enabled;
  try { localStorage.setItem(key+'.sound',enabled?'on':'off'); } catch {}
  updateSound();
  play('click');
};
if (!document.fullscreenEnabled) $('#full').hidden = true;
$('#full').onclick = ()=>document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
document.onfullscreenchange = ()=>$('#full').textContent = document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран';
function show(title,body,tag='',closable=true){
  play('open');
  modal.innerHTML=(closable?'<button class="close" aria-label="Закрыть">×</button>':'')+
    `${tag?'<small>'+tag+'</small>':''}<h2 id="title">${title}</h2>${body}`;
  if(closable) $('.close').onclick=()=>modal.close();
  modal.oncancel=e=>{if(!closable)e.preventDefault()};
  closeMenu();
  modal.prepend(musicButton);
  modal.showModal();
  modal.scrollTop=0;
}
modal.onclose=()=>{if (!modal.open) $('#sound').before(musicButton)};
const settings=$('#settings'), controls=$('#controls');
function closeMenu(){
  controls.hidden=true;
  settings.setAttribute('aria-expanded','false');
}
settings.onclick=()=>{
  controls.hidden=!controls.hidden;
  settings.setAttribute('aria-expanded',!controls.hidden);
};
document.addEventListener('click',event=>{
  if(!event.target.closest('header'))closeMenu();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!controls.hidden){closeMenu();settings.focus()}
});
$('#help').onclick=()=>{
  show('Как играть',`<p>Отыщите на картинке нелепости. Нажмите на предмет, и сова всё исправит!</p>
  <p>Включите лупу и ведите пальцем по картинке. Чтобы выбрать предмет, коснитесь его без перетаскивания.</p>
  <p>Первая подсказка — загадка, вторая укажет направление, третья покажет место. В командной игре после каждой попытки ход переходит соперникам.</p>
  <p>С клавиатуры используйте стрелки и Enter.</p><label>Громкость музыки <span id="level">${volume}%</span><br><input id="volume" type="range" min="0" max="100" value="${volume}"></label>
  <button class="primary">Понятно</button>`);
  $('#volume').oninput=e=>{
    volume=Number(e.target.value);
    $('#level').textContent=volume+'%';
    setMusicVolume();
    try{localStorage.setItem(key+'.volume',volume)}catch{}
  };
  $('dialog .primary').onclick=()=>modal.close();
};
function intro(){
  screen(false);
  const resume=saved && !saved.finished;
  panel.innerHTML='<h1>Новогодний<span>детектив</span></h1>'+
    (resume?'<button class="primary" id="resume">Продолжить</button><button class="secondary" id="new">Новая игра</button>':
    '<button class="primary" id="solo">Весь класс</button><button class="secondary" id="teams">Две команды</button>');
  if(resume){
    $('#resume').onclick=()=>start(saved);
    $('#new').onclick=reset;
    return;
  }
  $('#solo').onclick=()=>fresh([]);
  $('#teams').onclick=()=>{
    show('Названия команд','<form><label>Первая команда<br><input maxlength="16" value="Снежинки"></label><label>Вторая команда<br><input maxlength="16" value="Мандаринки"></label><button class="primary">Начать игру</button></form>');
    $('form').onsubmit=e=>{
      e.preventDefault();
      const teams=Array.from(document.querySelectorAll('form input'),el=>el.value.trim()||el.defaultValue);
      modal.close();
      fresh(teams);
    };
  };
}
function reset(){

  show('Начать заново?','<p>Находки и очки будут сброшены.</p><button class="primary">Начать заново</button>');
  $('dialog .primary').onclick=()=>{
    modal.close();game=null;save();intro();
  };
}
$('#restart').onclick=reset;
const canvas=$('canvas'), ctx=canvas.getContext('2d');
const snow=Array.from({length:135},()=>({x:Math.random(),y:Math.random(),r:.6+Math.random()*2.1}));
function resize(){
  canvas.width=canvas.parentNode.clientWidth;
  canvas.height=canvas.parentNode.clientHeight;
}
resize();
addEventListener('resize',resize);
let snowTimer;
function draw(t){
  cancelAnimationFrame(snowTimer);
  if(!board.hidden)return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#fff';
  for(const {x,y,r} of snow){
    ctx.globalAlpha=r*.24;
    ctx.beginPath();
    ctx.arc(x*canvas.width+14*Math.sin(t*.0006+y*80),(y*canvas.height+r*t*.019)%canvas.height,r,0,Math.PI*2);
    ctx.fill();
  }
  if(!reduced)snowTimer=requestAnimationFrame(draw);
}
const frame=$('#frame'), lens=$('#lens'), zoom=$('#zoom'), marker=$('#target');
const art=picture.getContext('2d'), glass=lens.getContext('2d');
const message=$('#message'), next=$('#next'), compare=$('#compare');
const W=620,H=349;
let level, original, fixed, before=false, ready=false, zoomed=false;
let pointer=null, cursor=[W/2,H/2], generation=0;
function screen(active){
  generation++;
  board.hidden=!active;
  $('#restart').hidden=!active;
  panel.hidden=active;
  $('#owl').classList.toggle('intro',!active);
  $('#owl').hidden=active;
  if(!active)draw(0);
}
function fresh(teams){
  start({teams,points:[0,0],turn:0,level:0,found:[],hint:null,helped:[],finished:false});
}
const viewport=$('#viewport');
const portrait=matchMedia('(max-aspect-ratio:11/10)');
function expand(value){
  viewport.classList.toggle('large',value);
  $('#expand').textContent=value?'Целиком':'Крупнее';
  fit();
}
$('#expand').onclick=()=>{
  const large=!viewport.classList.contains('large');
  if(large)setZoom(false);
  expand(large);
  if(large){
    viewport.scrollLeft=(frame.clientWidth-viewport.clientWidth)/2;
    message.textContent='Листайте картинку влево и вправо';
  }else update('Найдите все нелепости на картинке');
};
function fit(){
  if(board.hidden)return;
  const height=board.clientHeight-$('#heading').offsetHeight-$('#tools').offsetHeight;
  const wide=portrait.matches && viewport.classList.contains('large');
  frame.style.width=Math.min(board.clientWidth*(wide?1.85:1),Math.max(80,height-(portrait.matches?60:0))*picture.width/picture.height)+'px';
}
const observer=new ResizeObserver(fit);
[board,$('#heading'),$('#tools')].forEach(el=>observer.observe(el));
function complete(){return game.found.length===level.items.length}
async function start(state){
  game=state;
  save();
  screen(true);
  const token=generation;
  ready=false;
  level=cases[game.level];
  $('#heading h2').textContent=level.title;
  picture.setAttribute('aria-label',level.title+'. Стрелки перемещают указатель, Enter выбирает предмет.');
  before=false;
  frame.querySelectorAll(".ping").forEach(el=>el.remove());
  expand(false);
  pointer=null;
  setZoom(false);
  marker.hidden=$('#cursor').hidden=true;
  cursor=[W/2,H/2];
  art.clearRect(0,0,picture.width,picture.height);
  update('Загружаем иллюстрацию…');
  fit();
  original=new Image();
  fixed=new Image();
  original.src=root+level.id+'.webp';
  fixed.src=root+level.id+'-fixed.webp';
  try{ await Promise.all([original.decode(),fixed.decode()]); }
  catch{
    if(token===generation){
      message.textContent='Не удалось загрузить картинку.';
      next.hidden=false;
      next.textContent='Повторить';
    }
    return;
  }
  if(token!==generation)return;
  ready=true;
  paint();
  update('Найдите все нелепости на картинке');
  if(game.hint)displayHint();
  play('open');
}
function paint(){
  art.drawImage(original,0,0,picture.width,picture.height);
  if(before)return;
  if(complete()){
    art.drawImage(fixed,0,0,picture.width,picture.height);
    return;
  }
  for(const index of game.found){
    const [x,y,r,b]=level.items[index];
    const sx=picture.width/W, sy=picture.height/H;
    art.drawImage(fixed,x*sx,y*sy,(r-x)*sx,(b-y)*sy,x*sx,y*sy,(r-x)*sx,(b-y)*sy);
  }
}
function update(text){
  const done=complete();
  $('#count').textContent='Найдено '+game.found.length+' из '+level.items.length;
  $('#teamscore').textContent=game.teams.length?
    game.teams.map((team,i)=>(game.turn===i&&!done?'▶ ':'')+team+' '+game.points[i]).join('   ·   '):'';
  message.textContent=done?'Дело раскрыто! Сравните две картинки.':text;
  next.hidden=compare.hidden=!done;
  $('#hint').hidden=zoom.hidden=done;
  compare.textContent=before?'Как стало':'Как было';
  next.textContent=game.level===cases.length-1?'К итогам':'Дальше →';
}
function pos(el,x,y){
  el.style.left=x/W*100+'%';
  el.style.top=y/H*100+'%';
}
function ping(x,y,hit){
  if(reduced)return;
  const dot=document.createElement('div');
  dot.className=hit?'ping':'ping miss';
  pos(dot,x,y);
  frame.append(dot);
  dot.animate([{scale:.25,opacity:1},{scale:2,opacity:0}],{duration:hit?650:350}).finished.then(()=>dot.remove());
}
function select(x,y){
  if(!ready||complete())return;
  lens.hidden=true;
  const pad=Math.min(9,3*W/frame.clientWidth);
  const i=level.items.findIndex(([l,t,r,b])=>x>=l-pad&&x<=r+pad&&y>=t-pad&&y<=b+pad);
  if(game.found.includes(i)){
    message.textContent='Здесь уже всё в порядке!';
    return;
  }
  ping(x,y,i>=0);
  let text='Здесь всё на месте. Ищите дальше!';
  if(i>=0){
    if(game.teams.length)game.points[game.turn]++;
    game.found.push(i);
    text=level.items[i][4];
    if(game.hint?.index===i){
      game.hint=null;
      marker.hidden=true;
    }
    paint();
    if(complete()){setZoom(false);expand(false)}
    play(complete()?'finale':'correct');
  }else play('wrong');
  if(game.teams.length)game.turn=1-game.turn;
  save();
  update(text);
}
function displayHint(){
  const {index,step}=game.hint;
  const [l,t,r,b,name,riddle,location]=level.items[index];
  message.textContent=step===1?riddle:location;
  marker.hidden=step!==3;
  if(step===3)viewport.scrollLeft=(l+r)/2/W*frame.clientWidth-viewport.clientWidth/2;
  pos(marker,(l+r)/2,(t+b)/2);
  marker.style.width=(r-l)/W*100+'%';
  marker.style.height=(b-t)/H*100+'%';
}
$('#hint').onclick=()=>{
  if(!ready)return;
  if(!game.hint){
    const index=level.items.findIndex((_,i)=>!game.found.includes(i));
    game.hint={index,step:1};
    game.helped.push(game.level+'-'+index);
  }else game.hint.step=Math.min(3,game.hint.step+1);
  displayHint();
  play('click');
  save();
};
compare.onclick=()=>{
  before=!before;
  paint();
  update();
  play('click');
};
next.onclick=()=>{
  if(!ready){start(game);return}
  if(game.level===cases.length-1){finish();return}
  game.level++;
  game.found=[];
  game.hint=null;
  start(game);
};
function setZoom(value){
  zoomed=value;
  zoom.setAttribute('aria-pressed',value);
  lens.hidden=true;
}
zoom.onclick=()=>{
  if(!zoomed)expand(false);
  setZoom(!zoomed);
  message.textContent=zoomed?'Ведите лупой по картинке. Нажмите на находку.':'Найдите все нелепости на картинке';
  play('click');
};
function magnify(x,y,touch){
  if(!zoomed||!ready)return;
  lens.hidden=false;
  const size=lens.offsetWidth;
  const px=x/W*frame.clientWidth, py=y/H*frame.clientHeight;
  const clamp=(v,max)=>Math.max(2,Math.min(max-size-2,v-size/2));
  lens.style.left=clamp(px,frame.clientWidth)+'px';
  lens.style.top=clamp(touch?py+(py>frame.clientHeight/2?-1:1)*size*.72:py,frame.clientHeight)+'px';
  glass.fillStyle='#253759';
  glass.fillRect(0,0,420,420);
  const scale=420*frame.clientWidth*2.4/(size*picture.width);
  glass.drawImage(picture,210-x/W*picture.width*scale,210-y/H*picture.height*scale,picture.width*scale,picture.height*scale);
  glass.strokeStyle='white';
  glass.lineWidth=3;
  glass.beginPath();glass.arc(210,210,10,0,Math.PI*2);glass.stroke();
}
function coords(e){
  const r=picture.getBoundingClientRect();
  return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height];
}
picture.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||!ready||complete())return;
  $('#cursor').hidden=true;
  picture.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  magnify(...coords(e),e.pointerType!=='mouse');
};
picture.onpointermove=e=>{
  if(!e.isPrimary)return;
  if(pointer && Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>9)pointer.moved=true;
  magnify(...coords(e),e.pointerType!=='mouse');
};
picture.onpointerup=e=>{
  if(pointer?.id!==e.pointerId)return;
  if(!pointer.moved)select(...coords(e));
  pointer=null;
  lens.hidden=true;
};
picture.onpointercancel=()=>{pointer=null;lens.hidden=true};
picture.onpointerleave=()=>{if(!pointer)lens.hidden=true};
picture.onblur=()=>{$('#cursor').hidden=lens.hidden=true};
picture.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(e.key==='Enter'||e.key===' '){e.preventDefault();select(...cursor);return}
  if(!delta)return;
  e.preventDefault();
  cursor=cursor.map((v,i)=>Math.max(0,Math.min(i?H:W,v+delta[i]*(e.shiftKey?4:13))));
  $('#cursor').hidden=false;
  pos($('#cursor'),...cursor);
  magnify(...cursor,false);
};
function finish(){
  game.finished=true;
  save();
  screen(false);
  panel.innerHTML='<small>Все 22 нелепости найдены</small><h2>Дело раскрыто!</h2><div class="score"></div><div class="finish-actions"><button class="secondary" id="again">Сыграть ещё</button><a class="primary" href="winter-snowman.html" aria-label="Следующая игра — Снеговик хвастается">Следующая игра →</a></div>';
  $('.score').textContent=game.teams.length?game.teams[0]+' '+game.points[0]+' : '+game.points[1]+' '+game.teams[1]:'Без подсказок — '+(22-game.helped.length)+' из 22';
  $('#again').onclick=intro;
  play('finale');
}
function validProgress(s) {
  if (!inRange(s.level, cases.length)) return false;
  const count = cases[s.level].items.length;
  return validTeams(s.teams) && validPoints(s.points) && inRange(s.turn, 2) &&
    uniqueIds(s.found, count) && Array.isArray(s.helped) &&
    (s.hint == null || (inRange(s.hint.index, count) && [1, 2, 3].includes(s.hint.step)));
}
if (saved && (saved.finished || !validProgress(saved))) saved = null;

intro();
