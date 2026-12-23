/* Moving scenery. Coordinates here are CSS pixels, independent of the combat simulation. */
(() => {
  'use strict';

  // Hue shift, shadow colour, high-altitude light, horizontal framing for portrait screens.
  const grades = [
    [  0, '#031735', '#bfeaff', .27], [-22, '#031e2f', '#84ffed', .77],
    [ 15, '#151d38', '#ffd396', .69], [  6, '#08122b', '#91c2ff', .21],
    [ 31, '#1f1232', '#ff9c83', .80],
    [  0, '#0b1031', '#c3baff', .22], [-32, '#041428', '#88caff', .88],
    [ 37, '#1f0d2d', '#ffa3dc', .73], [-64, '#031d30', '#6dfff0', .15],
    [ 72, '#200c23', '#ff896e', .79],
    [  0, '#190f24', '#ff8879', .17], [ 28, '#1a111d', '#ffbf69', .78],
    [-28, '#200b24', '#f989d9', .06], [-68, '#120b2f', '#b8a1ff', .71],
    [  8, '#130817', '#ff5932', .92]
  ];
  const tau = Math.PI * 2;
  const clamp = x => Math.min(1, Math.max(0, x));
  const mix = (a,b,t) => a + (b-a)*t;
  const ease = t => t*t*(3-2*t);
  function random(seed) {
    return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
  }
  function surface(w,h) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w);
    c.height = Math.ceil(h);
    return c;
  }

  // Small repeatable fields, sampled only while baking the foreground textures.
  const rng = random(1257);
  const field = Float32Array.from({length: 65536}, rng);
  function noise(x,y) {
    const i = Math.floor(x), j = Math.floor(y);
    const u = ease(x-i), v = ease(y-j);
    const a = (j&255)<<8, b = ((j+1)&255)<<8, c = i&255, d = (i+1)&255;
    return mix(mix(field[a+c],field[a+d],u), mix(field[b+c],field[b+d],u), v);
  }
  function elevation(x,y) {
    return .48*noise(x,y) + .25*noise(2.1*y,2.1*x) + .15*noise(4*x,4*y)
      + .08*noise(8*y,8*x) + .04*noise(16*x,16*y);
  }

  function tile(rock, index) {
    const w = rock ? 104 : 280, h = rock ? w : 172;
    const c = surface(w,h), g = c.getContext('2d'), img = g.createImageData(w,h);
    const heights = new Float32Array(w*h), seed = 15*index;
    for (let y=0,i=0; y<h; y++) {
      for (let x=0; x<w; x++,i++) {
        const u = 2*x/w-1, v = 2*y/h-1, r2 = u*u+v*v;
        const f = elevation(seed+u*(rock ? 2 : 3.5), seed+v*2);
        heights[i] = rock
          ? Math.sqrt(Math.max(0, .59-r2+(f-.5)*.82))
          : 1.8*f-.56-r2*.89;
      }
    }
    for(let i=w+1; i<w*(h-1)-1; i++) {
      const z = heights[i];
      if (z <= 0) continue;
      // Sun-facing edges and the blue scatter in the shade.
      const slope = heights[i-w+1]-heights[i+w-1];
      const l = rock ? clamp(.21+3.2*slope+.24*z) : clamp(.3+1.75*slope+.6*z);
      const p = img.data, j = 4*i;
      p[j]   = rock ? 12+121*l*l : 65+191*l;
      p[j+1] = rock ? 16+113*l*l : 99+157*l;
      p[j+2] = rock ? 34+118*l*l : 162+94*l;
      p[j+3] = 255*clamp(z*(rock ? 18 : 2.4));
    }
    g.putImageData(img,0,0);
    return c;
  }

  function wreck(index) {
    const c = surface(160,128), g = c.getContext('2d'), rand = random(index+83);
    g.translate(80,64);
    g.transform(1,-.19,.34,.75,0,0);
    const panels = index%2===0;
    const n = panels ? 4 : 2, m = panels ? 2 : 3;
    for(let row=0; row<m; row++) {
      for(let col=0; col<n; col++) {
        if (rand()<.24 && col!==1) continue;
        const x = (col-n/2)*30, y = (row-m/2)*30;
        g.fillStyle = '#07091a';
        g.fillRect(x,y,30,33);
        g.fillStyle = '#423349';
        g.fillRect(x,y,29,29);
        g.fillStyle = rand()>.6 ? '#12152a' : '#1a182a';
        g.fillRect(x+1,y+1,27,27);
        g.fillStyle = '#623444';
        g.fillRect(x,y,26,1.5);
        for(let i=0; i<5; i++) {
          g.fillStyle = panels ? '#29243c' : (rand()>.4 ? '#2a2639' : '#0e1122');
          g.fillRect(x+2,y+3+i*5,panels ? 25 : 7+rand()*17,panels ? 1 : 4);
        }
      }
    }
    g.fillStyle = '#0a0918';
    g.fillRect(-69,-3,129,8);
    g.fillStyle = '#92515a';
    g.fillRect(-69,-3,129,1);
    g.fillStyle = '#e26138';
    g.fillRect(-27,-1,7,1.4);
    g.fillRect(15,-1,13,1.4);
    return c;
  }

  const textures = [[],[],[]];
  function texture(sector,index) {
    const group = textures[sector];
    if (!group[index])
      group[index] = sector === 2 ? wreck(index) : tile(sector === 1,index);
    return group[index];
  }

  // Bake the colour grade once per stage. On the ocean, feather the ends into
  // each other to create a repeating strip without a visible jump at the seam.
  let backdrop;
  function prepare(image, level, sector) {
    const [hue,shadow,light] = grades[level-1];
    const w = Math.min(2160, image.naturalWidth);
    const h = Math.round(w*image.naturalHeight/image.naturalWidth);
    const edge = sector===0 ? Math.round(.18*h) : 0;
    const map = surface(w,h-edge), g = map.getContext('2d');
    g.save();
    if(hue) g.filter = 'hue-rotate('+hue+'deg)';
    g.drawImage(image,0,-edge,w,h);
    g.restore();
    if(edge) {
      const seam = surface(w,edge), s = seam.getContext('2d');
      if(hue) s.filter = 'hue-rotate('+hue+'deg)';
      s.drawImage(image,0,0,w,h);
      s.filter = 'none';
      s.globalCompositeOperation = 'destination-in';
      const fade = s.createLinearGradient(0,0,0,edge);
      fade.addColorStop(0,'transparent');
      fade.addColorStop(1,'#fff');
      s.fillStyle = fade;
      s.fillRect(0,0,w,edge);
      g.drawImage(seam,0,h-2*edge);
    }
    g.fillStyle = shadow;
    g.globalAlpha = sector===0 ? .35 : .28;
    g.fillRect(0,0,w,h);
    const rim = g.createLinearGradient(0,0,w,0);
    rim.addColorStop(0,light);
    rim.addColorStop(.28,'transparent');
    rim.addColorStop(.72,'transparent');
    rim.addColorStop(1,light);
    g.globalAlpha = level%5===0 ? .15 : .08;
    g.fillStyle = rim;
    g.fillRect(0,0,w,h);
    return {level,map,image};
  }

  const layers = Array.from({length:60}, () => ({
    x:rng(), y:rng(), rot:rng()*tau, speed:.6+rng()*.8, size:.55+rng()*.85
  }));
  const dust = Array.from({length:340}, () => ({
    x:rng(), y:rng(), speed:.68+rng()*.66, phase:rng()*tau
  }));
  function draw(ctx,w,h,t,level=1,xRatio=.5) {
    if(w<=0 || h<=0) return;
    const sector = Math.floor((level-1)/5), grade = grades[level-1];
    const image = document.getElementById('sky'+(sector+1));
    const u = Math.min(h,w*840/520);
    const pan = .5-clamp(xRatio), drift = t*(.94+.025*level);
    const span = w/u;
    ctx.save();
    if (image && image.complete && image.naturalWidth) {
      if (!backdrop || backdrop.level!==level || backdrop.image!==image)
        backdrop = prepare(image,level,sector);
      const {map} = backdrop;
      const scale = Math.max(w/map.width, h/map.height)*(sector===0 ? 1.045 : 1.15);
      const bw = map.width*scale, bh = map.height*scale;
      const framing = .5+(grade[3]-.5)*Math.min(1,(bw-w)/h);
      const offset = Math.min((bw-w)*.42,u*.05)*(.66*Math.sin(.075*t)+pan*.64);
      const bx = Math.max(w-bw,Math.min(0,(w-bw)*framing+offset));
      if (sector===0) {
        const by = ((drift*u*.028+level*.218*bh)%bh)-bh;
        ctx.drawImage(map,bx,by,bw,bh+1);
        if (by+bh<h) ctx.drawImage(map,bx,by+bh,bw,bh+1);
      } else {
        const by = (h-bh)*(.5+.47*Math.cos(.071*drift+level));
        ctx.drawImage(map,bx,by,bw,bh);
      }
    } else {
      ctx.fillStyle = grade[1];
      ctx.fillRect(0,0,w,h);
    }

    const sea = sector===0;
    const count = Math.min(layers.length, Math.ceil(span*(sea ? 10 : 19)));
    for (let i=0; i<count; i++) {
      const p = layers[i], z = (i%3+1)/3;
      const size = p.size*u*(sea ? .14+.22*z : .011+.063*z*z);
      const speed = (.026+.085*z*z)*p.speed;
      const y = ((p.y+drift*speed*u/(h+2*size))%1)*(h+2*size)-size;
      if(y < -size || y>h+size) continue;
      const x = ((p.x+level*.137)%1)*w + u*z*(.047*Math.sin(t*.16+p.rot)+pan*.062);
      const edge = clamp((Math.abs(x-w/2)/u-.12)*5);
      const layer = sector===2 && i%4===0 ? 1 : sector;
      const img = texture(layer,i%4);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(p.rot+(sea ? .008 : .11)*(i%2 ? 1 : -1)*t);
      ctx.globalAlpha = (sea ? .13 : .29)+edge*(sea ? .19 : .45);
      const oh = size*img.height/img.width;
      if(sea) {
        ctx.globalAlpha *= .4;
        ctx.drawImage(img,-size*.47,-oh*.42,size,oh);
        ctx.globalAlpha *= 2.5;
      }
      ctx.drawImage(img,-size*.5,-oh*.5,size,oh);
      ctx.restore();
    }

    // Small parallax streaks. Group by depth to limit path submissions.
    const n = Math.min(dust.length,Math.ceil(span*(sea ? 43 : 125)));
    ctx.lineWidth = Math.max(.7,u/980);
    ctx.lineCap = 'round';
    for (let j=0; j<3; j++) {
      const rate = [.046,.148,.445][j];
      ctx.strokeStyle = j===1 ? grade[2] : '#d9f3ff';
      ctx.globalAlpha = (sea ? .12 : .23) + .03*Math.cos(t+j);
      ctx.beginPath();
      for(let i=j; i<n; i+=3) {
        const d = dust[i];
        const x = w*d.x+u*rate*(pan*.1+.018*Math.cos(t*.4+d.phase));
        const y = (d.y*h+drift*rate*u*d.speed)%(h+.04*u)-.02*u;
        ctx.moveTo(x,y);
        ctx.lineTo(x,y+u*d.speed*(j===2 ? .013 : .0008+j*.0024));
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  window.Sky = { draw };
})();
