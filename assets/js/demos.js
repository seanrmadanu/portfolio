// Guided replicas. Inputs, orders and scan results stay in the open window.
(function(){
'use strict';
const SRC=document.currentScript.src;       // the tools load with the same ?v= as this file
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn = (key,label,on=false) => `<button type="button" data-do="${key}" class="${on?'chosen':''}">${label}</button>`;
const menu = (items,now) => '<nav>'+items.map((x,i)=>btn('tab'+i,x,i===now)).join('')+'</nav>';
function bind(root,handler){
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-do]');
    if(b)handler(b.dataset.do,b);
  });
}
function racing(root){
  const points=[
    [0,'Right bend','Follow the right bend','The near route curves right. Watch the orange marker on the wheel.'],
    [3,'Exit','Go straight','The route straightens. Compare the wheel returning to center with the minimap.'],
    [10,'Approach','Go straight','Look ahead to the right bend. The current instruction stays straight until the bend is close.'],
    [12,'Entry','Follow the right bend','Watch the marker move clockwise. A second bend follows in the opposite direction.'],
    [15,'In bend','Follow the left bend','The left turn is now the nearest confirmed bend.'],
    [18,'Exit','Go straight','Compare the wheel and the road as the car returns to the straight.'],
    [21,'Approach','Go straight','Look for the yellow line bending left.'],
    [24,'Entry','Follow the left bend','Follow the left bend. Compare the cue with the player marker.'],
    [27,'In bend','Follow the left bend','The route continues left. Check the wheel against the road.']
  ];
  let last=-1,voice=false;
  root.innerHTML=`<header><b>Racing Trainer</b><span>Guided replay · 30 s</span></header>
  <div class="rt-main">
  <div class="rt-video"><video muted playsinline preload="auto"></video></div>
  <div class="rt-controls">${btn('play','▶ Play',true)}${btn('prev','− 3s')}${btn('next','+ 3s')}<input type="range" min="0" max="30" step=".05" value="0" aria-label="Replay position"><output>0:00</output>
  <select aria-label="Playback speed"><option value=".5">½×</option><option selected value="1">1×</option><option value="1.5">1.5×</option></select>${btn('voice','Coach voice',false)}</div>
  <div class="rt-note" aria-live="polite"></div></div>`;
  const q=s=>root.querySelector(s),v=q('video'),slider=q('input');
  v.autoplay=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A static preview server may ignore byte ranges. A local Blob still supports seeking.
  const movie = 'assets/demo/original-wheel.mp4';
  if (['localhost','127.0.0.1'].includes(location.hostname)) {
    const controller = new AbortController();
    const observer = new MutationObserver(()=>{
      if (root.isConnected) return;
      observer.disconnect(); controller.abort();
      if (v.src.startsWith('blob:')) URL.revokeObjectURL(v.src);
    });
    observer.observe(root.closest('[data-desk]') || document.body,{childList:true});
    fetch(movie,{signal:controller.signal}).then(r=>r.blob()).then(file=>{
      if (root.isConnected) v.src=URL.createObjectURL(file);
    }).catch(()=>{if(root.isConnected)v.src=movie});
  } else v.src=movie;
  const clock=t=>'0:'+String(Math.floor(t)).padStart(2,'0');
  // Read the colored arrow in the recorded trainer HUD. The head sits
  // left or right of the tail on a bend. Never infer steering from scenery.
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  let spoken='',lastRead=-1;
  function readArrow(){
    if(!ctx||v.readyState<2)return;
    const sx=v.videoWidth/480,sy=v.videoHeight/270;
    ctx.drawImage(v,161*sx,13*sy,24*sx,25*sy,0,0,24,25);
    const pixels=ctx.getImageData(0,0,24,25).data;
    let top=0,bottom=0,n=0,m=0,gold=0;
    for(let i=0;i<pixels.length;i+=4){
      const [r,g,b]=pixels.subarray(i,i+3),x=i/4%24,y=Math.floor(i/96);
      if(g<130||Math.max(b,r)-Math.min(b,r)<46)continue;
      if(r>b)gold++;
      if(y<9){top+=x;n++}
      if(y>13){bottom+=x;m++}
    }
    if(n<5||m<4)return;
    const offset=top/n-bottom/m;
    return {way:offset>3?'right':offset< -3?'left':'straight',sharp:gold>14};
  }
  function coach(t,speak){
    if(speak&&Math.abs(lastRead-t)<.18 && q('.rt-note small').textContent.startsWith('Replay'))return;
    lastRead=t;
    let arrow;
    try{arrow=readArrow()}catch{ /* Keep timed guidance when canvas reads are blocked. */ }
    const next=[[1,'right'],[8,'left'],[11.5,'right'],[15,'left'],[25,'left']].find(([s])=>s>t);
    const way=arrow?.way;
    let cue=way&&way!=='straight'?(arrow.sharp?'Turn ':'Ease ')+way:way?'Straighten up':points[last][2];
    let hint=way==='straight'?'Build speed as the wheel centers.':'Hold a smooth line through the apex.';
    if(t<1){cue='Prepare for the right bend';hint='Keep the wheel straight until turn-in.'}
    if(next&&next[0]-t<2.6&&next[0]>=11&&next[0]<=15){
      cue='Brake for '+next[1];hint='Ease off the brake as you turn in.';
    }
    q('.rt-note h2').textContent=cue;
    q('.rt-note p').textContent=hint+(next?'  Next '+next[1]+' in '+Math.ceil(next[0]-t)+' s.':'');
    q('.rt-note small').textContent=arrow?'Replay • HUD detected':'Replay • timed cues';
    if(voice&&speak&&cue!==spoken&&window.speechSynthesis){
      speechSynthesis.cancel();const line=new SpeechSynthesisUtterance(cue);line.volume=.7;
      speechSynthesis.speak(line);spoken=cue;
    }
  }
  v.onloadeddata=v.onseeked=()=>coach(v.currentTime,false);
  function update(speak=false){
    const t=v.currentTime,i=points.findLastIndex(p=>p[0]<=t);
    slider.value=t;q('output').textContent=clock(t);
    if(i===last)return coach(t,speak);
    last=i;
    const [time,phase,cue,detail]=points[i];
    q('.rt-note').innerHTML=`<small>${clock(time)}　/　${phase}</small><h2>${cue}</h2><p>${detail}</p>${btn('nextCue',i===points.length-1?'Restart ↺':'Next cue →')}`;
    coach(t,speak);
  }
  function seek(t){v.pause();v.currentTime=Math.max(0,Math.min(t,v.duration||30));update();}
  function play(){v.play().catch(()=>q('.rt-note').textContent='Replay unavailable. Try reopening the demo.');}
  v.ontimeupdate=()=>update(!v.paused);
  v.onplay=()=>{lastRead=-1;q('[data-do=play]').textContent='Ⅱ Pause';last=-1;update(true)};
  v.onpause=()=>{if(voice)window.speechSynthesis?.cancel();spoken='';q('[data-do=play]').textContent='▶ Play'};
  slider.oninput=()=>seek(+slider.value);
  q('select').onchange=e=>v.playbackRate=+e.target.value;
  bind(root,k=>{
    if(k==='play')return v.paused?play():v.pause();
    if(k==='prev'||k==='next')return seek(v.currentTime+(k==='prev'?-3:3));
    if(k==='nextCue')return seek(points[(last+1)%points.length][0]);
    if(k==='voice'){
      voice=!voice;spoken='';lastRead=-1;
      q('[data-do=voice]').classList.toggle('chosen',voice);q('[data-do=voice]').setAttribute('aria-pressed',voice);
      if(voice)coach(v.currentTime,true);else window.speechSynthesis?.cancel();
    }
  });
  update();
  const aim=n=>{
    root.querySelector('.sv-aim')?.classList.remove('sv-aim');
    if(n){n.classList.add('sv-aim');n.scrollIntoView({block:'nearest'})}
  };
  const steps=[
    ['Sean’s recorded drive','It’s already rolling. The yellow curve is the road ahead, and the wheel suggests when to turn. How far to steer is up to the driver.','.rt-video'],
    ['The coach','This is the instruction for right now, with a countdown to the next bend. It changes as the car moves.','.rt-note'],
    ['Your controls','Pause, jump 3 seconds, drag the slider or slow it to half speed.','.rt-controls'],
    ['Let it talk','Turn on <b>Coach voice</b> and your browser reads each instruction out loud.','[data-do=voice]']
  ].map(([title,text,s])=>({title,text,at:()=>q(s)}));
  // the window isn't on the page yet
  setTimeout(()=>window.clippyGuide?.('race-engineer',root.closest('.osw'),steps,i=>aim(steps[i]?.at())));
}
// Groo Money runs in the iPhone's frame. Clippy changes the app's own tabs and rings
// the part he describes.
window.tourPhone=(phone,frame)=>{
  const wait=setInterval(()=>{
    if(!frame.isConnected)return clearInterval(wait);
    const D=frame.contentDocument,tab=i=>D.querySelectorAll('[aria-label="Tabs"] button')[i];
    if(!D||!tab(4)||!D.querySelector('.gtile'))return;
    clearInterval(wait);
    const Q=s=>()=>D.querySelector(s);
    const steps=[
      ['Your money at a glance','Home shows how much of the budget is used, what’s left on the grocery list and which bills are paid. It’s all sample data, so poke around.',0,()=>D.querySelector('.gtile')?.parentElement],
      ['Accounts','Every account sits in one wallet with the total balance. Press <b>Reveal</b> to pull a card out.',0,Q('[aria-label="Reveal card"],[aria-label="Hide card"]')],
      ['Budgets','Money is split into envelopes such as Groceries and Transport. Spending without one yet gets flagged here.',1,()=>D.querySelector('.stat')?.parentElement.parentElement],
      ['Groceries','Plan a shop by day, add items and check them off. Each one shows what you paid last time.',2,()=>D.querySelector('[aria-label="Add item"]')?.parentElement],
      ['Activity','See where the money went. Tap a day on the chart for its total.',3,()=>D.querySelector('[aria-label^="Dec 1,"]')?.parentElement],
      ['Nova','The other assistant around here. Tap it to watch a sample request, or pull it up to type your own.',3,Q('.nkey')]
    ].map(([title,text,t,find])=>({title,text,find,
      go(){tab(t).click();setTimeout(()=>D.querySelectorAll('.scr').forEach(n=>n.scrollTop=0),60)},
      at(){       // where it is on the page, not in the frame
        const r=find()?.getBoundingClientRect(),f=frame.getBoundingClientRect(),k=f.width/(frame.clientWidth||1);
        return r&&new DOMRect(f.left+r.left*k,f.top+r.top*k,r.width*k,r.height*k);
      }}));
    let ring,find;
    function follow(){
      if(!ring?.isConnected)return;
      const r=find()?.getBoundingClientRect(),on=r&&r.width>0;
      ring.style.display=on?'block':'none';
      if(on)Object.assign(ring.style,{left:Math.max(2,r.left-5)+'px',top:r.top-5+'px',width:Math.min(D.documentElement.clientWidth-4,r.width+4)+'px',height:r.height+4+'px'});
      requestAnimationFrame(follow);
    }
    window.clippyGuide?.('tender',phone,steps,i=>{
      if(i<0){ring?.remove();ring=null;return}
      find=steps[i].find;
      if(ring)return;
      ring=D.createElement('div');
      ring.style.cssText='position:fixed;z-index:99;pointer-events:none;border:3px solid #ff9a1f;border-radius:14px;box-shadow:0 0 0 2px #0006;display:none';
      ring.innerHTML='<style>[class*=nktip]{visibility:hidden!important}</style>';   // Clippy covers this tip
      D.body.append(ring);follow();
    });
  },150);
};
function bazaar(root){
  const items=['Graphing Calculator','Calculus Textbook','Backpack','Office Chair','Apple iPad Air','Desk Lamp'].map((name,i)=>({name,price:[45,28,16,35,280,12][i],image:i}));
  let tab=0,selected=0,query='',max=500,reply='',status='';
  const cart=new Set(),saved=new Set(),orders=[],messages=[];
  function list(){
    root.querySelector('.listings').innerHTML=items.map((o,i)=>{
      if(tab===1&&!saved.has(i)||tab===2&&!cart.has(i)||tab===0&&(o.price>max||!o.name.toLowerCase().includes(query.toLowerCase().replace('calcolater','calculator'))))return '';
      return `<article><img alt="" src="assets/demo/item${o.image}.webp"><b>${esc(o.name)}</b><h3>$${o.price}</h3>
      ${orders.includes(i)?'Reserved':btn('buy'+i,cart.has(i)?'Remove':'Add to cart',!cart.has(i))}
      ${btn('save'+i,saved.has(i)?'♥ Saved':'♡ Save')}${btn('msg'+i,'Message')}</article>`;
    }).join('')||'<p>No items here yet.</p>';
  }
  function draw(){
    root.innerHTML=`<header><b>Student Bazaar</b><span>CSUN · Demo account</span></header>
    ${menu(['Browse','Watchlist','Cart ('+cart.size+')','Inbox','Sell','Orders'],tab)}<section>
    ${tab===0?`<div class="filters"><input aria-label="Search marketplace" placeholder="Search listings" value="${esc(query)}"><label>Up to $<output>${max}</output><input type="range" value="${max}" min="5" max="500"></label></div>`:''}
    ${tab<=2?'<div class="listings"></div>':''}
    ${tab===2&&cart.size?`<h2>Total · $${[...cart].reduce((t,i)=>t+items[i].price,0)}</h2><p>Pay the seller at pickup. Sample order only.</p>${btn('checkout','Reserve for pickup',true)}`:''}
    ${tab===3?`<h2>${esc(items[selected].name)}</h2><p>Seller · Pickup is available by the library.</p>${messages.map(m=>'<p>'+esc(m)+'</p>').join('')}<input aria-label="Message" placeholder="Ask about pickup">${btn('send','Send in demo',true)}`:''}
    ${tab===4?`<h2>List a textbook</h2><p>Use the sample textbook photo.</p><input aria-label="Title" placeholder="Listing title" maxlength="60"><input type="number" aria-label="Price" min="1" max="500" placeholder="Price">${btn('post','Publish locally',true)}<p>${status}</p>`:''}
    ${tab===5?'<h2>Your orders</h2>'+(orders.map(i=>'<p>'+esc(items[i].name)+' · Reserved for pickup</p>'+(items[i].stars?'★'.repeat(items[i].stars):[1,2,3,4,5].map(x=>btn('review'+i+'-'+x,x+'★')).join(''))).join('')||'<p>No orders yet.</p>'):''}</section>`;
    if(tab===0)root.oninput=e=>{
      if(e.target.type==='range'){max=+e.target.value;root.querySelector('output').textContent=max}else query=e.target.value;
      list();
    };else root.oninput=null;
    if(tab<=2)list();
  }
  bind(root,k=>{
    if(k.startsWith('tab'))tab=+k.slice(3);
    if(k.startsWith('buy')||k.startsWith('save')){
      const set=k.startsWith('buy')?cart:saved,i=+k.match(/\d+/)[0];
      if(set.has(i))set.delete(i);else set.add(i);
    }
    if(k.startsWith('msg')){selected=+k.slice(3);tab=3}
    if(k==='send'){reply=root.querySelector('input').value.trim();if(reply)messages.push(items[selected].name+' · You: '+reply)}
    if(k==='checkout'){orders.push(...cart);cart.clear();tab=5}
    if(k.startsWith('review')){const [i,x]=k.slice(6).split('-');items[i].stars=+x}
    if(k==='post'){
      const [name,price]=[...root.querySelectorAll('input')].map(el=>el.value.trim());
      if(!name||+price<1||+price>500)status='Enter a title and a price between $1 and $500.';
      else {items.push({name,price:+price,image:1});query=name;max=500;tab=0;status=''}
    }
    draw();
  });draw();
}
function nova(root){
  root.innerHTML='<header><b>Nova</b><span>Simulation · no external actions</span></header><section><label>Brain <select aria-label="Brain"><option>Local</option><option>Ultra</option></select></label><h2>Hey Nova</h2><p>Try opening an app or setting a reminder.</p>'+btn('app','Open Spotify')+btn('remind','Remind me to study at 6')+'<div aria-live="polite"></div><form><input aria-label="Ask Nova" placeholder="Ask Nova…"><button class="chosen">Send</button></form></section>';
  const field=root.querySelector('input'),form=root.querySelector('form');
  bind(root,k=>{field.value=k==='app'?'Open Spotify':'Remind me to study at 6';form.requestSubmit()});
  form.onsubmit=e=>{
    e.preventDefault();const t=field.value.trim();if(!t)return;
    const answer=/remind/i.test(t)?'Saved in sample reminders.':/open/i.test(t)?'Opened '+t.replace(/^.*open /i,'')+' in the simulation.':'Try “Open Notes” or “Remind me to study”.';
    root.querySelector('section div').insertAdjacentHTML('beforeend','<p>'+esc(t)+'</p><b>'+root.querySelector('select').value+' · '+esc(answer)+'</b>');field.value='';
  };
}
async function loadTool(root){
  root.innerHTML='<section role="status">Loading… <progress></progress></section>';
  const v=new URL(SRC).search;
  const tool=await import((root.classList.contains('art-remote')?'./art.js':root.classList.contains('sprite-vault')?'./vault.js':'./air-control.js')+v);
  if(root.isConnected)await tool.mount(root);
}
const apps={'art-remote':loadTool,'race-engineer':racing,'air-mouse':loadTool,'sprite-vault':loadTool,'student-bazaar':bazaar,nova};
window.mountDemo=(body,a)=>{
  if(!apps[a.id])return false;
  body.classList.add('demo-shell');
  const root=document.createElement('div');
  root.className='demo '+a.id;
  body.append(root);
  Promise.resolve(apps[a.id](root)).catch(()=>{root.textContent='Unable to load sample. Reopen the window to retry.'});
  return true;
};
})();
