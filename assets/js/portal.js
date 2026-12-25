/* The portal on the Projects page. Specks of light wander round the
   opening; now and then one is drawn in and falls away into the picture.
   Hovering the portal speeds them up, and hovering its button pulls them in
   fast. Clicking it opens the picture to fill the screen, and the computer
   opens directly on that wallpaper. */
(function () {
  'use strict';
  var portal = document.querySelector('[data-portal]');
  if (!portal) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var win = portal.querySelector('.portal__win');
  var cta = portal.querySelector('[data-portal-cta]');
  // the crossfade to and from the computer is a nicety: if the browser skips it, say nothing
  ['pagereveal', 'pageswap'].forEach(function (type) {
    addEventListener(type, function (e) {
      var vt = e.viewTransition;
      if (vt) [vt.ready, vt.finished, vt.updateCallbackDone].forEach(function (q) { if (q) q.catch(function () {}); });
    });
  });

  /* ---------- the specks ---------- */
  var cv = portal.querySelector('.portal__fx'), cx = cv && cv.getContext('2d');
  var W = 0, H = 0, dpr = 1, box = null, dots = [], raf = 0, last = 0, visible = false;
  var COUNT = innerWidth < 640 ? 132 : 248;
  var wallpaper = win.querySelector('img');
  function ready() { portal.classList.add('loaded'); start(); }
  if (wallpaper.complete) ready();
  else {
    wallpaper.addEventListener('load', ready, {once:true});
    wallpaper.addEventListener('error', ready, {once:true});
  }
  var boost = 1, boostTo = 1, pullTo = .12, pull = .12;   // pull: how many wanderers get drawn in each second
  function measure() {
    var r = cv.getBoundingClientRect(), w = win.getBoundingClientRect();
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    box = { l: w.left - r.left, t: w.top - r.top, r: w.right - r.left, b: w.bottom - r.top };
    // the far end of the tunnel: the middle of the picture, just above the hill
    box.vx = (box.l + box.r) / 2; box.vy = box.t + (box.b - box.t) * .46;
  }
  function inBox(x, y) { return x > box.l && x < box.r && y > box.t && y < box.b; }
  // a wanderer starts anywhere round the opening, not over it
  function wander(d, fresh) {
    // while the button is hovered they're fed in from just round the edge, so the stream keeps up
    var edge = boostTo > 2 && !fresh, n = 0;
    do {
      if (edge) {
        var s = Math.random(), m = 6 + Math.random() * 26;
        if (s < .35) { d.x = box.l + Math.random() * (box.r - box.l); d.y = box.t - m; }
        else if (s < .7) { d.x = box.l + Math.random() * (box.r - box.l); d.y = box.b + m; }
        else if (s < .85) { d.x = box.l - m; d.y = box.t + Math.random() * (box.b - box.t); }
        else { d.x = box.r + m; d.y = box.t + Math.random() * (box.b - box.t); }
      } else { d.x = Math.random() * W; d.y = Math.random() * H; }
    } while (inBox(d.x, d.y) && ++n < 20);
    d.ang = Math.random() * 6.2832;
    d.turn = (Math.random() - .5) * 1.6;
    d.v = 18 + Math.random() * 30;            // px per second
    d.r = .43 + Math.random() * .66;
    d.life = fresh ? Math.random() : 0;
    d.tw = Math.random() * 6.2832;
    d.mode = 0;                               // 0 wandering, 1 drawn in, 2 falling into the picture
    d.k = 1;                                  // size and brightness left as it falls away
    return d;
  }
  function step(d, dt) {
    var sp;
    if (d.mode === 3) {
      // thrown by the blast: drag eats the speed while its own drift takes over
      var keep = Math.exp(-d.k3 * dt), ease = 1 - Math.min(1, Math.hypot(d.bx, d.by) / 260);
      d.x += d.bx * (1 - keep) / d.k3 + Math.cos(d.ang) * d.v * ease * dt;
      d.y += d.by * (1 - keep) / d.k3 + Math.sin(d.ang) * d.v * ease * dt;
      d.bx *= keep; d.by *= keep;
      d.hot *= Math.exp(-1.5 * dt);
      if (Math.hypot(d.bx, d.by) < 6 && d.hot < .06) { d.mode = 0; d.hot = 0; }
    } else if (d.mode === 0) {
      // drift on a slowly bending path, and turn back before leaving the canvas
      d.turn += (Math.random() - .5) * 3 * dt;
      d.turn = Math.max(-1.4, Math.min(1.4, d.turn));
      d.ang += d.turn * dt;
      var m = 18;
      if (d.x < m) d.ang = 0; else if (d.x > W - m) d.ang = Math.PI;
      if (d.y < m) d.ang = Math.PI / 2; else if (d.y > H - m) d.ang = -Math.PI / 2;
      sp = d.v * boost;
      d.x += Math.cos(d.ang) * sp * dt; d.y += Math.sin(d.ang) * sp * dt;
      if (Math.random() < pull * dt / 6 || inBox(d.x, d.y)) d.mode = 1;
    } else {
      // head for the far end of the picture, faster the nearer it gets
      var dx = box.vx - d.x, dy = box.vy - d.y, dist = Math.hypot(dx, dy) || 1;
      if (d.mode === 1 && inBox(d.x, d.y)) { d.mode = 2; d.d0 = dist; }
      sp = (d.v + 40) * boost * (1 + 90 / (dist + 30));
      // curve in a little, like water round a drain
      var ax = dx / dist, ay = dy / dist, sw = d.mode === 2 ? .35 : .55;
      d.x += (ax - ay * sw) * sp * dt; d.y += (ay + ax * sw) * sp * dt;
      if (d.mode === 2) {
        d.k = Math.max(0, Math.min(1, dist / (d.d0 || 1)));
        if (dist < 4 || d.k < .06) wander(d, false);
      }
    }
    d.life = Math.min(1, d.life + dt * .8);
    d.tw += dt * 3;
  }
  var forming = false, epoch = null, decoded = false, fallback;
  function prepare() {
    forming = true; epoch = null; decoded = false;
    portal.classList.remove('ignited');
    portal.classList.add('forming');
    cx.clearRect(0,0,cv.width,cv.height);
    clearTimeout(fallback);
    fallback = setTimeout(begin, 4500);
  }
  function begin() { decoded = true; clearTimeout(fallback); start(); }
  function finish() {
    forming = false; settle();
    portal.classList.remove('forming','ignited');
    clearTimeout(fallback);
    start();
  }
  function clamp(x) { return Math.max(0, Math.min(1,x)); }
  /* ---------- the opening burst ----------
     A small 3D simulation, drawn as a halftone. Matter falls inward under
     gravity, spins up and piles into a core until pressure holds it. The core
     detonates: every grain gets an impulse and drag slows it by its mass, some
     of it flying past the camera. The blast front grows as t^2/5, the way a real
     one does, and it shoves the dots, the graph paper and the page as it passes.
     What's too slow to escape falls back through the portal.
     Lengths are in units of the burst's scale (U px), times in seconds. */
  var HIT = .92, END = 3.3;       // detonation, simulation over
  var STEP = 1/120, CAMERA = 4.6;
  var burst, sim, stage = portal.closest('.projects-intro');
  function rand(i) { var x=Math.sin(i*127.1+11.7)*43758.5453; return x-Math.floor(x); }
  function createSim(n) {
    var o={n:n,t:0,hit:false,slow:0,gain:1,
      x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n),
      u:new Float32Array(n),v:new Float32Array(n),w:new Float32Array(n),
      drag:new Float32Array(n),mass:new Float32Array(n),heat:new Float32Array(n)};
    for (var i=0;i<n;i++) {
      // a thick, tilted, slowly turning cloud
      var c=2*rand(i+.1)-1, a=6.28318*rand(i+.2), k=Math.sqrt(1-c*c), r=.9+1.5*Math.sqrt(rand(i+.3));
      o.x[i]=r*k*Math.cos(a); o.y[i]=r*c*.8; o.z[i]=r*k*Math.sin(a);
      var spin=.62/Math.sqrt(r);
      o.u[i]=-Math.sin(a)*spin-o.x[i]*.25; o.v[i]=-o.y[i]*.25; o.w[i]=Math.cos(a)*spin-o.z[i]*.25;
      o.mass[i]=Math.pow(rand(i+.4),3);       // mostly dust, a few heavy pieces
      o.drag[i]=3.6-2.5*o.mass[i];
      o.heat[i]=.12;
    }
    return o;
  }
  // three crossed waves: cheap lumpiness, so the core gives way unevenly
  function lumps(x,y,z) {
    return .5+.5*Math.sin(x*5.1+1.3*Math.sin(z*4.3+1))*Math.sin(y*4.7+1.1*Math.sin(x*3.9+2))*Math.cos(z*4.9+y*2.3);
  }
  function detonate(o) {
    for (var i=0;i<o.n;i++) {
      var x, y, z;
      // the weakest spots in the core give way first, so most of it leaves through them as jets
      var best=-1, tx, ty, tz, speed;
      for (var j=0;j<5;j++) {
        var c=2*rand(i+.5+j*.013)-1, a=6.28318*rand(i+.6+j*.017), k=Math.sqrt(1-c*c);
        var px=k*Math.cos(a), py=c, pz=k*Math.sin(a), weak=lumps(px,py,pz);
        if (weak>best) { best=weak; tx=px; ty=py; tz=pz; }
      }
      x=tx; y=ty; z=tz;
      var jet=Math.pow(best,2.6);
      if (rand(i+.7)<.17) {
        // the spin throws a flat ring out round the equator, tipped towards us
        var q=6.28318*rand(i+.8), rx=Math.cos(q), rz=Math.sin(q), h=(rand(i+.9)-.5)*.07;
        x=rx; y=rz*.36+h; z=rz*.93;
        speed=8.6+1.1*rand(i+.15); o.drag[i]=1.75;
      } else {
        speed=(1.1+10.5*Math.pow(rand(i+.25),1.7))*(.25+1.35*jet)*(1+.35*o.mass[i]);
      }
      o.u[i]=o.u[i]*.15+x*speed; o.v[i]=o.v[i]*.15+y*speed; o.w[i]=o.w[i]*.15+z*speed;
      o.heat[i]=1;
    }
    o.hit=true;
  }
  function advance(o,until) {
    while (o.t+STEP<=until) {
      o.t+=STEP;
      if (!o.hit && o.t>=HIT) detonate(o);
      var b=o.t-HIT, before=b<0;
      // gravity builds as matter gathers; afterwards only the open portal pulls
      var G=before ? 4+34*o.t*o.t : (b>.3 ? Math.min(1,(b-.3)*2)*3.2 : 0);
      
      for (var i=0;i<o.n;i++) {
        var x=o.x[i], y=o.y[i], z=o.z[i], r2=x*x+y*y+z*z, r=Math.sqrt(r2)+1e-4;
        var pull=-G/((r2+.12)*r), drag=before ? .25 : o.drag[i];
        if (before && r<.42) { pull+=(.42-r)*150/r; drag=11; }   // pressure and friction in the core
        var hold=1-Math.min(.9,drag*STEP);
        o.u[i]=(o.u[i]+x*pull*STEP)*hold;
        o.v[i]=(o.v[i]+y*pull*STEP)*hold;
        o.w[i]=(o.w[i]+z*pull*STEP)*hold;
        o.x[i]=x+o.u[i]*STEP; o.y[i]=y+o.v[i]*STEP; o.z[i]=z+o.w[i]*STEP;
        if (before) o.heat[i]=Math.max(o.heat[i],Math.min(.95,.36/(r+.12)));  // compression heats it
        else { o.heat[i]*=1-STEP*(3.3-2.1*o.mass[i]);       // dust cools quickest
          if (b>.5 && r<.3) o.heat[i]*=.8; }
      }
    }
  }
  function front(b) { return b<=0 ? 0 : 3.9*Math.pow(b,.4); }       // blast front radius
  function strength(b) { return b<=0 ? 0 : Math.exp(-b*3.4); }
  function createBurst() {
    var layer=document.createElement('canvas');
    var gl=layer.getContext('webgl2',{alpha:true,depth:false,antialias:false});
    if (!gl) return;
    var program=gl.createProgram();
    function shader(type,src) {
      var s=gl.createShader(type);
      gl.shaderSource(s,'#version 300 es\n'+src);
      gl.compileShader(s);
      gl.attachShader(program,s);
      gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`
      void main(){
        gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform sampler2D light;   // one texel per dot: brightness, heat
      uniform vec2 size;         // css px
      uniform float dpr, gap, U;
      uniform vec4 blast;        // front radius px, strength, flash, core glow
      uniform vec3 core, rim, ember;
      out vec4 color;
      void main(){
        vec2 px=gl_FragCoord.xy/dpr-size*.5;
        px.y=-px.y;
        float r=length(px);
        // the front carries the dots outward with it
        float w=.3*U, d=(r-blast.x)/w;
        px-=px/max(r,1.)*exp(-d*d)*blast.y*w*.62;
        ivec2 n=textureSize(light,0);
        ivec2 cell=ivec2(floor(px/gap))+n/2;
        vec2 c=(floor(px/gap)+.5)*gap;
        vec2 e=vec2(0);
        if(all(greaterThanEqual(cell,ivec2(0)))&&all(lessThan(cell,n))) e=texelFetch(light,cell,0).rg;
        float cr=length(c), heat=e.y/max(e.x,1e-4);
        float lum=e.x;
        // a shell seen edge-on is brightest at its limb
        float q=cr/max(blast.x,1.);
        float shell=q<1.?.05/sqrt(max(1.-q*q,.004)):exp(-(cr-blast.x)/(.05*U))*.8;
        lum+=shell*blast.y*blast.y*.55;
        lum+=blast.z*exp(-cr*cr/(U*U*.8))*2.5;
        float v=lum/(lum+.85);            // rolls off slowly, so the thick parts keep their shape
        vec2 edge=size*.5-abs(c);
        v*=smoothstep(0.,size.y*.12,edge.y)*smoothstep(0.,40.,edge.x);
        float radius=gap*.52*sqrt(v);
        float a=(1.-smoothstep(radius-.5/dpr,radius+.5/dpr,length(px-c)))*smoothstep(.02,.22,v);
        vec3 tint=mix(ember,rim,smoothstep(.1,.42,heat));
        tint=mix(tint,core,smoothstep(.45,.8,heat));
        // the flash itself fills between the dots
        float glow=clamp(blast.z*exp(-r*r/(U*U*.55))*1.3+blast.w*exp(-r*r/(U*U*.22)),0.,1.);
        a=a+glow*(1.-a);
        color=vec4(mix(tint,core,glow)*a,a);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
    var at={};
    ['size','dpr','gap','U','blast','core','rim','ember'].forEach(function (n) { at[n]=gl.getUniformLocation(program,n); });
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    layer.className='portal__burst';
    layer.setAttribute('aria-hidden','true');
    portal.appendChild(layer);
    var grid=new Float32Array(0);
    return function (o,t) {
      var w=layer.clientWidth, h=layer.clientHeight, b=t-HIT;
      var pw=Math.round(w*dpr), ph=Math.round(h*dpr);
      if (layer.width!==pw || layer.height!==ph) { layer.width=pw; layer.height=ph; }
      gl.viewport(0,0,pw,ph);
      var gap=w<650?4.2:5, U=unit();
      var nx=2*Math.ceil(w/gap/2+1), ny=2*Math.ceil(h/gap/2+1);
      if (grid.length!==nx*ny*2) grid=new Float32Array(nx*ny*2); else grid.fill(0);
      var gain=o.gain*(w<650?1.9:1)*(b<0 ? .36*clamp(t/.3) : .27), fade=b<.9 ? 1 : clamp(1-(b-.9)/1.1);
      var halfW=mouth.w/2, halfH=mouth.h/2, solid=b>.12;
      for (var i=0;i<o.n;i++) {
        var z=o.z[i], near=CAMERA-z;
        if (near<.35) continue;                       // gone past the camera
        var s=CAMERA/near, X=o.x[i]*s*U, Y=o.y[i]*s*U;
        if (solid && z<0 && Math.abs(X)<halfW && Math.abs(Y)<halfH) continue;   // behind the portal
        var heat=o.heat[i], glow=heat*fade*gain*(.35+1.7*o.mass[i])*Math.min(6,s*s*s);
        if (glow<.004) continue;
        // exposure: smear each grain along the path it covers in a 60th of a second
        var vx=(o.u[i]+X/U/s*o.w[i]*s/CAMERA)*s*U/60, vy=(o.v[i]+Y/U/s*o.w[i]*s/CAMERA)*s*U/60;
        var taps=Math.min(7,1+Math.floor(Math.hypot(vx,vy)/gap));
        // grains close to the camera cover more dots
        var wide=s>1.9 && o.mass[i]>.3 ? Math.min(2,Math.floor((s-1)*.75*(.4+o.mass[i]))) : 0;
        var each=glow/Math.pow(taps,.55);
        for (var k=0;k<taps;k++) {
          var gx=Math.floor((X-vx*k)/gap)+nx/2, gy=Math.floor((Y-vy*k)/gap)+ny/2;
          for (var dy=-wide;dy<=wide;dy++) for (var dx=-wide;dx<=wide;dx++) {
            var cx_=gx+dx, cy_=gy+dy;
            if (cx_<0 || cy_<0 || cx_>=nx || cy_>=ny || dx*dx+dy*dy>wide*wide+.5) continue;
            var j=(cy_*nx+cx_)*2;
            grid[j]+=each; grid[j+1]+=each*heat;
          }
        }
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,nx,ny,0,gl.RG,gl.FLOAT,grid);
      gl.uniform2f(at.size,w,h);
      gl.uniform1f(at.dpr,dpr);
      gl.uniform1f(at.gap,gap);
      gl.uniform1f(at.U,U);
      gl.uniform4f(at.blast,front(b)*U,strength(b),b<0?0:Math.exp(-b*22),b<0?.5*Math.pow(clamp((t-.6)/(HIT-.6)),3):0);
      // white-hot, then cream, then ember; ink when the page is light
      if (darkPaper()) {
        gl.uniform3f(at.core,1,.97,.86); gl.uniform3f(at.rim,1,.91,.7); gl.uniform3f(at.ember,.8,.68,.5);
      } else {
        gl.uniform3f(at.core,.05,.05,.045); gl.uniform3f(at.rim,.07,.065,.055); gl.uniform3f(at.ember,.2,.185,.16);
      }
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }
  function unit() { return Math.min(150,innerWidth*.2,innerHeight*.19); }
  function darkPaper() {
    var hex=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
    return parseInt(hex.slice(1,2),16)<8;
  }
  // The graph paper sags into the core's gravity, then the blast front rides out through it.
  var lens=document.createElement('canvas'), pen=lens.getContext('2d');
  lens.style.cssText='position:absolute;left:0;top:0;max-width:none;pointer-events:none;display:none';
  if (cx && !reduce) document.querySelector('.paper').appendChild(lens);
  function bend(well,b) {
    var kick=strength(b);
    if (well<.005 && kick<.03) { lens.style.display='none'; return; }
    var U=unit(), rect=portal.getBoundingClientRect(), radius=Math.round(Math.min(U*4.2,innerWidth*.75));
    var left=Math.round(rect.left+rect.width/2-radius), top=Math.round(rect.top+rect.height/2-radius);
    var size=Math.round(2*radius*dpr);
    if (lens.width!==size) { lens.width=lens.height=size; lens.style.width=lens.style.height=radius*2+'px'; }
    lens.style.display='block';
    lens.style.transform='translate('+left+'px,'+top+'px)';
    var theme=getComputedStyle(document.documentElement), at=front(b)*U, wide=.42*U;
    pen.setTransform(dpr,0,0,dpr,radius*dpr,radius*dpr);
    pen.globalCompositeOperation='source-over';
    pen.fillStyle=theme.getPropertyValue('--paper');
    pen.fillRect(-radius,-radius,2*radius,2*radius);
    for (var major=0;major<2;major++) {
      var gap=parseFloat(theme.getPropertyValue(major?'--grid-l':'--grid-s'));
      pen.strokeStyle=theme.getPropertyValue(major?'--line-2':'--line');
      pen.lineWidth=1+Math.max(well,kick)*.8;
      pen.beginPath();
      for (var axis=0;axis<2;axis++) {
        var origin=(axis?innerHeight:innerWidth)/2-(axis?top:left)-gap/2;
        for (var v=origin%gap-radius;v<=radius;v+=gap) {
          for (var u=-radius;u<=radius+8;u+=8) {
            var r=Math.sqrt(u*u+v*v)+1, d=(r-at)/wide;
            var f=1-.72*well*Math.exp(-r*r/(U*U*2.2))+kick*Math.exp(-d*d)*wide*.75/r;
            var x=(axis?u:v)*f, y=(axis?v:u)*f;
            if (u===-radius) pen.moveTo(x,y); else pen.lineTo(x,y);
          }
        }
      }
      pen.stroke();
    }
    var mask=pen.createRadialGradient(0,0,0,0,0,radius);
    mask.addColorStop(0,'black'); mask.addColorStop(.7,'black'); mask.addColorStop(1,'transparent');
    pen.globalCompositeOperation='destination-in';
    pen.fillStyle=mask;
    pen.fillRect(-radius,-radius,2*radius,2*radius);
    lens.style.opacity=clamp(Math.max(well,kick)*5);
  }
  // The page takes the hit like a weight on a stiff, damped spring.
  function recoil(t) {
    if (!stage) return;
    var b=t-HIT, amp=innerWidth<640?5:9, x=0, y=0, z=1;
    if (b>0 && b<.9) {
      var die=Math.exp(-b*6.5);
      y=amp*die*Math.sin(b*46); x=amp*.45*die*Math.sin(b*61+.6); z=1+.016*Math.exp(-b*9)*Math.cos(b*24);
    } else if (b<=0) z=1-.008*Math.pow(clamp(t/HIT),3);     // drawn in a touch before it goes
    stage.style.translate=x.toFixed(2)+'px '+y.toFixed(2)+'px';
    stage.style.scale=z.toFixed(4);
  }
  function settle() {
    lens.style.display='none';
    if (neon) { neon.remove(); neon=null; }
    win.style.clipPath='';
    if (stage) stage.style.translate=stage.style.scale='';
    sim=null;
  }
  function formation(now,dt) {
    if (epoch === null) { epoch = now; thrown=false; sim=burst && createSim(innerWidth<640?6500:15000); }
    var t=(now-epoch)/1000, blast=t-HIT;
    if (t>=HIT && !portal.classList.contains('ignited')) portal.classList.add('ignited');
    if (t>=END) { finish(); return; }
    open(t);
    if (sim) {
      var began=performance.now();
      advance(sim,t);
      burst(sim,t);
      // on a slower machine, carry on with fewer, brighter grains
      if (performance.now()-began>9 && ++sim.slow>3 && sim.n>5000) { sim.n=Math.round(sim.n*.7); sim.gain*=1.3; sim.slow=0; }
      bend(blast<0 ? Math.pow(clamp(t/HIT),2.5) : Math.exp(-blast*22),blast);
      recoil(t);
    }
    if (blast<0) { infall(t); return; }
    if (!thrown) { thrown=true; dots.forEach(blow); }
    drift(dt);
  }
  // before the hit the specks fall into the ball with everything else
  function infall(t) {
    var ink=speck();
    cx.lineCap='round';
    for (var i=0;i<dots.length;i++) {
      var d=dots[i], lands=HIT-.3*rand(i+.33), took=.5+.3*rand(i+.44);
      var p=(t-lands+took)/took;
      if (p<=0 || p>=1) continue;
      var dx=d.x-W/2, dy=d.y-H/2, at=1-p*p*p, tail=Math.min(at+.09*p*p,1);
      cx.globalAlpha=clamp(p*4);
      cx.strokeStyle=ink; cx.lineWidth=d.r*2;
      cx.beginPath(); cx.moveTo(W/2+dx*tail,H/2+dy*tail); cx.lineTo(W/2+dx*at,H/2+dy*at+.01); cx.stroke();
    }
    cx.globalAlpha=1;
  }
  // at the hit each one leaves the ball at the speed that drag will stop where it's due to wander
  var thrown=false;
  function blow(d,i) {
    d.k3=2.4+3*rand(i+.55);
    d.bx=(d.x-W/2)*d.k3; d.by=(d.y-H/2)*d.k3;
    d.x=W/2; d.y=H/2; d.mode=3; d.hot=1; d.k=1; d.life=1;
  }
  function speck() { return darkPaper() ? '#fff' : '#141412'; }     // light on dark, ink on light
  function drift(dt) {
    var ink=speck();
    cx.lineCap='round';
    for (var i=0;i<dots.length;i++) {
      var d=dots[i];
      step(d,dt);
      var a=d.life*(.6+.4*Math.sin(d.tw))*(d.mode===2 ? Math.pow(d.k,.6) : 1);
      if (d.mode===3) a+=(1-a)*d.hot;
      if (a<=.01) continue;
      cx.globalAlpha=a;
      if (d.mode===3) {
        cx.strokeStyle=ink; cx.lineWidth=d.r*2*(1+.9*d.hot);
        cx.beginPath(); cx.moveTo(d.x-d.bx*.028,d.y-d.by*.028); cx.lineTo(d.x,d.y+.01); cx.stroke();
      } else {
        cx.fillStyle=ink;
        cx.beginPath(); cx.arc(d.x,d.y,d.r*(d.mode===2 ? .4+.6*d.k : 1),0,6.2832); cx.fill();
      }
    }
    cx.globalAlpha=1;
  }
  /* The neon gathers as a ball in the core. The blast throws it open, and the
     same light becomes the tube round the portal, with the picture inside it. */
  var neon, mouth={w:0,h:0};
  function open(t) {
    if (!neon) {
      neon=document.createElement('span');
      neon.className='portal__neon'; neon.setAttribute('aria-hidden','true');
      portal.appendChild(neon);
    }
    var b=t-HIT, full=portal.clientWidth, tall=portal.clientHeight, w, h, round, fill=1;
    var ball=2*Math.min(unit()*.27,tall*.36);
    if (b<0) {
      var p=clamp((t-.3)/(HIT-.3));
      w=h=ball*p*p*(1-.3*clamp((t-HIT+.09)/.09))*(1+.05*p*Math.sin(t*70));   // squeezed just before it goes
      round=h/2;
    } else {
      var small=ball*.7;
      w=small+(full-small)*push(b,10,7);
      h=Math.min(w,small+(tall-small)*push(b,13,11));
      var square=clamp(b/.42); square*=square*(3-2*square);
      round=3+(h/2-3)*(1-square);
      fill=Math.exp(-b*8);
    }
    mouth.w=b<0 ? 0 : w; mouth.h=h;
    neon.style.cssText='display:'+(w<1 ? 'none' : 'block')+';width:'+w.toFixed(1)+'px;height:'+h.toFixed(1)+'px;border-radius:'+round.toFixed(1)+
      'px;background:rgb(var(--neon) / '+fill.toFixed(3)+')';
    win.style.clipPath='inset('+((tall-h)/2).toFixed(1)+'px '+((full-w)/2).toFixed(1)+'px round '+round.toFixed(1)+'px)';
  }
  // 0 to 1, already moving when it starts, and damped just enough never to overshoot the picture
  function push(b,damp,speed) { return 1-Math.exp(-damp*b)*(1+(damp-speed)*b); }
  function frame(t) {
    raf = 0;
    if (!visible) return;
    if (last && t-last < 15) { raf = requestAnimationFrame(frame); return; }
    var dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    boost += (boostTo - boost) * Math.min(1, dt * 4);
    pull += (pullTo - pull) * Math.min(1, dt * 4);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, W, H);
    if (forming) {
      if (!decoded || !portal.classList.contains('loaded')) return;
      formation(t,dt);
      if (forming) raf = requestAnimationFrame(frame);
      return;
    }
    drift(dt);
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } }
  if (cx && !reduce) {
    burst=createBurst();
    prepare();
    document.addEventListener('ascii-complete', begin);
    if (!document.documentElement.classList.contains('ascii-pending') &&
        !document.documentElement.classList.contains('ascii-on')) begin();
    portal.addEventListener('focus', function () { if (forming) finish(); });
    addEventListener('pageshow', function (e) { if (e.persisted) prepare(); });
    measure();
    for (var i = 0; i < COUNT; i++) dots.push(wander({}, true));
    new ResizeObserver(function () { measure(); }).observe(portal);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; start(); }).observe(portal);
    document.addEventListener('visibilitychange', function () { if (document.hidden) visible = false; else { visible = true; start(); } });
    portal.addEventListener('pointerenter', function () { boostTo = 1.7; pullTo = .6; });
    portal.addEventListener('pointerleave', function () { boostTo = 1; pullTo = .12; });
    cta.addEventListener('pointerenter', function () { boostTo = 3.4; pullTo = 4; });
    cta.addEventListener('pointerleave', function () { boostTo = 1.7; pullTo = .6; });
    portal.addEventListener('focus', function () { boostTo = 3.4; pullTo = 4; });
    portal.addEventListener('blur', function () { boostTo = 1; pullTo = .12; });
  }

  // fetch the computer's wallpaper ahead, so it's ready the moment the computer opens
  var warmed = false;
  var version = document.currentScript.src.split('?')[1] || '';
  function warm() {
    if (warmed) return;
    warmed = true;
    if (!(navigator.connection && navigator.connection.saveData)) {
      ['computer.html','assets/js/island.js?'+version,'assets/css/island.css?'+version].forEach(function (href) {
        var hint = document.createElement('link');
        hint.rel = 'prefetch'; hint.href = href; document.head.appendChild(hint);
      });
    }
    var im = new Image();
    im.src = 'assets/img/xp/bliss-' + (innerWidth <= 900 ? 960 : 1920) + '.webp';
  }
  portal.addEventListener('pointerenter', warm);
  portal.addEventListener('focus', warm);
  portal.addEventListener('touchstart', warm, { passive: true });

  /* ---------- going through ---------- */
  var going = false;
  portal.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || going) return;   // new tab: let the browser do it
    e.preventDefault();
    going = true; portal.classList.add('leaving');
    warm();
    var href = portal.getAttribute('href');
    var leave = function () { location.href = href; };
    if (reduce) { leave(); return; }
    boostTo = 6; pullTo = 30;
    var view = portal.querySelector('.portal__view'), r = view.getBoundingClientRect();
    var img = view.querySelector('img');
    var go = document.createElement('div');
    go.className = 'portal-go';
    go.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
    go.innerHTML = '<img alt="" src="' + (img.currentSrc || img.src) + '">';
    document.body.appendChild(go);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        go.style.cssText = 'left:0;top:0;width:100vw;height:100vh;border-radius:0';
      });
    });
    setTimeout(leave, 395);
  });
  // coming back with the back button: clear the transition
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    portal.classList.remove('leaving'); going = false; boostTo = 1; pullTo = .12;
    [].forEach.call(document.querySelectorAll('.portal-go'), function (n) { n.remove(); });
  });
})();
