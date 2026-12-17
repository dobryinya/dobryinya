'use strict';
const $ = selector => document.querySelector(selector);
const panel=$('#panel'), modal=$('dialog'), main=$('main'), hero=$('#hero');
const track='music/wintermusic'+main.dataset.track+'.mp3';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const key='dobrynya.'+main.dataset.game+'.v1';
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
  (Array.isArray(name)?name:notes[name]).forEach((freq,i)=>{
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
let duck=false;
function setMusicVolume(){if(music)music.volume=volume/(duck?450:100)}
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
  music ??= new Audio(track);
  music.loop=true;
  setMusicVolume();
  music.play().catch(error=>{
    if(error.name==='AbortError'||error.name==='NotAllowedError')return;
    if(error.name==='NotSupportedError'){
      musicButton.textContent='Нет трека';
      musicButton.disabled=true;
      musicOn=false;
      syncMusic();
      return;
    }
    const msg=document.createElement('output');
    msg.textContent='Не удалось включить музыку';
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
function setup(help,resetGame){
$('#help').onclick=()=>{
  show('Как играть',`${help}<label>Громкость музыки <span id="level">${volume}%</span><br><input id="volume" type="range" min="0" max="100" value="${volume}"></label>
  <button class="primary">Понятно</button>`);
  $('#volume').oninput=e=>{
    volume=Number(e.target.value);
    $('#level').textContent=volume+'%';
    setMusicVolume();
    try{localStorage.setItem(key+'.volume',volume)}catch{}
  };
  $('dialog .primary').onclick=()=>modal.close();
};

  $('#restart').onclick=()=>{
    show('Начать заново?','<p>Результаты этой игры будут сброшены.</p><button class="primary">Начать заново</button>');
    $('dialog .primary').onclick=()=>{
      modal.close();
      game=null;
      save();
      resetGame();
    };
  };
}
function screen(type){
  main.dataset.screen=type;
  hero.classList.toggle('intro',type==='intro');
  $('#restart').hidden=type!=='play';
  panel.hidden=type==='play';
  $('#round, #mission').hidden=!panel.hidden;
}
function bindMenu(start,fresh){
  if($('#resume')){
    $('#resume').onclick=()=>start(saved);
    $('#new').onclick=()=>$('#restart').onclick();
    return;
  }
  $('#solo').onclick=()=>fresh([]);
  if(!$('#teams'))return;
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
draw(0);
