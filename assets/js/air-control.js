// Camera frames and gesture templates stay inside the portal.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const settings=[
  ['Close below',35,10,80],['Release above',44,15,95],['Gap zero point',0,0,80],
  ['Fine aim speed',55,10,100],['Smoothing',40,0,90],['Precision speed',20,5,80],
  ['Scroll speed',18,2,50],['Move to drag (px)',24,8,100],['Hold to drag (ms)',0,0,1200],
  ['Steadiness (px)',5,0,12],['Active area (%)',50,35,150],['Double pinch (ms)',420,200,800]
];
const targets=[[50,50],[12,16],[88,16],[88,84],[12,84]];
const defaults=()=>({mapping:2,v:settings.map(s=>s[1]),area:[.2,.8,.19,.78],poses:[],chords:[]});
const key='srm-air-v1';
const actions=['Island','AirMouse','Racing Trainer','Groo Money','Click','Right click','Next window','Previous window','Release'];
const average=a=>a.reduce((n,x)=>n+x,0)/a.length;
const difference=(a,b)=>average(a.map((x,i)=>Math.abs(x-b[i])));
export function mount(root,back){
  let prefs=defaults();
  try{prefs=JSON.parse(localStorage.getItem(key))||prefs}catch{}
  // Old calibration sampled the knuckle. Preserve poses and custom thresholds.
  if(prefs.mapping!==2){
    prefs.mapping=2;prefs.area=defaults().area;
    if(prefs.v[10]===100)prefs.v[10]=50;
    if(prefs.v[9]===3)prefs.v[9]=5;
  }
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}};
  const tray=document.querySelector('.xp-air'),life=new AbortController();
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:life.signal,capture:true});
  const $=s=>root.querySelector(s);
  root.innerHTML=`<div class="air-live"><header><b>AirMouse</b><button id="preview">Simulated preview</button>
  <button id="camera">Start camera</button><button id="arm" class="chosen" disabled>Take control</button></header>
  <div class="air-layout"><div><div class="sensor"><video playsinline muted></video><small>Camera off</small><i hidden></i><button class="target" hidden></button></div>
  <p class="air-msg" role="status">Video stays in your browser. Start the camera to watch, then take control of this desktop. Esc releases control.</p>
  <button id="cal">Calibrate reach</button> <button id="reset">Restore defaults</button>
  <div class="tuning"></div></div><aside><h2>Air controls</h2>
  <p>Rest your elbow and point with your index finger. A smaller active area needs less movement. A blue outline marks the target. Pinch once to click or twice to double-click. Hold and move to drag.</p>
  <p>Thumb + middle opens a menu. Pinch both fingers on a title bar to move the window.</p>
  <p>Point two fingers up or down to scroll. Index + pinky slows the cursor. Make a fist to park.</p>
  <p>Sweep an open palm sideways to switch windows. The hand by the clock releases control or brings this window back.</p>
  <details><summary>Custom gestures</summary><p>Record a steady pose for 40 frames. Combine saved poses in order for a shortcut.</p>
  <input id="poseName" placeholder="Pose name" maxlength="32" aria-label="Pose name">
  <select id="action" aria-label="Pose action"><option>Shortcut only</option>${actions.map(x=>'<option>'+x+'</option>').join('')}</select>
  <button id="record">Record pose</button><input id="sequence" aria-label="Shortcut sequence" placeholder="Pose 1, Pose 2">
  <button id="bind">Save shortcut</button><div id="saved"></div></details></aside></div></div>`;
  const video=$('video'),label=$('small'),msg=$('.air-msg'),target=$('.target'),cam=$('#camera'),arm=$('#arm');
  const dot=document.createElement('div');dot.className='air-dot';dot.hidden=true;document.body.append(dot);
  let stream,model,armed=false,frame=0,generation=0,lastVideo=-1,previous,hand,held,menu,box,recording;
  let x=innerWidth/2,y=innerHeight/2,lastClick=0,lastTarget,parked=false,swipeStart,cooldown=0;
  let calibration=null,custom='',since=0,fired=false,sequence=[],lastPose=0;
  let smoothX=x,smoothY=y,lock=null,lastTime=0,calPoint=null;
  const history=[];
  function highlight(n){
    if(lock===n)return;
    lock?.classList.remove('air-aim');lock=n;lock?.classList.add('air-aim');
  }
  function resetAim(){
    history.length=0;highlight(null);lastTime=0;smoothX=x;smoothY=y;
  }
  // Sample only visible, enabled controls near the filtered cursor. Never feed
  // a snapped coordinate back into the motion filter.
  function magnet(px,py){
    const selector='button,a[href],summary,[role=button],[role=tab],[role=menuitem],input[type=checkbox],select';
    const at=(u,v)=>document.elementFromPoint(u,v);
    const from=n=>n?.closest(selector);
    const under=at(px,py);
    if(!under||under.closest('iframe,input:not([type=checkbox]),textarea,canvas,.osw__grip'))return null;
    function candidate(n){
      if(!n||n.matches(':disabled,[aria-disabled=true]')||!n.closest('#os,.clippy__bal,.air-context'))return;
      const r=n.getBoundingClientRect(),u=r.left+r.width/2,v=r.top+r.height/2;
      if(!r.width||!r.height||from(at(u,v))!==n)return;
      const dx=Math.max(0,Math.abs(px-u)-r.width/2),dy=Math.max(0,Math.abs(py-v)-r.height/2);
      return {n,u,v,r,d:Math.hypot(dx,dy)};
    }
    const direct=candidate(from(under));
    const prior=lock?.isConnected&&candidate(lock);
    if(prior&&prior.d<=3&&(!direct||direct.n===lock||direct.n.parentElement===lock.parentElement))return prior;
    if(direct)return direct;
    if(under.closest('.osw__bar,.mb,.xpsim__bar'))return null;
    let best=null;
    for(const [a,b] of [[7,0],[-7,0],[0,7],[0,-7],[5,5],[-5,5],[5,-5],[-5,-5]]){
      const c=candidate(from(at(px+a,py+b)));
      if(c&&c.d<=7&&!c.n.closest('.osw__bar,.mb,.xpsim__bar')&&(!best||c.d<best.d))best=c;
    }
    return best;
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
    resetAim();armed=false;dot.hidden=true;held=null;previous=null;swipeStart=null;box?.remove();menu?.remove();
    tray.classList.remove('armed');arm.textContent='Take control';tray.title='AirMouse';
    msg.textContent='Control released.';
  }
  function stop(){
    generation++;release();cancelAnimationFrame(frame);model?.close();model=null;
    stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;
    tray.classList.remove('tracking');cam.textContent='Start camera';arm.disabled=true;
    label.textContent='Camera off';hand=null;recording=null;lastVideo=-1;$('i').hidden=true;
    endCalibration();
  }
  function dispose(){stop();life.abort();observer.disconnect();dot.remove()}
  const observer=new MutationObserver(()=>{if(!root.isConnected)dispose()});
  observer.observe(document.body,{childList:true,subtree:true});
  on(window,'pagehide',stop);
  on(document,'visibilitychange',()=>{if(document.hidden)stop()});
  on(window,'blur',e=>{if(e.target===window&&armed&&!document.activeElement?.matches('iframe.phone__proto'))stop()});
  on(window,'keydown',e=>{if(e.key==='Escape'&&(armed||calibration||recording)){e.stopImmediatePropagation();stop();endCalibration();recording=null}});
  on(tray,'click',e=>{if(armed){e.stopImmediatePropagation();stop()}});
  $('#preview').onclick=()=>{dispose();back()};
  arm.onclick=()=>{
    if(armed)return stop();
    if(!model)return;
    resetAim();endCalibration();recording=null;armed=true;tray.classList.add('armed');tray.title='Stop AirMouse and camera';
    arm.textContent='Stop AirMouse';msg.textContent='Controlling this desktop · Esc to release';
  };
  cam.onclick=async()=>{
    if(stream||cam.textContent==='Cancel')return stop();
    const token=++generation;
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
      stop();root.dispatchEvent(new Event('portal-error',{bubbles:true}));msg.textContent=err.name==='NotAllowedError'?'Camera access denied. Allow access or use the simulated preview.':'Camera or tracking unavailable. Try the simulated preview.';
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
  function hit(){
    const n=document.elementFromPoint(x,y);
    if(!n?.matches('iframe.phone__proto')||!n.contentDocument)return n;
    const r=n.getBoundingClientRect();
    return n.contentDocument.elementFromPoint((x-r.left)*n.clientWidth/r.width,(y-r.top)*n.clientHeight/r.height);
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
    if(control.matches('.osd,.art-file')&&innerWidth>760)
      control.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
    else control.click?.();
    if(performance.now()-lastClick<prefs.v[11]&&lastTarget===control)
      control.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,clientX:x,clientY:y}));
    lastTarget=control;lastClick=performance.now();
  }
  function context(el){
    el?.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y}));
  }
  on(document,'pointerdown',e=>{if(!menu?.contains(e.target))menu?.remove()});
  function act(action){
    if(action==='Release')return stop();
    if(action==='Click')return click(hit());
    if(action==='Right click')return context(hit());
    if(action.endsWith('window')){
      const ids=Array.from(document.querySelectorAll('.osw[data-win]'),n=>n.dataset.win);
      if(ids.length)SRMOS.open(ids[(ids.indexOf(SRMOS.front())+ids.length+(action==='Next window'?1:-1))%ids.length]);
      return;
    }
    SRMOS.open({'Island':'island','AirMouse':'air-mouse','Air Mouse':'air-mouse','Racing Trainer':'race-engineer','Groo Money':'tender','iPhone Simulator':'tender'}[action]);
  }
  function drag(h,dx,dy){
    if(h.handle){
      const send=(type,u,v)=>h.handle.dispatchEvent(new PointerEvent(type,{bubbles:true,clientX:u,clientY:v,pointerId:42,pointerType:'mouse'}));
      if(!h.started){send('pointerdown',h.x,h.y);h.started=true}
      send('pointermove',x,y);
    }else if(h.el?.matches('input[type=range]'))click(h.el);
    else{
      if(!box?.isConnected){box=document.createElement('div');box.className='air-box';document.body.append(box)}
      const l=Math.min(h.x,x),t=Math.min(h.y,y),r=Math.max(h.x,x),b=Math.max(h.y,y);
      Object.assign(box.style,{left:l+'px',top:t+'px',width:r-l+'px',height:b-t+'px'});
      document.querySelectorAll('.osd').forEach(n=>{
        const a=n.getBoundingClientRect();n.classList.toggle('air-selected',a.right>l&&a.left<r&&a.bottom>t&&a.top<b);
      });
    }
  }
  function track(points,now){
    if(!points){
      custom='';sequence=[];resetAim();calPoint=null;
      held?.handle?.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:42}));
      held=null;hand=null;previous=null;swipeStart=null;box?.remove();dot.hidden=true;$('i').hidden=true;
      label.textContent='Waiting for hand';return;
    }
    hand=points.map(p=>({x:1-p.x,y:p.y}));
    const p=hand,v=prefs.v,palm=Math.max(.03,dist(p[0],p[9]));
    const gap=dist(p[4],p[8])/palm,mid=dist(p[4],p[12])/palm;
    const pinch=gap<(previous?.pinch?v[1]:v[0])/100,middle=mid<(previous?.middle?v[1]:v[0])/100;
    const last=previous;previous={pinch,middle};
    const up=[8,12,16,20].map(i=>dist(p[i],p[0])>dist(p[i-2],p[0])*1.16);
    const [index,two,ring,pinky]=up;
    const show=s=>label.textContent=s+' · gap '+Math.max(0,gap-v[2]/100).toFixed(2);
    $('i').hidden=false;$('i').style.left=p[8].x*100+'%';$('i').style.top=p[8].y*100+'%';
    if(calibration){if(!pinch)calPoint=p[8];show('Calibrate');if(last&&!last.pinch&&pinch)target.click();return}
    if(poses([4,8,12,16,20].flatMap(i=>[dist(p[0],p[i])/palm,dist(p[4],p[i])/palm]),now)){
      held?.handle?.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:42}));
        held=null;box?.remove();show('Custom pose');return;
    }
    if(!armed){show('Watching');return}
    const [l,r,t,b]=prefs.area;
    const map=(n,a,z)=>clamp(.5+(n-(a+z)/2)/(z-a)*100/v[10]);
    const ax=p[5].x*innerWidth*100/((r-l)*v[10]),ay=p[5].y*innerHeight*100/((b-t)*v[10]);
    const fine=index&&pinky&&!two&&!ring;
    if(!held&&!pinch&&!middle&&!up.some(Boolean)){highlight(null);parked=true;swipeStart=null;show('Parked');return}
    if(parked){parked=false;previous=null;resetAim()}
    if(!held&&up.every(Boolean)&&!pinch&&!middle){
      if(!swipeStart||now-swipeStart.time>480)swipeStart={x:p[9].x,time:now};
      const delta=p[9].x-swipeStart.x;
      if(Math.abs(delta)>.20&&now>cooldown){act(delta<0?'Next window':'Previous window');cooldown=now+800;swipeStart=null}
      highlight(null);show('Switch windows');return;
    }
    swipeStart=null;
    if(!held&&index&&two&&!ring&&!pinky&&!pinch&&!middle&&dist(p[8],p[12])<palm*.58){
      const tilt=(p[8].y-p[6].y)/palm;
      let el=hit();
      while(el&&el.scrollHeight<=el.clientHeight)el=el.parentElement;
      if(el&&Math.abs(tilt)>.22)el.scrollTop+=tilt*v[6];
      highlight(null);show('Scroll');return;
    }
    if(!held&&last&&((pinch&&!last.pinch)||(middle&&!last.middle))){
      const pointed=hit();
      const el=lock?.contains(pointed)?lock:pointed,bar=el?.closest('.osw__bar'),w=bar?.closest('.osw');
      held={el,clickOnly:!!el?.closest('button:not(.osd,.art-file,.osf__row),a,summary,select,input[type=checkbox]'),handle:el?.closest('.osw__bar,.osw__grip,.osd,.art-view,.art-file,.osf__row'),bar,x,y,ax,ay,left:w?.offsetLeft,top:w?.offsetTop,start:now,right:!pinch,both:pinch&&middle};
    }
    dot.hidden=false;
    if(held){
      const h=held,dx=ax-h.ax,dy=ay-h.ay;
      h.both ||= pinch&&middle;
      if(h.both?(!pinch||!middle):h.right?!middle:!pinch){
        if(h.started)h.handle.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:x,clientY:y,pointerId:42}));
        held=null;box?.remove();
        resetAim();if(!h.drag&&!h.both&&h.el?.isConnected){if(h.right)context(h.el);else click(h.el)}
      }else if(h.both&&!h.bar)show('Aim at a title bar');
      else if(!h.clickOnly&&(!h.right||h.both)&&(h.drag||Math.hypot(dx,dy)>Math.max(v[7],innerWidth*.018)&&now-h.start>=50||(v[8]&&now-h.start>=v[8]))){
        h.drag=true;highlight(null);x=clamp(x+.52*(h.x+dx-x),0,innerWidth-1);y=clamp(y+.52*(h.y+dy-y),0,innerHeight-1);
        drag(h,dx,dy);show(h.bar?'Move window':'Drag');
      }else show(h.right?'Right click':'Pinch');
    }else if(!pinch&&!middle){
      history.push(p[8]);if(history.length>3)history.shift();
      const mid=k=>history.map(point=>point[k]).sort((a,b)=>a-b)[Math.floor(history.length/2)];
      const tx=map(mid('x'),l,r)*(innerWidth-1),ty=map(mid('y'),t,b)*(innerHeight-1);
      const delta=Math.hypot(tx-smoothX,ty-smoothY);
      const dt=lastTime?clamp(now-lastTime,8,65):33;lastTime=now;
      const gain=fine?v[5]/100:v[3]/100;
      const fast=clamp((delta-12)/Math.max(78,innerWidth*.08));
      const alpha=1-Math.pow(1-(1-v[4]/100)*(gain*.46+(1-gain*.46)*fast),dt/33);
      if(delta>v[9]){
        smoothX+=(tx-smoothX)*alpha;smoothY+=(ty-smoothY)*alpha;
      }
      x=clamp(smoothX,0,innerWidth-1);y=clamp(smoothY,0,innerHeight-1);
      if(tx===0||tx===innerWidth-1){if(Math.abs(x-tx)<10)x=tx}
      if(ty===0||ty===innerHeight-1){if(Math.abs(y-ty)<10)y=ty}
      const corner=(x===0||x===innerWidth-1)&&(y===0||y===innerHeight-1);
      const snap=!corner&&!fine&&delta<Math.max(lock?42:26,innerWidth*.018)&&magnet(x,y);
      highlight(snap?.n||null);
      if(snap){
        x=snap.r.width>100?clamp(x,snap.r.left+6,snap.r.right-6):snap.u;
        y=snap.v;
      }
      const el=hit();
      el?.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse',clientX:x,clientY:y,bubbles:true}));
      show(fine?'Precision':'Point');
    }
    dot.classList.toggle('pinch',!!held);
    dot.style.left=x+'px';dot.style.top=y+'px';
  }
  let errors=0;
  function loop(now){
    if(!model)return;
    if(video.readyState>=2&&video.currentTime!==lastVideo){
      lastVideo=video.currentTime;
      try{track(model.detectForVideo(video,now).landmarks[0],now);errors=0}
      catch(err){track(null,now);if(++errors>=5){stop();msg.textContent='Tracking stopped. Restart the camera to retry.';console.warn(err);return}}
    }
    frame=requestAnimationFrame(loop);
  }
}
