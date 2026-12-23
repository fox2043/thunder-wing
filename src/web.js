(() => {
  if (!['http:', 'https:'].includes(location.protocol))return;
  const link=document.getElementById('download');
  const offline=document.getElementById('cached');
  const profile=document.getElementById('profile');
  const note=document.getElementById('profileNote');
  if(link)link.hidden=false;
  let checking=false;
  async function checkProfile(){
    if(!profile||checking||!navigator.serviceWorker.controller)return;
    checking=true;
    try{
      const url='./packages/ThunderWing-iPad.mobileconfig';
      const response=await fetch(url,{cache:'no-store'});
      const body=await response.text();
      if(response.ok && response.headers.get('content-type')==='application/x-apple-aspen-config'
        && body.includes('com.apple.webClip.managed')){
        profile.href=url;
        profile.removeAttribute('aria-disabled');
        profile.textContent='下载 iPad 描述文件';
        note.textContent='如选择描述文件，请在 Safari 中允许下载，再于 8 分钟内打开「设置」→「已下载描述文件」并检查安装内容。';
      }
    }catch{}finally{checking=false}
  }
  let shown=false;
  function showStatus(ready) {
    const message=ready?'已缓存，可离线游玩':'未确认缓存完成，请保持联网';
    if(offline)offline.textContent=message;
    if(link){
      link.title=message;
      if(ready&&!shown&&(navigator.standalone||matchMedia('(display-mode:standalone)').matches)){
        shown=true;
        const el=document.getElementById('toast');
        el.textContent=message;
        el.classList.add('show');
        setTimeout(()=>el.classList.remove('show'),2500);
      }
    }
  }
  function prepare(){
    const controller=navigator.serviceWorker.controller;
    if(!controller)return;
    checkProfile();
    controller.postMessage('cache-game');
  }
  if('serviceWorker' in navigator&&window.isSecureContext){
    navigator.serviceWorker.addEventListener('message',e=>{
      if(typeof e.data?.gameReady==='boolean')showStatus(e.data.gameReady);
    });
    navigator.serviceWorker.addEventListener('controllerchange',prepare);
    window.addEventListener('online',prepare);
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .then(()=>navigator.serviceWorker.ready).then(prepare).catch(()=>showStatus(false));
  }else showStatus(false);
  if(profile)setTimeout(()=>{
    if(!profile.hasAttribute('href'))profile.textContent='请用上方的主屏幕方式安装';
  },20000);
})();
