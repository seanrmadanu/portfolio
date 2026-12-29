// Only the five calibration medians persist in this tab. No camera frames or gaze history.
function groveEyes({video, pause, say}) {
 const get=id=>document.getElementById(id)
 const toggle=get('eyes'), dialog=get('calibration'), dot=get('targetDot'), status=get('eyeStatus')
 const redo=get('redoEyes'),storageKey='grove-eye-map-v1'
 const points=[[0,0],[-1,-1],[1,-1],[1,1],[-1,1]]
 let model, generation=0, samples=[], readings=[], transform, start, last=0, seen=0, frame=-1
 let recent=[],x=0,y=0,candidate=-1,since=0
 function clear(){
  recent=[];x=y=0; candidate=-1; seen=0
 }
 function stop(message){
  generation++
  model?.close(); model=null; transform=null
  samples=[]; readings=[]; clear()
  if(dialog.open)dialog.close()
  toggle.setAttribute('aria-pressed','false')
  redo.hidden=true;toggle.textContent='Eye tracking'
  if(message)say(message)
 }
 function next(now){
  const [u,v]=points[readings.length]
  dot.style.left=(50+36*u)+'%'; dot.style.top=(50+32*v)+'%'
  status.textContent='Look at the dot · '+(readings.length+1)+' of 5'
  samples=[]; start=now
 }
 function restore(){
  try{
   const saved=JSON.parse(sessionStorage.getItem(storageKey))
   if(Array.isArray(saved)&&saved.length===5&&saved.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<2)))return fit(saved)
  }catch{}
  return null
 }
 function ready(message){
  readings=[];samples=[];clear()
  if(dialog.open)dialog.close()
  toggle.textContent='Eyes on';redo.hidden=false
  say(message)
 }
 redo.onclick=()=>{
  if(!model||dialog.open||!pause())return
  clear();readings=[];dialog.showModal();next(performance.now())
 }
 toggle.onclick=()=>toggle.getAttribute('aria-pressed')==='true'?stop('Eye tracking off'):startTracking()
 async function startTracking(){
  if(toggle.getAttribute('aria-pressed')==='true')return
  const id=++generation
  toggle.setAttribute('aria-pressed','true')
  toggle.textContent='Cancel'
  say('Loading eye tracking on this device…',0)
  try{
   const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
   const {FilesetResolver,FaceLandmarker}=await import(base+'/vision_bundle.mjs')
   const files=await FilesetResolver.forVisionTasks(base+'/wasm')
   if(id!==generation)return
   const detector=await FaceLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'},
    runningMode:'VIDEO',numFaces:1
   })
   if(id!==generation){detector.close();return}
   model=detector
   transform=restore()
   if(transform)return ready('Eye calibration restored. Recalibrate under Camera effects.')
   if(!pause())return stop('Try eye tracking again after leaving the chest.')
   say(''); dialog.showModal(); next(performance.now())
  }catch{if(id===generation)stop('Eye tracking unavailable. Head tracking is still on.')}
 }
 get('cancelEyes').onclick=()=>stop('Calibration cancelled')
 dialog.oncancel=e=>{e.preventDefault();stop('Calibration cancelled')}
 window.addEventListener('resize',()=>{if(dialog.open){readings=[];next(performance.now())}})
 // Project each iris into a local coordinate system aligned to its eye corners.
 function measure(p){
  if(!p||p.length<478)return
  const aspect=video.videoHeight/video.videoWidth
  let u=0,v=0
  for(const [a,b,i,top,bottom] of [[33,133,468,159,145],[362,263,473,386,374]]){
   const dx=p[b].x-p[a].x,dy=(p[b].y-p[a].y)*aspect
   const length=dx*dx+dy*dy
   if(length<.00025||Math.hypot(p[top].x-p[bottom].x,(p[top].y-p[bottom].y)*aspect)<.13*Math.sqrt(length))return
   const ix=p[i].x-p[a].x,iy=(p[i].y-p[a].y)*aspect
   u+=(ix*dx+iy*dy)/length
   v+=(iy*dx-ix*dy)/length
  }
  if(Number.isFinite(u+v))return [u/2,v/2]
 }
 function fit(data){
  // Split the screen into four triangles. Each uses the measured center
  // and two adjacent corners, so asymmetric eye travel stays calibrated.
  const [center,...corners]=data
  const rays=corners.map(([u,v])=>[u-center[0],v-center[1]])
  const cross=([a,b],[c,d])=>a*d-b*c
  const areas=rays.map((ray,i)=>cross(ray,rays[(i+1)%4]))
  if(areas.some(area=>area*Math.sign(areas[0])<.0005))return null
  return ([u,v])=>{
   const offset=[u-center[0],v-center[1]]
   for(let i=0;i<4;i++){
    const j=(i+1)%4
    const a=cross(offset,rays[j])/areas[i],b=cross(rays[i],offset)/areas[i]
    if(a>=-1e-8&&b>=-1e-8)return points[i+1].map((n,k)=>a*n+b*points[j+1][k])
   }
  }
 }
 function calibrate(pair,now){
  if(now-start>12000)return stop('Could not see both eyes. Try again in brighter light.')
  if(!pair){samples=[];if(now-start>1600)status.textContent='Face the camera with both eyes visible';return}
  if(now-start<700)return
  samples.push(pair)
  if(samples.length<9)return
  const median=[0,1].map(k=>samples.map(p=>p[k]).sort((a,b)=>a-b)[4])
  if(samples.filter(p=>Math.hypot(p[0]-median[0],p[1]-median[1])<.025).length<7){
   samples.shift();status.textContent='Hold your gaze on the dot';return
  }
  readings.push(median)
  if(readings.length<5)return next(now)
  transform=fit(readings)
  if(!transform)return stop('Calibration was unclear. Try again with your head still.')
  try{sessionStorage.setItem(storageKey,JSON.stringify(readings))}catch{}
  ready('Eye tracking on. Look at a chest or the Website sign to highlight it.')
 }
 function update(now,blocked){
  if(!model)return
  if(blocked&&!dialog.open){clear();return}
  if(seen&&now-seen>250)clear()
  if(dialog.open&&now-start>12000)return stop('Calibration timed out. Try again with both eyes visible.')
  if(video.readyState<2||now-last<65||video.currentTime===frame)return
  last=now;frame=video.currentTime
  try{
   const pair=measure(model.detectForVideo(video,now).faceLandmarks[0])
   if(dialog.open)return calibrate(pair,now)
   if(!pair)return
   const point=transform(pair)
   if(!point||point.some(n=>Math.abs(n)>2.3))return
   recent.push(point)
   if(recent.length>3)recent.shift()
   if(recent.length<3)return
   const [u,v]=[0,1].map(k=>recent.map(p=>p[k]).sort((a,b)=>a-b)[1])
   const tau=Math.hypot(u-x,v-y)>.35?90:210
   const mix=1-Math.exp(-Math.min(100,now-seen)/tau)
   x+=(Math.max(-1.4,Math.min(1.4,u))-x)*mix
   y+=(Math.max(-1.5,Math.min(1.5,v))-y)*mix
   seen=now
  }catch{stop('Eye tracking stopped. Head tracking is still on.')}
 }
 function highlight(boxes,w,h,now,nearPath=false){
  if(!seen)return -1
  const px=w*(.5+.36*x),py=h*(.5+.32*y)
  // Near the chests use vertical zones, independent of gaze height.
  // Follow projected centers as the viewer walks or turns on the path.
  if(nearPath){
   const targets=[]
   boxes.forEach((r,i)=>{
    if(!r||r[2]<=0||r[0]>=w||r[3]<=0||r[1]>=h)return
    targets.push({i,center:(Math.max(0,r[0])+Math.min(w,r[2]))/2})
   })
   if(targets.length>=2){
    targets.sort((a,b)=>a.center-b.center)
    let index=targets[0].i
    for(let j=1;j<targets.length;j++){
     const left=targets[j-1],right=targets[j]
     // Reserve a reachable strip for Website as it moves to the edge.
     let split=(left.center+right.center)/2
     if(right.i===2)split=Math.min(split,Math.max(w*.82,left.center+(right.center-left.center)*.32))
     const band=Math.min(w*.032,(right.center-left.center)*.18)
     if(candidate===left.i)split+=band
     if(candidate===right.i)split-=band
     if(px<split)break
     index=right.i
    }
    if(candidate!==index){candidate=index;since=now}
    return now-since>=80?candidate:-1
   }
  }
  // Allow webcam error around the entire projected chest. Prefer an actual
  // hit over a neighboring chest's margin, even when their margins overlap.
  const scale=Math.min(w,h)
  let index=-1,best=Infinity
  boxes.forEach((r,i)=>{
   if(!r)return
   const dx=Math.max(0,r[0]-px,px-r[2]),dy=Math.max(0,r[1]-py,py-r[3])
   const margin=Math.max(28,Math.min(96,scale*.05+Math.min(r[2]-r[0],r[3]-r[1])*.18))
   const sticky=i===candidate
   if(Math.max(dx,dy)>margin*(sticky?1.25:1))return
   const distance=Math.hypot(dx,dy)
   const score=distance===0?0:Math.max(1,distance-(sticky?margin*.22:0))
   const tie=Math.hypot(px-(r[0]+r[2])/2,py-(r[1]+r[3])/2)
   const rank=score+tie*.0001
   if(rank<best){best=rank;index=i}
  })
  if(candidate!==index){candidate=index;since=now}
  return now-since>=100?candidate:-1
 }
 const quiet=n=>Math.sign(n)*Math.max(0,Math.abs(n)-.24)
 return {startTracking,stop,update,highlight,get calibrating(){return dialog.open},
  get gaze(){return seen?[.5+.36*x,.5+.32*y]:null},
  get yaw(){return quiet(x)*.04},get pitch(){return -quiet(y)*.03}}
}
