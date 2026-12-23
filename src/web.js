(() => {
  if (!['http:', 'https:'].includes(location.protocol))return;
  const link=document.getElementById('download');
  const offline=document.getElementById('cached');
  const profile=document.getElementById('profile');
  const note=document.getElementById('profileNote');
  if (link) link.hidden=false;
  async function checkProfile(){
    if(!profile||!navigator.serviceWorker.controller)return;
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
    }catch{}
  }
  const timeout=setTimeout(()=>{
    if(profile&&!profile.hasAttribute('href'))profile.textContent='请用上方的主屏幕方式安装';
    if(offline)offline.textContent='未确认缓存完成，请保持联网';
  },20000);
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.addEventListener('controllerchange',checkProfile);
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .then(()=>navigator.serviceWorker.ready).then(()=>{
        clearTimeout(timeout);
        if(offline)offline.textContent='已缓存，可离线游玩';
        if(link){
          link.title='游戏已缓存，可以离线游玩';
          if(navigator.standalone||matchMedia('(display-mode:standalone)').matches) {
            const el=document.getElementById('toast');
            el.textContent='已缓存，可离线游玩';
            el.classList.add('show');
            setTimeout(()=>el.classList.remove('show'),2500);
          }
        }
        if(profile&&!profile.hasAttribute('href'))profile.textContent='请用上方的主屏幕方式安装';
        checkProfile();
      }).catch(()=>{
        clearTimeout(timeout);
        if(profile)profile.textContent='请用上方的主屏幕方式安装';
        if(offline)offline.textContent='请保持联网，离线缓存尚未就绪';
      });
  }
})();
