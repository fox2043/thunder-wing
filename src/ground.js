// Armoured landing craft. Each component is painted once at 3x resolution.
(() => {
  'use strict';
  const scale = 3, tau = 2 * Math.PI;
  const ink = '#070f20', steel = '#53647b', ice = '#e9f6ff';
  const fire = '#ff481c', red = '#f02035', gold = '#ffbe2e';
  const enamel = [
    ['#f1f8c6','#b4bf7c','#667342','#364435'],  // olive
    ['#f9f2e0','#e1c795','#a87d4a','#524245'],  // sand
    ['#ffdcbd','#de7451','#9a3431','#4d2033']   // oxide
  ];
  const tanks = [], firing = new WeakMap();
  let shared;

  function bake(w,h,draw) {
    const c = document.createElement('canvas');
    c.width = w*scale;
    c.height = h*scale;
    const g = c.getContext('2d');
    g.setTransform(scale,0,0,scale,c.width/2,c.height/2);
    g.lineJoin = 'round';
    function shape(fill,stroke,width,pts) {
      g.beginPath();
      g.moveTo(pts[0],pts[1]);
      for (let i=2;i<pts.length;i+=2) g.lineTo(pts[i],pts[i+1]);
      if (fill) {
        g.closePath();
        g.fillStyle = fill;
        g.fill();
      }
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = width;
        g.stroke();
      }
    }
    const p = (color,...pts) => shape(color,null,0,pts);
    const edge = (color,...pts) => shape(color,ink,1.5,pts);
    const line = (color,width,...pts) => shape(null,color,width,pts);
    function rect(color,x,y,w,h) {
      g.fillStyle = color;
      g.fillRect(x,y,w,h);
    }
    function disk(color,x,y,r,stroke,width=1) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x,y,r,0,tau);
      g.fill();
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = width;
        g.stroke();
      }
    }
    function cut(color,x,y,w,h,k,stroke=ink,weight=1.4) {
      shape(color,stroke,weight,[x+k,y,x+w-k,y,x+w,y+k,x+w,y+h-k,
        x+w-k,y+h,x+k,y+h,x,y+h-k,x,y+k]);
    }
    function gradient(field,colors) {
      colors.forEach((c,i)=>field.addColorStop(i/(colors.length-1),c));
      return field;
    }
    const v = (a,b,...colors) => gradient(g.createLinearGradient(0,a,0,b),colors);
    const hgrad = (a,b,...colors) => gradient(g.createLinearGradient(a,0,b,0),colors);
    function glow(color,x,y,r) {
      disk(gradient(g.createRadialGradient(x,y,0,x,y,r),[color,color+'99',color+'00']),x,y,r);
    }
    function pair(fn) {
      fn();
      g.save();
      g.scale(-1,1);
      fn();
      g.restore();
    }
    draw({g,p,edge,line,rect,disk,cut,v,h:hgrad,glow,pair});
    return c;
  }

  function blit(g,c,x=0,y=0) {
    g.drawImage(c,x-c.width/(2*scale),y-c.height/(2*scale),c.width/scale,c.height/scale);
  }

  function deck(half) {
    return bake(114,122,({g,p,edge,line,rect,cut,v,h,glow,pair}) => {
      const a = half;
      // Drop shadow, chamfered metal rim and a recessed loading deck.
      g.save();
      g.shadowColor = '#010618d4';
      g.shadowBlur = 7*scale;
      g.shadowOffsetY = 5*scale;
      cut('#060d1a',-48,-a+1,96,a*2-1,11);
      g.restore();
      cut(v(-a,a,'#b5d2e8','#263049','#889eb4','#122138'),-49,-a,98,2*a,11);
      cut(v(-a,a,'#3e4f68','#223149','#1a273c'),-45,-a+3,90,2*a-9,9);
      for(let i=-24;i<=24;i+=12) {
        line('#111a2c',1,-44,i,44,i);
        line('#52617a',.7,-44,i+1,44,i+1);
      }
      pair(() => {
        line('#657690',1.4,7,-a+4,7,a-8);
        line('#121c31',1,9,-a+4,9,a-8);
        cut('#151e32',40,-a+11,10,2*a-23,3);
        rect(h(40,49,'#506480','#b7c4d2',steel),42,-a+18,6,2*a-37);
        rect('#101929',42,-14,6,28);
        for(let i=-14;i<12;i+=8) p(gold,42,i,48,i+3,48,i+7,42,i+4);
        edge(h(18,35,'#142339','#91a9c5','#121c34'),17,-a+5,19,-a-2,33,-a-2,36,-a+5);
        line(fire,2.4,20,-a-1,32,-a-1);
        line('#fff9d7',1,21,-a-1,31,-a-1);
        line(ice,1.1,40,-a+7,21,-a+7);
        line(ice,1,46,a-14,39,a-7,26,a-7);
        line(red,3.2,43,a-9,37,a-3,30,a-3);
        line('#fff7df',1.1,43,a-9,37,a-3,30,a-3);
        glow(fire,38,a-6,6);
        rect('#ffb135',42,-a+14,5,3);
      });
      cut('#0b182b',-24,a-8,48,9,3);
      for(let i=-18;i<=15;i+=9) p(gold,i-3,a-1,i,a-6,i+5,a-6,i+2,a-1);
    });
  }

  function makeTank([light,top,side,bottom]) {
    const body = bake(90,94,({g,p,edge,line,rect,cut,v,h,pair})=>{
      g.shadowColor = '#020817ed';
      g.shadowBlur = 4*scale;
      g.shadowOffsetY = 3*scale;
      cut(ink,-37,-36,74,72,6);
      g.shadowBlur = g.shadowOffsetY = 0;
      cut(v(-36,34,top,side,bottom),-24,-36,48,71,5);
      pair(()=>{
        // Raised track guards leave the steel tread exposed.
        cut(v(-35,35,light,top,side,top,side),16,-35,10,68,3);
        line(light,1.8,23,-31,23,28);
        line(bottom,1.3,18,-19,26,-19,26,18,17,18);
        for(let i=0;i<3;i++) {
          rect('#192332',4+i*5,-33,3,10);
          rect('#82919f',4+i*5,-32,1,9);
        }
        edge(h(0,22,side,top,light),0,16,19,14,23,27,18,34,0,34);
        p(bottom,3,27,18,23,22,28,16,32,0,32);
        line(light,1.3,3,27,18,23);
        rect(red,15,28,6,3);
        rect(ice,16,28,4,1);
        line(ice,1.2,20,-32,20,-25);
      });
      cut('#29313e',-11,-34,22,9,1);
      for(let i=-8;i<=8;i+=4) rect('#bac4c6',i,-33,1.4,6);
    });
    const turret = bake(68,68,({g,p,edge,line,rect,disk,cut,v,h,glow,pair})=>{
      g.shadowColor = '#050912d4';
      g.shadowBlur = 3*scale;
      g.shadowOffsetY = 3*scale;
      disk(ink,0,0,24);
      g.shadowOffsetY = g.shadowBlur = 0;
      disk(v(-23,24,'#9fabb7','#1e2d3f','#bcc8d6'),0,0,23,ink,1.8);
      disk(bottom,0,0,20,ink);
      edge(v(-20,19,light,top,side,bottom),-11,-21,11,-21,19,-12,21,8,11,19,-11,19,-21,8,-19,-12);
      pair(()=>{
        p(bottom,10,-19,18,-11,20,7,13,14,13,2);
        p(top,12,-13,16,-9,18,5,13,9);
        line(light,1.4,1,-19,10,-19,16,-12);
        line('#121c2a',1.1,18,3,12,8,6,8);
        rect(ink,13,-5,2,7);
      });
      cut(v(-15,12,top,side),-13,-16,26,26,4,'#293023',1);
      disk(h(-11,4,light,side,bottom),-4,-7,7,ink,1.2);
      disk(top,-4,-7,5);
      line(light,1.3,-7,-9,-2,-9);
      line(bottom,1.3,-7,-5,-2,-5);
      cut('#142039',5,-13,6,13,1);
      rect(red,6,-11,4,7);
      glow(red,8,-7,5);
      rect('#ffeadc',7,-10,2,4);
      line(ink,5,-9,2,0,7,9,2);
      line('#ff3630',3,-9,2,0,7,9,2);
      cut(h(-9,9,bottom,light,top,side,bottom),-9,11,18,11,2);
      line(ice,1,-6,12,5,12);
    });
    return {body,turret};
  }

  function trooper(chief) {
    const trim = chief ? gold : red;
    return bake(44,52,({g,p,edge,line,rect,disk,cut,v,h,glow,pair})=>{
      g.shadowColor = '#00051be0';
      g.shadowBlur = 2*scale;
      g.shadowOffsetY = 2*scale;
      cut(ink,-12,-13,24,30,7);
      g.shadowOffsetY = g.shadowBlur = 0;
      cut(v(-10,15,'#9eb3c7','#29384e','#1e2439'),-11,-8,22,23,4);
      pair(()=>{
        edge(v(-5,14,ice,'#7589a4','#324059'),0,-4,10,-3,10,6,0,12);
        cut(v(-8,6,ice,'#b6cfdf','#495e80'),9,-7,9,14,3);
        p(trim,11,-4,17,-4,18,1,12,1);
        line(ice,1,11,-5,16,-5);
        line('#29314c',2,2,11,10,6);
      });
      cut('#121a2b',-10,10,20,6,1);
      rect('#92a8bc',-3,11,6,3);
      rect(trim,-2,11,4,2);
      // A wide split visor and raised ear cups stay legible at 17 px across.
      disk('#172239',0,-7,12.2,ink,1.6);
      disk(v(-20,-5,'#fff','#cbd7df','#60768d'),0,-10,11,ink,1.3);
      pair(()=>{
        cut(h(9,14,'#34465d','#b6ccda','#56667b'),9,-12,5,11,2);
        line(ice,1.2,3,-18,7,-16,9,-13);
        p(ice,4,-2,9,-4,8,0,4,3);
      });
      p(trim,-2,-20,2,-20,3,-11,0,-8,-3,-11);
      edge('#0c1324',-11,-10,0,-8,11,-10,10,-3,0,1,-10,-3);
      p(v(-9,-1,'#ff4e40','#ff0022','#960018'),-10,-9,0,-7,10,-9,9,-4,0,-1,-9,-4);
      line('#ffb277',1.2,-8,-8,0,-6,8,-8);
      glow('#ff061e',0,-5,7);
      line('#ffd0ad',1,-6,-6,0,-4,6,-6);
      cut('#202b3f',-4,0,8,5,1);
      line('#70859b',1.5,-2,2,2,2);
    });
  }

  function common() {
    const tread = bake(32,90,({rect,h})=>{
      for(let i=-45;i<45;i+=6) {
        rect(ink,-16,i,32,6);
        for(const x of [-15,1]) {
          rect(h(x,x+14,'#4a5768','#1c2536','#465565'),x,i+.6,14,4.5);
          rect('#95a5ac',x,i+.6,14,1);
          rect('#091322',x+3,i+1.8,8,2.3);
          rect('#747f85',x+1,i+2,2,2.5);
          rect('#687c8c',x+11,i+2,2,2.5);
        }
      }
    });
    const gun = bake(28,60,({g,rect,line,cut,h})=>{
      g.shadowColor = '#05091cdf';
      g.shadowBlur = 2*scale;
      g.shadowOffsetX = 2*scale;
      cut(ink,-5,-26,10,53,2);
      g.shadowOffsetX = g.shadowBlur = 0;
      cut(h(-5,5,steel,ice,'#65778a','#24314a'),-5,-26,10,50,1);
      cut(h(-7,7,'#3a4863','#b4cad6','#3b5066','#162336'),-7,-18,14,15,2);
      line('#121928',2,-6,-9,6,-9);
      line('#f89c1c',2,-6,-7,6,-7);
      line(ice,1,-2,0,-2,13);
      cut(h(-7,7,'#141f32','#aebdcb','#263246'),-7,12,14,14,2);
      rect(ink,-5,16,10,3);
      rect('#ff643b',-5,21,10,3);
      line('#ffe4a1',1,-4,23,4,23);
    });
    const boot = bake(16,22,({cut,line,v})=>{
      cut('#162135',-5,-10,10,19,3);
      cut(v(-10,2,'#5a718e',ice,'#677993'),-5,-10,10,12,3);
      line('#7f94aa',2,-3,6,3,6);
    });
    const glove = bake(16,23,({cut,v,line})=>{
      cut(v(-9,5,'#5a718b','#182539','#0c1221'),-4,-10,9,20,3);
      cut(v(-6,4,ice,'#71829c'),-5,-6,10,9,3);
      line('#485872',2,-3,7,3,7);
    });
    const rifle = bake(16,36,({cut,rect,h})=>{
      cut(h(-3,4,ice,'#405674','#162038'),-3,-14,6,30,1);
      cut('#303d58',-5,-11,10,15,1);
      rect(ice,-3,-9,2,10);
      rect(red,1,-9,2,5);
      rect(ink,-4,10,8,6);
      rect('#ff6d30',-3,13,6,2);
    });
    const jet = bake(42,42,({g,p,v,glow})=>{
      glow(fire,0,6,15);
      p(v(-21,9,'#ff250000','#ff582e','#ffe6ae'),-7,9,0,-21,7,9);
      p(v(-10,9,'#ffb72480','#ffffff'),-4,9,0,-10,4,9);
      g.scale(1,.45);
      glow('#ffcd75',0,18,20);
    });
    const spark = bake(36,36,({glow,disk,p})=>{
      glow('#ff3200',0,0,18);
      glow('#ffac26',0,0,9);
      disk('#fff8ce',0,0,3);
      p('#ffefa4',-16,0,0,-1.5,16,0,0,1.5);
    });
    return {tread,gun,boot,glove,rifle,jet,spark,
      deckTank:deck(45),deckSquad:deck(42),soldier:trooper(false),leader:trooper(true)};
  }

  function muzzle(g,x,y,charge,kick,size) {
    if (!charge && !kick) return;
    g.save();
    g.translate(x,y);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha *= Math.max(charge,kick);
    const s = size*(.7+.32*charge+kick*.9);
    g.scale(s,s);
    blit(g,shared.spark);
    g.restore();
  }

  function armor(g,t,angle,sector,charge,kick) {
    const model = tanks[sector] || (tanks[sector] = makeTank(enamel[sector]));
    blit(g,model.body);
    // Shift the sampled region by a single link per cycle.
    for (const side of [-1,1]) {
      g.drawImage(shared.tread,side<0?0:16*scale,((t*32+side*angle)%6+6)%6*scale,
        16*scale,70*scale,side*31-8,-35,16,70);
    }
    g.save();
    g.rotate(angle);
    const y=30-kick*6;
    blit(g,shared.gun,0,y);
    blit(g,model.turret);
    muzzle(g,0,y+26,charge,kick,1);
    g.restore();
  }

  function squad(g,t,angle,charge,kick) {
    for (let i=-1;i<=1;i++) {
      const leader = i===1;
      const step = t*11.5+i*2.1;
      const stride = Math.sin(step), lift = Math.abs(Math.cos(step));
      const side = leader ? 0 : i===0 ? 1 : -1;
      g.save();
      g.translate(side*25,leader ? 11 : -15);
      g.rotate(angle*.24);
      if (!leader) g.scale(.91,.91);
      // Alternate feet, counter-swing the free arm and bob the load-bearing torso.
      blit(g,shared.boot,-6,15+stride*4.5);
      blit(g,shared.boot,6,15-stride*4.5);
      g.translate(.7*stride,1.4*lift);
      blit(g,shared.glove,13,6+4*stride);
      blit(g,leader ? shared.leader : shared.soldier);
      g.translate(-11,10-stride*1.3-kick*2.5);
      g.rotate(angle*.47+side*.07);
      blit(g,shared.rifle);
      muzzle(g,0,16,charge,kick,.63);
      g.restore();
    }
  }

  // One reusable layer for damage flashes, independent of turret bearing and gait.
  let impact;
  function draw(ctx,e,time,player,level) {
    if(!shared) shared=common();
    const tank = e.kind==='armor';
    const s = e.w/100, t=time+(Number(e.id)||0)*.43;
    const angle=Math.atan2(e.x-player.x,player.y-e.y);
    const sector = Math.max(0,Math.min(2,Math.floor(((level||1)-1)/5)));
    const charge=e.fire>=0 && e.fire<.4 ? 1-e.fire/.4 : 0;
    let state=firing.get(e);
    if (!state) firing.set(e,state={fire:e.fire,shot:-1e4});
    if (state.fire<.22 && e.fire>state.fire+.22) state.shot=time;
    state.fire=e.fire;
    const kick=Math.max(0,1-Math.abs(time-state.shot)/.13);

    ctx.save();
    ctx.translate(e.x,e.y);
    ctx.scale(s,s);
    ctx.imageSmoothingQuality='medium';
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for (const side of [-1,1]) {
      ctx.save();
      ctx.translate(26*side,tank ? -46 : -43);
      ctx.scale(1,.79+.13*Math.sin(t*31+side)+.08*Math.sin(t*51));
      blit(ctx,shared.jet,0,-9);
      ctx.restore();
    }
    ctx.restore();
    blit(ctx,tank ? shared.deckTank : shared.deckSquad);
    let g=ctx;
    if (e.flash>0) {
      if(!impact) impact=bake(128,128,()=>{});
      g=impact.getContext('2d');
      g.clearRect(-64,-64,128,128);
    }
    if (tank) armor(g,t,angle,sector,charge,kick);
    else squad(g,t,Math.max(-1.12,Math.min(1.12,angle)),charge,kick);
    if (g!==ctx) {
      g.save();
      g.globalCompositeOperation='source-atop';
      g.fillStyle='#ffffff';
      g.globalAlpha=Math.min(1,e.flash);
      g.fillRect(-64,-64,128,128);
      g.restore();
      blit(ctx,impact);
    }
    ctx.restore();
  }
  window.Ground={draw};
})();
