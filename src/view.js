(() => {
  "use strict";
  const {clamp}=Campaign, W=520,H=840, tau=2*Math.PI;
  const colors={power:'#52dfff',repair:'#69ffae',shield:'#c29bff',bomb:'#ffd34d'};
  const inks=['#ff3049','#ff831b','#fb2fa6'];
  const random=(n)=>Math.random()*2*n-n;
  const sprite=(w,h,draw)=>{
    const surface=document.createElement('canvas');
    surface.width=w*2;surface.height=h*2;
    let c=surface.getContext('2d');c.scale(2,2);c.translate(w/2,h/2);
    draw(c);return surface;
  };
  function circle(c,x,y,r,col,line=0){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(line){c.strokeStyle=col;c.lineWidth=line;c.stroke()}
    else {c.fillStyle=col;c.fill()}
  }
  function light(c,r,col,opacity='bb'){
    const grad=c.createRadialGradient(0,0,0,0,0,r);
    grad.addColorStop(0,col+opacity);grad.addColorStop(1,col+'00');
    circle(c,0,0,r,grad);
  }
  const bolts=['#36c9ff','#9efaff','#ffbd25','#a488ff'].map((col,i)=>sprite(28,54,c=>{
    c.scale(i===1?.65:1,1);
    let gradient=c.createLinearGradient(0,-16,0,25);
    gradient.addColorStop(0,'#ffffff');gradient.addColorStop(.25,col);gradient.addColorStop(1,col+'00');
    c.shadowColor=col;c.shadowBlur=9;c.fillStyle=gradient;
    c.beginPath();c.moveTo(-4,-9);c.lineTo(0,-16);c.lineTo(4,-9);c.lineTo(0,24);c.fill();
    c.shadowBlur=0;c.fillStyle='#f6ffff';c.fillRect(-1.6,-12,3.2,14);
  }));
  const bullets=inks.map((col,i)=>sprite(36,36,c=>{
    const r=i===1?7:5.6;
    light(c,18,col);
    circle(c,0,0,r+.9,'#400423');
    circle(c,0,0,r,col);
    circle(c,0,0,r*.63,i===2?'#ffbcf5':'#ffe993');
    circle(c,0,0,r*.38,'#fff');
  }));
  const items={};
  for(const k of Object.keys(colors)){
    const col=colors[k];
    items[k]=sprite(68,68,c=>{
      light(c,34,col);
      circle(c,0,0,18,'#031d38');circle(c,0,0,17,col,2.5);
      c.shadowBlur=8;c.shadowColor=col;c.fillStyle=col;
      const path={
        power:'M-10 1L0-10L10 1H4V10H-4V1Z',
        bomb:'M4-12L-9 2H-2L-5 12L9-3H2Z',
        repair:'M-4 -10H4V-4H10V4H4V10H-4V4H-10V-4H-4Z',
        shield:'M0-10L9-6V-1Q9 7 0 11Q-9 7 -9 -1V-6Z M0 -6V6Q6 3 6 -1V-4Z'
      }[k];
      c.fill(new Path2D(path),'evenodd');
    });
  }
  const flare=sprite(100,100,c=>{
    light(c,49,'#ff6512');light(c,29,'#ffb324','dd');light(c,18,'#ffffbd','ff');
  });
  function txt(c,val,x,y,size,col='#fff',align='center',italic=false){
    c.save();c.textAlign=align;c.fillStyle=col;
    c.font=(italic?'italic ':'')+'bold '+size+'px Bahnschrift,"Microsoft YaHei",sans-serif';
    c.shadowColor='#021026';c.shadowBlur=5;c.fillText(val,x,y);c.restore();
  }
  class View{
    constructor(canvas) {
      this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false});
      this.resize();this.reset();
    }
    resize(){
      const {canvas}=this;
      let w=this.w=innerWidth,h=this.h=innerHeight;
      const ratio=this.ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(4100000/(w*h)));
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      const compact=this.compact=w<h*.62+414 || h<512;
      // Keep the controls outside the playfield when the side gutters are narrow.
      const stacked=compact && w<h*.62+250 && h>480;
      const scale=this.scale=Math.min(w/W,(h-(stacked?146:0))/H);
      this.ox=(w-scale*W)*.5; this.oy=(h-scale*H)*.5;
      const doc=document.documentElement;
      doc.style.setProperty('--side',this.ox+'px');
      doc.style.setProperty('--spare',this.oy+'px');
      doc.classList.toggle('compact',compact);
      doc.classList.toggle('stacked',stacked);
    }
    reset(){this.fx=[];this.shake=this.red=this.white=0;this.pan=.5}
    fxEvent(name,d) {
      const put=f=>this.fx.push({...f,t:0});
      if(name==='take'){
        put({kind:'title',x:clamp(d.x,80,440),y:d.y-43,text:d.text,color:colors[d.kind],life:.86});
        put({kind:'wave',x:d.x,y:d.y,color:colors[d.kind],size:82,life:.33});
      }else if(name==='bomb'){
        put({kind:'wave',x:d.x,y:d.y,color:'#aafaff',size:988,life:.84});
        this.white=.46;this.shake=8;
      }else if(name==='hit'){
        this.red=.58;this.shake=9;
        put({kind:'wave',x:d.x,y:d.y,color:'#ff6830',size:136,life:.38});
      }else if(name==='phase'){
        put({kind:'wave',x:d.x,y:d.y,color:'#ff333d',size:235,life:.53});
      }else if(name==='spark'){
        put({kind:'spark',x:d.x,y:d.y,dx:random(84),dy:random(46),color:'#b9ffff',life:.15});
      }else if(name==='kill'){
        const size=d.w*(d.boss?1.65:1.15);
        if(d.boss){this.white=.5;this.shake=13}
        put({kind:'wave',x:d.x,y:d.y,color:'#ffac43',size:size*.73,life:d.boss?.63:.32});
        for(let i=0;i<(d.boss?10:3);i++){
          put({kind:'fire',x:d.x+random(size*.22),y:d.y+random(size*.16),size:size*(.8+Math.random()*.85),life:.34+i*(d.boss?.065:.05)});
        }
        for(let i=0;i<(d.boss?52:14);i++){
          let a=Math.random()*tau,s=60+Math.random()*(d.boss?445:195);
          put({kind:'spark',x:d.x,y:d.y,dx:Math.cos(a)*s,dy:Math.sin(a)*s,color:i%2?'#ffae31':'#fff2ab',life:.17+Math.random()*.45});
        }
      }
    }
    drawFX(c,dt){
      for(const f of this.fx){
        const t=f.t/f.life;
        c.globalAlpha=1-t;
        if(f.kind==='wave'){
          circle(c,f.x,f.y,Math.max(1,f.size*(1-(1-t)**2)),f.color,2+(1-t)*4);
        } else if(f.kind==='title'){
          txt(c,f.text,f.x,f.y-t*36,21,f.color);
        } else if(f.kind==='fire'){
          const s=f.size*(.5+t);
          c.drawImage(flare,f.x-s/2,f.y-s/2,s,s);
        } else {
          c.lineWidth=2;c.strokeStyle=f.color;
          c.beginPath();c.moveTo(f.x+f.dx*f.t*.77,f.y+f.dy*f.t*.77);
          c.lineTo(f.x+f.dx*(f.t+.025),f.y+f.dy*(f.t+.025));c.stroke();
        }
        f.t+=dt;
      }
      c.globalAlpha=1;this.fx=this.fx.filter(f=>f.t<f.life);
    }
    ship(c,p,t) {
      c.save();c.translate(p.x,p.y);
      if(p.shield){
        circle(c,0,0,44,'#70edff37');circle(c,0,0,43+2*Math.sin(t*7),'#b097ff',2.6);
        circle(c,0,0,39,'#ddfaff',1);
      }
      if(p.rage){
        c.save();c.scale(1,1.4);light(c,63,'#ffb22f','ae');c.restore();
      }
      if(p.inv>0&&Math.sin(t*27)<0)c.globalAlpha=.54;
      if(p.power>=3){
        for(let side of [-1,1])Craft.draw(c,'drone',46*side,12+Math.sin(t*5)*3,24,t,p.bank);
      }
      Craft.draw(c,'player',0,0,66,t,p.bank);
      circle(c,0,0,5.6,'#031e40');circle(c,0,0,4.4,'#6affff');circle(c,0,0,2.6,'#fff');
      c.restore();
    }
    scene(c,r,dt){
      const t=r.t,p=r.p,b=r.boss;
      c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
      if(this.shake>0)c.translate(random(this.shake),random(this.shake));
      for(const l of r.lasers){
        const fired=l.t>=l.wait;
        c.fillStyle=fired?'#ff4524c9':'#fa233837';c.fillRect(l.x-l.w*.5,0,l.w,H);
        c.save();c.shadowColor='#ff1534';c.shadowBlur=15;
        if(fired){
          c.fillStyle='#fff6b3';c.fillRect(l.x-l.w*.29,0,l.w*.58,H);
        }else{
          c.strokeStyle='#ff4855';c.lineWidth=2;c.setLineDash([14,6]);c.lineDashOffset=-l.t*100;
          c.strokeRect(l.x-l.w*.5,0,l.w,H);
          txt(c,'!',l.x,260,36,'#ffdc5e');
        }
        c.restore();
      }
      for(const s of r.shots){
        c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(s.vx,-s.vy));
        c.drawImage(bolts[s.kind],-14,-21,28,54);c.restore();
      }
      for(const e of r.foes){
        if(e.hp<=0||e.y<-75)continue;
        if(e.kind==='armor'||e.kind==='infantry')Ground.draw(c,e,t,p,r.n);
        else Craft.draw(c,e.kind,e.x,e.y,e.w,t,e.bank,e.flash);
        if(e.hp<e.max&&e.w>=60){
          c.fillStyle='#020a25';c.fillRect(e.x-21,e.y-e.w*.5,42,5);
          c.fillStyle='#ff8753';c.fillRect(e.x-20,e.y-e.w*.5+1,40*e.hp/e.max,3);
        }
      }
      if(b&&b.hp>0)Craft.draw(c,b.kind,b.x,b.y,b.w,t,b.bank,b.flash,b.enraged?1:0);
      for(const item of r.drops){
        let a=33+Math.sin(t*8)*2;
        c.drawImage(items[item.kind],item.x-a,item.y-a,2*a,2*a);
      }
      if(p.hp>0)this.ship(c,p,t);
      this.drawFX(c,dt);
      for(const s of r.bullets)c.drawImage(bullets[s.type],s.x-18,s.y-18,36,36);
      if(this.white>0){c.globalAlpha=this.white;c.fillStyle='#b3ebff';c.fillRect(0,0,W,H);c.globalAlpha=1}
      if(this.red>0){c.globalAlpha=this.red;c.lineWidth=25;c.strokeStyle='#ff1d16';c.strokeRect(0,0,W,H);c.globalAlpha=1}
      c.restore();
      this.shake=Math.max(0,this.shake-dt*31);this.red=Math.max(0,this.red-dt*1.3);this.white=Math.max(0,this.white-dt*1.35);
    }
    overlay(c,r) {
      if(r.mode==='boss'){
        const b=r.boss,y=36;
        let ratio=clamp(b.hp/b.max,0,1);
        c.fillStyle='#061129be';c.fillRect(38,y-24,444,42);
        txt(c,'BOSS   '+r.stage.boss,47,y-3,17,'#fff','left',true);
        if(b.enraged)txt(c,'过 载',260,y-3,15,'#ff955b');
        txt(c,Math.ceil(ratio*100)+'%',472,y-3,16,'#fff','right');
        c.fillStyle='#5c2439';c.fillRect(48,y+5,424,6);
        c.fillStyle=b.enraged?'#ff5235':'#ff3266';c.fillRect(48,y+5,424*ratio,6);
      }
      const alert=r.mode==='alert';
      if(alert||r.t<2.05){
        const u=alert?r.clock:r.t;
        c.save();
        c.globalAlpha=clamp(Math.min(u*4,(2.05-u)*3),0,1);
        c.translate((1-c.globalAlpha)*-75,0);
        const grad=c.createLinearGradient(0,0,520,0);
        const clr=alert?'#850c29d9':'#02133ed9';
        grad.addColorStop(0,'#05103e00');grad.addColorStop(.25,clr);grad.addColorStop(.75,clr);grad.addColorStop(1,'#05103e00');
        c.fillStyle=grad;c.fillRect(0,308,520,112);
        txt(c,alert?'//   WARNING   //':'S T A G E    '+String(r.n).padStart(2,'0'),260,347,21,alert?'#ffcd74':'#78e9ff','center',true);
        txt(c,alert?r.stage.boss:r.stage.name,260,393,36,'#fff','center',true);
        c.restore();
      }
      if(r.n===1&&r.t<6.3&&r.mode==='wave'){
        c.save();c.globalAlpha=clamp(6.3-r.t,0,1);
        const touch=matchMedia('(pointer:coarse)').matches;
        txt(c,touch?'拖动屏幕移动  ·  自动射击':'方向键或鼠标移动   ·   自动射击',260,803,17,'#e1f5ff');c.restore();
      }
    }
    draw(r,dt){
      const {ctx:c,ratio,w,h,ox,oy,scale}=this;
      this.pan+=(r.p.x/W-this.pan)*dt*3.6;
      c.setTransform(ratio,0,0,ratio,0,0);
      Sky.draw(c,w,h,r.t,r.n,this.pan);
      c.fillStyle='#010e296b';
      if(ox>0){c.fillRect(0,0,ox,h);c.fillRect(w-ox,0,ox,h)}
      if(oy>0){c.fillRect(0,0,w,oy);c.fillRect(0,h-oy,w,oy)}
      c.save();c.translate(ox,oy);c.scale(scale,scale);
      c.strokeStyle='#b8eafa8a';c.lineWidth=1;c.strokeRect(0,0,W,H);
      if(ox>14){
        for(let x of [-1,521]){
          c.fillStyle='#dbffff86';
          for(let i=0;i<41;i++){const width=i%5===0?9:4;c.fillRect(x<0?x-width:x,20+20*i,width,1)}
          c.fillStyle='#9aebff';c.fillRect(x-1,6,2,68);c.fillRect(x-1,H-74,2,68);
        }
      }
      this.scene(c,r,dt);this.overlay(c,r);c.restore();
    }
  }
  window.View=View;
})();
