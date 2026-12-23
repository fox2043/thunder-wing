// Stage scripts. Each letter schedules a formation with its own entrance and flight path.
(() => {
  "use strict";
  const sectors = ['碧海防线','星环轨道','暗红深渊'];
  // Alternate air patrols with scripted armoured convoys. G = combined
  // vanguard, I = rifle teams, A = escort, K = battery, M = fast flank.
  const convoys = [
    'GIVLAGRITLAV', 'GTLIGAXMRIALV', 'GIZAGMLITAIVZR',
    'GAKILMBGIATXVKZ', 'GIKAGMXBILATKXVG', 'GMWIKLAGTXIABMKVZ',
    'GWTIMAKXLZIGKWBAVM', 'GIXMWAKBTZILAWMGKXZ',
    'GAMKXIBTWGDLAMIKWRZV', 'GWKIAMXBTDRILKXAGMWZV',
    'GKMICAWXDBIMLRKAGXBTCV', 'GWMKCDIXAGBWTILKMRCAXVZ',
    'GAKCIMDLXWBGKRMATIXCDWZV', 'GMCIKAWXDBTGIMKZRAXWCBDLV',
    'GCKMWIDAXBGRKIMCTAWXDBKZVGL'
  ];
  function interleave(air, land) {
    let result='';
    for(let i=0;i<land.length;i++){
      result+=land[i]+air.slice(Math.floor(i*air.length/land.length),Math.floor((i+1)*air.length/land.length));
    }
    return result;
  }
  const stages = [
    ['晨光群岛','赤隼','以小幅移动避开扇形弹幕，拾取蓝色火力核心。','VLRVTLRVT','FAF'],
    ['逆风海峡','海鳐','两翼的突击机会斜向穿越航道。','LTRVXLRTVX','DAF'],
    ['蜂群来袭','蜂后','击破密集机群，留心首领的环形火力。','VZTRVZLTXZV','RADF'],
    ['离岸风暴','刃鲸','重甲机将悬停射击，集中火力逐个清除。','TBLXRBVXTBLZ','DFSA'],
    ['海天之门','海神','红色光带标记了即将扫过的危险区域。','XVBZTLBRXZTVB','FLDAR'],
    ['星轨哨站','守门人','拦截轨道哨兵，注意从侧翼接近的追踪弹。','VRWXLBTWRZVLXB','WARDF'],
    ['月背航道','暗星','趁螺旋弹幕展开时，沿着空隙移动。','ZWTXLBRWXTWVBRZ','SPWAF'],
    ['陨石回廊','裂甲','重甲机悬停时会连续开火，绕过正面弹幕。','BLXTRBWZBLTWRBXZ','DLPRF'],
    ['双子星桥','双锋','避开两翼同步发射的交叉火力。','XWRBTXLZDBWTXBRXL','DPWLR'],
    ['星环要塞','天穹要塞','小心双列光束，保留脉冲应对密集弹幕。','BRXTWDBLZXRBWTXDBZ','LSPWDR'],
    ['灰烬前哨','灰烬','母舰会释放护卫机，尽早将它击破。','CVRWXBLCDTXWBRZLDCX','HWSLP'],
    ['幽夜星云','夜枭','追踪弹只会短暂转向，先引开再折返。','WXCZDBWLTCRXDWBZXCWT','WPSHLR'],
    ['熔核裂谷','冥火','在高速突击队和光束封锁间来回穿行。','DLXCBWTDRXZCWBZTXDLBC','PLHSDW'],
    ['日蚀边界','蚀日','首领会交替封锁航道，及时穿过移动缺口。','ZCDWXRBCLDXTWDBZCXWLRD','GLPWHDS'],
    ['终焉奇点','终焉之核','穿越最终防线，在核心过载时释放脉冲。','VWXCDZBRDCTWXBLCDCWXDZC','HGLWSPDR']
  ].map(([name,boss,hint,waves,pattern],i)=>({
    n:i+1,name,boss,hint,waves:interleave(waves,convoys[i]),pattern,sector:Math.floor(i/5),
    interval:2.7-i*.055, hp:Math.round(1700+i*185+i*i*6),
    bossWidth:174+Math.floor(i/5)*20+(i%5)*9
  }));

  const types = { // width, base hull, points
    scout:[46,10,100], dart:[40,9,130], gunner:[60,25,200],
    tank:[76,55,320], wisp:[52,19,180], carrier:[88,84,480],
    armor:[80,89,450], infantry:[62,32,230]
  };
  const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
  const sq = x=>x*x, tau = Math.PI*2;
  class Run {
    constructor(n, emit=()=>{}) {
      this.stage=stages[n-1];
      this.n=n; this.emit=emit;
      this.t=0; this.mode='wave'; this.clock=0; this.wave=0; this.at=.65;
      this.score=0; this.kills=0; this.streak=0; this.combo=0; this.hits=0;
      this.groundKills={armor:0,infantry:0};
      this.escapes=0; this.boss=null; this.supply=0; this.supplyTime=4;
      this.p={x:260,y:710,bank:0,power:1,hp:5,bombs:2,inv:1.45,shield:0,rage:0,fire:0,volley:0,cool:0};
      this.shots=[]; this.foes=[]; this.drops=[]; this.bullets=[]; this.lasers=[];
    }
    switchTo(mode) {
      this.mode=mode; this.clock=0;
      this.emit('mode',mode);
    }
    get multiplier() {return 1+Math.min(4,Math.floor(this.streak/6))*.25}
    get progress() {return Math.min(1,this.t/(.65+this.stage.waves.length*this.stage.interval+2))}
    get stars() {return this.hits===0?3:this.p.hp>=3?2:1}
    spawn(kind,x,y,vx,vy,amp=0,freq=1,phase=0,hold=0) {
      const [w,hp,points]=types[kind];
      const max=Math.round(hp*(1+.052*(this.n-1)));
      const id=this.spawned=(this.spawned||0)+1;
      this.foes.push({kind,x,y,w,vx,vy,amp,freq,phase,hold,hp:max,max,points,id,
        base:x,t:0,fire:.82+(id%5)*.18,round:0,bank:0,flash:0});
    }
    formation(type) {
      const n=this.n, speed=110+n*4, f=(...v)=>this.spawn(...v);
      const d=this.wave%2===0?1:-1;
      const groundSpeed=109+2*n;
      switch(type){
        case 'G':
          f('armor',260+146*d,-46,0,groundSpeed,22,1.1,0,1.1);
          f('infantry',260-148*d,-40,0,groundSpeed+14,27,1.6,1,.55);
          for(let j=0;j<3;j++)f('scout',260,-38-j*67,0,speed*1.24,51,1.6,j);
          break;
        case 'I':
          for(let j=-1;j<=1;j++)f('infantry',260+j*147,-44-75*Math.abs(j),0,groundSpeed+16,46,1.15,j*d,.6);
          break;
        case 'A':
          f('armor',260,-46,0,groundSpeed,45,1.03,d,1.2);
          for(let s of [-1,1])f('infantry',260+s*156,-84,0,groundSpeed+24,36,1.44,s,0);
          break;
        case 'K':
          for(let s of [-1,1])f('armor',260+s*136,-45-(s===d?82:0),0,groundSpeed,38,1.15,s,1.05);
          f('gunner',260,-92,0,speed,37,1,d);
          break;
        case 'M':
          for(let j=0;j<2;j++)f('infantry',260-142*d,-45-j*93,36*d,groundSpeed+20,32,1.15,j);
          for(let j=0;j<4;j++)f('dart',260+145*d,-36-j*68,-24*d,speed*1.46,48,1.73,j);
          break;
        case 'V':
          for(let j=-2;j<=2;j++) f('scout',260+j*86,-26-Math.abs(j)*53,0,speed,30,1.65,d);
          break;
        case 'R': case 'L': {
          const dir=type==='L'?1:-1;
          for(let j=0;j<(n<4?4:5);j++) f('scout',260-185*dir,-30-j*62,dir*speed*.43,speed*1.13,26,2,j*.85);
          break;
        }
        case 'X':
          for(let j=0;j<(n>8?4:3);j++)for(let s of [-1,1])
            f('dart',260-212*s,-30-j*91,s*speed*.76,speed*1.54);
          break;
        case 'T':
          for(let s of [-1,1])f('gunner',260+s*136,-40,0,speed*.95,70,1.28,s*1.6);
          for(let j=0;j<3;j++)f('scout',260,-130-j*66,0,speed*1.2,66,1.75,j*.68);
          break;
        case 'Z':
          for(let j=0;j<7;j++)f('scout',260,-40-67*j,0,speed*1.25,186,1.55,d*.56*j);
          break;
        case 'B':
          f('tank',260-110*d,-42,0,142,58,1.15,0,2.7);
          for(let j=0;j<4;j++)f('dart',260+155*d,-50-98*j,0,speed*1.44,64,2.6,j*.75);
          break;
        case 'W':
          for(let s of [-1,1])f('wisp',260+140*s,-48,0,156,65,1.9,s,1);
          for(let j=0;j<4;j++)f('scout',260,-60-72*j,0,speed*1.1,135,2,j*2);
          break;
        case 'D':
          for(let s of [-1,1])f('tank',260+138*s,-46,0,151,44,1.6,s,.9);
          for(let j=-1;j<=1;j++)f('gunner',260+128*j,-233-45*Math.abs(j),0,speed,69,1.1,d);
          break;
        case 'C':
          f('carrier',260,-48,0,152,132,1.16,0,3.45);
          for(let s of [-1,1])for(let j=0;j<2;j++)f('wisp',260+s*179,-99-j*151,0,speed*1.22,47,2.33,j);
      }
    }
    shooting(dt) {
      const p=this.p;
      p.fire-=dt;
      if(p.fire>0)return;
      const hot=p.rage>0;
      p.fire+=hot?.075:.108;
      p.volley++;
      this.emit('shoot');
      const add=(x,dx,damage,kind=0,y=p.y-23)=>this.shots.push({x,y,vx:dx,vy:-840,damage,kind});
      for(let s of [-1,1]){
        add(p.x+s*8,0,hot?5:4,hot?2:0);
        if(p.power>=2)add(p.x+s*18,s*(hot?90:64),hot?3:2,hot?2:1,p.y-8);
        if(p.power>=3&&p.volley%2===0){
          const x=p.x+s*46; let aim=null,dist=Infinity;
          for(const e of this.foes){
            const diff=sq(e.x-x)+sq(e.y-p.y);
            if(e.y<p.y-30&&diff<dist&&e.hp>0){aim=e;dist=diff}
          }
          if(!aim&&this.boss)aim=this.boss;
          const dx=aim?clamp(840*(aim.x-x)/Math.max(1,p.y-aim.y),-520,520):0;
          add(x,dx,5,3,p.y);
        }
        if(p.power>=4)add(p.x+s*13,s*15,2,hot?2:0);
        if(hot)add(p.x+s*25,s*190,3,2,p.y);
      }
    }
    ball(x,y,angle,speed,type=0,turn=0) {
      this.bullets.push({x,y,vx:Math.sin(angle)*speed,vy:Math.cos(angle)*speed,
        r:type===1?7:5.6,type,turn,t:0});
    }
    aim(x,y) {return Math.atan2(this.p.x-x,this.p.y-y)}
    spread(x,y,count,gap,angle,speed,type=0,turn=0){
      for(let i=0;i<count;i++)this.ball(x,y,angle+(i-(count-1)/2)*gap,speed,type,turn);
    }
    enemyAttack(e){
      const n=this.n, v=138+n*7, x=e.x,y=e.y+e.w*.31,a=this.aim(x,y);
      e.round++;
      if(e.kind==='carrier'&&e.round<=3) {
        for(let s of [-1,1])this.spawn('dart',x+s*32,y,s*73,228,24,3.3);
      }
      if(y>this.p.y-72||y<32||x<5||x>515)return;
      switch(e.kind){
        case 'armor': {
          const dir=this.aim(x,e.y),muzzle=.56*e.w;
          this.spread(x+muzzle*Math.sin(dir),e.y+muzzle*Math.cos(dir),
            n<5?1:n<11?2:3,.24,dir,v*.83,1);
          break;
        }
        case 'infantry': {
          const count=n<6?1:n<12?2:3;
          for(let i=0;i<count;i++){
            const side=i-(count-1)/2;
            this.ball(x+side*16,y,a+side*.16,v*1.09,0);
          }
          break;
        }
        case 'scout':
          if(e.id % (n<=2?4:n<=6?3:2)===0 && e.round===1)this.ball(x,y,a,v);
          break;
        case 'dart':
          if(n>=7&&e.id%3===0&&e.round===1)this.ball(x,y,a*.55,v*1.2,2);
          break;
        case 'gunner':this.spread(x,y,n>6?3:2,.38,a,v);break;
        case 'tank':this.spread(x,y,n>9?5:3,.31,a,v*.88,1);break;
        case 'wisp':this.ball(x,y,a,v*.85,2,.74);break;
        case 'carrier':this.spread(x,y,5,.37,a,v*.83,1);break;
      }
    }
    enterBoss() {
      const s=this.stage;
      this.boss={x:260,y:-98,t:0,hp:s.hp,max:s.hp,w:s.bossWidth,flash:0,bank:0,
        enraged:false,boss:true,fire:1.9,step:0,cycle:0,kind:'boss'+this.n};
      this.switchTo('boss');
    }
    bossAttack(b) {
      const n=this.n, v=140+n*7+(b.enraged?17:0), scale=1.05-.018*n-(b.enraged?.11:0);
      const x=b.x,y=b.y+b.w*.25,a=this.aim(x,y), j=b.step, count=4+Math.floor(n/4);
      const type=this.stage.pattern[b.cycle%this.stage.pattern.length];
      const fan=(num,theta,gap=.27,spd=v,color=0)=>this.spread(x,y,num,gap,theta,spd,color);
      let rounds=1,delay=.38;
      switch(type){
        case 'F': rounds=2;fan(count+j,0,.32,v,1);delay=.65;break;
        case 'A': rounds=3;fan(n<4?1:3,a,.24,v*1.1);delay=.32;break;
        case 'D':
          rounds=2;
          for(let side of [-1,1])this.spread(x+side*b.w*.31,y-12,Math.ceil(count*.6),.31,-side*.22+j*.1,v,2);
          break;
        case 'R': {
          rounds=3; let k=12+Math.floor(n/2);
          fan(k,j*.23,tau/k,v*.83,j%2);
          break;
        }
        case 'S':
          rounds=7;delay=.145;fan(3,-.98+j*.32,.5,v*.88,2);break;
        case 'W':
          rounds=2;delay=.68;this.spread(x,y,3,.63,a,v*.76,2,.85);
          fan(4,0,.39,v,1);break;
        case 'P':
          rounds=7;delay=.155;fan(6,j*.2,tau/6,v*.77,j%2);break;
        case 'H':
          rounds=3;delay=.35;
          for(let side of [-1,1])this.spawn('dart',x+side*54,y,side*56,235,32,2,j);
          fan(3,a,.3,v);break;
        case 'L': {
          const cx=clamp(this.p.x,40,480);
          for(const xx of [cx,...(n>=10?[cx>260?cx-136:cx+136]:[])])
            this.lasers.push({x:xx,t:0,wait:1.23-.022*n,w:42+n});
          this.emit('laser');fan(count,0,.32,v*.81,2);break;
        }
        case 'G': {
          rounds=3;delay=.6;
          const safe=2+((b.cycle+j*2)%9);
          for(let i=0;i<13;i++)if(Math.abs(i-safe)>1)this.ball(20+i*40,34,0,v*.9,1);
          break;
        }
      }
      b.step++;
      if(b.step>=rounds){b.step=0;b.cycle++;b.fire=(type==='L'?1.88:1.33)*scale}
      else b.fire=delay*scale;
    }
    updateBoss(dt) {
      const b=this.boss;
      b.t+=dt;
      b.flash=Math.max(0,b.flash-dt*8);
      const t=Math.max(0,b.t-1.35), a=b.t/1.35, d=this.n%2?1:-1;
      const cycle=t*(.59+this.n*.032),amp=128-(b.w-174)*.32;
      const motion=Math.sin(cycle)*amp + Math.sin(cycle*2.5)*18;
      b.x=260+d*motion; b.bank=d*Math.cos(cycle)*.33;
      b.y=a<1?-98+246*(1-(1-a)**3):148+Math.sin(t*1.5)*(17+this.n*1.35);
      if(b.hp<b.max*.46&&!b.enraged){
        b.enraged=true;
        this.emit('phase',b);
        this.drop(b.x,b.y+34,this.p.hp<4?'repair':'power');
      }
      b.fire-=dt;if(b.fire<=0)this.bossAttack(b);
    }
    drop(x,y,kind){
      this.drops.push({x:clamp(x,36,484),y,kind,t:0});
    }
    take(item) {
      const p=this.p,k=item.kind;
      let text;
      if(k==='power'){
        if(p.power<4){p.power++;text=p.power===3?'僚机出击':'火力提升'}
        else {p.rage=6;text='火力暴走'}
      } else if(k==='shield'){p.shield=6;text='护盾开启'}
      else if(k==='bomb'){p.bombs=Math.min(4,p.bombs+1);text='脉冲补给'}
      else {p.hp=Math.min(5,p.hp+1);text='装甲修复'}
      this.score+=150;
      this.emit('take',{...item,text});
    }
    hit(){
      const p=this.p;
      if(p.inv>0||p.shield>0||this.mode==='outro')return;
      p.hp--; this.hits++;p.inv=1.75;p.rage=0;p.power=Math.max(1,p.power-1);
      this.streak=0; this.combo=0;
      this.bullets=this.bullets.filter(b=>sq(b.x-p.x)+sq(b.y-p.y)>135*135);
      this.emit('hit',p);
      if(p.hp<=0)this.switchTo('lost');
    }
    damage(e,dmg){
      if(e.hp<=0)return;
      e.hp-=dmg;
      e.flash=e.boss?.26:.54;
      if(e.hp>0)return;
      this.kills++;this.streak++;this.combo=3.1;
      if(e.kind in this.groundKills)this.groundKills[e.kind]++;
      this.score+=Math.round((e.boss?2500+this.n*250:e.points)*this.multiplier);
      this.emit('kill',e);
      if(e.boss){
        this.score+=this.p.hp*400+this.p.bombs*250;
        this.foes=[]; this.bullets=[];this.shots=[];this.lasers=[];this.drops=[];
        this.switchTo('outro');
      } else if(this.kills%9===0&&this.mode==='wave')this.drop(e.x,e.y,'power');
    }
    bomb(){
      const p=this.p;
      if(p.cool>0||!p.bombs||!['wave','boss'].includes(this.mode))return;
      p.bombs--;p.cool=1.15;p.inv=Math.max(p.inv,1.25);
      this.bullets=[];this.lasers=[];this.emit('bomb',p);
      for(const e of this.foes)if(e.y>-8)this.damage(e,155);
      if(this.boss&&this.boss.y>20)this.damage(this.boss,210);
    }
    tick(dt,input={}) {
      if(this.mode==='won'||this.mode==='lost')return;
      const p=this.p;
      this.t+=dt;this.clock+=dt;
      if(this.mode==='outro'){
        p.bank*=.9;
        if(this.clock>.62)p.y-=dt*(this.clock-.55)*1120;
        if(this.clock>2.08)this.switchTo('won');
        return;
      }
      let vx=input.x||0,vy=input.y||0;
      const speed=input.slow?174:392;
      const scale=speed/Math.max(1,Math.hypot(vx,vy));
      vx*=scale;vy*=scale;
      if(input.target) {
        const dx=input.target.x-p.x,dy=input.target.y-p.y;
        const k=Math.min(1/dt,900/Math.max(1,Math.hypot(dx,dy)));
        vx=dx*k;vy=dy*k;
      }
      p.x=clamp(p.x+vx*dt,25,495);p.y=clamp(p.y+vy*dt,100,784);
      p.bank+=(clamp(vx/400,-1,1)-p.bank)*dt*11;
      for(let name of ['rage','shield','inv','cool'])p[name]=Math.max(0,p[name]-dt);
      if((this.combo-=dt)<=0)this.streak=0;
      if(this.mode==='wave'&&this.t>=this.at){
        if(this.wave<this.stage.waves.length){
          this.formation(this.stage.waves[this.wave++]);this.at+=this.stage.interval;
          if(this.wave===Math.ceil(this.stage.waves.length/2)){
            this.drop(clamp(p.x,90,430),-16,p.hp<5?'repair':'shield');
            this.drop(clamp(p.x,90,430)+(p.x<260?72:-72),-88,'bomb');
          }
          if(this.wave===this.stage.waves.length)this.at+=2;
        } else {
          this.foes=[];this.bullets=[];this.switchTo('alert');
        }
      }
      if(this.mode==='alert'&&this.clock>=2.15)this.enterBoss();
      if(this.mode==='boss')this.updateBoss(dt);
      if(this.t>=this.supplyTime&&this.mode!=='alert'){
        const cycle=['power','power','shield','power','repair','power','bomb','shield'];
        let item=cycle[this.supply++%cycle.length];
        if(item==='repair'&&p.hp===5)item='power';
        this.drop(clamp(p.x+Math.sin(this.supply*3.8)*84,55,465),this.boss?this.boss.y+40:-18,item);
        this.supplyTime=this.t+(this.boss?8.75:5.6);
      }
      for(const e of this.foes){
        if(e.hp<=0)continue;
        e.t+=dt;e.flash=Math.max(0,e.flash-dt*8);
        const xx=e.base+e.vx*e.t+e.amp*Math.sin(e.t*e.freq+e.phase);
        e.bank=clamp((xx-e.x)/dt/320,-1,1);
        e.x=xx;
        if(e.y>=154&&e.hold>0)e.hold-=dt;
        else e.y+=e.vy*dt;
        if(e.y<0)continue;
        if((e.fire-=dt)<=0){
          this.enemyAttack(e);
          const interval=e.kind==='armor'?2.25:e.kind==='infantry'?1.95:1.89;
          e.fire=interval-this.n*.047;
        }
      }
      this.foes=this.foes.filter(e=>{
        if(e.hp<=0)return false;
        if(e.y>895||e.x<-51||e.x>571){this.escapes++;return false}
        return true;
      });
      if(this.mode!=='alert')this.shooting(dt);
      const targets=this.boss?[...this.foes,this.boss]:this.foes;
      for(let s of this.shots){
        s.y+=s.vy*dt;s.x+=s.vx*dt;
        for(let e of targets){
          if(e.hp<=0||e.y<1)continue;
          if(sq((s.x-e.x)/(e.w*.447+3))+sq((s.y-e.y)/(e.w*(e.boss?.26:.37)+10))<=1){
            this.emit('spark',s);s.dead=true;
            this.damage(e,s.damage);
            if(this.mode==='outro')return;
            break;
          }
        }
      }
      this.shots=this.shots.filter(s=>s.y>-28&&s.x>-14&&s.x<534&&!s.dead);
      for(let i of this.drops){
        i.t+=dt;
        const dx=p.x-i.x,dy=p.y-i.y,dist=Math.hypot(dx,dy);
        if(dist<88){i.x+=dx*dt*6;i.y+=dy*dt*6}
        else {i.x+=Math.sin(i.t*3)*dt*22;i.y+=dt*142}
        if(dist<37){this.take(i);i.dead=true}
      }
      this.drops=this.drops.filter(i=>!i.dead&&i.y<869);
      for(const b of this.bullets){
        b.t+=dt;
        if(b.t<b.turn){
          const v=Math.hypot(b.vx,b.vy),a=this.aim(b.x,b.y);
          b.vx+=(Math.sin(a)*v-b.vx)*dt*2.3;b.vy+=(Math.cos(a)*v-b.vy)*dt*2.3;
        }
        b.y+=b.vy*dt;b.x+=b.vx*dt;
        if(sq(b.x-p.x)+sq(b.y-p.y)<sq((p.shield?39:8)+b.r)){
          b.dead=true;this.hit();
        }
      }
      this.bullets=this.bullets.filter(b=>!b.dead&&b.x>-19&&b.x<539&&b.y<860&&b.y>-26&&b.t<10);
      for(let l of this.lasers){
        l.t+=dt;
        if(l.t>=l.wait&&Math.abs(p.x-l.x)<l.w*.5+5)this.hit();
      }
      this.lasers=this.lasers.filter(l=>l.t<l.wait+.46);
      for(const e of targets){
        if(e.hp<=0||this.mode==='lost')continue;
        if(sq((p.x-e.x)/(.37*e.w+10))+sq((p.y-e.y)/((e.boss?.25:.32)*e.w+9))<1){
          this.hit();
          if(!e.boss&&this.mode!=='lost')this.damage(e,999);
        }
      }
    }
  }
  globalThis.Campaign={Run,stages,sectors,clamp};
})();
