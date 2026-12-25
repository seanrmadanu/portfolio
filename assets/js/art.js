// ART Remote: the assembled hub and its labelled exploded view, drawn with WebGL 2.
// The geometry is assets/demo/ART-Remote.glb, written by tools/build-art.py (mm, y up, +z front).
const TOP=-4.4;                                  // upper face of the circuit board
const WIDE=new Set(['feet','screws','base','board','window','cover']);
// name, how far it moves when exploded [x,y,z], what it is, what it does
const PARTS={
  button:['Pair button',[0,112,0],'Aluminum ring and soft-touch cap','Press to pair a phone or start learning a button. The light in the middle shows what the hub is doing.'],
  cover:['Top cover',[0,92,0],'Matte shell on an aluminum rim','Closes the case and holds the button over the switch and status light below.'],
  window:['Infrared window',[0,66,0],'Smoked, infrared-clear band','Looks nearly black, but infrared light passes through it. It wraps the whole hub so signals can leave in different directions.'],
  status:['Status light',[0,34,0],'RGB LED and light pipe','The clear rod carries the LED’s light up to the button: pairing, learning or sent.'],
  esp32:['ESP32 module',[0,24,-4],'Wi-Fi and Bluetooth microcontroller','The brain. It takes commands from the phone, stores each button’s pulse timing and plays it back. The gold pattern at the end is its antenna.'],
  capacitor:['Capacitor',[6,22,0],'Aluminum electrolytic','Stores a small reserve of power, because the infrared LEDs draw short, strong bursts.'],
  regulator:['Voltage regulator',[10,16,-6],'3.3 V, with ceramic capacitors','Turns 5 V from USB-C into the steady 3.3 V the ESP32 needs.'],
  usb:['USB-C port',[0,8,-22],'Power input','Powers the hub from any USB charger.'],
  switch:['Tactile switch',[-8,18,0],'Momentary push switch','The real switch pressed by the pair button on top.'],
  driver:['LED drivers',[0,10,4],'Four transistors and resistors','The ESP32’s pins can’t power bright LEDs by themselves. Each transistor switches one LED on and off with the signal.'],
  receiver:['Infrared receiver',[0,20,14],'38 kHz demodulator','Points at the original remote while learning, and turns its flashes into clean on/off pulses.'],
  leds:['Infrared LEDs',[0,10,26],'Four 5 mm, 940 nm emitters','Flash the stored command at the TV or speaker. The light is invisible to the eye, but some phone cameras can see it.'],
  board:['Circuit board',[0,0,0],'Two-layer board','Carries every part and the copper traces between them.'],
  base:['Case base',[0,-26,0],'Matte plastic tray','Holds the board on four screw posts, with vents under the electronics.'],
  screws:['Case screws',[0,-46,0],'Four machine screws','Go up through the base, so the hub can be opened and repaired.'],
  feet:['Rubber feet',[0,-58,0],'Four non-slip pads','Keep the hub still on a shelf and hide the screws.']
};
// parts that come in sets are pointed at one piece, on the label's own side (mm)
const SETS={screws:[34,-9,25],feet:[34,-14,25],leds:[30,TOP+5,28],driver:[22,TOP+1,14]};
const FLOWS={
  learn:[['receiver','1. Point the original remote at the hub and press a button. The receiver picks up the 38 kHz flashes.'],
    ['esp32','2. The ESP32 measures how long each flash and gap lasts and saves the pattern under a name such as “TV power”.'],
    ['status','3. The status light confirms that the button was learned.']],
  send:[['esp32','1. You tap “TV power” in the app. The ESP32 gets it over Wi-Fi or Bluetooth and looks up the saved pattern.'],
    ['driver','2. It switches the LED drivers on and off with the same timing.'],
    ['leds','3. The infrared LEDs flash the pattern, just like the original remote.'],
    ['window','4. The light leaves through the smoked window, and the TV turns on.']]
};
function assembly(buffer){
  const length=new DataView(buffer).getUint32(12,true);
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)));
  return doc.nodes.slice(1).map(({mesh,extras})=>{
    const prim=doc.meshes[mesh].primitives[0],view=doc.bufferViews[mesh],box=doc.accessors[mesh*2];
    const m=doc.materials[prim.material].pbrMetallicRoughness;
    return {part:extras.part,color:m.baseColorFactor,metal:m.metallicFactor,rough:m.roughnessFactor,min:box.min,max:box.max,
      count:box.count,vertices:new Float32Array(buffer,28+length+view.byteOffset,view.byteLength/4)};
  });
}
/* ---------- printed markings ---------- */
function print(w,h,px,paint){
  const c=document.createElement('canvas');c.width=Math.round(w*px);c.height=Math.round(h*px);
  const g=c.getContext('2d');g.scale(px,px);g.textAlign='center';g.textBaseline='middle';paint(g);return c;
}
const type=(g,s,x,y,size,color,weight=600)=>{g.font=`${weight} ${size}px Arial,sans-serif`;g.fillStyle=color;g.fillText(s,x,y)};
const DECALS=[
  {part:'board',at:[0,TOP+.02,0],w:86,h:66,px:16,paint(g){
    g.translate(43,33);g.lineCap='round';g.lineJoin='round';
    const wire=(color,wd,...p)=>{g.strokeStyle=color;g.lineWidth=wd;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()};
    const c='#2f8a68';
    [-22,-9,9,22].forEach((x,i)=>{const lx=[-30,-15,15,30][i];
      wire(c,.45,x,13,x,9-i%2*1.4,(i-1.5)*2.4,3+i%2,(i-1.5)*2.4,0);
      wire(c,.7,x,15.5,x,17.5,lx-1.27,19,lx-1.27,20.3);wire(c,.45,x+5,14,x+7.4,16.4,lx+1.27,18.6,lx+1.27,20.3)});
    wire(c,1.3,0,-26,8,-26,12,-24,20,-24);wire(c,1.3,25,-18.4,31,-18.4);wire(c,1,31,-16.8,24,-13,24,-9);wire(c,1,20,-8.5,11,-8.5,9,-9);
    wire(c,.4,-9,-6,-13,-6,-16.4,-8);wire(c,.4,-9,-10,-13,-10,-16,-12);
    for(let i=0;i<8;i++)wire(c,.35,-37.5,-14+i*2.54,-32+i*.4,-14+i*2.54,-24,-13+i*1.6+(i>3?8:-4),-9,-15+i*1.27);
    wire(c,.4,-2.54,23.6,-2.54,10,-4,7,-4,0);wire(c,.4,2.54,23.6,2.54,9,5,6,5,0);wire(c,.4,0,3,0,0);
    g.fillStyle='#e8f3ec';for(let i=0;i<46;i++){const x=((i*37)%80)-40,y=((i*53)%60)-30;if(Math.abs(x)<11&&y<2)continue;g.fillStyle='#c9a95a';g.beginPath();g.arc(x,y,.33,0,7);g.fill();g.fillStyle='#0c2b21';g.beginPath();g.arc(x,y,.15,0,7);g.fill()}
    const ink='#eef6f0';g.strokeStyle=ink;g.lineWidth=.22;
    g.strokeRect(-9.8,-26.6,19.6,27.4);g.strokeRect(-3.9,21.6,7.8,5);g.strokeRect(18.8,-25.6,8.4,8.6);g.beginPath();g.arc(24,-8.5,5.2,0,7);g.stroke();g.strokeRect(-24.2,-13.6,8.4,7.2);
    [-30,-15,15,30].forEach((x,i)=>{g.beginPath();g.arc(x,25.2,3.6,0,7);g.stroke();type(g,'D'+(i+1),x+5.2,22,1.7,ink)});
    [-22,-9,9,22].forEach((x,i)=>type(g,'Q'+(i+1),x,11,1.6,ink));
    type(g,'U1',-12,-25.5,1.8,ink);type(g,'U2  3V3',23,-27,1.7,ink);type(g,'C1',31,-8.5,1.8,ink);type(g,'U3',-6,24,1.8,ink);type(g,'SW1',-20,-15.2,1.7,ink);type(g,'J1',-7,-30,1.7,ink);
    type(g,'ART HUB',33,3,2.8,ink,700);type(g,'REV A',33,6,1.8,ink);
  }},
  {part:'esp32',at:[0,TOP+3.37,-9.2],w:14.6,h:15.6,px:44,paint(g){
    g.strokeStyle='#5b646c';g.lineWidth=.12;g.strokeRect(.6,.6,13.4,14.4);
    type(g,'ESP32-WROOM',7.3,3.4,1.65,'#343b42',700);type(g,'Wi-Fi + Bluetooth',7.3,5.8,1.05,'#4b545c');
    g.fillStyle='#4b545c';for(let i=0;i<9;i++)for(let j=0;j<9;j++)if((i*7+j*5+i*j)%3)g.fillRect(2+i*.42,9+j*.42,.42,.42);
    type(g,'802.11 b/g/n',10.1,10,.95,'#4b545c');type(g,'3.3 V',10.1,11.8,.95,'#4b545c');
  }},
  {part:'regulator',at:[23,TOP+1.87,-21],w:6,h:3,px:70,paint(g){type(g,'1117',3,1,1.1,'#c9cdd2');type(g,'3.3',3,2.15,.95,'#c9cdd2')}},
  {part:'capacitor',at:[24,TOP+9.72,-8.5],w:7,h:7,px:60,paint(g){
    g.fillStyle='#23262d';g.beginPath();g.arc(3.5,3.5,3.2,-1.2,1.2);g.fill();type(g,'220',2.7,2.6,1.35,'#23262d',700);type(g,'10V',2.7,4.3,1.15,'#23262d')}},
  {part:'cover',at:[0,12.83,29],w:20,h:6,px:40,paint(g){type(g,'ART',10,3,3.6,'#8d97a3',700)}}
];
/* ---------- shaders ---------- */
const VS=`#version 300 es
in vec3 p;in vec3 n;in vec2 uv;uniform mat3 R;uniform vec3 move;uniform vec4 view;uniform vec2 pan;out vec3 N;out vec2 U;
void main(){vec3 q=R*(p+move);N=R*n;U=uv;gl_Position=vec4(q.x*view.x+pan.x,(q.y-view.z)*view.y+pan.y,-q.z*view.w,1.);}`;
const FS=`#version 300 es
precision highp float;in vec3 N;in vec2 U;uniform vec4 color;uniform float metal,rough,dim,isDecal;uniform vec3 glow;uniform sampler2D tex;out vec4 o;
vec3 room(vec3 r,float g){
  float up=smoothstep(-.7-g*.4,.75+g*.4,r.y);vec3 c=mix(vec3(.16,.17,.2),vec3(.86,.9,.97),up);
  float s=.05+g*.55;
  c+=vec3(1.5)*(1.-g*.75)*smoothstep(.34+s,.34-s*.5,abs(r.x+.45))*smoothstep(.28+s,.28-s*.5,abs(r.y-.62));
  c+=vec3(.55,.62,.75)*(1.-g*.8)*smoothstep(.12+s,.12-s*.3,abs(r.x-.8));
  return c*(1.-.35*smoothstep(.12,.0,abs(r.y+.08))*(1.-g));}
void main(){
  vec4 base=color;if(isDecal>.5){base=texture(tex,U);if(base.a<.02)discard;base.rgb=pow(base.rgb/max(base.a,.001),vec3(2.2));}
  vec3 n=normalize(N);if(n.z<0.)n=-n;vec3 v=vec3(0,0,1),l=normalize(vec3(-.45,.8,.55)),h=normalize(l+v);
  float nl=max(dot(n,l),0.),nv=max(n.z,.02),f=pow(1.-nv,5.);vec3 F0=mix(vec3(.04),base.rgb,metal);
  vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*f;
  vec3 dif=base.rgb*(1.-metal)*(nl*1.05+mix(vec3(.24,.25,.28),vec3(.62,.65,.7),n.y*.5+.5));
  float a=rough*rough+.02,d=pow(max(dot(n,h),0.),2./(a*a)-1.)/(3.14*a*a);
  vec3 c=dif+room(reflect(-v,n),rough)*F+F*min(d,6.)*nl*.16+glow;
  c=pow(c/(c*.32+.8),vec3(1./2.2));
  c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*.35+vec3(.6,.64,.7),dim);
  float A=base.a;if(isDecal<.5&&A<1.)A=clamp(A+f*.5+dot(glow,vec3(.3)),0.,1.);
  o=vec4(c*A,A);}`;

export async function mount(root){
  const url='assets/demo/ART-Remote.glb',names=Object.keys(PARTS);
  root.innerHTML=`<header><b>ART Remote</b><span>Infrared hub · hardware concept</span><a download href="${url}">Download 3D model</a></header>
    <nav class="art-tools"><button data-a="explode" class="chosen">Assemble</button><label>Explode <input type="range" min="0" max="100" value="0" aria-label="Explode"></label><button data-a="learn">Learn a button</button><button data-a="send">Send a command</button><span class="art-zoom"><button data-a="out" aria-label="Zoom out">−</button><button data-a="in" aria-label="Zoom in">+</button><button data-a="reset">Reset</button></span></nav>
    <div class="art-stage"><canvas class="art-view" tabindex="0" aria-label="3D model of the ART Remote hub. Drag or use the arrow keys to rotate, hold Shift to pan."></canvas><svg aria-hidden="true"></svg><div class="art-labels"></div><p class="art-say" role="status" hidden></p></div>
    <section class="art-info"><div class="art-part" aria-live="polite"></div><div><h2>What it does</h2><ul><li>Replaces the pile of infrared remotes for TVs, soundbars and media boxes with one app.</li><li>Learns buttons from the remotes you already have, so it isn’t limited to a built-in brand list.</li><li>Handles power, volume and input switching first, the actions most devices share.</li><li>Sits on a shelf, runs from USB-C, and needs a clear line of sight to each device.</li></ul>
      <p>It’s a concept: the model shows how the parts would fit together. Devices that use only Wi-Fi or Bluetooth would need a different approach.</p></div></section>`;
  const $=s=>root.querySelector(s),canvas=$('canvas'),svg=$('svg'),labels=$('.art-labels'),slider=$('input'),say=$('.art-say');
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let yaw=-.52,pitch=.44,zoom=1,x=0,y=0,open=0,goal=0,selected='',flow=[],timer=0,frame=0,before=0,drag=null;
  labels.innerHTML=names.map((k,i)=>`<button type="button" data-part="${k}"><i>${i+1}</i><span>${PARTS[k][0]}</span></button>`).join('');
  function info(){
    const p=PARTS[selected];
    $('.art-part').innerHTML=p?`<small>Part ${names.indexOf(selected)+1} of ${names.length}</small><h2>${p[0]}</h2><b>${p[2]}</b><p>${p[3]}</p>`:
      `<h2>What’s inside</h2><p>Select a label to see what that part is and does. Drag to rotate, scroll to zoom, and hold Shift to pan.</p>`;
    labels.querySelectorAll('button').forEach(b=>{const on=b.dataset.part===selected;b.classList.toggle('chosen',on);b.setAttribute('aria-pressed',on)});
  }
  info();
  const response=await fetch(url);
  if(!response.ok)throw Error('Model unavailable');
  const model=assembly(await response.arrayBuffer());
  if(!root.isConnected)return;
  const bounds={};
  for(const m of model){
    const b=bounds[m.part]||(bounds[m.part]=[[9,9,9],[-9,-9,-9]]);
    for(let i=0;i<3;i++){b[0][i]=Math.min(b[0][i],m.min[i]);b[1][i]=Math.max(b[1][i],m.max[i])}
  }
  const gl=canvas.getContext('webgl2',{antialias:true,premultipliedAlpha:true});
  if(!gl){
    $('.art-stage').classList.add('is-flat');canvas.hidden=true;
    say.hidden=false;say.textContent='The 3D view needs WebGL 2, which is off in this browser. You can still read about each part.';
    labels.onclick=e=>{const b=e.target.closest('[data-part]');if(b){selected=b.dataset.part;info()}};
    return;
  }
  const prog=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
    const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog,s);
  }
  ['p','n','uv'].forEach((a,i)=>gl.bindAttribLocation(prog,i,a));
  gl.linkProgram(prog);gl.useProgram(prog);
  const U={};for(const k of ['R','move','view','pan','color','metal','rough','dim','isDecal','glow'])U[k]=gl.getUniformLocation(prog,k);
  function mesh(array,stride){
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,2,24]].forEach(([i,size,off])=>{if(off<stride){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride,off)}});
    return vao;
  }
  for(const m of model){m.vao=mesh(m.vertices,24);m.vertices=null}
  for(const d of DECALS){
    const [cx,cy,cz]=d.at,a=[[-1,1,0,1],[1,1,1,1],[1,-1,1,0],[-1,1,0,1],[1,-1,1,0],[-1,-1,0,0]];
    d.vao=mesh(new Float32Array(a.flatMap(([sx,sz,u,v])=>[(cx+sx*d.w/2)/1000,cy/1000,(cz+sz*d.h/2)/1000,0,1,0,u,v])),32);
    d.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,print(d.w,d.h,d.px,d.paint));gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const aniso=gl.getExtension('EXT_texture_filter_anisotropic');if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
  }
  gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);

  const ease=t=>t*t*(3-2*t),shift=k=>PARTS[k][1].map(v=>v*ease(open)/1000);
  function draw(){if(!frame)frame=requestAnimationFrame(render)}
  function render(now){
    const step=Math.min(.12,(now-(before||now))/1100);frame=0;before=now;
    if(!canvas.isConnected||!canvas.clientWidth||!canvas.clientHeight)return;
    if(open!==goal){open=calm?goal:goal>open?Math.min(goal,open+step):Math.max(goal,open-step);slider.value=open*100;if(open!==goal)draw()}
    if(open===goal)before=0;
    const cw=canvas.clientWidth,ch=canvas.clientHeight,ratio=Math.min(devicePixelRatio||1,2),e=ease(open);
    const w=Math.round(cw*ratio),h=Math.round(ch*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const wide=cw>=560,ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch);
    // px per metre, and the height the view is centred on
    const scale=Math.min((cw-(wide?290*e+40:36))/.142,(ch-24)/(.082+.152*e))*zoom,mid=.026*e*cb;
    const R=[ca,sa*sb,-sa*cb, 0,cb,sb, sa,-ca*sb,ca*cb];
    const project=(p,m)=>{const [a,b,c]=p.map((v,i)=>v+m[i]);
      return [cw/2+x+(a*ca+c*sa)*scale,ch/2+y-(a*sa*sb+b*cb-c*ca*sb-mid)*scale]};
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(U.R,false,R);gl.uniform4f(U.view,2*scale/cw,2*scale/ch,mid,2.2);gl.uniform2f(U.pan,2*x/cw,-2*y/ch);
    const focus=flow.length?flow[0][0]:selected;
    function part(k){
      gl.uniform3fv(U.move,shift(k));gl.uniform1f(U.dim,focus&&focus!==k?.55:0);
      const live=flow.length&&focus===k;
      gl.uniform3fv(U.glow,live?(k==='leds'||k==='window'||k==='receiver'?[.42,.12,.75]:[.1,.3,.12]):focus===k?[.05,.08,.14]:[0,0,0]);
    }
    const solid=m=>{part(m.part);gl.uniform4fv(U.color,m.color);gl.uniform1f(U.metal,m.metal);gl.uniform1f(U.rough,m.rough);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.count)};
    gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.isDecal,0);
    model.filter(m=>m.color[3]===1).forEach(solid);
    gl.enable(gl.BLEND);gl.depthMask(false);gl.uniform1f(U.isDecal,1);gl.uniform1f(U.metal,0);gl.uniform1f(U.rough,.55);
    for(const d of DECALS){part(d.part);gl.bindTexture(gl.TEXTURE_2D,d.tex);gl.bindVertexArray(d.vao);gl.drawArrays(gl.TRIANGLES,0,6)}
    gl.uniform1f(U.isDecal,0);
    model.filter(m=>m.color[3]<1).forEach(solid);
    gl.depthMask(true);
    annotate(project,cw,ch,wide);
  }
  function annotate(project,cw,ch,wide){
    const show=open>.55;
    labels.classList.toggle('is-on',show);svg.classList.toggle('is-on',show);labels.classList.toggle('is-small',!wide);
    if(!show)return;
    const buttons=labels.children;
    const spots=names.map((k,i)=>{
      const [a,b]=bounds[k],m=shift(k),c=a.map((v,j)=>(v+b[j])/2),mid=project(c,m);
      // big flat parts are pointed at from their edge, small ones from the middle
      const one=SETS[k]?.map(v=>v/1000);
      const ends=one?[project([-one[0],one[1],one[2]],m),project(one,m)]:WIDE.has(k)?[project([a[0],c[1],c[2]],m),project([b[0],c[1],c[2]],m)].sort((p,q)=>p[0]-q[0]):[mid,mid];
      return {k,i,mid,ends};
    });
    if(!wide){
      svg.replaceChildren();
      spots.forEach(s=>{buttons[s.i].style.transform=`translate(${s.ends[1][0]-11}px,${s.ends[1][1]-11}px)`});
      return;
    }
    // split the parts evenly between two columns, small parts by where they are
    const order=[...spots].sort((p,q)=>(WIDE.has(p.k)-WIDE.has(q.k))||p.mid[0]-q.mid[0]);
    const small=order.filter(s=>!WIDE.has(s.k)),big=order.filter(s=>WIDE.has(s.k)).sort((p,q)=>p.mid[1]-q.mid[1]);
    const left=small.slice(0,small.length/2),right=small.slice(small.length/2);
    big.forEach((s,i)=>(i%2?right:left).push(s));
    const rows=Math.max(left.length,right.length),step=Math.min(34,(ch-30)/rows),lines=[];
    [left,right].forEach((side,r)=>{
      side.sort((p,q)=>p.ends[r][1]-q.ends[r][1]);
      let prev=14-step;const ys=side.map(s=>prev=Math.max(prev+step,Math.min(ch-16,s.ends[r][1])));
      const over=ys[ys.length-1]-(ch-16);
      if(over>0)for(let i=ys.length-1,max=ch-16;i>=0;i--,max-=step)ys[i]=Math.min(ys[i],max);
      side.forEach((s,i)=>{
        const b=buttons[s.i],wd=b.offsetWidth,bx=r?cw-wd-8:8,edge=r?bx:bx+wd,[px,py]=s.ends[r],knee=edge+(r?-14:14);
        b.style.transform=`translate(${bx}px,${ys[i]-b.offsetHeight/2}px)`;
        lines.push(`<path class="${s.k===selected?'on':''}" d="M${edge} ${ys[i]}H${knee}L${px} ${py}"/><circle class="${s.k===selected?'on':''}" cx="${px}" cy="${py}" r="2.4"/>`);
      });
    });
    svg.setAttribute('viewBox',`0 0 ${cw} ${ch}`);svg.innerHTML=lines.join('');
  }
  function explode(v){goal=v;$('[data-a=explode]').textContent=v>.5?'Assemble':'Explode';draw()}
  function stop(){clearTimeout(timer);flow=[];say.hidden=true;root.querySelectorAll('[data-a=learn],[data-a=send]').forEach(b=>b.classList.remove('chosen'))}
  function run(steps){
    flow=steps;
    if(!root.isConnected)return;
    if(!steps.length){stop();draw();return}
    say.hidden=false;say.textContent=steps[0][1];draw();
    timer=setTimeout(()=>run(steps.slice(1)),4200);
  }
  root.addEventListener('click',e=>{
    const p=e.target.closest('[data-part]'),a=e.target.closest('[data-a]')?.dataset.a;
    if(p){stop();selected=selected===p.dataset.part?'':p.dataset.part;info();draw();
      // on a narrow window the labels are only numbers, so name the part in the picture
      if(selected&&labels.classList.contains('is-small')){say.hidden=false;say.textContent=PARTS[selected][0]+': '+PARTS[selected][3]}
      return}
    if(!a)return;
    if(a==='explode')explode(goal>.5?0:1);
    if(a==='in'||a==='out')magnify(a==='in'?1.25:.8);
    if(a==='reset'){stop();selected='';yaw=-.52;pitch=.44;zoom=1;x=y=0;info();explode(1)}
    if(FLOWS[a]){stop();selected='';info();e.target.closest('button').classList.add('chosen');explode(1);run(FLOWS[a])}
  });
  slider.oninput=()=>{open=goal=slider.value/100;$('[data-a=explode]').textContent=goal>.5?'Assemble':'Explode';draw()};
  function magnify(f){zoom=Math.max(.5,Math.min(6,zoom*f));draw()}
  function change(dx,dy,pan){
    if(pan){x+=dx;y+=dy}else{yaw+=dx*.01;pitch=Math.max(-1.45,Math.min(1.5,pitch+dy*.01))}
    draw();
  }
  canvas.onpointerdown=e=>{if(e.isTrusted)canvas.setPointerCapture(e.pointerId);drag=e};
  canvas.onpointermove=e=>{if(drag){change(e.clientX-drag.clientX,e.clientY-drag.clientY,e.shiftKey||drag.button===2);drag={clientX:e.clientX,clientY:e.clientY,button:drag.button}}};
  canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.002))},{passive:false});
  canvas.onkeydown=e=>{
    if(e.key==='+'||e.key==='=')return magnify(1.25);
    if(e.key==='-')return magnify(.8);
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();change(12*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),12*((e.key==='ArrowDown')-(e.key==='ArrowUp')),e.shiftKey);
  };
  canvas.addEventListener('webglcontextlost',()=>{say.hidden=false;say.textContent='The 3D view stopped. Reopen this window to start it again.'});
  const ro=new ResizeObserver(()=>{if(canvas.isConnected)draw();else{ro.disconnect();clearTimeout(timer);gl.getExtension('WEBGL_lose_context')?.loseContext()}});
  ro.observe(canvas);
  explode(0);setTimeout(()=>{if(root.isConnected)explode(1)},calm?0:700);
}
