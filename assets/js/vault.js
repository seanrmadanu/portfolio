// Sprite Vault. The collection is a saved copy of the Mac app's own data, and the
// scan plays my test recording with the readings its analyzer (Apple Vision OCR plus
// card detection) produced for that recording: assets/demo/sprite-scan.json.
const DEMO='assets/demo/';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(key,label,on=false,extra='')=>`<button type="button" data-do="${key}" class="${on?'chosen':''}" ${extra}>${label}</button>`;
const slug=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const art=(n,lazy=true)=>`<img src="${DEMO}sprites/${slug(n)}.webp" alt="" width="200" height="200" ${lazy?'loading="lazy"':''} decoding="async" draggable="false">`;
const VARIANTS=['Holofoil','Galaxy','Gummy','Quack','Gold','Cube','Gem'];
const TABS=['Collection','Scan window','Import','Compare','Activity'];
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

export async function mount(root){
  root.textContent='Opening collection…';
  const [saved,scan]=await Promise.all(['collection','sprite-scan'].map(f=>fetch(DEMO+f+'.json').then(r=>{if(!r.ok)throw Error(f);return r.json()})));
  if(!root.isConnected)return;
  const catalog=saved.sprites.map(([name,rarity])=>({name,rarity:rarity[0].toUpperCase()+rarity.slice(1)}));
  const blank=()=>catalog.map(()=>({owned:false,level:0,master:false,needed:false}));
  const profiles=[
    {name:'My Collection',items:saved.sprites.map(([,,owned,level,master])=>({owned:!!owned,level,master:!!master,needed:false}))},
    {name:'Test recording',items:blank()}
  ];
  const log=[];
  let tab=0,who=0,selected=-1,query='',filter='All',rarity='Any rarity',picked='',tour=-1;
  const count=(p=who)=>profiles[p].items.filter(s=>s.owned).length;
  const note=(text,i)=>log.unshift({text,i,at:new Date()});

  root.innerHTML=`<header><b>Sprite Vault</b><span class="sv-count"></span><span class="sv-head">${btn('tour','Tour')}${btn('profile','')}</span></header>
    <nav></nav><section class="sv-page"></section><div class="sv-tour" role="dialog" aria-label="Sprite Vault tour" hidden></div>`;
  const page=root.querySelector('.sv-page'),tourBox=root.querySelector('.sv-tour');

  /* ---------- the scanner: one node, kept while you look at other tabs ---------- */
  const scanner=document.createElement('div');
  scanner.className='sv-scan';
  scanner.innerHTML=`<div class="sv-stage"><video muted playsinline preload="metadata" poster="${DEMO}sprite-scan.webp" src="${DEMO}sprite-scan.mp4" aria-label="My recording of the Sprites collection screen"></video>
      <div class="sv-overlay" aria-hidden="true"><i class="sv-roi"><b>OCR region</b></i><i class="sv-box sv-box--card" hidden><b></b></i><i class="sv-box sv-box--name" hidden><b></b></i><i class="sv-box sv-box--lv" hidden><b></b></i><i class="sv-box sv-box--m" hidden><b></b></i></div></div>
    <div class="sv-bar">${btn('scan-go','Start import',true)}<span class="sv-speed" role="group" aria-label="Playback speed">${[1,2,4].map(x=>btn('speed'+x,x+'×',x===1)).join('')}</span><progress max="1" value="0" aria-label="Scan progress"></progress><span class="sv-time"></span>${btn('scan-skip','Skip to results')}</div>
    <div class="sv-out"><div class="sv-now" aria-live="off"></div><div class="sv-found"><h3></h3><div class="sv-list"></div></div></div>
    <p class="sv-how">The Mac app’s scanner read this recording ahead of time, and its readings replay in step with the video. It crops the panel on the right, reads the name and level with Apple’s Vision OCR, matches the name to the catalog, then finds the selected card on the left.</p>`;
  const $=s=>scanner.querySelector(s),video=$('video'),box=k=>$('.sv-box--'+k);
  let cursor=0,found=[],seen={},done=false,raf=0,playing=false;

  function place(node,b,label){
    node.hidden=!b;if(!b)return;
    const pad=node===box('card')?0:4;
    node.style.cssText=`left:${(b[0]-pad)/10}%;top:${(b[1]-pad)/10}%;width:${(b[2]+pad*2)/10}%;height:${(b[3]+pad*2)/10}%`;
    node.firstChild.textContent=label;
  }
  function overlay(f){
    const s=f&&f.s!=null?catalog[f.s]:null,ok=s&&found.includes(f.s);
    place(box('card'),s&&f.c,ok?'✓ '+s.name:'Selected card');
    place(box('name'),s&&f.n,s?s.name:'');
    place(box('lv'),s&&f.v,s&&f.l?'Lv '+f.l:'');
    place(box('m'),s&&f.w,'Mastered');
    scanner.classList.toggle('is-hit',!!ok);
    const [lv,m]=s?scan.final[f.s]||[f.l,f.m]:[];
    $('.sv-now').innerHTML=s?`${art(s.name,false)}<div><small>${ok?'✓ Saved to the list':'Reading…'}</small><b>${esc(s.name)}</b><span>${esc(s.rarity)} · ${f.q?'Needs summon':'Lv '+lv}${m?' · Mastered':''}</span></div>`:
      `<div><small>${cursor?'Reading…':'Ready'}</small><b>${cursor?'No sprite matched':'Press Start import'}</b><span>${cursor?'Waiting for a sprite name in the panel.':`${Object.keys(scan.final).length} sprites are selected in this clip. Each one is saved as it’s read.`}</span></div>`;
  }
  function results(){
    $('.sv-found h3').textContent=`${found.length} read · saved to “${profiles[1].name}”`;
    $('.sv-found').hidden=!found.length;
  }
  // a sprite is saved once two frames agree on it, as in the app
  function commit(i){
    found.push(i);
    const [level,m]=scan.final[i],item=profiles[1].items[i],q=scan.frames.some(f=>f.s===i&&f.q);
    Object.assign(item,{owned:true,level,master:!!m,needed:q});
    note(`Test recording · ${catalog[i].name} · ${q?'needs summon':'Lv '+level}`,i);
    $('.sv-list').insertAdjacentHTML('afterbegin',`<div>${art(catalog[i].name,false)}<b>${esc(catalog[i].name)}</b><small>${q?'Summon':'Lv '+level}${m?' ♛':''}</small></div>`);
  }
  function advance(t){
    const before=found.length;
    while(cursor<scan.frames.length&&scan.frames[cursor].t<=t){
      const f=scan.frames[cursor++];
      if(f.s==null||found.includes(f.s))continue;
      seen[f.s]=(seen[f.s]||0)+1;
      if(seen[f.s]>1)commit(f.s);
    }
    // what's drawn follows the video, even if it was moved back
    overlay(scan.frames.findLast(f=>f.t<=t));
    $('progress').value=Math.min(1,t/(video.duration||243.8));
    $('.sv-time').textContent=clock(t)+' / '+clock(video.duration||243.8);
    if(found.length!==before){results();top()}
  }
  function loop(){
    if(!playing)return;
    advance(video.currentTime);
    raf=requestAnimationFrame(loop);
  }
  const label=()=>{const b=$('[data-do=scan-go]');b.textContent=done?'View list':playing?'Pause':cursor?'Resume':'Start import'};
  video.onplay=()=>{playing=true;scanner.classList.add('is-on');label();cancelAnimationFrame(raf);loop()};
  video.onpause=()=>{playing=false;scanner.classList.remove('is-on');label()};
  video.onloadedmetadata=()=>{$('.sv-time').textContent=clock(video.currentTime)+' / '+clock(video.duration)};
  video.onerror=()=>{$('.sv-now').innerHTML='<div><b>The recording didn’t load</b><span>Reopen this window to try again, or skip to the results.</span></div>'};
  function finish(){
    if(done)return;
    advance(Infinity);
    // a sprite on screen for a single sampled frame still counts at the end of the clip
    Object.keys(scan.final).map(Number).filter(i=>!found.includes(i)).forEach(commit);
    done=true;video.pause();results();label();top();
    $('progress').value=1;$('.sv-time').textContent='Done';$('[data-do=scan-skip]').hidden=true;
    note(`Test recording · scan finished · ${found.length} sprites read`);
    $('.sv-now').innerHTML=`<div><small>Scan complete</small><b>${found.length} sprites saved</b><span>The other ${catalog.length-found.length} aren’t selected in this clip.</span></div>`;
    scanner.querySelectorAll('.sv-box').forEach(b=>b.hidden=true);
  }
  video.onended=finish;
  function start(){who=1;video.play().catch(()=>video.onerror())}
  overlay();results();$('.sv-time').textContent='0:00';

  /* ---------- pages ---------- */
  function top(){
    root.querySelector('.sv-count').textContent=`${count()} / ${catalog.length} owned`;
    const p=root.querySelector('header [data-do=profile]');
    p.textContent=profiles[who].name+' ⇄';p.title='Switch profile';
  }
  function cards(){
    const list=profiles[who].items;
    page.querySelector('.sprite-grid').innerHTML=catalog.map(({name,rarity:r},i)=>{
      const s=list[i];
      if(rarity!=='Any rarity'&&r!==rarity)return '';
      if(!name.toLowerCase().includes(query.toLowerCase()))return '';
      if(filter==='Owned'&&!s.owned||filter==='Missing'&&s.owned||filter==='Mastered'&&!(s.master&&s.owned)||filter==='Summon'&&!s.needed)return '';
      const state=!s.owned?'Locked':s.needed?'Needs summon':[s.level&&'Lv '+s.level,s.master&&'Mastered'].filter(Boolean).join(' · ')||'Owned';
      return btn('card'+i,`<span class="sv-art" data-r="${r}">${art(name)}</span><b>${esc(name)}</b><small>${r} · ${state}</small>`,i===selected,s.owned?'':'data-locked');
    }).join('')||'<p>No matches</p>';
  }
  function detail(){
    const {name,rarity:r}=catalog[selected],s=profiles[who].items[selected];
    const variant=VARIANTS.find(v=>name.startsWith(v+' ')),base=variant?name.slice(variant.length+1):name;
    return `<aside class="sv-detail"><span class="sv-art" data-r="${r}">${art(name,false)}</span><div><h2>${esc(name)}</h2><small>${r}${!s.owned?' · Locked':s.level?' · Lv '+s.level:''}</small>
      <p>${esc(saved.about[base]||'')} ${esc(saved.about[variant]||'')}</p>
      ${btn('owned',s.owned?'Owned ✓':'Mark owned',s.owned)}${btn('master',s.master?'Mastered ✓':'Mastered',s.master)}${btn('needed',s.needed?'Needs summon ✓':'Needs summon',s.needed)}${btn('minus','−',false,'aria-label="Level down"')} Level ${s.level} ${btn('plus','+',false,'aria-label="Level up"')}${btn('done','Done')}</div></aside>`;
  }
  const pages=[
    ()=>`<div class="filters"><input placeholder="Search sprites" aria-label="Search sprites" value="${esc(query)}"><select aria-label="Rarity">${['Any rarity',...new Set(catalog.map(x=>x.rarity))].map(x=>`<option ${x===rarity?'selected':''}>${esc(x)}</option>`).join('')}</select>${['All','Owned','Missing','Mastered','Summon'].map(x=>btn('filter'+x,x===filter?x+' ✓':x,x===filter)).join('')}</div>
      ${selected>=0?detail():''}${who===1&&!count()?`<div class="sv-empty"><b>Nothing here yet</b><p>Import the test recording to fill this profile.</p>${btn('tab2','Go to Import',true)}</div>`:''}<div class="sprite-grid"></div>`,
    ()=>`<h2>Choose a window</h2><p>On a Mac, Sprite Vault can watch a game window live. It checks that the Sprites → Collection page is open before it saves anything. Pick one to see what it does.</p>
      <div class="sv-windows">${btn('win-lobby','<b>Remote Play</b><small>Game lobby</small>',picked==='lobby')}${btn('win-sprites','<b>Remote Play</b><small>Sprites → Collection</small>')}</div>
      ${picked==='lobby'?'<p class="sv-warn" role="status"><b>Please open Sprites → Collection.</b> This window doesn’t show the collection, so nothing was saved.</p>':''}`,
    ()=>'<h2>Import a recording</h2>',
    ()=>{
      const [a,b]=[0,1].map(p=>profiles[p].items),only=(x,y)=>catalog.map((c,i)=>x[i].owned&&!y[i].owned?i:-1).filter(i=>i>=0);
      const col=(p,list)=>`<div><h3>Only in ${esc(profiles[p].name)} · ${list.length}</h3><div class="sv-list">${list.map(i=>`<div>${art(catalog[i].name)}<b>${esc(catalog[i].name)}</b><small>${catalog[i].rarity}</small></div>`).join('')||'<p>None</p>'}</div></div>`;
      return `<h2>${esc(profiles[0].name)} · ${count(0)}　/　${esc(profiles[1].name)} · ${count(1)}</h2><p>${a.filter((s,i)=>s.owned&&b[i].owned).length} sprites are in both.</p><div class="sv-cols">${col(0,only(a,b))}${col(1,only(b,a))}</div>`;
    },
    ()=>'<h2>Activity</h2>'+(log.length?log.map(x=>`<p class="sv-log">${x.i!=null?art(catalog[x.i].name):'<i></i>'}<span>${esc(x.text)}</span><time>${x.at.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</time></p>`).join(''):`<p>Scans and edits are logged here. Import the test recording or change a sprite to add one.</p>`)
  ];
  function draw(){
    if(tab!==2&&!video.paused)video.pause();
    top();
    root.querySelector('nav').innerHTML=TABS.map((x,i)=>btn('tab'+i,x,i===tab)).join('');
    page.innerHTML=pages[tab]();
    if(tab===2)page.append(scanner);
    if(tab===0){
      cards();
      page.querySelector('select').onchange=e=>{rarity=e.target.value;cards()};
      page.querySelector('input').oninput=e=>{query=e.target.value;cards()};
    }
    aim();
  }

  /* ---------- the tour ---------- */
  const steps=[
    ['My real collection','This is the data saved by the Mac app: all 117 sprites, with my levels and masteries. Search it, filter it or select a sprite for details.',()=>{tab=0;who=0;selected=-1},'.filters'],
    ['Each sprite','A sprite’s page shows what it does and its level. Changes you make stay in this window.',()=>{tab=0;who=0;selected=1},'.sv-detail'],
    ['Import a recording','This is my test recording. Press Next to start the import.',()=>{tab=2},'[data-do=scan-go]'],
    ['Reading in real time','The dashed area is what gets read. Boxes mark the name, level, mastery badge and selected card. Each sprite joins the list as it’s confirmed.',()=>{tab=2;if(!done)start()},'.sv-stage'],
    ['Compare','See which sprites the recording missed and what’s in both lists.',()=>{tab=3},'.sv-cols'],
    ['Activity','Every sprite the scan saved is logged here, along with your edits.',()=>{tab=4},'.sv-page h2']
  ];
  function aim(){
    root.querySelectorAll('.sv-aim').forEach(n=>n.classList.remove('sv-aim'));
    if(tour>=0)root.querySelector(steps[tour][3])?.classList.add('sv-aim');
  }
  function guide(i){
    tour=i<steps.length?i:-1;
    tourBox.hidden=tour<0;
    if(tour<0){aim();return}
    steps[tour][2]();draw();
    tourBox.innerHTML=`<div><small>${tour+1} of ${steps.length}</small><b>${steps[tour][0]}</b><p>${steps[tour][1]}</p></div><div>${tour?btn('tour-back','Back'):''}${btn('tour-next',tour===steps.length-1?'Finish':'Next',true)}${btn('tour-end','Close')}</div>`;
    root.querySelector('.sv-aim')?.scrollIntoView({block:'nearest'});
  }

  /* ---------- input ---------- */
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-do]');if(!b)return;
    const k=b.dataset.do;
    if(k==='tour')return guide(0);
    if(k==='tour-next')return guide(tour+1);
    if(k==='tour-back')return guide(tour-1);
    if(k==='tour-end')return guide(steps.length);
    if(k==='scan-go'){
      if(done){tab=0;who=1;filter='Owned';selected=-1;return draw()}
      if(playing)video.pause();else start();
      return top();
    }
    if(k==='scan-skip'){who=1;return finish()}
    if(k.startsWith('speed')){
      video.playbackRate=+k.slice(5);
      scanner.querySelectorAll('.sv-speed button').forEach(x=>x.classList.toggle('chosen',x===b));
      return;
    }
    if(k.startsWith('tab')){tab=+k.slice(3);picked=''}
    if(k==='win-lobby')picked='lobby';
    if(k==='win-sprites'){tab=2;draw();if(!done)start();return}
    if(k.startsWith('filter'))filter=k.slice(6);
    if(k==='profile'){who=1-who;selected=-1}
    if(k.startsWith('card'))selected=+k.slice(4);
    if(k==='done')selected=-1;
    if(['owned','master','needed','minus','plus'].includes(k)){
      const s=profiles[who].items[selected],name=catalog[selected].name;
      if(k==='minus')s.level=Math.max(1,s.level-1);
      else if(k==='plus')s.level=Math.min(5,s.level+1);
      else s[k]=!s[k];
      if(k!=='owned'&&(k==='plus'||k==='minus'||s[k]))s.owned=true;
      if(s.owned)s.level=s.level||1;else Object.assign(s,{level:0,master:false,needed:false});
      if(s.level===5)s.master=true;
      note(`${profiles[who].name} · ${name} · ${!s.owned?'locked':s.needed?'needs summon':'Lv '+s.level+(s.master?' · Mastered':'')}`,selected);
    }
    draw();
    if(k.startsWith('card'))page.querySelector('.sv-detail').scrollIntoView({block:'nearest'});
  });
  root.closest('.osw')?.addEventListener('keydown',e=>{
    if(!e.ctrlKey||!e.altKey||e.code!=='KeyS'&&e.code!=='KeyX')return;
    e.preventDefault();tab=e.code==='KeyS'?1:0;draw();
  });
  draw();
  let toured=true;
  try{toured=localStorage.getItem('srm-vault-tour');localStorage.setItem('srm-vault-tour','1')}catch(e){}
  if(!toured)guide(0);
}
