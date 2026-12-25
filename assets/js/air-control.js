// Camera frames and gesture templates stay inside the portal.
const {guide}=await import('./air-guide.js'+new URL(import.meta.url).search);
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
// 0 = straight finger, 1 = folded: the bend at its two outer joints.
const bend=(p,i)=>{
  const angle=(a,b,c)=>{
    const u=[a.x-b.x,a.y-b.y,a.z-b.z],v=[c.x-b.x,c.y-b.y,c.z-b.z];
    return Math.acos(clamp((u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/(Math.hypot(...u)*Math.hypot(...v)||1),-1,1));
  };
  return clamp((2*Math.PI-angle(p[i],p[i+1],p[i+2])-angle(p[i+1],p[i+2],p[i+3]))/Math.PI);
};
const bones=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[0,17]];
// One Euro filter, as in the AirMouse app: steady at rest, quick on fast moves.
const low=(cutoff,dt)=>1/(1+1/(2*Math.PI*cutoff*dt));
const settings=[
  ['Close below',26,10,60],['Release above',36,15,80],['Gap zero point',0,0,80],
  ['Fine aim speed',55,10,100],['Smoothing',40,0,90],['Precision speed',20,5,80],
  ['Scroll speed',18,2,50],['Move to drag (% of palm)',35,10,90],['Hold to drag (ms)',0,0,1200],
  ['Steadiness (px)',5,0,12],['Active area (%)',50,35,150],['Double pinch (ms)',420,200,800],
  ['Snap strength (px)',35,0,80]
];
const targets=[[50,50],[12,16],[88,16],[88,84],[12,84]];
const defaults=()=>({mapping:4,v:settings.map(s=>s[1]),area:[.2,.8,.19,.78],poses:[],chords:[]});
const key='srm-air-v1';
const actions=['Island','AirMouse','Racing Trainer','Groo Money','Click','Next window','Previous window','Release'];
const average=a=>a.reduce((n,x)=>n+x,0)/a.length;
const difference=(a,b)=>average(a.map((x,i)=>Math.abs(x-b[i])));
export function mount(root){
  let prefs=defaults();
  try{prefs=JSON.parse(localStorage.getItem(key))||prefs}catch{}
  // Old calibration sampled the knuckle. Preserve poses and custom thresholds.
  if(!(prefs.mapping>=2)){
    prefs.area=defaults().area;
    if(prefs.v[10]===100)prefs.v[10]=50;
    if(prefs.v[9]===3)prefs.v[9]=5;
  }
  if(!(prefs.mapping>=3)){
    // Poses recorded before hands were measured in 3D no longer match.
    prefs.poses=[];prefs.chords=[];
  }
  if(prefs.mapping!==4){
    // Fingers now have to nearly touch, and a drag is measured in hand sizes.
    prefs.mapping=4;
    for(const i of [0,1,7])prefs.v[i]=settings[i][1];
    prefs.poses=prefs.poses.filter(p=>p.action!=='Right click');prefs.chords=prefs.chords.filter(c=>c.action!=='Right click');
  }
  settings.forEach((x,i)=>{prefs.v[i]??=x[1]});
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}};
  const tray=document.querySelector('.xp-air'),life=new AbortController();
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:life.signal,capture:true});
  const $=s=>root.querySelector(s);
  root.innerHTML=`<div class="air-live"><header><b>AirMouse</b><button id="camera">Start camera</button><button id="arm" class="chosen" disabled>Take control</button></header>
  <div class="air-layout"><div><div class="sensor"><video playsinline muted></video><canvas class="air-bones" aria-hidden="true"></canvas><small>Camera off</small><button class="air-begin">Start camera</button><i hidden></i><button class="target" hidden></button></div>
  <p class="air-msg" role="status">Video stays in your browser. Start the camera to watch, then take control of this desktop. Esc releases control.</p>
  <button id="cal">Calibrate reach</button>
  <details class="air-tune"><summary>Settings</summary><div class="tuning"></div><button id="reset">Restore defaults</button></details>
  <details><summary>Custom gestures</summary><p>Record a steady pose for 40 frames. Combine saved poses in order for a shortcut.</p>
  <input id="poseName" placeholder="Pose name" maxlength="32" aria-label="Pose name">
  <select id="action" aria-label="Pose action"><option>Shortcut only</option>${actions.map(x=>'<option>'+x+'</option>').join('')}</select>
  <button id="record">Record pose</button><input id="sequence" aria-label="Shortcut sequence" placeholder="Pose 1, Pose 2">
  <button id="bind">Save shortcut</button><div id="saved"></div></details></div><aside>${guide()}</aside></div></div>`;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)root.querySelectorAll('.air-guide svg').forEach(n=>{n.setCurrentTime(1.2);n.pauseAnimations()});
  const video=$('video'),bonesView=$('.air-bones'),label=$('small'),msg=$('.air-msg'),target=$('.target'),cam=$('#camera'),arm=$('#arm');
  const dot=document.createElement('div');dot.className='air-dot';dot.hidden=true;document.body.append(dot);
  let stream,model,armed=false,frame=0,generation=0,lastVideo=-1,previous,hand,held,box,recording;
  let x=innerWidth/2,y=innerHeight/2,lastClick=0,lastTarget,parked=false,swipeStart,cooldown=0;
  let calibration=null,custom='',since=0,fired=false,sequence=[],lastPose=0;
  let lock=null,lastTime=0,calPoint=null,seenAt=0,holdUntil=0;
  // Pointer: where the hand points, how fast, and the cursor before snapping.
  let handX=null,handY=0,speedX=0,speedY=0,rawX=0,rawY=0,aimX=x,aimY=y,restX=x,restY=y;
  let gapNow=null,gapSpeed=0,openFrames=0,straight=[],deepest=1,peak=1;
  // Steering point: the fingertip, or the knuckle while the fingers close.
  let steer=null,tipWas,knuckleWas,restGap=1,aimed=null;
  let controls=[],controlsAt=0,scroll=null,scrollAt=0,ignoreUntil=0;
  const glide={page:null,v:0,at:0,rest:0,time:0};
  const ring=document.createElement('div');ring.className='air-ring';ring.hidden=true;document.body.append(ring);
  function highlight(n){
    if(lock===n)return;
    lock?.classList.remove('air-aim');lock=n;lock?.classList.add('air-aim');
    ring.hidden=!n||n.ownerDocument===document;
  }
  function resetAim(){
    highlight(null);lastTime=0;steer=null;aimed=null;handX=null;aimX=restX=x;aimY=restY=y;gapNow=null;gapSpeed=0;
  }
  // Everything clickable on screen, in page coordinates, refreshed as it moves.
  const clickable='button,a[href],summary,[role=button],[role=tab],[role=menuitem],input[type=checkbox],select';
  function survey(now){
    if(now-controlsAt<180)return;
    controlsAt=now;controls=[];
    const phone=document.querySelector('iframe.phone__proto'),f=phone?.getBoundingClientRect();
    const scan=(doc,left,top,k,clip)=>doc.querySelectorAll(clickable).forEach(n=>{
      if(n.disabled||n.getAttribute('aria-disabled')==='true')return;
      if(doc===document&&!n.closest('#os,.clippy__bal,.air-context'))return;
      const r=n.getBoundingClientRect(),c={n,l:left+r.left*k,t:top+r.top*k,r:left+r.right*k,b:top+r.bottom*k};
      if(r.width<4||r.height<4||c.r<=clip.left||c.l>=clip.right||c.b<=clip.top||c.t>=clip.bottom)return;
      controls.push(c);
    });
    scan(document,0,0,1,{left:0,top:0,right:innerWidth,bottom:innerHeight});
    if(f?.width&&phone.contentDocument)scan(phone.contentDocument,f.left,f.top,f.width/phone.clientWidth,f);
  }
  // The control the cursor should sit on. Near ones attract; the closest wins.
  // Once held, a control lets go only when the hand has clearly left it.
  function magnet(px,py,now,enter){
    const under=hit(px,py),pull=prefs.v[12];
    if(!under||under.closest('input:not([type=checkbox]),textarea,canvas,.osw__grip'))return null;
    survey(now);
    const near=[];
    for(const c of controls){
      const dx=Math.max(c.l-px,0,px-c.r),dy=Math.max(c.t-py,0,py-c.b),d=Math.hypot(dx,dy),held=c.n===lock;
      if(d>(held?pull*1.4+3:enter?pull:0))continue;
      const w=c.r-c.l,h=c.b-c.t;
      // sit in the middle of small controls, anywhere along the inside of large ones
      const u=w>100?clamp(px,c.l+8,c.r-8):(c.l+c.r)/2,v=h>100?clamp(py,c.t+8,c.b-8):(c.t+c.b)/2;
      near.push({...c,u,v,d,held,area:w*h});
    }
    near.sort((a,b)=>a.d-b.d||a.area-b.area);
    const holding=near.find(c=>c.held),over=near[0]?.d===0&&near[0];
    // Packed buttons: being inside another one always beats holding on.
    const order=holding&&(!over||over===holding)?[holding,...near.filter(c=>c!==holding)]:near;
    const onBar=under.closest('.osw__bar,.mb,.xpsim__bar');
    for(const c of order.slice(0,4)){
      if(onBar&&c.d>3)continue;   // title bars are for grabbing
      const top=hit(c.u,c.v);
      if(top&&(top===c.n||c.n.contains(top)))return c;
    }
    return null;
  }
  function sliders(){
    $('.tuning').innerHTML=settings.map(([name,,min,max],i)=>
      `<label>${name}<output></output><input type="range" min="${min}" max="${max}" value="${prefs.v[i]}"></label>`).join('');
    $('.tuning').querySelectorAll('input').forEach((input,i)=>{
      input.oninput=()=>{
        let v=prefs.v;
        if(i===0)input.value=Math.min(+input.value,v[1]-1);
        if(i===1)input.value=Math.max(+input.value,v[0]+1);
        v[i]=+input.value;
        input.previousElementSibling.textContent=i<3?(v[i]/100).toFixed(2):v[i];
        save();
      };input.oninput();
    });
  }
  function list(){
    const saved=$('#saved');saved.replaceChildren();
    for(const group of [prefs.poses,prefs.chords])group.forEach((item,i)=>{
      const b=document.createElement('button');b.textContent='× '+item.name+' → '+item.action;
      b.onclick=()=>{group.splice(i,1);prefs.chords=prefs.chords.filter(c=>c.steps.every(n=>prefs.poses.some(p=>p.name===n)));save();list()};
      saved.append(b);
    });
  }
  sliders();list();
  $('#reset').onclick=()=>{prefs.v=defaults().v;prefs.area=defaults().area;sliders()};
  function release(){
    held?.handle?.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:42}));
    resetAim();armed=false;glide.v=0;dot.hidden=true;held=null;previous=null;swipeStart=null;box?.remove();
    tray.classList.remove('armed');arm.textContent='Take control';tray.title='AirMouse';
    msg.textContent='Control released.';
  }
  function stop(){
    generation++;release();cancelAnimationFrame(frame);model?.close();model=null;
    stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
    tray.classList.remove('tracking');cam.textContent='Start camera';arm.disabled=true;
    label.textContent='Camera off';$('.air-begin').hidden=false;lose();seenAt=0;recording=null;lastVideo=-1;$('i').hidden=true;
    endCalibration();
  }
  function dispose(){stop();life.abort();observer.disconnect();dot.remove();ring.remove()}
  const observer=new MutationObserver(()=>{if(!root.isConnected)dispose()});
  observer.observe(document.body,{childList:true,subtree:true});
  on(window,'pagehide',stop);
  on(document,'visibilitychange',()=>{if(document.hidden)stop()});
  on(window,'blur',e=>{if(e.target===window&&armed&&!document.activeElement?.matches('iframe.phone__proto'))stop()});
  on(window,'keydown',e=>{if(e.key==='Escape'&&(armed||calibration||recording)){e.stopImmediatePropagation();stop();endCalibration();recording=null}});
  on(tray,'click',e=>{if(armed){e.stopImmediatePropagation();stop()}});
  $('.air-begin').onclick=()=>cam.click();
  arm.onclick=()=>{
    if(armed)return stop();
    if(!model)return;
    resetAim();endCalibration();recording=null;armed=true;tray.classList.add('armed');tray.title='Stop AirMouse and camera';
    arm.textContent='Stop AirMouse';msg.textContent='Controlling this desktop · Esc to release';
  };
  cam.onclick=async()=>{
    if(stream||cam.textContent==='Cancel')return stop();
    const token=++generation;$('.air-begin').hidden=true;
    cam.textContent='Cancel';label.textContent='Waiting for camera…';
    try{
      const incoming=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false});
      if(token!==generation){incoming.getTracks().forEach(t=>t.stop());return}
      stream=incoming;tray.classList.add('tracking');stream.getVideoTracks()[0].onended=stop;
      video.srcObject=stream;await video.play();label.textContent='Loading hand tracking…';
      const {FilesetResolver,HandLandmarker}=await import('./vendor/hands/vision_bundle.mjs');
      const base=new URL('./vendor/hands/',import.meta.url).href;
      const files=await FilesetResolver.forVisionTasks(base.slice(0,-1));
      if(token!==generation)return;
      const detector=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:base+'hand.task'},runningMode:'VIDEO',numHands:1});
      if(token!==generation){detector.close();return}
      model=detector;arm.disabled=false;cam.textContent='Stop camera';msg.textContent='Watching only. Point at a target or calibrate your reach.';
      frame=requestAnimationFrame(loop);
    }catch(err){
      if(token!==generation)return;
      stop();root.dispatchEvent(new Event('portal-error',{bubbles:true}));msg.textContent=err.name==='NotAllowedError'?'Camera access denied. Allow it in your browser’s address bar, then try again.':'Camera or tracking unavailable. Check that no other app is using it.';
    }
  };
  function endCalibration(){calibration=null;target.hidden=true;$('#cal').textContent='Calibrate reach'}
  function next(){
    const i=calibration.length;
    if(i===5){
      const [c,a,b,d,e]=calibration;
      const w=(b.x+d.x-a.x-e.x)/2.1,h=(d.y+e.y-a.y-b.y)/2.1;
      if(w>.10&&h>.10&&Math.abs(c.x-(a.x+b.x+d.x+e.x)/4)<w*.25&&Math.abs(c.y-(a.y+b.y+d.y+e.y)/4)<h*.25){prefs.v[10]=100;sliders();prefs.area=[c.x-w/2,c.x+w/2,c.y-h/2,c.y+h/2];save();msg.textContent='Reach calibrated.'}
      else msg.textContent='Try again with the center halfway between your comfortable corners.';
      endCalibration();return;
    }
    target.hidden=false;target.textContent=i+1;target.style.left=targets[i][0]+'%';target.style.top=targets[i][1]+'%';
    msg.textContent='Point comfortably toward dot '+(i+1)+' and pinch or click the dot.';
  }
  $('#cal').onclick=()=>{
    if(calibration){endCalibration();msg.textContent='Calibration canceled.';return}
    if(!model){msg.textContent='Start the camera before calibrating.';return}
    release();calPoint=null;calibration=[];$('#cal').textContent='Cancel calibration';next();
  };
  target.onclick=()=>{if(calPoint&&calibration){calibration.push(calPoint);calPoint=null;next()}};
  $('#record').onclick=()=>{
    const name=$('#poseName').value.trim();
    if(!model||!name||name.includes(',')||prefs.poses.some(p=>p.name===name)){msg.textContent='Start camera and choose a unique pose name without commas.';return}
    release();endCalibration();recording={name,action:$('#action').value,samples:[]};msg.textContent='Hold the pose steady.';
  };
  $('#bind').onclick=()=>{
    const steps=$('#sequence').value.split(',').map(n=>n.trim()),action=$('#action').value;
    if(steps.length<2||action==='Shortcut only'||steps.some(n=>!prefs.poses.some(p=>p.name===n&&p.action==='Shortcut only'))||
      prefs.chords.some(c=>steps.slice(0,c.steps.length).every((n,i)=>n===c.steps[i]))){
      msg.textContent='Use two or more Shortcut only poses, a unique sequence and a portal action.';return
    }
    prefs.chords.push({name:steps.join(' → '),steps,action});save();list();
  };
  function poses(shape,now){
    if(recording){
      const {samples,name,action}=recording;samples.push(shape);msg.textContent='Recording '+samples.length+' / 40';
      if(samples.length===40){
        const template=shape.map((_,i)=>average(samples.map(s=>s[i])));
        const error=average(samples.map(s=>difference(s,template)));
        if(error>.1)msg.textContent='Hand moved too far. Try again.';
        else if(prefs.poses.some(p=>difference(p.template,template)<.14))msg.textContent='Too close to an existing gesture.';
        else{prefs.poses.push({name,template,action});save();list();msg.textContent='Saved '+name+' · steadiness '+Math.round(100*(1-error))+'%'}
        recording=null;
      }
      return true;
    }
    if(!armed)return false;
    const pose=prefs.poses.find(p=>difference(p.template,shape)<.1);
    if(custom!==pose?.name){custom=pose?.name;since=now;fired=false}
    if(!pose)return false;
    if(!fired&&now-since>480){
      fired=true;
      if(pose.action!=='Shortcut only')act(pose.action);
      else{
        if(now-lastPose>2500)sequence=[];
        lastPose=now;sequence.push(pose.name);
        while(sequence.length&&!prefs.chords.some(c=>sequence.every((n,i)=>c.steps[i]===n)))sequence.shift();
        const chord=prefs.chords.find(c=>c.steps.length===sequence.length&&sequence.every((n,i)=>c.steps[i]===n));
        if(chord){sequence=[];act(chord.action)}
      }
    }
    return true;
  }
  function hit(x0=x,y0=y){
    const n=document.elementFromPoint(x0,y0);
    if(!n?.matches('iframe.phone__proto')||!n.contentDocument)return n;
    const r=n.getBoundingClientRect();
    return n.contentDocument.elementFromPoint((x0-r.left)*n.clientWidth/r.width,(y0-r.top)*n.clientHeight/r.height);
  }
  const interactive='.osw__bar,button,input,select,textarea,[role=button],[role=tab],summary';
  function click(el){
    if(!el||el.closest('iframe'))return;
    if(el.ownerDocument===document&&!el.closest('#os,.air-context,.clippy__bal,.clippy'))return;
    const link=el.closest('a');
    if(link&&link.origin!==location.origin)return;
    const control=el.closest(interactive)||el;
    const win=control.closest('[data-win]');
    if(win)SRMOS.focus(win.dataset.win);
    if(control.matches('input[type=range]')){
      const r=control.getBoundingClientRect();
      control.value=+control.min+clamp((x-r.left)/r.width)*(Number(control.max||100)-control.min);
      control.dispatchEvent(new Event('input',{bubbles:true}));return;
    }
    if(control.matches('select')&&control.options.length){control.selectedIndex=(control.selectedIndex+1)%control.options.length;control.dispatchEvent(new Event('change',{bubbles:true}));return}
    control.focus?.({preventScroll:true});
    if(control.matches('.osd,.osf__row,.art-file')){
      // One pinch opens an icon. A second right after shouldn't click what opened.
      control.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,...local(control)}));
      ignoreUntil=performance.now()+450;lastTarget=null;return;
    }
    control.click?.();
    if(performance.now()-lastClick<prefs.v[11]&&lastTarget===control)
      control.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,...local(control)}));
    lastTarget=control;lastClick=performance.now();
  }
  function act(action){
    if(action==='Release')return stop();
    if(action==='Click')return click(hit());
    if(action.endsWith('window')){
      const ids=Array.from(document.querySelectorAll('.osw[data-win]'),n=>n.dataset.win);
      if(ids.length)SRMOS.open(ids[(ids.indexOf(SRMOS.front())+ids.length+(action==='Next window'?1:-1))%ids.length]);
      return;
    }
    SRMOS.open({'Island':'island','AirMouse':'air-mouse','Air Mouse':'air-mouse','Racing Trainer':'race-engineer','Groo Money':'tender','iPhone Simulator':'tender'}[action]);
  }
  // Coordinates as the element's own document sees them (the phone is a frame).
  function local(el){
    const f=el.ownerDocument===document?null:document.querySelector('iframe.phone__proto');
    if(!f)return {clientX:x,clientY:y};
    const r=f.getBoundingClientRect();
    return {clientX:(x-r.left)*f.clientWidth/r.width,clientY:(y-r.top)*f.clientHeight/r.height};
  }
  function scroller(el){
    while(el){
      const style=el.ownerDocument.defaultView.getComputedStyle(el);
      if(el.scrollHeight>el.clientHeight+1&&/auto|scroll/.test(style.overflowY))return el;
      el=el.parentElement;
    }
  }
  // Nothing to scroll under the cursor? Use the window in front.
  function frontPage(){
    const w=document.querySelector('#os.xp-sim iframe.phone__proto')?.contentDocument?.body||document.querySelector('.osw[data-win="'+SRMOS.front()+'"]');
    let best=null;
    w?.querySelectorAll('*').forEach(n=>{if(n.scrollHeight>n.clientHeight+20&&n.clientHeight>(best?.clientHeight||80)&&scroller(n)===n)best=n});
    return best;
  }
  // Runs every screen refresh, so scrolling is smooth between camera frames.
  function coast(now){
    const dt=Math.min(.05,(now-glide.time)/1000);glide.time=now;
    if(!glide.v||!glide.page?.isConnected)return;
    if(now-glide.at>70)glide.v*=Math.exp(-dt/.32);
    if(Math.abs(glide.v)<12){glide.v=0;return}
    glide.rest+=glide.v*dt;
    const step=Math.trunc(glide.rest);glide.rest-=step;
    if(step)glide.page.scrollBy({top:step,behavior:'instant'});
  }
  function drag(h){
    if(h.handle){
      const send=(type,u,v)=>h.handle.dispatchEvent(new PointerEvent(type,{bubbles:true,clientX:u,clientY:v,pointerId:42,pointerType:'mouse'}));
      if(!h.started){send('pointerdown',h.x,h.y);h.started=true}
      send('pointermove',x,y);
    }else if(h.el?.matches('input[type=range]'))click(h.el);
    else if(h.el&&(h.el.ownerDocument!==document||h.el.closest('.osw,.isl'))){
      // Inside a window or the phone: grab the page and pull it, like a touch.
      h.page??=scroller(h.el)||null;
      if(h.page)h.page.scrollTop-=y-(h.lastY??h.y);
      h.lastY=y;
    }else{
      if(!box?.isConnected){box=document.createElement('div');box.className='air-box';document.body.append(box)}
      const l=Math.min(h.x,x),t=Math.min(h.y,y),r=Math.max(h.x,x),b=Math.max(h.y,y);
      Object.assign(box.style,{left:l+'px',top:t+'px',width:r-l+'px',height:b-t+'px'});
      document.querySelectorAll('.osd').forEach(n=>{
        const a=n.getBoundingClientRect();n.classList.toggle('air-selected',a.right>l&&a.left<r&&a.bottom>t&&a.top<b);
      });
    }
  }
  function sketch(points,closed){
    const c=bonesView.getContext('2d'),w=bonesView.clientWidth,h=bonesView.clientHeight;
    if(bonesView.width!==w||bonesView.height!==h){bonesView.width=w;bonesView.height=h}
    c.clearRect(0,0,w,h);
    if(!points)return;
    // the video is cropped to fill the box, so the drawing is too
    const scale=Math.max(w/video.videoWidth,h/video.videoHeight),
      px=p=>(w-video.videoWidth*scale)/2+p.x*video.videoWidth*scale,
      py=p=>(h-video.videoHeight*scale)/2+p.y*video.videoHeight*scale;
    c.lineWidth=3;c.lineCap=c.lineJoin='round';c.strokeStyle=closed?'#08d585':'#7affd1cc';
    for(const chain of bones){c.beginPath();chain.forEach(i=>c.lineTo(px(points[i]),py(points[i])));c.stroke()}
    c.fillStyle='#fff';
    for(const i of [4,8,12,16,20]){c.beginPath();c.arc(px(points[i]),py(points[i]),4,0,7);c.fill()}
  }
  function lose(){
    custom='';sequence=[];resetAim();calPoint=null;straight=[];
    held?.handle?.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:42}));
    held=null;hand=null;previous=null;swipeStart=null;scroll=null;box?.remove();dot.hidden=true;$('i').hidden=true;sketch(null);
  }
  function track(result,now){
    const points=result?.landmarks[0];
    if(!points){
      // A frame or two without a hand is normal. Keep hold through it.
      if(hand&&now-seenAt<250)return;
      if(hand||!seenAt){lose();seenAt=now}
      label.textContent=now-seenAt>3500?'No hand yet. Hold it up, about an arm’s length away':'Waiting for hand';return;
    }
    seenAt=now;
    hand=points.map(p=>({x:1-p.x,y:p.y}));
    // Measure the hand in 3D, so leaning, tilting or pointing at the camera
    // doesn't change what counts as a pinch or a straight finger.
    const ratio=video.videoWidth/video.videoHeight||4/3;
    const body=result.worldLandmarks?.[0]||points.map(p=>({x:p.x*ratio,y:p.y,z:p.z*ratio}));
    const p=hand,v=prefs.v,knuckles={x:(body[5].x+body[13].x)/2,y:(body[5].y+body[13].y)/2,z:(body[5].z+body[13].z)/2};
    const palm=Math.max(1e-4,dist(body[0],knuckles)),dt=clamp(now-(lastTime||now-33),8,65)/1000;
    lastTime=now;
    const curl=[5,9,13,17].map(i=>bend(body,i));
    const up=straight=curl.map((c,i)=>c<(straight[i]?.42:.34));
    const [index,two,ring,pinky]=up,fist=curl.every(c=>c>.55);
    const gap=dist(body[4],body[8])/palm;
    if(gapNow!==null)gapSpeed+=((gap-gapNow)/dt-gapSpeed)*.5;
    gapNow=gap;peak=Math.max(gap,peak-(peak-gap)*Math.min(1,dt/1.5));
    const last=previous;
    let pinch;
    if(last?.pinch){
      // Let go as soon as the fingers part, measured from their closest point.
      deepest=Math.min(deepest,gap);
      pinch=gap<clamp(deepest+.09,v[0]/100+.02,v[1]/100+.06);
      if(!pinch&&++openFrames<2)pinch=true;   // one loose frame doesn't count
      else if(pinch)openFrames=0;
    }else{
      // Fingers touching, or closed as far as they go: some hands and angles
      // never read as low as a real touch.
      const stopped=!scroll&&gap<v[0]/100+.07&&gap<peak*.55&&gapSpeed>-.35;
      pinch=!fist&&curl[0]<.92&&(gap<v[0]/100||stopped);
      if(pinch){deepest=gap;openFrames=0}
    }
    previous={pinch};
    const size=Math.max(.04,Math.hypot((p[9].x-p[0].x)*ratio,p[9].y-p[0].y));   // the hand in the picture
    const shows={Point:'move',Pinch:'click',Precision:'slow',Parked:'park','Switch windows':'swipe'};
    const lit=s=>{const g=shows[s]||(s==='Scroll up'?'up':/^Scroll/.test(s)?'down':/^Drag|^Move window|^Pull/.test(s)?'drag':'');
      if(root.dataset.g!==g){root.dataset.g=g;root.querySelectorAll('.air-guide li').forEach(n=>n.classList.toggle('is-on',n.dataset.g===g))}};
    const show=s=>{lit(s);label.textContent=s+' · gap '+Math.max(0,gap-v[2]/100).toFixed(2)};
    sketch(p,pinch);
    $('i').hidden=!calibration;$('i').style.left=p[8].x*100+'%';$('i').style.top=p[8].y*100+'%';
    if(calibration){if(!pinch&&gapSpeed>-1)calPoint=p[8];show('Calibrate');if(last&&!last.pinch&&pinch)target.click();return}
    if(poses([4,8,12,16,20].flatMap(i=>[dist(body[0],body[i])/palm,dist(body[4],body[i])/palm]),now)){
      held?.handle?.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:42}));
      held=null;box?.remove();show('Custom pose');return;
    }
    if(!armed){show(pinch?'Pinch':fist?'Fist':'Watching');return}
    const [l,r,t,b]=prefs.area;
    const map=(n,a,z)=>clamp(.5+(n-(a+z)/2)/(z-a)*100/v[10]);
    const ax=p[5].x*innerWidth*100/((r-l)*v[10]),ay=p[5].y*innerHeight*100/((b-t)*v[10]);
    const fine=index&&pinky&&!two&&!ring;
    if(!held&&!pinch&&fist){highlight(null);parked=true;swipeStart=null;show('Parked');return}
    if(parked){parked=false;previous=null;resetAim()}
    if(!held&&up.every(Boolean)&&!pinch&&gapNow>.6){
      // how far the palm moved in the last half second, wherever it started
      (swipeStart??=[]).push({x:p[9].x,time:now});
      while(now-swipeStart[0].time>480)swipeStart.shift();
      const delta=p[9].x-swipeStart[0].x;
      if(Math.abs(delta)>.20&&now>cooldown){act(delta<0?'Next window':'Previous window');cooldown=now+800;swipeStart=null}
      handX=null;highlight(null);show('Switch windows');return;
    }
    swipeStart=null;
    // Two fingers scroll like a trackpad: the page follows them and glides on.
    const together=dist(body[8],body[12])<palm*.62;
    const twoUp=scroll?curl[0]<.55&&curl[1]<.55&&!(ring&&pinky):index&&two&&!ring&&!pinky&&!pinch&&together;
    if(twoUp)scrollAt=now;
    if(!held&&(twoUp||scroll&&!pinch&&now-scrollAt<280)){
      const at=(p[8].y+p[12].y)/2/size;
      if(!scroll){scroll={page:scroller(hit())||frontPage(),at,v:0,dir:0,peak:0,travel:0,back:0,moved:now,began:now};glide.v=0}
      const g=scroll;
      if(now-g.began<140)g.at=at;   // raising the fingers isn't a swipe
      const dy=twoUp?at-g.at:0;
      if(twoUp){g.at=at;g.v+=(clamp(dy/dt,-14,14)-g.v)*.55}
      const speed=Math.abs(g.v),d=Math.sign(g.v);
      if(twoUp&&speed>.5){
        // After a flick the hand comes back to where it started. That isn't a
        // scroll the other way, until it goes further back than it came.
        if(g.dir&&d!==g.dir){
          if(speed>.8)g.back+=Math.abs(dy);
          if(g.peak<1.5||now-g.moved>900||g.back>g.travel*1.25+.1){g.dir=d;g.peak=g.travel=g.back=0}
        }else if(g.back&&speed>1.1){g.travel=g.back=g.peak=0}   // a new swipe, not a tremor
        g.dir||=d;g.moved=now;
        if(d===g.dir){
          g.peak=Math.max(g.peak,speed);g.travel+=Math.abs(dy);
          glide.page=g.page;glide.at=now;glide.v=-g.v*v[6]*20*(1+Math.min(1,speed/6));
        }
      }
      steer=null;handX=null;highlight(null);
      show(Math.abs(glide.v)<20?'Scroll':glide.v>0?'Scroll down':'Scroll up');return;
    }
    if(scroll){scroll=null;resetAim()}
    if(!held&&last&&pinch&&!last.pinch){
      if(aimed){x=aimX=restX=aimed.x;y=aimY=restY=aimed.y;highlight(aimed.lock?.isConnected?aimed.lock:null)}
      const pointed=hit();
      const el=lock?.contains(pointed)?lock:pointed,bar=el?.closest('.osw__bar');
      if(now<ignoreUntil)return;
      glide.v=0;
      held={el,clickOnly:!!el?.closest('button:not(.art-file),a,summary,select,input[type=checkbox]'),handle:el?.closest('.osw__bar,.osw__grip,.art-view,.art-file'),bar,x,y,kx:p[5].x,ky:p[5].y,start:now};
    }
    dot.hidden=false;
    if(held){
      const h=held;
      // How far the hand itself has gone, in hand sizes: the same near or far.
      const gone=Math.hypot((p[5].x-h.kx)*ratio,p[5].y-h.ky)/size;
      if(!pinch){
        if(h.started)h.handle.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:x,clientY:y,pointerId:42}));
        held=null;box?.remove();
        resetAim();holdUntil=now+140;
        if(!h.drag&&h.el?.isConnected){show('Pinch');click(h.el)}
      }else if(!h.clickOnly&&(h.drag||gone>v[7]/100*(h.bar?.6:1)&&now-h.start>=80||(v[8]&&now-h.start>=v[8]))){
        // Start from here, so the window doesn't jump by the distance it took.
        if(!h.drag){h.drag=true;h.ax=ax;h.ay=ay}
        const ease=1-Math.pow(.48,dt/.033);
        highlight(null);x=clamp(x+ease*(h.x+ax-h.ax-x),0,innerWidth-1);y=clamp(y+ease*(h.y+ay-h.ay-y),0,innerHeight-1);
        drag(h);show(h.bar?'Move window':h.page?'Pull page':'Drag');
      }else show('Pinch');
    }else if(!pinch){
      point(p[8],p[5],{map,l,r,t,b,fine,dt,now,size,ratio});
      show(fine?'Precision':'Point');
    }
    dot.classList.toggle('pinch',!!held);
    dot.style.left=x+'px';dot.style.top=y+'px';
  }
  function point(tip,knuckle,{map,l,r,t,b,fine,dt,now,size,ratio}){
    const v=prefs.v;
    // How open the hand usually is while aiming. It adapts, but not to a pinch.
    if(gapNow>restGap)restGap+=(gapNow-restGap)*.3;
    else if(Math.abs(gapSpeed)<.2)restGap+=(gapNow-restGap)*Math.min(1,dt/1.2);
    // 1 = fingers open, the fingertip steers. 0 = closing, the knuckle does:
    // it hardly moves in a pinch, however slow the pinch is.
    const open=clamp((gapNow/restGap-.62)/.3);
    if(!steer)steer={...tip};
    else{
      steer.x+=open*(tip.x-tipWas.x)+(1-open)*(knuckle.x-knuckleWas.x);
      steer.y+=open*(tip.y-tipWas.y)+(1-open)*(knuckle.y-knuckleWas.y);
    }
    tipWas=tip;knuckleWas=knuckle;
    if(open>.95)aimed=null;
    else if(!aimed&&open<.9)aimed={x,y,lock,kx:knuckle.x,ky:knuckle.y};
    const tx=map(steer.x,l,r)*(innerWidth-1),ty=map(steer.y,t,b)*(innerHeight-1);
    if(handX===null){handX=rawX=tx;handY=rawY=ty;speedX=speedY=0}
    const a=low(1,dt);
    speedX+=((tx-rawX)/dt-speedX)*a;speedY+=((ty-rawY)/dt-speedY)*a;rawX=tx;rawY=ty;
    const cutoff=Math.pow(2,(40-v[4])/25)+.03*Math.hypot(speedX,speedY),k=low(cutoff,dt);
    const mx=(tx-handX)*k,my=(ty-handY)*k;
    handX+=mx;handY+=my;
    const speed=Math.hypot(mx,my)/dt,fast=clamp((speed-250)/550);
    // Closing on a target keeps the cursor there, unless the whole hand leaves.
    if(aimed){
      if(Math.hypot((knuckle.x-aimed.kx)*ratio,knuckle.y-aimed.ky)/size<.2){aimX=restX=aimed.x;aimY=restY=aimed.y;return}
      aimed=null;restGap=gapNow;
    }
    if(now<holdUntil)return;
    // Fast movement also brings the steering point back to the fingertip.
    if(open===1){const k=(1-Math.exp(-6*dt))*fast;steer.x+=(tip.x-steer.x)*k;steer.y+=(tip.y-steer.y)*k}
    // Slow movement is scaled down for aim; fast movement is 1:1 and brings
    // the cursor back under the hand. At a screen edge it always catches up.
    const slow=fine?v[5]/100:v[3]/100,gain=fine?slow:slow+(1-slow)*fast;
    const edge=u=>u<=1?1:0,atX=edge(tx)||edge(innerWidth-1-tx),atY=edge(ty)||edge(innerHeight-1-ty);
    aimX+=mx*gain;aimY+=my*gain;
    const pull=1-Math.exp(-5*dt);
    if(!fine){aimX+=(handX-aimX)*pull*Math.max(fast,atX);aimY+=(handY-aimY)*pull*Math.max(fast,atY)}
    aimX=clamp(aimX,0,innerWidth-1);aimY=clamp(aimY,0,innerHeight-1);
    // The cursor sits still inside a small circle that closes up at speed.
    const reach=1+(v[9]-1)*(1-clamp((speed-60)/340)),ox=aimX-restX,oy=aimY-restY,far=Math.hypot(ox,oy);
    if(far>reach){restX+=ox*(1-reach/far);restY+=oy*(1-reach/far)}
    x=clamp(restX,0,innerWidth-1);y=clamp(restY,0,innerHeight-1);
    if(atX&&Math.abs(x-tx)<10)x=tx;
    if(atY&&Math.abs(y-ty)<10)y=ty;
    const snap=!(atX&&atY)&&!fine&&speed<900&&magnet(x,y,now,speed<420);
    highlight(snap?.n||null);
    if(snap){
      x=snap.u;y=snap.v;
      if(!ring.hidden)Object.assign(ring.style,{left:snap.l+'px',top:snap.t+'px',width:snap.r-snap.l+'px',height:snap.b-snap.t+'px'});
    }
    const el=hit();
    el?.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',bubbles:true,...local(el)}));
  }
  let errors=0;
  function loop(now){
    if(!model)return;
    coast(now);
    if(video.readyState>=2&&video.currentTime!==lastVideo){
      lastVideo=video.currentTime;
      try{track(model.detectForVideo(video,now),now);errors=0}
      catch(err){track(null,now);if(++errors>=5){stop();msg.textContent='Tracking stopped. Restart the camera to retry.';console.warn(err);return}}
    }
    frame=requestAnimationFrame(loop);
  }
}
