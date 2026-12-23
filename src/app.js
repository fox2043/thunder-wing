(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const {Run,stages,sectors,clamp}=Campaign;
  const pad=(v,n=2)=>String(v).padStart(n,'0');
  const icon=k=>'<svg class="icon" aria-hidden="true"><use href="#'+k+'"/></svg>';
  const stars=n=>'<span class="rating" aria-label="'+n+' 星">'+[1,2,3].map(j=>'<i class="'+(j<=n?'lit':'')+'">'+icon('star')+'</i>').join('')+'</span>';
  const set=(id,msg)=>{const el=$(id);if(el.textContent!==String(msg))el.textContent=msg};
  const bars=(id,count,n)=>{
    const el=$(id);
    if(el.children.length!==count)el.innerHTML='<i></i>'.repeat(count);
    if(el.dataset.count!==String(n)){
      for(let j=0;j<count;j++)el.children[j].classList.toggle('on',j<n);
      el.dataset.count=n;
    }
  };
  const view=new View($('arena'));
  const key='thunder-wing:save:v1';
  let data,storeOK=true;
  try{data=JSON.parse(localStorage.getItem(key))}catch{}
  if(!Array.isArray(data?.records)||data.records.length!==15)data={sound:true,records:stages.map(()=>({best:0,stars:0}))};
  const records=data.records;
  const cleared=()=>records.filter(r=>r.stars>0).length;
  const next=()=>records.findIndex(r=>!r.stars)+1||1;
  let toastTimer;
  function toast(msg){
    clearTimeout(toastTimer);set('toast',msg);
    $('toast').classList.add('show');
    toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2800);
  }
  function save(){
    try{localStorage.setItem(key,JSON.stringify(data))}catch{
      if(storeOK)toast('浏览器存储不可用，进度仅在本次打开时保留');
      storeOK=false;
    }
  }
  let run=null,modal='',selected=next(),afterHelp='',keys=new Set(),target=null,drag=null;
  let last=0,acc=0,frame=0;
  function clearInput(){keys.clear();target=null;drag=null;acc=0;last=0}
  const panel=$('panel');
  const overlay=$('overlay');
  function closeDialog(){
    modal='';overlay.hidden=true;
    $('home').inert=$('battle').inert=false;
    document.querySelector('.tools').inert=false;
    panel.innerHTML='';
    clearInput();
  }
  function dialog(name,html){
    clearInput();modal=name;
    $('home').inert=$('battle').inert=true;
    document.querySelector('.tools').inert=true;
    overlay.hidden=false;
    panel.className=name;panel.innerHTML=html;
    panel.setAttribute('aria-label',panel.querySelector('h2')?.textContent||'菜单');
    panel.focus({preventScroll:true});panel.scrollTop=0;
  }
  function home(){
    run=null;cancelAnimationFrame(frame);closeDialog();
    $('battle').hidden=true;$('home').hidden=false;
    document.body.classList.remove('flying');
    set('best',pad(Math.max(...records.map(r=>r.best)),7));
    set('cleared',pad(cleared()));bars('segments',15,cleared());
    set('startLabel',cleared()===0?'开始游戏':cleared()<15?'继续游戏':'再次出击');
    Sound.scene('menu');
  }
  function controls(){
    Sound.enable(data.sound);
    const resetButton=(id,k,label)=>{
      $(id).innerHTML=icon(k);$(id).title=label;$(id).setAttribute('aria-label',label);
    };
    resetButton('soundBtn',data.sound?'audio':'mute',data.sound?'关闭声音':'开启声音');
    resetButton('fullBtn',document.fullscreenElement?'shrink':'expand',document.fullscreenElement?'退出全屏':'全屏');
    $('fullBtn').hidden=!document.fullscreenEnabled;
    if($('soundPause'))$('soundPause').innerHTML=icon(data.sound?'audio':'mute')+(data.sound?'声音开':'声音关');
  }
  const button=(act,text,primary=false)=>'<button class="standard '+(primary?'yellow':'ghost')+'" data-act="'+act+'">'+text+'</button>';
  const header=(text,en)=>'<div class="panelHead"><div><small>'+en+'</small><h2>'+text+'</h2></div><button class="round" data-act="close" aria-label="关闭">'+icon('close')+'</button></div>';
  function levelSelect(){
    const row=(index)=>{
      const start=index*5;
      return '<div class="region"><h3><em>0'+(index+1)+'</em> '+sectors[index]+'<span>'+['初阶','进阶','精英'][index]+'</span></h3><div class="tiles region'+index+'">'+
      stages.slice(start,start+5).map(s=>'<button class="tile" data-act="level" data-n="'+s.n+'"><b>'+pad(s.n)+'</b><canvas width="210" height="146"></canvas><span>'+s.name+'</span>'+stars(records[s.n-1].stars)+'</button>').join('')+'</div></div>';
    };
    dialog('levels',header('关卡选择','STAGE  SELECT')+'<div class="counter">'+icon('star')+records.reduce((n,a)=>n+a.stars,0)+' / 45</div>'+
      [0,1,2].map(row).join('')+'<footer><div class="brief"><b id="mission"></b><p id="tip"></p></div>'+button('launch','出击 '+icon('chev'),true)+'</footer>');
    panel.querySelectorAll('.tiles').forEach((el,i)=>{
      el.style.backgroundImage='url("'+$('sky'+(i+1)).src+'")';
    });
    panel.querySelectorAll('canvas').forEach((el,i)=>Craft.draw(el.getContext('2d'),'boss'+(i+1),105,80,165,1));
    choose(selected);
  }
  function choose(n){
    selected=n;
    const s=stages[n-1];
    panel.querySelectorAll('.tile').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n-1)));
    set('mission','第 '+pad(n)+' 关　'+s.name+'　／　'+s.boss+'　·　'+s.waves.length+' 波');
    set('tip',records[n-1].best?'最高得分  '+pad(records[n-1].best,7)+'　'+s.hint:s.hint);
  }
  function help(){
    afterHelp=modal;
    dialog('help',header('飞行手册','FLIGHT  MANUAL')+
      '<p class="lead">战机会自动开火，座舱中心的亮点是受击位置。避开浮台上坦克的瞄准炮和步兵小队的齐射，收集中途补给，击破首领。</p>'+
      '<div class="instructions"><div><kbd>WASD</kbd> <kbd>↑ ↓ ← →</kbd><b>移动</b></div><div><kbd>Shift</kbd><b>慢速移动</b></div><div><kbd>空格</kbd><b>释放雷霆脉冲</b></div><div><kbd>Esc</kbd> <kbd>P</kbd><b>暂停 / 继续</b></div></div>'+
      '<p>鼠标在航道内移动或触屏拖动可操控战机。按鼠标右键或点闪电按钮释放脉冲，清除弹幕并造成伤害。切换窗口会自动暂停。</p>'+
      '<div class="loot"><div><i>↑</i><b>火力核心</b>三级召唤僚机，四级后再次拾取可暴走 6 秒。</div><div><i>+</i><b>装甲修复</b>恢复一格装甲，上限五格。受击会损失一级火力。</div><div><i>⬡</i><b>能量护盾</b>提供 6 秒保护，可安全穿越弹幕和敌机。</div><div><i>'+icon('bolt')+'</i><b>脉冲补给</b>补充一次脉冲，最多储备四次。</div></div>'+
      '<p class="starRule">'+icon('star')+' 通关得一星，剩余至少三格装甲得二星，无伤通关得三星。</p>'+button('close','知道了',true));
  }
  function pause(){
    if(!run||modal||['won','lost','outro'].includes(run.mode))return;
    cancelAnimationFrame(frame);
    Sound.scene('pause',run.n);
    dialog('pause',header('游戏暂停','PAUSED')+
      '<p>第 '+pad(run.n)+' 关　'+run.stage.name+'　·　'+pad(run.score,7)+'</p>'+
      button('resume','继续飞行',true)+button('retry','重新挑战')+button('home','返回主页')+
      '<div class="extras"><button id="soundPause" data-act="audio"></button><button data-act="help">'+icon('help')+'飞行手册</button></div>');
    controls();
  }
  function resume(){
    if(modal!=='pause')return;
    closeDialog();
    Sound.scene(run.mode==='boss'?'boss':'wave',run.n);
    frame=requestAnimationFrame(loop);
  }
  function close(){
    if(modal==='pause')return resume();
    if(modal==='help'&&afterHelp==='pause'){closeDialog();pause();return}
    if(modal==='help'||modal==='levels')return closeDialog();
    if(modal==='result')home();
  }
  function finish(){
    const won=run.mode==='won',n=run.n,rec=records[n-1];
    const first=won&&!rec.stars;
    rec.best=Math.max(rec.best,run.score);
    if(won)rec.stars=Math.max(rec.stars,run.stars);
    save();
    const ending=n===15&&won,all=(first||ending)&&cleared()===15;
    Sound.scene('silent');Sound.play(won?all||ending?'final':'win':'fail');
    const title=all?'战役胜利':ending?'奇点已平息':won?'任务完成':'任务失败';
    const totalStars=records.reduce((sum,a)=>sum+a.stars,0);
    const note=all?'三个战区已收复，15 关全部完成。<br>累计获得 '+totalStars+' / 45 星':won?run.hits===0?'完美飞行，全程无伤！':'剩余装甲 '+run.p.hp+' 格　·　受击 '+run.hits+' 次':run.stage.hint;
    const action=won?(all?'levels':n===15?'missing':'next'):'retry';
    dialog('result','<small>STAGE  '+pad(n)+'　 /　'+run.stage.name+'</small><h2 class="'+(won?'':'lost')+'">'+title+'</h2>'+
      (won?stars(run.stars):'')+'<p>'+note+'</p>'+
      '<div class="groundScore">击毁坦克 '+run.groundKills.armor+' 辆　·　击退步兵 '+run.groundKills.infantry+' 队</div>'+
      '<div class="results"><div><span>本关得分</span><b>'+pad(run.score,7)+'</b></div><div><span>击破</span><b>'+run.kills+'</b></div><div><span>时间</span><b>'+Math.floor(run.t)+'s</b></div></div>'+
      button(action,all?'查看战绩':ending?'继续未完成关卡':won?'下一关  '+icon('chev'):'重新挑战',true)+
      '<div class="others">'+button('home','返回主页')+button(won?'retry':'levels',won?'重玩本关':'关卡选择')+'</div>');
  }
  function event(kind,d) {
    if(kind==='mode'){
      if(d==='alert')Sound.play('warn');
      if(d==='boss')Sound.scene('boss',run.n);
      if(d==='won'||d==='lost')finish();
      return;
    }
    view.fxEvent(kind,d);
    if(kind==='kill')Sound.play(d.w>68?'heavy':'kill');
    else if(kind==='take')Sound.play(d.text==='火力暴走'?'boost':'pickup');
    else if(kind==='phase')Sound.play('heavy');
    else if(kind==='laser')Sound.play('warn');
    else if(kind!=='spark')Sound.play(kind);
  }
  function hud(){
    const p=run.p;
    set('score',pad(run.score,7));set('wave',run.mode==='wave'?'第 '+Math.max(1,run.wave)+' / '+run.stage.waves.length+' 波':'首领  ·  '+run.stage.boss);
    $('dist').style.width=run.progress*100+'%';
    bars('hp',5,p.hp);bars('power',4,p.power);
    set('rage',p.rage>0?'暴走 '+Math.ceil(p.rage)+'s':p.shield>0?'护盾 '+Math.ceil(p.shield)+'s':'');
    set('bombs',p.bombs);
    set('combo',run.streak>1?run.streak+' 连击　×'+run.multiplier:'');
    $('pulse').disabled=!p.bombs||p.cool>0||!['wave','boss'].includes(run.mode);
  }
  function start(n){
    cancelAnimationFrame(frame);closeDialog();
    selected=n;run=new Run(n,event);
    $('home').hidden=true;$('battle').hidden=false;document.body.classList.add('flying');
    set('number','STAGE  '+pad(n)+'  /  15');set('stageName',run.stage.name);
    $('stageName').dataset.n=pad(n);
    view.reset();view.resize();hud();
    Sound.scene('wave',n);
    frame=requestAnimationFrame(loop);
  }
  function loop(ts){
    if(!run||modal)return;
    const dt=last===0?1/60:clamp((ts-last)/1000,0,.1);
    last=ts;acc+=dt;
    const has=(...k)=>k.some(name=>keys.has(name));
    const input={target,x:has('ArrowRight','KeyD')-has('ArrowLeft','KeyA'),
      y:has('ArrowDown','KeyS')-has('ArrowUp','KeyW'),slow:has('ShiftLeft','ShiftRight')};
    while(acc>=1/60&&!modal){acc-=1/60;run.tick(1/60,input)}
    view.draw(run,dt);hud();
    if(!modal)frame=requestAnimationFrame(loop);
  }
  const canvas=$('arena');
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  // A second touch doesn't always dispatch a click while the first finger steers.
  $('pulse').addEventListener('pointerdown',e=>{
    if(run&&!modal&&e.pointerType!=='mouse'){
      e.preventDefault();
      run.bomb();
      hud();
    }
  });
  function mouse(e){
    const x=(e.clientX-view.ox)/view.scale,y=(e.clientY-view.oy)/view.scale;
    if(x>=0&&x<=520&&y>=0&&y<=840)target={x,y};
    canvas.classList.toggle('aiming',x>=0&&x<=520);
  }
  let lastTouch=-Infinity;
  canvas.addEventListener('pointerdown',e=>{
    if(!run||modal)return;
    Sound.unlock();
    if(e.pointerType==='mouse'&&e.button===2){e.preventDefault();run.bomb();return}
    if(e.pointerType==='mouse'){mouse(e);return}
    lastTouch=performance.now();
    if(drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    target={x:run.p.x,y:run.p.y};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!run||modal)return;
    if(e.pointerType==='mouse'){
      if(!drag&&performance.now()-lastTouch>550)mouse(e);
      return;
    }
    if(drag?.id!==e.pointerId||!target)return;
    target.x=clamp(target.x+(e.clientX-drag.x)*1.2/view.scale,25,495);
    target.y=clamp(target.y+(e.clientY-drag.y)*1.2/view.scale,100,784);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{
    if(drag?.id===e.pointerId){drag=null;lastTouch=performance.now()}
  });
  document.addEventListener('click',e=>{
    const btn=e.target.closest('button[data-act]');if(!btn||btn.disabled)return;
    const act=btn.dataset.act;
    Sound.unlock();
    if(act!=='bomb')Sound.play('click');
    if(e.detail)btn.blur();
    switch(act){
      case 'audio':data.sound=!data.sound;controls();save();break;
      case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('当前浏览器无法切换全屏'));break;
      case 'start':case 'missing':start(next());break;
      case 'next':start(run.n+1);break;
      case 'retry':start(run.n);break;
      case 'levels':if(run)home();levelSelect();break;
      case 'level':choose(Number(btn.dataset.n));break;
      case 'launch':start(selected);break;
      case 'help':help();break;
      case 'pause':pause();break;
      case 'resume':resume();break;
      case 'close':close();break;
      case 'home':home();break;
      case 'bomb':if(!modal&&(!e.pointerType||e.pointerType==='mouse'))run?.bomb();break;
    }
  });
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='mouse'&&e.target.matches('.tile,.action,.standard'))Sound.play('hover');
  });
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const k=e.code;
    if(k==='Escape'||k==='KeyP'){
      if(!e.repeat){if(modal)close();else pause()}
      e.preventDefault();return;
    }
    if(k==='Enter'&&document.activeElement.tagName!=='BUTTON'&&!e.repeat){
      const btn=modal?panel.querySelector('.yellow'):$('home').querySelector('[data-act=start]');
      if(!run||modal)btn?.click();
      return;
    }
    if(modal==='levels'&&k.startsWith('Arrow')){
      choose(clamp(selected+({ArrowLeft:-1,ArrowRight:1,ArrowDown:5,ArrowUp:-5}[k]||0),1,15));
      panel.focus({preventScroll:true});e.preventDefault();return;
    }
    if(!run||modal)return;
    if(k==='Space'){
      e.preventDefault();if(!e.repeat)run.bomb();return;
    }
    if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(k)){
      e.preventDefault();keys.add(k);target=null;drag=null;
    }
  });
  document.addEventListener('keyup',e=>keys.delete(e.code));
  addEventListener('resize',()=>{view.resize();if(run)view.draw(run,0)});
  document.addEventListener('fullscreenchange',controls);
  addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  for(let i=0;i<53;i++){
    const point=document.createElement(i<50?'i':'em');
    const size=Math.random()*1.6+.6;
    point.style.cssText='left:'+Math.random()*83+'%;top:'+Math.random()*65+'%;animation-delay:-'+Math.random()*9+'s;'+(i<50?'width:'+size+'px;height:'+size+'px':'');
    $('stars').append(point);
  }
  controls();home();
})();
