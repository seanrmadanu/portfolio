// Postprocess only the world. Grove stores reciprocal distance in its depth buffer.
function groveLens(canvas, reduced) {
 const {abs,min,max,round,exp}=Math
 const clamp=(v,hi)=>max(0,min(hi,v))
 const settings={}
 for(const key of ['focusBlur','motionBlur']){
  const button=document.getElementById(key)
  let enabled=!reduced
  try{const stored=localStorage.getItem('grove-'+key);if(stored!==null&&!reduced)enabled=stored==='on'}catch{}
  function set(value){
   settings[key]=value
   button.setAttribute('aria-pressed',String(value))
  }
  set(enabled)
  button.onclick=()=>{
   set(!settings[key])
   try{localStorage.setItem('grove-'+key,settings[key]?'on':'off')}catch{}
  }
 }
 let pointer=null,previous=null,amount=0,fx=.5,fy=.5,plane=0
 let scratch=new Uint32Array(0),soft=new Uint32Array(0)
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'&&!e.buttons)pointer=[e.clientX/innerWidth,e.clientY/innerHeight]
 })
 for(const event of ['pointerleave','pointerdown'])canvas.addEventListener(event,()=>pointer=null)
 // The source is opaque RGBA. Average red and blue together without channel carry.
 const rb=0xff00ff,g=0xff00
 function average(a,b,c,d){
  return 0xff000000|((((a&rb)+(b&rb)+(c&rb)+(d&rb))>>>2)&rb)|
   ((((a&g)+(b&g)+(c&g)+(d&g))>>>2)&g)
 }
 function mix(a,b,t){
  return 0xff000000|((((b&rb)*t+(a&rb)*(256-t))>>>8)&rb)|
   ((((b&g)*t+(a&g)*(256-t))>>>8)&g)
 }
 // Two short passes with clamped edges keep the soft image independent of frame history.
 function soften(src,w,h,r){
  for(let y=0;y<h;y++){
   const row=y*w
   for(let x=0;x<w;x++){
    const i=row+x
    scratch[i]=average(src[row+max(0,x-r)],src[row+min(w-1,x+r)],src[row+max(0,x-1)],src[row+min(w-1,x+1)])
   }
  }
  for(let y=0;y<h;y++){
   const a=max(0,y-r)*w,b=min(h-1,y+r)*w,c=max(0,y-1)*w,d=min(h-1,y+1)*w
   for(let x=0;x<w;x++)soft[y*w+x]=average(scratch[a+x],scratch[b+x],scratch[c+x],scratch[d+x])
  }
 }
 function focus(buf,z,w,h,target,dt){
  if(target){
   const k=amount?1-exp(-dt*17):1
   fx+=(clamp(target[0],1)-fx)*k;fy+=(clamp(target[1],1)-fy)*k
   const u=round(fx*(w-1)),v=round(fy*(h-1))
   // Avoid shifting the focus distance for a single blade of grass.
   const samples=[]
   for(let j=-2;j<=2;j+=2)for(let i=-2;i<=2;i+=2)samples.push(z[clamp(v+j,h-1)*w+clamp(u+i,w-1)])
   const median=samples.sort((a,b)=>a-b)[4]
   plane+=(median-plane)*(amount?1-exp(-dt*10):1)
  }
  amount+=((target?1:0)-amount)*(1-exp(-dt*12))
  if(amount<.01){amount=0;return}
  const size=min(w,h),scale=1/(size*size)
  soften(buf,w,h,clamp(round(size/160),4)||1)
  const gain=amount*104,depthScale=1/max(.12,plane*.65)
  for(let y=0;y<h;y++){
   const dy=y-fy*h
   for(let x=0;x<w;x++){
    const i=y*w+x,dx=x-fx*w
    const d=(dx*dx+dy*dy)*scale
    if(d<.032)continue
    const edge=min(1,(d-.032)*4)
    const separation=min(1,abs(z[i]-plane)*depthScale)
    const t=gain*edge*(.52+.44*separation)|0
    buf[i]=mix(buf[i],soft[i],t)
   }
  }
 }
 function motion(buf,z,w,h,f,pose,old,dt){
  const dx=pose.x-old.x,dy=pose.y-old.y,dz=pose.z-old.z
  const yaw=pose.yaw-old.yaw,pitch=pose.pitch-old.pitch
  // Ignore tracking noise, teleports and discontinuities after tab changes.
  if(abs(yaw)+abs(pitch)>.36||Math.hypot(dx,dy,dz)>.8)return
  const shutter=min(.45,.009/dt)
  const side=dx*pose.cy-dz*pose.sy,forward=dx*pose.sy+dz*pose.cy
  const up=dy*pose.cp-forward*pose.sp,along=forward*pose.cp+dy*pose.sp
  if((abs(yaw)+abs(pitch)+(abs(side)+abs(up)+abs(along))*.55)*f*shutter<.85)return
  scratch.set(buf)
  const limit=max(2,min(w,h)*.012)
  for(let y=0;y<h;y++){
   const v=y-h*.5
   for(let x=0;x<w;x++){
    const i=y*w+x,u=x-w*.5,q=z[i]
    // Angular motion moves the horizon too. Translation affects nearby surfaces most.
    const vx=shutter*((f+u*u/f)*yaw*pose.cp-u*v/f*pitch+(f*side-u*along)*q)
    const vy=shutter*(-(f+v*v/f)*pitch+u*v/f*yaw*pose.cp+(-f*up-v*along)*q)
    const extent=max(abs(vx),abs(vy))
    if(extent<.65)continue
    const k=min(1,limit/extent)
    const a=round(vx*k),b=round(vy*k),c=round(vx*k*.45),d=round(vy*k*.45)
    if(x<abs(a)||x+abs(a)>=w||y<abs(b)||y+abs(b)>=h)continue
    const outer=b*w+a,inner=d*w+c
    const streak=average(scratch[i-outer],scratch[i+outer],scratch[i-inner],scratch[i+inner])
    buf[i]=mix(scratch[i],streak,min(196,(extent-.65)*110)|0)
   }
  }
 }
 return function draw(buf,z,w,h,f,pose,gaze,blocked,now){
  const old=previous
  previous={...pose,now}
  const dt=old?(now-old.now)*.001:0
  if(!old||dt<=0||dt>.12||scratch.length!==buf.length){
   if(scratch.length!==buf.length){scratch=new Uint32Array(buf.length);soft=new Uint32Array(buf.length)}
   amount=0;return
  }
  if(settings.focusBlur)focus(buf,z,w,h,blocked?null:gaze||pointer,dt)
  else amount=0
  if(settings.motionBlur)motion(buf,z,w,h,f,pose,old,dt)
 }
}
