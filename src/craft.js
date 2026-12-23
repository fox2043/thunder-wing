// Original top-down sprites. Geometry is rasterized once per hull and scaled at draw time.
(() => {
  'use strict';
  const sprites = new Map(), jets = new Map();
  let activeBoss;
  const dark = '#090e20', steel = '#394969', ice = '#e6f9ff';
  const aqua = '#27d6ff', red = '#ff183c';
  const tau = Math.PI * 2;

  function surface(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // All hulls are constructed in local coordinates: 100 across, or 200 for flagships.
  function build(kind, phase) {
    const boss = kind.startsWith('boss') ? Number(kind.slice(4)) : 0;
    const unit = boss ? 200 : 100;
    const scale = boss ? 2.5 : kind === 'player' ? 3 : 2;
    const span = unit * 1.2, height = boss ? 180 : 132;
    const body = surface(span * scale, height * scale);
    const ctx = body.getContext('2d'), plumes = [];
    ctx.translate(body.width / 2, body.height / 2);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round';
    function pair(draw) {
      draw();
      ctx.save();
      ctx.scale(-1, 1);
      draw();
      ctx.restore();
    }
    function group(x, y, angle, size, draw) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(size, size);
      draw();
      ctx.restore();
    }
    function polygon(pts, fill, stroke, weight = 1) {
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i+1]);
      if (fill) {
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.lineWidth = weight;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    }
    const p = (color, ...pts) => polygon(pts, color);
    const edge = (color, ...pts) => polygon(pts, color, dark, 1.4);
    const line = (color, weight, ...pts) => polygon(pts, null, color, weight);
    function dot(x, y, r, color, stroke = '', weight = 1) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.fillStyle = color;
      ctx.fill();
      if (stroke) {
        ctx.lineWidth = weight;
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    }
    function fade(g, colors) {
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
      return g;
    }
    const v = (y1, y2, ...colors) => fade(ctx.createLinearGradient(0, y1, 0, y2), colors);
    const h = (x1, x2, ...colors) => fade(ctx.createLinearGradient(x1, 0, x2, 0), colors);
    const metal = (top, bottom) => v(top, bottom, '#c7e3fb', '#43516b', '#20283f', '#8ba8c6');
    const pipe = (left, right) => h(left, right, dark, '#90abc6', '#3b5678', '#11192d', '#6689a6');
    function light(x, y, r, color, core = 0.2) {
      dot(x, y, r, fade(ctx.createRadialGradient(x, y, 0, x, y, r), [color, color+'77', color+'00']));
      if (core) dot(x, y, r * core, '#fff');
    }
    function engine(x, y, w, len, color) {
      plumes.push({x,y,w,len,color});
      if (x) plumes.push({x:-x,y,w,len,color});
      const d = len > 0 ? 1 : -1;
      const nozzle = () => group(x, y, d > 0 ? 0 : Math.PI, w/12, () => {
        edge(pipe(-7,7), -7,-19,7,-19,7,-7,5,0,-5,0,-7,-7);
        for (const i of [-13,-10,-5]) {
          line(dark, 2, -6,i,6,i);
          line('#aecae9', 0.6, -6,i-1,4,i-1);
        }
        line(color, 2.6, -5,-0.6,5,-0.6);
        line(ice, 1.1, -4,0,4,0);
      });
      if (x) pair(nozzle);
      else nozzle();
    }

    function falcon() {
      const white = v(-10, 35, '#ffffff', '#f3faff', '#93afd4', '#e4f7ff');
      const crimson = v(0,35, '#ff493b', '#e70a27', '#a0193f');
      engine(14.5, 43, 12, 51, '#058cff');
      pair(() => {
        // Wing box, trailing flaps and red racing chevrons.
        edge(metal(-6,31), 7,-17,39,11,48,23,50,34,30,25,28,26,11,20);
        p(dark, 12,10,36,21,31,21,25,25,12,25);
        line(aqua, 1.3, 22,22,29,21);
        edge(white, 7,-18,17,-10,44,15,49,27,34,22,31,19,24,18,9,14);
        p('#ffffff', 9,-15,18,-8,43,15,47,23,42,16);
        p(crimson, 9,-10,21,-4,44,17,47,24,15,5);
        p('#fff', 14,-7,22,-2,43,17,43,18,21,-1);
        p(red, 43,15,48,20,50,34,46,29);
        line('#50698d', 0.7, 27,14,33,17,37,22);
        line('#fff', 0.8, 20,15,32,18);
        line('#1b344b', 1.3, 45,21,47,28);
        light(46,24,4,aqua,0.23);
        // Twin tail fins and raised turbine housings.
        edge(white, 15,12,29,31,33,47,15,31);
        p(crimson,19,19,28,31,33,47,25,36);
        p('#fff', 20,24,24,32,31,43,25,37);
        edge(pipe(6,22), 9,-7,17,-2,22,11,22,25,19,31,9,31,6,23);
        line(ice, 1, 18,2,21,10,21,21);
        for(let i=0;i<5;i++) line('#2be6ff',.9,16,7+i*2,20,10+i*2);
        edge(h(9,19,'#6784ad','#ffffff','#abc9ed'), 9,-10,15,-5,18,6,15,17,12,30,8,24,5,3);
        p(dark, 8,4,15,10,12,24,8,20);
        for (let i=0;i<4;i++) line('#6f94ae',0.8,9,8+i*2.5,14,11+i*2.5);
        edge(white, 9,18,19,25,25,42,13,32,8,32);
        p(red, 12,21,18,25,25,42,17,30);
        line('#fff',1,11,18,20,32);
      });
      // Fuselage and bubble canopy.
      edge(h(-10,10,'#617495','#f6fbff','#ffffff','#afbfd7','#547394'),
        0,-55,5,-36,7,-18,12,-4,8,14,5,26,0,37,-5,26,-8,14,-12,-4,-7,-18,-5,-36);
      pair(() => {
        p('#ffffff', 0,-54,5,-30,9,-10,6,-6,2,-30);
        p('#ca1936', 1,-54,3,-44,2,-39,0,-45);
        p('#556384', 6,-4,10,-5,6,16,0,27);
        p('#e0eeff', 8,-2,6,12,1,23,2,8);
        line('#fff',.8,5,-28,9,-9);
      });
      edge('#142d48', 0,-37,5,-31,6,-20,7,-10,4,0,0,4,-4,0,-7,-10,-6,-20,-5,-31);
      p(v(-35,1,'#efffff',aqua,'#0669bd','#032551','#24aeff'), 0,-35,4,-29,5,-19,6,-10,3,-3,0,0,-3,-3,-6,-10,-5,-19,-4,-29);
      p('#afffff', -1,-33,-3,-22,-4,-10,-5,-17,-3,-29);
      line('#04224e',1.6,-5,-17,0,-20,5,-17);
      line(aqua,1,-4,-18,0,-21,4,-18);
      light(0,-24,11,aqua,.13);
      p('#fff', 0,3,4,6,0,23,-4,6);
      p('#9fc5e2', 0,5,3,7,0,20);
      p(dark,0,25,5,21,4,32,0,39,-4,32,-5,21);
      line(aqua,1.4,-3,26,0,33,3,26);
    }

    function wingman() {
      engine(0, 37, 27, 61, '#079aff');
      pair(() => {
        edge(metal(-18,30), 7,-18,39,3,50,38,8,25);
        p(ice,10,-16,36,5,46,29,12,15);
        p(red,16,-4,39,11,50,38,33,16);
      });
      edge(h(-15,15,'#75a9d9','#fff','#729fd0'), 0,-50,17,-14,24,18,13,29,-13,29,-24,18,-17,-14);
      edge('#004490',0,-33,11,-1,0,17,-11,-1);
      light(0,-3,18,aqua,.4);
    }

    // Recessed glowing eye with interrupted rings, shared across the antagonist fleet.
    function eye(x, y, radius, color, teeth = 6) {
      group(x,y,0,radius/16,() => {
        dot(0,0,16,metal(-15,16),dark,2);
        dot(0,0,13,dark,'#15203b',1);
        for (let i=0;i<teeth;i++) {
          group(0,0,i*tau/teeth,1,() => {
            p(i%2 ? '#7195b7' : ice, -1,-12,1,-12,2,-15,-2,-15);
            line(color,1.2,-2,-10.5,2,-10.5);
          });
        }
        dot(0,0,8,color);
        light(0,0,15,color,.29);
        dot(0,0,3,ice);
      });
    }
    function scout() {
      const enamel = v(-30,26,'#ffb77d','#ff4435','#ac0735','#ff5f3e');
      engine(12,-29,12,-27,'#ff431e');
      pair(() => {
        edge(metal(-26,19), 8,-22,22,-12,46,-26,50,-13,37,10,12,22,5,5);
        edge(enamel,9,-12,29,-16,48,-34,42,-9,25,8,8,13);
        p('#ffdaaa',14,8,29,1,42,-10,25,9,12,14);
        p('#6a1235', 18,-4,42,-23,39,-15,32,-6);
        line('#ffd89c',1.5,20,-4,38,-16);
        p('#e33936', 17,6,37,-1,30,19,16,25);
        line('#ffe6d0',1.5,24,14,32,8);
      });
      edge(metal(-19,36),-18,-13,0,-22,18,-13,16,10,0,39,-16,10);
      p(enamel,0,-25,11,-13,15,10,0,34,-15,10,-11,-13);
      p('#491337', 0,-15,10,-5,0,24,-10,-5);
      p('#ff9c23', 0,-10,7,-4,0,16,-7,-4);
      light(0,1,13,'#ffae23',.31);
    }
    function dart() {
      const brass = v(-44,45,'#ffedbb','#ffa632','#ef5027','#ffd869');
      engine(20,-43,17,-48,'#ff7923');
      pair(() => {
        edge(metal(-32,31),0,-32,24,-35,50,-21,40,1,24,-7,11,33);
        edge(brass,14,-24,31,-53,43,-15,24,16,13,42);
        p('#ffe598',30,-49,30,-13,17,25,21,-16);
        p('#8a1e2c',31,-44,40,-15,27,6,33,-14);
        line('#fff4d5',2.5,16,-7,26,-23);
      });
      edge(pipe(-16,16),0,-37,16,-17,11,19,0,53,-11,19,-16,-17);
      p(brass,0,-11,9,9,0,53,-9,9);
      p('#fff5a8',0,-9,5,10,0,37);
      edge('#b31544',0,-29,11,-14,0,15,-11,-14);
      light(0,-10,15,'#ff2244',.33);
    }
    function gunner() {
      engine(13,-40,17,-28,'#ff6812');
      const copper = v(-34,28,'#704035','#ffb822','#ff7a00','#b32225');
      pair(() => {
        edge(metal(-30,27),0,-20,36,-33,50,-17,44,12,11,29);
        edge(pipe(21,39),21,-8,39,-8,39,34,35,40,25,40,21,34);
        line('#ff6420',5,25,36,35,36);
        line('#ffed8f',2.2,25,36,35,36);
        edge(copper,15,-19,29,-34,46,-25,50,-15,41,13,22,19,16,12);
        p('#fff6bf',21,-13,30,-31,42,-25,28,-23);
        p('#823223',41,-24,46,-16,38,7,25,12,37,-6);
        for(let i=0;i<3;i++) line('#492028',2.6,25,-14+i*6,37,-18+i*6);
      });
      edge(metal(-31,32),-18,-22,-8,-32,8,-32,18,-22,23,4,9,32,-9,32,-23,4);
      p(copper,-15,-21,0,-30,15,-21,13,20,0,30,-13,20);
      eye(0,-1,18,'#ff3711');
    }
    function tank() {
      const cobalt = v(-37,32,'#bcc8ff','#735be2','#33287c','#7568d2');
      engine(28,-31,19,-28,'#ef2865');
      pair(() => {
        edge(metal(-31,29),8,-39,28,-30,47,-17,49,20,37,34,14,28);
        edge(pipe(22,38),20,12,41,12,37,40,23,40);
        light(30,37,8,'#fa2c64',.32);
        edge(cobalt,23,-37,43,-25,50,2,41,27,16,21,11,-4);
        p('#c8ddff',16,-8,24,-34,43,-23,30,-25,19,7);
        p('#292046',26,12,36,-13,45,-6,40,15);
        for(let i=0;i<3;i++) line('#ee5dae',2.4,33-i*1.2,-7+i*6,42-i*1.2,-4+i*6);
        line('#aca8ff',2,24,16,39,21);
      });
      edge(metal(-36,39),-22,-29,0,-44,22,-29,20,24,9,43,-9,43,-20,24);
      p(cobalt,0,-42,18,-27,17,22,0,40,-17,22,-18,-27);
      eye(0,1,19,'#ff3165',8);
      line('#ffe6fc',2,-9,22,0,29,9,22);
    }
    function wisp() {
      const gem = h(7,43,'#742580','#ff3cb8','#ffcafa','#ad188f');
      engine(0,-24,17,-40,'#fd3da8');
      pair(() => {
        edge(metal(-29,28),0,-15,15,-28,38,-22,50,2,33,24,15,26,0,13);
        edge(gem,6,-7,32,-46,32,-22,45,-2,33,23,23,30,14,9);
        p('#78187e',17,-6,32,-28,29,-14,39,-2,24,16,13,7);
        p('#ffe6f8',22,-15,29,-25,20,6,24,15,17,6);
        line('#ff85ee',2,28,-12,34,-1,24,11);
      });
      edge(v(-29,42,'#fec2ee','#ff4fd3','#940896'),0,-33,22,0,0,46,-22,0);
      p('#fff3ff',-19,0,0,-27,-13,1,0,37);
      p('#490962',0,-19,15,0,0,29,-15,0);
      light(0,1,20,'#ff55c0',.33);
    }
    function carrier() {
      engine(32,-29,23,-32,'#ff3013');
      const rust = v(-32,33,'#efca95','#fa5126','#7f0e23','#fd7631');
      pair(() => {
        edge(metal(-33,32),10,-29,41,-21,50,-6,48,18,34,29,0,12);
        edge(rust,17,-19,26,-30,41,-23,48,-12,42,20,14,27);
        p('#ffe5b1',19,-13,27,-26,40,-20,30,-19);
        p('#321c2d',24,-10,42,-13,39,13,22,18);
        for(let i=0;i<3;i++) line('#ffa435',2,25,-5+i*8,40,-8+i*8);
        eye(31,22,12,'#ff811e');
      });
      edge(metal(-33,30),0,-39,22,-29,24,19,11,38,-11,38,-24,19,-22,-29);
      p(rust,0,-36,18,-28,16,25,0,35,-16,25,-18,-28);
      eye(0,-7,19,'#ffb323',8);
      for(let i=0;i<3;i++) line('#ffbe71',2,-9,12+i*5,0,16+i*5,9,12+i*5);
    }

    let core;
    function flagship() {
      // Heraldry: edge highlight, enamel, occluded facets, reactor glow.
      const colors = [
        ['#ffb58e','#ed2335','#660b2a','#ff8f18'],
        ['#bcf9ff','#2298be','#163275','#ff5675'],
        ['#fff9bd','#ffb121','#963c0f','#ff4b12'],
        ['#edfaff','#93add3','#2e4388','#ff3258'],
        ['#8afff2','#0aaba5','#04406d','#ffc42b'],
        ['#ffd0a2','#ff5823','#7a1d22','#ffc91b'],
        ['#e3cbff','#9b55f5','#3c155b','#ff32ca'],
        ['#d3f1d7','#68a697','#143858','#ff5b16'],
        ['#fffaf1','#eb2457','#721441','#ff7424'],
        ['#ebf7ff','#5c8ed4','#173168','#ffb625'],
        ['#ffd794','#da561a','#621b22','#ffaa16'],
        ['#c1d2ff','#7051aa','#241645','#ff368c'],
        ['#acffe5','#15cd8a','#16425b','#92ff23'],
        ['#fff3b1','#e69431','#502347','#ffc434'],
        ['#ffffff','#c5daff','#303761','#ff1b49']
      ][boss-1];
      const [hi,base,shade] = colors;
      const plasma = phase ? '#ff2243' : colors[3];
      const armor = v(-56,51,hi,base,shade,base,shade);
      const edgeGold = v(-50,60,'#ffe5a4','#ffb432','#995128','#ffe8a5','#e08227');
      const plate = v(-53,50,'#54688a','#172138','#0b1222','#36486a','#121b2c');
      const bright = v(-45,40,hi,'#fff',hi,'#4c659a');
      const hot = phase ? '#ffab5b' : hi;
      const strips = (x,y,a,n,size=1) => group(x,y,a,size,() => {
        for(let i=0;i<n;i++) {
          const b=i*4;
          line(dark,3,0,b,11,b);
          line(i%2 ? hot : plasma,1.5,1,b-.4,9,b-.4);
        }
      });
      // Raised, bevelled triangular panels.
      function facet(x1,y1,x2,y2,x3,y3,c=armor,ridge=base) {
        const x=(x1+x2+x3)/3, y=(y1+y2+y3)/3;
        edge(c,x1,y1,x2,y2,x3,y3);
        p(ridge,x1,y1,x,y,x3,y3);
        p('#ffffff45',x1,y1,x2,y2,x,y);
        p('#0004213f',x,y,x2,y2,x3,y3);
        line('#ffffffc0',.8,x1,y1,x2,y2);
      }
      function pod(x,y,size=1) {
        group(x,y,0,size,() => {
          edge(pipe(-11,11),-11,-25,11,-25,10,0,6,5,-6,5,-10,0);
          for(const i of [-8,-4,0]) line(dark,1.8,-10,i,10,i);
          line(plasma,3,-6,3,6,3);
          line('#fff',1,-4,3,4,3);
          light(0,3,10,plasma,.17);
        });
      }
      function beak(tip=62, width=31,c=armor) {
        const w=width;
        edge(metal(-38,tip),0,-49,w,-25,w+5,10,w*.57,38,0,tip,-w*.57,38,-w-5,10,-w,-25);
        pair(() => {
          facet(0,tip,0,-35,w,8,c,shade);
          p(c,3,tip-10,10,-18,w,-22,w-3,13);
          line(hot,1,0,tip-1,w*.54,30,w-1,7);
          line(plasma,1.8,6,tip-19,w*.43,25);
          facet(7,-14,w+4,-37,w-6,5);
        });
        p(c,0,-50,15,-28,0,-17,-15,-28);
        p(hot,0,-45,3,-34,0,-28,-3,-34);
      }
      function reactor(r=23,y=0) {
        core = {r,y,color:plasma};
        eye(0,y,r,plasma,10);
        if (phase) {
          light(0,y,r*1.7,plasma,0);
          light(0,y,r*.76,'#ffac4f',.48);
        }
      }
      function feathers(n,angle=0) {
        for(let i=n-1;i>=0;i--) group(0,i*13,angle+.088*i,1-i*.06,() => {
          facet(16,-17,99,-55,60,3);
          p(shade,29,-18,83,-43,57,-14);
          line(i%2 ? hot : plasma,1.5,36,-13,65,-27);
          line(hi,1.2,34,-3,58,1,91,-45);
        });
      }
      function shell() {
        edge(plate,20,-39,57,-46,93,-24,100,7,79,41,17,37);
        edge(armor,30,-27,59,-51,88,-34,98,-9,81,22,44,28,34,16);
        p('#ffffff77',39,-23,60,-46,86,-32,59,-35);
        p(shade,68,-32,89,-23,92,-8,80,17,59,20);
        facet(36,-14,63,-39,52,25);
        strips(72,-21,.25,6,1.2);
        line(hi,1.5,59,23,80,19,93,-3);
        line(plasma,2.2,84,22,97,1);
      }
      switch (boss) {
        case 1: // 赤隼
          engine(23,-50,17,-45,plasma);
          pair(() => {
            edge(plate,10,-28,64,-29,76,-9,61,26,26,42);
            feathers(3);
            pod(50,37,.8);
            facet(21,23,46,-18,31,55,bright,base);
            line('#fff2d5',1.5,38,17,30,46);
            strips(41,11,-.5,4);
          });
          beak(66,29);
          reactor(21,-2);
          break;
        case 2: // 海鳐
          engine(26,-44,23,-47,plasma);
          facet(-11,-21,0,-71,11,-21);
          pair(() => {
            edge(metal(-29,40),15,-38,62,-27,99,4,82,26,32,38,15,33);
            edge(armor,5,-26,53,-45,83,-35,99,-13,96,15,79,33,28,43,14,13);
            p(hi,24,-24,53,-43,81,-34,54,-38);
            facet(20,-9,91,-24,96,15);
            facet(18,11,95,9,41,37,plate,steel);
            for(let i=0;i<4;i++) line(hot,2,61+i*7,8,42+i*7,23-i*1.5);
            facet(16,10,51,22,36,63,bright,base);
            light(69,-12,7,plasma);
          });
          beak(45,25);
          reactor(25,-3);
          break;
        case 3: // 蜂后
          engine(18,-54,16,-40,plasma);
          pair(() => {
            edge(plate,13,-31,66,-28,74,2,55,29,16,21);
            for(let i=0;i<2;i++) group(18,0,i*.86,1-i*.18,() => {
              edge(armor,5,-20,49,-56,80,-48,71,-13,48,-2,7,6);
              p('#fde486',16,-15,48,-48,72,-42,62,-21);
              for(let j=0;j<4;j++) {
                const k=30+j*10;
                line('#a54f11',1.2,k,-22-j*6,k+5,-14-j*3);
              }
              line(hot,2,28,-8,63,-17,77,-43);
            });
            eye(55,-5,15,plasma);
            facet(12,-9,38,22,31,58);
          });
          beak(71,23,edgeGold);
          for(let i=0;i<3;i++) {
            const a=16-i*4,b=21+i*9;
            line(dark,5,-a,b,0,b+9,a,b);
            line('#ffe195',1,-a,b+3,0,b+12,a,b+3);
          }
          reactor(21,-5);
          break;
        case 4: // 刃鲸
          engine(31,-53,22,-40,plasma);
          pair(() => {
            edge(plate,0,-21,61,-35,93,-29,87,18,29,41,0,27);
            pod(54,30,.83);
            facet(39,-14,77,-61,88,14);
            facet(23,16,93,-41,99,36,bright,hi);
            facet(29,13,82,-2,65,25,plate,steel);
            strips(50,7,-.35,3);
            facet(21,-24,68,-43,37,31);
            line(hot,1.5,63,-9,84,-24,90,11);
            light(80,-14,10,plasma,.17);
          });
          beak(59,41);
          pair(() => {
            facet(5,37,40,14,26,51,plate,steel);
            for(let j=0;j<4;j++) {
              const x=10+6*j;
              p(ice,x,36-j*4,x+5,33-j*4,x+2,43-j*4);
            }
          });
          reactor(23);
          break;
        case 5: // 海神
          engine(36,-58,22,-39,plasma);
          pair(() => {
            edge(plate,5,-31,57,-42,95,-24,81,17,30,29);
            facet(17,-23,82,-56,73,11,edgeGold,'#e58d0c');
            facet(27,-12,100,-31,74,27);
            facet(48,3,80,-22,68,63,edgeGold,'#dda131');
            p('#8f4512',59,4,75,-12,68,46);
            line(hi,2,67,33,70,-3);
            facet(14,-25,51,-47,42,39);
            eye(47,0,13,plasma);
            line('#ffcd56',1.4,29,16,40,32,42,20);
            facet(0,-20,36,-57,24,-7,edgeGold,'#c17b0c');
          });
          beak(72,28,edgeGold);
          p(edgeGold,0,-69,13,-25,0,-8,-13,-25);
          line(hi,2.2,0,-62,0,-24);
          reactor(23);
          break;
        case 6: // 守门人
          engine(58,-52,29,-48,plasma);
          engine(21,-46,16,-32,plasma);
          pair(() => {
            pod(59,56,1.25);
            pod(82,42,.9);
            shell();
            edge(plate,19,-31,39,-48,53,-29,49,37,34,54,23,34);
            facet(25,7,45,-33,32,50);
            strips(33,-23,.15,4);
            eye(63,28,15,plasma);
            line(hi,1.2,76,33,84,23,93,9);
          });
          edge(armor,0,-64,24,-40,30,-15,24,37,0,59,-24,37,-30,-15,-24,-40);
          for(let i=0;i<3;i++) {
            let y=-53+i*7;
            line(plate,5,-16,y+12,0,y,16,y+12);
            line(hot,.8,-16,y+9,0,y-3,16,y+9);
            line(plate,4,-16,-y-16,0,-y-5,16,-y-16);
          }
          reactor(27);
          break;
        case 7: // 暗星
          engine(21,-47,18,-42,plasma);
          dot(0,0,58,metal(-45,45),dark,2);
          dot(0,0,54,plate,plasma,1.5);
          for(let i=0;i<8;i++) group(0,0,i*tau/8,1,() => {
            facet(-20,-20,0,i%2 ? -88 : -71,17,-33);
            facet(-8,-28,0,-63,12,-33,plate,shade);
            line(hot,1.5,2,-45,7,-33);
          });
          pair(() => {
            facet(39,-26,100,0,30,29);
            facet(25,-7,92,0,28,10,bright,base);
            light(61,0,15,plasma,.18);
          });
          dot(0,0,40,plate,dark,1.5);
          for(let i=0;i<12;i++) group(0,0,i*tau/12,1,() => {
            facet(-8,-23,-4,-41,10,-30);
          });
          reactor(31);
          break;
        case 8: // 裂甲
          engine(23,-62,22,-41,plasma);
          engine(77,-34,18,-30,plasma);
          pair(() => {
            pod(73,37,1.24);
            shell();
            p(shade,31,-24,54,-33,43,-12,50,2,39,15);
            line(dark,5,65,-46,53,-29,61,-18,46,-2,56,8,45,26);
            line(plasma,2,65,-46,53,-29,61,-18,46,-2,56,8,45,26);
            line(plasma,1.3,57,8,68,11,83,0);
            light(50,-4,12,plasma);
            facet(16,-8,46,-43,42,48);
            facet(29,8,55,19,33,60,bright,base);
            line(shade,1.3,35,22,36,44);
          });
          edge(plate,0,-53,32,-42,28,23,0,63,-28,23,-32,-42);
          pair(() => {
            facet(0,-48,29,-41,4,-16);
            facet(4,25,24,15,0,61);
            line(plasma,1,0,48,12,22);
          });
          reactor(24,-2);
          break;
        case 9: // 双锋
          engine(55,-59,22,-52,plasma);
          pair(() => {
            edge(plate,14,-34,60,-38,86,-18,68,10,26,33,8,24);
            facet(41,-52,61,-17,38,8);
            facet(58,-6,100,-47,93,23,bright,hi);
            facet(10,7,51,-53,60,31);
            strips(24,3,-.53,5);
            facet(45,-32,84,-14,54,68,bright,base);
            facet(49,-24,65,-38,54,64);
            p('#fff',54,54,71,-19,60,28);
            line(hot,1.4,77,-13,58,44);
            eye(59,-15,15,plasma);
          });
          beak(40,20);
          reactor(19);
          break;
        case 10: // 天穹要塞
          engine(70,-49,32,-43,plasma);
          engine(30,-56,26,-46,plasma);
          pair(() => {
            pod(57,56,1.45);
            pod(86,35,.9);
            edge(metal(-41,36),10,-41,88,-38,98,-27,100,16,89,25,47,29,32,40,11,26);
            edge(plate,39,-37,84,-38,96,-23,94,11,70,27,47,18);
            edge(armor,42,-41,81,-38,91,-24,82,-13,44,-7,33,-23);
            p('#e6f7ff',47,-37,81,-36,85,-29,54,-32);
            for(let i=0;i<5;i++) {
              const x=49+i*7;
              line('#121d33',3,x,-28,x+3,-19);
            }
            for(let i=0;i<3;i++) for(let j=0;j<2;j++){
              let x=67+i*11, y=-6+j*12-i*1.5;
              dot(x,y,5,dark,'#8da2bd');
              dot(x,y,2,plasma);
            }
            edge(armor,13,-34,30,-50,47,-37,56,14,39,46,27,46,18,10);
            facet(23,-18,34,-40,43,34,bright,base);
            line(hi,1.5,25,15,38,38,48,13);
            strips(35,-20,-.19,6);
            eye(57,16,18,plasma);
            line(hi,1.5,80,19,91,12);
          });
          edge(plate,-23,-41,0,-65,23,-41,27,39,0,67,-27,39);
          for(let i=0;i<3;i++) {
            let y=-56+i*8;
            line(armor,5,-18,y+17,0,y,18,y+17);
            line(hot,1.3,-17,y+14,0,y-3,17,y+14);
            line(bright,5,-18,-y-15,0,-y,18,-y-15);
          }
          reactor(27);
          break;
        case 11: // 灰烬
          engine(36,-51,24,-51,plasma);
          pair(() => {
            edge(plate,12,-36,67,-19,89,-36,70,21,40,44,10,25);
            for(let i=2;i>=0;i--) group(25,-12+i*21,.06*i,1-i*.14,() => {
              facet(0,-14,75,-50,48,12);
              p(plate,16,-11,68,-43,45,3,43,-7,34,-2,29,-7,21,1);
              line(plasma,1.5,16,-11,27,-10,46,-26,48,-23,69,-43);
              light(41,-12,10,plasma);
            });
            eye(54,14,15,plasma);
            facet(22,-22,44,-34,36,54,plate,shade);
            line(plasma,2,36,-14,32,1,38,0,35,41);
          });
          beak(68,25);
          pair(() => facet(0,-25,17,-51,14,12,edgeGold,base));
          reactor(24,3);
          break;
        case 12: // 夜枭
          engine(24,-46,21,-41,plasma);
          pair(() => {
            edge(plate,9,-11,54,-29,88,-32,72,11,53,43,16,38);
            feathers(4,-.04);
            facet(19,14,65,23,32,56,bright,steel);
            strips(33,26,.31,3);
          });
          beak(64,36,edgeGold);
          pair(() => {
            edge(plate,3,-37,39,-51,67,-26,60,6,26,25,4,8);
            eye(36,-8,22,plasma);
            facet(2,-6,68,-56,54,-25,bright,base);
            line(hot,1.5,51,-15,36,2,27,0);
          });
          reactor(14,21);
          break;
        case 13: // 冥火
          engine(48,-42,24,-64,plasma);
          engine(20,-51,18,-46,plasma);
          pair(() => {
            edge(plate,2,-29,68,-24,98,-34,76,15,28,31);
            for(let i=0;i<3;i++) group(18+i*22,7-i*12,i*.14,1-i*.16,() => {
              edge(armor,0,7,10,-43,15,-26,27,-64,36,-21,30,0,37,-8,16,44);
              p(plate,7,9,10,-27,15,-9,26,-51,30,-16,21,10,28,3,16,31);
              line(plasma,1.8,11,-13,16,17,26,-29);
              light(18,1,14,plasma,.15);
            });
            facet(26,2,65,18,46,56,plate,shade);
            line(hot,1.8,56,22,45,43,40,26);
          });
          beak(64,23);
          reactor(25,1);
          break;
        case 14: // 蚀日
          engine(28,-49,18,-36,plasma);
          dot(0,0,64,plate,dark,1.5);
          dot(0,0,60,dark,edgeGold,4);
          for(let i=0;i<18;i++) group(0,0,i*tau/18,1,() => {
            facet(-9,-47,3,-67,8,-42,edgeGold,shade);
          });
          pair(() => {
            edge(plate,41,-58,76,-41,92,-16,92,15,78,40,40,57,72,13,68,-24);
            facet(44,-66,91,-29,87,17,edgeGold,base);
            facet(78,6,100,-35,84,34);
            facet(41,64,79,7,93,38,edgeGold,base);
            light(80,6,12,plasma);
          });
          light(0,0,68,plasma,0);
          dot(0,0,40,dark,plasma,5);
          dot(0,0,40,dark,hot,2);
          light(21,-34,21,plasma);
          reactor(24);
          break;
        case 15: // 终焉之核
          engine(42,-53,27,-43,plasma);
          engine(72,-40,21,-46,plasma);
          pair(() => {
            pod(62,48,1.1);
            edge(plate,7,-45,75,-27,93,-10,88,26,63,43,29,26);
            facet(24,-24,94,-56,67,17,bright,base);
            facet(59,-7,100,-31,88,47,plate,steel);
            facet(73,-13,97,-25,86,38,armor,base);
            line(plasma,2.2,80,-12,91,-19,86,17);
            facet(22,-8,72,6,39,66,bright,base);
            p(plate,36,13,65,7,43,50,45,29);
            line(plasma,2,45,22,56,17,45,37);
            eye(69,5,14,plasma);
          });
          dot(0,0,51,plate,metal(-51,51),3);
          for(let i=0;i<8;i++) group(0,0,i*tau/8,1,() => {
            if (i%2===0) facet(-11,-37,0,-69,12,-39,plate,shade);
            facet(-16,-34,-6,-54,15,-35,bright,base);
            line(plasma,2,-11,-39,-6,-48,8,-39);
          });
          reactor(36);
          dot(0,0,18,'#3d071b',plasma,2);
          light(0,0,23,plasma,.42);
          break;
      }
    }

    if (boss) flagship();
    else ({player:falcon, drone:wingman, scout, dart, gunner, tank, wisp, carrier})[kind]();
    return {body, span, height, unit, plumes, core};
  }

  function plume(color) {
    if (jets.has(color)) return jets.get(color);
    const c = surface(128,280);
    const g = c.getContext('2d');
    g.translate(64,40);
    function haze(w,h,offset,tint) {
      g.save();
      g.translate(0,offset);
      g.scale(w,h);
      const gradient = g.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,tint);
      gradient.addColorStop(1,color+'00');
      g.fillStyle = gradient;
      g.fillRect(-1,-1,2,2);
      g.restore();
    }
    function flame(w,h,tint) {
      const gradient = g.createLinearGradient(0,0,0,h);
      gradient.addColorStop(0,'#ffffff');
      gradient.addColorStop(.5,tint);
      gradient.addColorStop(1,color+'00');
      g.fillStyle = gradient;
      g.beginPath();
      g.moveTo(-w,0);
      g.lineTo(w,0);
      g.lineTo(0,h);
      g.fill();
    }
    haze(48,136,95,color+'b8');
    haze(28,127,83,color);
    flame(18,240,color);
    flame(11,178,color === '#058cff' ? '#a5feff' : '#fff0dc');
    haze(64,40,0,color);
    haze(43,29,0,'#ffffff');
    jets.set(color,c);
    return c;
  }

  function draw(ctx,kind,x,y,width,t=0,bank=0,flash=0,phase=0) {
    // Only one flagship is present per stage. Retire both large phase masks together.
    if (kind.startsWith('boss') && kind !== activeBoss) {
      if (activeBoss) {
        sprites.delete(activeBoss);
        sprites.delete(activeBoss+':hot');
      }
      activeBoss = kind;
    }
    const key = kind+(phase && kind===activeBoss ? ':hot' : '');
    if (!sprites.has(key)) sprites.set(key,build(kind,phase));
    const art = sprites.get(key);
    const {body, unit, span, height, plumes, core} = art;
    const s = width/unit;
    ctx.save();
    ctx.imageSmoothingQuality = 'medium';
    ctx.translate(x,y);
    ctx.transform(s*(1-.18*Math.abs(bank)),s*bank*.07,-s*bank*.13,s,0,0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const jet of plumes) {
      const {x,y,w,len,color} = jet;
      const flicker = 1+.1*Math.sin(t*43+x)+.1*Math.sin(t*77+x);
      const length = Math.abs(len)*flicker;
      ctx.save();
      ctx.translate(x,y);
      if (len < 0) ctx.scale(1,-1);
      ctx.drawImage(plume(color),-w*1.6,-length/6,w*3.2,length*7/6);
      ctx.restore();
    }
    ctx.restore();
    ctx.drawImage(body,-span/2,-height/2,span,height);
    if (core) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(0,core.y);
      ctx.rotate(t*(phase ? 2.8 : 1.5));
      ctx.strokeStyle = core.color;
      ctx.lineWidth = phase ? 2 : 1.2;
      ctx.globalAlpha *= .73+.25*Math.cos(t*7);
      for(let i=0;i<3;i++) {
        ctx.beginPath();
        ctx.arc(0,0,core.r*.78,i*tau/3,i*tau/3+1.05);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (flash > 0) {
      if (!art.flash) {
        const c = art.flash = surface(body.width,body.height);
        const g = c.getContext('2d');
        g.drawImage(body,0,0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = '#fff';
        g.fillRect(0,0,c.width,c.height);
      }
      ctx.globalAlpha *= Math.min(1,flash);
      ctx.drawImage(art.flash,-span/2,-height/2,span,height);
    }
    ctx.restore();
  }

  window.Craft = {draw};
})();
