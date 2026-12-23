'use strict';
const $ = selector => document.querySelector(selector);
const panel = $('#panel'), modal = $('dialog'), scene = $('#scene');
const root = 'images/erudit/wintergame/tree/';
const colors = ['red','blue','gold','green'];
const categories = ['Новый год','Зимняя природа','Сказки','Смекалка'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const key = 'dobrynya.tree.v1';
let game, saved, pending, enabled = true, context, music;
try {
  saved = JSON.parse(localStorage.getItem(key));
  enabled = localStorage.getItem(key+'.sound') !== 'off';
} catch {}
function save() {
  saved = game;
  try { localStorage.setItem(key, JSON.stringify(game)); } catch {}
}

// Для замены встроенных сигналов укажите расширения в sounds/wintergame/audio.js.
const notes = {
  click:[660], bauble:[880,1320], open:[523,659], correct:[523,659,784],
  wrong:[392,330], lights:[523,587,659,784,880,988,1046,1175],
  finale:[523,659,784,1046,988,880,784,659,784,1046]
};
function play(name) {
  if (!enabled) return;
  if (treeAudio[name]) {
    const audio = new Audio('sounds/wintergame/'+name+'.'+treeAudio[name]);
    audio.volume=.45;
    audio.onended = () => clips.delete(audio);
    clips.add(audio);
    audio.play().catch(()=>{
      clips.delete(audio);
      treeAudio[name]='';
      if(enabled && !document.hidden) tone(name);
    });
    return;
  }
  tone(name);
}
function tone(name){
  if (!window.AudioContext) return;
  context ??= new AudioContext();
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
const clips = new Set();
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
  music ??= new Audio('music/wintermusic.mp3');
  music.loop=true;
  music.volume=volume/100;
  music.play().catch(error=>{
    if(error.name==='AbortError'||error.name==='NotAllowedError')return;
    musicOn=false;
    syncMusic();
    music=null;
    const msg=document.createElement('output');
    msg.textContent='Музыка недоступна. Проверьте music/wintermusic.mp3';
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
    clips.forEach(clip=>clip.pause());
    clips.clear();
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

const toys = [], bulbs = [];
for (let row=0;row<5;row++) {
  const y = [23,35,47,59,71][row], spread = 9+row*6.4;
  const h = y+5;
  $('#wire').innerHTML += `<path d="M${(50-spread)*7.5} ${h*10} q${spread*7.5} 68 ${spread*15} 0"/>`;
  const count = 6+row*4;
  for(let j=0;j<=count;j++){
    const t=j/count, light=document.createElement('i');
    light.className='bulb';
    light.style.cssText=`left:${50+spread*(2*t-1)}%;top:${h+13.6*t*(1-t)}%;animation-delay:-${Math.random()*2}s`;
    scene.insertBefore(light,$('#toys'));
    bulbs.push(light);
  }
  for(let col=0;col<=row;col++){
    const i=toys.length, toy=document.createElement('button');
    const x=50+(col-row/2)*15;
    toy.className='toy';
    toy.style.cssText=`left:${x}%;top:${y+(row?1.5*Math.sin(Math.PI*col/row):0)}%;animation-delay:-${i*.73}s`;
    toy.innerHTML=`<img draggable="false" alt="" src="${root}bauble-${colors[questions[i][0]]}.webp"><span></span>`;
    toy.setAttribute('aria-label',`Шар ${i+1}. ${categories[questions[i][0]]}`);
    toy.onclick=()=>ask(i);
    $('#toys').append(toy);
    toys.push(toy);
  }
}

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
const legend = '<ul class="legend">'+categories.map((c,i)=>`<li><img alt="" src="${root}bauble-${colors[i]}.webp">${c}</li>`).join('')+'</ul>';
$('#help').onclick=()=>{
  show('Как играть',`<p>Выберите любой шар с номером. Цвет подскажет тему. Обсудите вопрос и нажмите на один из четырёх ответов.</p>${legend}<p>За верный ответ зажигается шар. На каждый вопрос даётся одна попытка. После ответа появится объяснение.</p><p>В режиме двух команд ход переходит после каждого ответа. Последний вопрос общий и не влияет на счёт команд.</p><label>Громкость музыки <span id="level">${volume}%</span><br><input id="volume" type="range" min="0" max="100" value="${volume}"></label><button class="primary">Понятно</button>`);
  $('#volume').oninput=e=>{
    volume=Number(e.target.value);
    $('#level').textContent=volume+'%';
    if(music)music.volume=volume/100;
    try {localStorage.setItem(key+'.volume',volume)} catch {}
  };
  $('dialog .primary').onclick=()=>modal.close();
};
function paint(){
  $('#restart').hidden=!game || game.answers.length===15;
  const history=game?.answers||[];
  const win=history.length===15;
  scene.classList.toggle('intro',!game);
  scene.classList.remove('celebrate');
  toys.forEach((toy,i)=>{
    const answer=history.find(a=>a.i===i);
    toy.disabled=!game||!!answer;
    toy.classList.toggle('lit',!!answer?.ok);
    toy.classList.toggle('missed',!!answer&&!answer.ok);
    toy.querySelector('span').textContent=game?(answer?(answer.ok?'✓':'·'):i+1):'';
  });
  bulbs.forEach((b,i)=>b.classList.toggle('on',!game||win||i<history.filter(a=>a.ok).length*5));
  $('.star').style.opacity=game&&!win?.48:1;
}
function intro(){
  game=null;
  paint();
  panel.innerHTML=`<h1>Ёлочка<span>с секретом</span></h1>
  ${saved?'<button class="primary" id="resume">Продолжить</button><button class="secondary" id="new">Новая игра</button>':'<button class="primary" id="solo">Весь класс</button><button class="secondary" id="teams">Две команды</button>'}`;
  if($('#resume')){
    $('#resume').onclick=()=>start(saved);
    $('#new').onclick=()=>confirmReset();
  } else {
    $('#solo').onclick=()=>start({teams:[],answers:[]});
    $('#teams').onclick=()=>{
      show('Названия команд',`<form><label>Первая команда<br><input maxlength="18" value="Снежинки"></label><label>Вторая команда<br><input maxlength="18" value="Мандаринки"></label><button class="primary">Начать игру</button></form>`);
      $('form').onsubmit=e=>{
        e.preventDefault();
        const teams=Array.from(document.querySelectorAll('input'),el=>el.value.trim()||el.defaultValue);
        modal.close();
        start({teams,answers:[]});
      };
    };
  }
}
$('#restart').onclick=confirmReset;
function confirmReset(){
  closeMenu();
  show('Начать заново?','<p>Текущие ответы и очки будут сброшены.</p><button class="primary">Начать заново</button>');
  $('dialog .primary').onclick=()=>{
    modal.close();
    game=null;
    save();
    intro();
  };
}
function start(state){
  game=state;
  save();
  updateSound();
  if (game.answers.length === 15) return finale();
  play('bauble');
  board();
}
function board(){
  paint();
  const n=game.answers.length;
  panel.innerHTML=`<small>Открыто ${n} из 15</small><h2></h2>
    <div class="score"></div>${legend}`;
  $('h2').textContent=n===14?'Последний шар!':game.teams.length?'Чей ход?':'Выберите шар';
  if(game.teams.length){
    game.teams.forEach((name,i)=>{
      const b=document.createElement('b');
      b.textContent=name+' — '+score(i);
      if(n<14&&n%2===i){b.className='active';b.textContent='Ход команды «'+name+'» — '+score(i)}
      $('.score').append(b);
    });
    $('h2').textContent=n===14?'Отвечаем вместе':'Выберите шар';
  }else $('.score').textContent='Правильно — '+score();

  if(n&&!reduced)toys[game.answers[n-1].i].animate([{transform:'scale(1.32) rotate(12deg)'},{transform:'rotate(-9deg)'},{transform:'none'}],550);
}
function score(team){
  return game.answers.filter((a,i)=>a.ok&&(team===undefined||(i<14&&i%2===team))).length;
}
function ask(i){
  const [category,q,answer,b,c,d,info]=questions[i];
  play('bauble');
  const origin=toys[i].getBoundingClientRect();
  const choices=[answer,b,c,d];
  for(let j=3;j>0;j--){
    const k=Math.floor(Math.random()*(j+1));
    [choices[j],choices[k]]=[choices[k],choices[j]];
  }
  show(q,'<div class="answers"></div><div id="feedback" aria-live="polite"></div>',categories[category]+' · Шар '+(i+1));
  if(game.teams.length){
    const turn=document.createElement('div');
    turn.textContent=game.answers.length===14?'Общий вопрос':'Отвечает команда «'+game.teams[game.answers.length%2]+'»';
    $('#title').before(turn);
  }
  if(!reduced){
    const dx=origin.left+origin.width/2-innerWidth/2;
    const dy=origin.top+origin.height/2-innerHeight/2;
    modal.animate([{transform:`translate(${dx}px,${dy}px) scale(.15)`,opacity:0},{transform:'none',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.8,.25,1)'});
  }
  for(const choice of choices){
    const btn=document.createElement('button');
    btn.textContent=choice;
    $('.answers').append(btn);
    btn.onclick=()=>{
      const ok=choice===answer;
      play(ok?'correct':'wrong');
      for(const option of $('.answers').children){
        option.disabled=true;
        if(option.textContent===answer)option.className='yes';
        else if(option===btn)option.className='no';
      }
      game.answers.push({i,ok});
      save();
      $('.close').hidden=true;
      modal.oncancel=e=>e.preventDefault();
      $('#feedback').innerHTML=`<b>${ok?'Верно!':'Правильный ответ — '+answer+'.'}</b><p>${info}</p><button class="primary">${game.answers.length===15?'Зажечь ёлку':'К ёлке'}</button>`;
      const next=$('#feedback button');
      next.onclick=()=>{
        modal.close();

        if(game.answers.length===15)finale();
        else board();
      };
      next.focus();
    };
  }
}
function finale(){
  paint();
  play('lights');
  scene.classList.add('celebrate');
  panel.innerHTML='<small>Все 15 шаров открыты</small><h2>Раз, два, три!<br>Ёлочка, гори!</h2><button class="secondary">К итогам</button>';
  if(!reduced){
    bulbs.forEach((b,i)=>b.animate([{opacity:0},{opacity:1}],{delay:(75-i)*26,duration:300,fill:'backwards'}));
    $('.star').animate([{transform:'scale(.5)',opacity:.15},{transform:'scale(1.6)'},{transform:'scale(1)'}],{delay:2000,duration:850,fill:'backwards'});
  }
  const finish=()=>{
    clearTimeout(pending);
    play('finale');
    panel.innerHTML=`<small>Верных ответов · ${score()} из 15</small><h2>Ёлочка сияет!</h2><div class="score"></div><div class="finish-actions"><button class="secondary" id="again">Сыграть ещё</button><a class="primary" href="winter-mail.html" aria-label="Следующая игра — Почта Деда Мороза">Следующая игра →</a></div>`;
    if(game.teams.length){
      $('.score').textContent=game.teams[0]+' '+score(0)+' : '+score(1)+' '+game.teams[1]+(score(0)===score(1)?' · Ничья!':'');
    }

    $('#again').onclick=()=>{ game=null; save(); intro(); };
  };
  $('#panel button').onclick=finish;
  pending=setTimeout(finish,reduced?400:3350);
}
document.addEventListener('click',e=>{
  if(e.target.closest('button:not(.toy):not(.answers button):not(#sound):not(#music)'))play('click');
});
function validProgress(s) {
  return validTeams(s.teams) && Array.isArray(s.answers) && s.answers.length <= 15 &&
    s.answers.every(a => inRange(a?.i, 15) && typeof a.ok === 'boolean') &&
    new Set(s.answers.map(a => a.i)).size === s.answers.length;
}
if (saved && (saved.finished || !validProgress(saved))) saved = null;

intro();

const canvas=$('canvas'), ctx=canvas.getContext('2d');
const snow=Array.from({length:135},()=>({x:Math.random(),y:Math.random(),r:.6+Math.random()*2.1}));
function resize(){
  canvas.width=canvas.parentNode.clientWidth;
  canvas.height=canvas.parentNode.clientHeight;
}
resize();
addEventListener('resize',resize);
function draw(t){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#fff';
  for(const {x,y,r} of snow){
    ctx.globalAlpha=r*.24;
    ctx.beginPath();
    ctx.arc(x*canvas.width+14*Math.sin(t*.0006+y*80),(y*canvas.height+r*t*.019)%canvas.height,r,0,Math.PI*2);
    ctx.fill();
  }
  if(!reduced)requestAnimationFrame(draw);
}
draw(0);
