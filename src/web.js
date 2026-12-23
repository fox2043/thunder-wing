(() => {
  if (!['http:', 'https:'].includes(location.protocol))return;
  const link=document.getElementById('download');
  const offline=document.getElementById('cached');
  if (link) link.hidden=false;
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .then(()=>navigator.serviceWorker.ready).then(()=>{
        if(offline)offline.textContent='已缓存，可离线游玩';
        if(link)link.title='游戏已缓存，可以离线游玩';
      }).catch(()=>{
        if(offline)offline.textContent='请保持联网，离线缓存尚未就绪';
      });
  }
})();
