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
  const tabs=['Practice','Turns & Timing','Corner Technique','Linked Turns','Replay Lab','Diagnostics','Setup'];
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
  let tab=0,last=-1,voice=false,gentle=true,level=.7,source='Video file',unit='km/h',mask=false;
  let analysis=false,shadow=false,reviewer='My notes';
  const verdicts={},notes={},checks=['Video','Picture','Minimap','Route','Speed'];
  root.innerHTML=`<header><b>Racing Trainer</b><span>Guided replay · 30 s</span></header>
  <div class="rt-tabs"></div><div class="rt-main"><div>
  <div class="rt-video"><video muted playsinline preload="auto"></video></div>
  <div class="rt-controls">${btn('play','▶ Play',true)}${btn('prev','− 3s')}${btn('next','+ 3s')}<input type="range" min="0" max="30" step=".05" value="0" aria-label="Replay position"><output>0:00</output>
  <select aria-label="Playback speed"><option value=".5">½×</option><option selected value="1">1×</option><option value="1.5">1.5×</option></select></div>
  <div class="rt-note" aria-live="polite"></div></div><aside></aside></div>`;
  const q=s=>root.querySelector(s),v=q('video'),slider=q('input'),side=q('aside');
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
  const row=i=>btn('jump'+i,clock(points[i][0])+'　'+points[i][1],last===i);
  function panel(){
    q('.rt-tabs').innerHTML=menu(tabs.slice(0,4),tab)+'<details '+(tab>=4?'open':'')+'><summary>Advanced</summary>'+tabs.slice(4).map((t,i)=>btn('tab'+(4+i),t,tab===4+i)).join('')+'</details>';
    side.innerHTML=[
      `<h2>Practice</h2><p>Follow the arrows. Brake before turn-in, then ease back onto the throttle as the road opens.</p><h3>Review your driving</h3>${btn('tab1','Turns & Timing →')}${btn('tab2','Corner Technique →')}<h3>Coach voice</h3>${btn('voice',voice?'Mute coach':'Enable coach',voice)}<input aria-label="Coach volume" type="range" value="${level}" min="0" max="1" step=".05"><label><input type="checkbox" ${gentle?'checked':''}> Include gentle bends</label><h3>Game audio</h3>${btn('sound',v.muted?'Unmute game':'Mute game',!v.muted)}<input aria-label="Game volume" type="range" min="0" max="1" step=".05" value="${v.volume}">`,
      '<h2>Turns & Timing</h2><p>Choose a cue to pause at that frame.</p>'+[0,3,4,5,7].map(row).join(''),
      '<h2>Corner Technique</h2><p>Review the four phases of the linked bend.</p>'+[2,3,4,5].map(row).join(''),
      '<h2>Linked Turns</h2><p>Right → Left</p>'+[3,4,5].map(row).join('')+'<p>Watch how the upcoming turn becomes the current cue after the transition.</p>'+btn('sequence','Replay sequence',true),
      `<h2>Corner Replay Lab</h2><p>Sample analysis · ${clock(points[last][0])}</p>${btn('analyze',analysis?'Run again':'Analyze video',true)}
      ${analysis?'<p>30 seconds · 9 observations · 1 linked pair</p>'+['My notes','Claude','ChatGPT'].map(r=>btn('reviewer'+r,r,reviewer===r)).join('')+(reviewer==='My notes'?'':'<p>Sample '+reviewer+' review · '+(reviewer==='Claude'?points[last][2]:points[last][3])+'</p>'):''}${btn('backCue','‹ Previous')}${btn('nextCue','Next ›')}<h3>Verdict</h3>${['Early','On time','Late','Unclear'].map(x=>btn('rate'+x,x,verdicts[last]===x)).join('')}<textarea placeholder="Review notes" aria-label="Review notes">${esc(notes[last]||'')}</textarea>${btn('export','Export review ↓')}`,
      '<h2>Input Diagnostics</h2><p>'+source+' · Sample observations</p>'+checks.map(x=>'<p>✓　'+x+' detected</p>').join('')+btn('mask',mask?'Hide HUD regions':'Show HUD regions',mask)+btn('shadow',shadow?'Stop shadow capture':'Simulate shadow capture',shadow)+btn('tab6','Capture settings'),
      `<h2>Setup checklist</h2><p>Choose a simulated input.</p>${['Video file','Capture card'].map(x=>btn('src'+x,x,source===x)).join('')}<p>✓　${source==='Video file'?'Playback.mp4':'HDMI preview'} · 16:9</p><h3>Speed unit</h3>${['km/h','mph'].map(x=>btn('unit'+x,x,unit===x)).join('')}<p>Recorded HUD stays in its original units.</p>${btn('tab5','Check input')}${btn('tab0','Start practice',true)}`
    ][tab];
  }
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
    if(voice&&speak&&cue!==spoken&&window.speechSynthesis&&(gentle||!cue.startsWith('Ease'))){
      speechSynthesis.cancel();const line=new SpeechSynthesisUtterance(cue);line.volume=level;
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
    if(tab)panel();
    coach(t,speak);
  }
  function seek(t){v.pause();v.currentTime=Math.max(0,Math.min(t,v.duration||30));update();}
  function play(){v.play().catch(()=>q('.rt-note').textContent='Replay unavailable. Try reopening the demo.');}
  v.ontimeupdate=()=>update(!v.paused);
  v.onplay=()=>{lastRead=-1;q('[data-do=play]').textContent='Ⅱ Pause';last=-1;update(true)};
  v.onpause=()=>{if(voice)window.speechSynthesis?.cancel();spoken='';q('[data-do=play]').textContent='▶ Play'};
  slider.oninput=()=>seek(+slider.value);
  q('select').onchange=e=>v.playbackRate=+e.target.value;
  side.oninput=e=>{
    if(e.target.type==='range'){
      if(e.target.getAttribute('aria-label')==='Game volume')v.volume=+e.target.value;
      else level=+e.target.value;
    }
    if(e.target.type==='checkbox')gentle=e.target.checked;
    if(e.target.tagName==='TEXTAREA')notes[last]=e.target.value;
  };
  bind(root,k=>{
    if(k==='play')return v.paused?play():v.pause();
    if(k==='prev'||k==='next')return seek(v.currentTime+(k==='prev'?-3:3));
    if(k==='nextCue'||k==='backCue')return seek(points[(last+(k==='nextCue'?1:points.length-1))%points.length][0]);
    if(k.startsWith('jump'))return seek(points[+k.slice(4)][0]);
    if(k==='sequence'){seek(10);play();return}
    if(k.startsWith('tab')){tab=+k.slice(3);if(tab)v.pause()}
    if(k==='voice'){voice=!voice;spoken='';lastRead=-1;if(voice)coach(v.currentTime,true);else window.speechSynthesis?.cancel()}
    if(k==='sound')v.muted=!v.muted;
    if(k==='analyze')analysis=true;
    if(k.startsWith('reviewer'))reviewer=k.slice(8);
    if(k==='shadow')shadow=!shadow;
    if(k==='mask'){mask=!mask;q('.rt-video').classList.toggle('mask',mask)}
    if(k.startsWith('rate'))verdicts[last]=k.slice(4);
    if(k.startsWith('src'))source=k.slice(3);
    if(k.startsWith('unit'))unit=k.slice(4);
    if(k==='export'){
      const a=document.createElement('a');a.download='lap-review.json';
      a.href='data:application/json,'+encodeURIComponent(JSON.stringify(points.map(([seconds],i)=>({seconds,verdict:verdicts[i],notes:notes[i]}))));a.click();
    }
    panel();
  });
  update();panel();
}
function air(root){
  let tab=0,active=false,step=0,gesture=0,record=false,custom='',x=48,y=40;
  root.closest('.osw')?.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&active){e.stopImmediatePropagation();active=false;gesture=0;draw()}
  },true);
  const values=[35,44,0,200],targets=[[50,50],[12,16],[88,16],[88,84],[12,84]];
  const poses=['Point','Pinch · click','Double pinch','Hold · drag','Middle · right click','Grab window','Two fingers · scroll','Fist · park','Swipe desktop','Precision'];
  const actions=['Move the pointer inside the preview.','Click captured at the previous target.','Opened the selected folder.','Move to drag the selection.','Context menu opened.','Move to reposition the window.','Scrolled down one page.','Pointer parked.','Switched to desktop 2.','Fine aiming enabled.'];
  function draw(){
    root.innerHTML=`<header><b>AirMouse</b><button type="button" data-do="camera">Live camera controls</button>${btn('power',active?'Release control':'Take control',!active)}</header>
    ${menu(['Home','Calibrate reach','Gestures','Settings'],tab)}
    <div class="air-layout"><div><div class="sensor"><small>● ${active?'Controlling preview':'Watching'} · simulated camera</small>
    ${tab===1 && step<5?'<button class="target" data-do="hit" style="left:'+targets[step][0]+'%;top:'+targets[step][1]+'%">'+(step+1)+'</button>':`<svg viewBox="0 0 300 200" aria-hidden="true"><g fill="none" stroke="#6eeaca" stroke-width="3" stroke-linecap="round"><path d="M124 184L96 135 77 119 64 94 81 97 110 122 104 74 100 40 104 21 115 27 125 87 129 110 135 53 139 15 149 8 155 20 155 102 171 39 182 27 190 32 181 103 200 65 212 58 219 69 193 144 169 184Z"/><path d="M124 184L129 110 155 102 181 103 193 144 129 110 110 122 169 184 155 102"/></g>${['104,21','149,8','182,27','212,58','64,94','129,110','155,102','181,103','110,122','193,144','124,184','169,184'].map(p=>'<circle cx="'+p.split(',')[0]+'" cy="'+p.split(',')[1]+'" r="4" fill="white"/>').join('')}</svg>
    ${active?'<div class="air-preview state'+gesture+'">'+['Aim at the dot','✓ Selected','📂　Projects　/　Island','Drag selection','Open　 ·　 Get Info','▣　Finder','↓　Page 2 of 3','Ⅱ　Parked','Desktop 2','◎　Fine aim'][gesture]+'</div>':''}
    <i style="left:${x}%;top:${y}%"></i>`}</div>
    <p aria-live="polite">${tab===1?(step===5?'Reach calibrated. Try the Home preview.':'Select target '+(step+1)+' of 5 to set your reach.'):active?actions[gesture]:'Take control to try gestures inside this window.'}</p>
    ${tab===1?btn('reset','Restart calibration'):values.map((v,i)=>`<label>${['Close below','Release above','Gap zero point','Pointer speed'][i]} <output>${v/100}</output><input type="range" min="${i===2?0:1}" max="${i===3?400:95}" value="${v}" data-range="${i}"></label>`).join('')}</div>
    <aside>${tab===2?`<h2>Custom gesture</h2><p>Record a sample pose and assign a shortcut.</p>${btn('record',record?'Pose captured ✓':'Record pose')}<input aria-label="Shortcut" placeholder="⌘ C" value="${esc(custom)}">${btn('save','Save shortcut',true)}<p>${custom?'Saved · '+esc(custom):''}</p>${custom?btn('run-custom','Test shortcut'):''}`:tab===3?'<h2>Permissions</h2><p>Demo input only. Camera and Accessibility are simulated.</p>'+btn('defaults','Restore defaults'):'<h2>Try a gesture</h2>'+poses.map((p,i)=>btn('pose'+i,p,i===gesture)).join('')}</aside></div>`;
    const sensor = root.querySelector('.sensor');
    if (active && tab!==1) {
      sensor.style.touchAction='none';
      const gap = gesture===1||gesture===3 ? .29 : .51;
      sensor.querySelector('small').textContent='● Preview　·　Live gap '+Math.max(0,gap-values[2]/100).toFixed(2);
    }
    sensor.onpointermove=e=>{
      if(!active||gesture===7||tab===1)return;
      const r=e.currentTarget.getBoundingClientRect(),dot=e.currentTarget.querySelector('i');
      const speed=(gesture===9?.2:1)*values[3]/200;
      x=Math.min(96,Math.max(4,50+((e.clientX-r.left)/r.width*100-50)*speed));
      y=Math.min(96,Math.max(4,50+((e.clientY-r.top)/r.height*100-50)*speed));
      dot.style.left=x+'%';dot.style.top=y+'%';
      const sample=sensor.querySelector('.air-preview');
      if(gesture===3||gesture===5){
        sample.style.left=Math.min(x,65)+'%';sample.style.top=Math.min(y,80)+'%';
      }
    };
  }
  root.oninput=e=>{const i=e.target.dataset.range;if(i==null)return;
    if(i==='0')e.target.value=Math.min(+e.target.value,values[1]-1);
    if(i==='1')e.target.value=Math.max(+e.target.value,values[0]+1);
    values[i]=+e.target.value;
    if(i==='2'&&active)root.querySelector('.sensor small').textContent='● Preview　·　Live gap '+Math.max(0,(gesture===1||gesture===3?.29:.51)-values[2]/100).toFixed(2);
    e.target.previousElementSibling.textContent=values[i]/100};
  bind(root,k=>{
    if(k.startsWith('tab'))tab=+k.slice(3);
    if(k==='camera'){
      active=false;
      import('./air-control.js?v=134').then(m=>{
        if(root.isConnected && !root.querySelector('.air-live'))m.mount(root,draw);
      }).catch(()=>{root.querySelector('header b').textContent='Camera module unavailable'});
      return;
    }
    if(k==='power'){active=!active;gesture=0}
    if(k==='run-custom'){root.querySelector('aside p').textContent='Preview shortcut · '+custom;return}
    if(k==='hit')step++;
    if(k==='reset')step=0;
    if(k==='defaults')values.splice(0,4,35,44,0,200);
    if(k==='record')record=true;
    if(k==='save'&&record){custom=root.querySelector('aside input').value;record=false}
    if(k.startsWith('pose')){gesture=+k.slice(4);active=true}
    draw();
  });
  draw();
}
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
  if(root.isConnected)await tool.mount(root,()=>air(root));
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
