// Run with node --test tests/grove.test.cjs. No camera or network required.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve, dirname } = require('node:path')
const read = path => readFileSync(path, 'utf8')
const noop = () => {}

function storage() {
  const map = new Map()
  return { getItem: key => map.get(key) ?? null, setItem: (key, val) => map.set(key, val),
    removeItem: key => map.delete(key) }
}

// Run the actual page scripts, substituting only browser services and MediaPipe.
function boot(page, sessionStorage = storage()) {
  const file = resolve(__dirname, '../grove', page)
  const html = read(file)
  const events = {}, nodes = {}, counts = { cameras: 0, stopped: 0, closed: 0, frames: 0 }
  function node(id) {
    return { id, style: { setProperty: noop }, children: [], offsetWidth: 120, offsetHeight: 40,
      classList: { add: noop, remove: noop, toggle: noop },
      setAttribute(k, v) { this[k] = String(v) }, getAttribute(k) { return this[k] },
      append(child) { this.children.push(child) }, querySelector() { return this },
      showModal() { this.open = true }, close() { this.open = false },
      addEventListener: noop, focus: noop, play: async () => {},
      getContext: () => ({ putImageData() { counts.frames++ } }) }
  }
  for (const [, id] of html.matchAll(/\bid="([\w-]+)"/g)) nodes[id] = node(id)
  const document = { getElementById: id => nodes[id], createElement: () => node(''),
    querySelectorAll: () => [], addEventListener: noop }
  const camera = { async getUserMedia() {
    counts.cameras++
    return { getTracks: () => [{ stop() { counts.stopped++ } }] }
  } }
  const api = {
    FilesetResolver: { forVisionTasks: async () => ({}) },
    FaceDetector: { createFromOptions: async () => ({ close: noop }) },
    FaceLandmarker: { createFromOptions: async () => ({
      close() { counts.closed++ }, detectForVideo: () => ({ faceLandmarks: [api.points] })
    }) }
  }
  const env = { api, document, navigator: { mediaDevices: camera }, window: {},
    innerWidth: 240, innerHeight: 144, sessionStorage, localStorage: storage(),
    location: { pathname: '/grove/' + page, search: '?weather=clear&time=noon' },
    matchMedia: () => ({ matches: false }), ImageData: class {},
    fetch: async () => { throw Error('offline') }, setInterval: noop, setTimeout: noop,
    requestAnimationFrame: noop, addEventListener(type, fn) { (events[type] ??= []).push(fn) }
  }
  env.window.addEventListener = env.addEventListener
  function run(code) {
    const local = code.replaceAll("import(base+'/vision_bundle.mjs')", 'api')
    return new Function(...Object.keys(env), local)(...Object.values(env))
  }
  for (const [, src, name] of html.matchAll(/<script src="([^"]+\/(eyes|lens)\.js)">/g)) {
    const factory = name === 'eyes' ? 'groveEyes' : 'groveLens'
    env.window[factory] = run(read(resolve(dirname(file), src)) + '\nreturn ' + factory)
  }
  const script = html.split('<script>')[1].split('</script>')[0]
  const game = run(script + `
    return { eyes, home, hide, select, tick, held, routeToChest, trackPose, steeringOffset,
      get state(){return {px,pz,yaw,drive,opened,auto,tracking,focusX,aimX}},
      fast(){render=mark=lightning=()=>{};reduced=true},
      pose(angle,now){trackPose(.5,.45,0,-angle,.175,now);const offset=steeringOffset(focusX,.1);return aimX+offset},
      place(x,z){px=x;pz=z},
      walkTo(i){auto=i;route=routeToChest(i);return route},
      walk, free, land, distanceToChest, reach, rand
    }`)
  const key = (key, type='keydown', options={}) => events[type].forEach(fn =>
    fn({ key, preventDefault: noop, ...options }))
  return { ...env, game, nodes, counts, key, events, camera, html }
}

for (const page of ['index.html', 'snap/index.html']) {
  test(page + ' boots, renders a frame and links Website to Projects', () => {
    const { game, counts, html, window } = boot(page)
    assert.ok(window.groveEyes && window.groveLens)
    game.tick(100)
    assert.equal(counts.frames, 1)
    assert.match(html, /id="site" href="https:\/\/seanmadanu\.com\/projects\.html"/)
  })
}

function simulateEyes(app) {
  const { nodes, game, api } = app
  const video = nodes.webcam
  Object.assign(video, { videoWidth: 640, videoHeight: 480, readyState: 3 })
  let now = performance.now()
  return (u, v, frames=17, blink=false) => {
    const p = api.points = Array(478)
    for (const [a,b,i,t,l] of [[33,133,468,159,145],[362,263,473,386,374]]) {
      p[a]={x:.4,y:.5}; p[b]={x:.5,y:.5}
      p[i]={x:.45-.006*u,y:.5+.005*v}
      p[t]={x:.45,y:.48}; p[l]={x:.45,y:blink?.48:.52}
    }
    for(let j=0;j<frames;j++) {
      now+=80
      video.currentTime=now/1000
      game.eyes.update(now,false)
    }
    return now
  }
}

for (const page of ['index.html','snap/index.html']) {
  test(page+' automatically calibrates eyes, shares one stream and restores after refresh', async () => {
    const app=boot(page)
    const {nodes,counts,game}=app
    assert.equal(counts.cameras,0)
    await nodes.head.onclick()
    assert.equal(counts.cameras,1)
    assert.ok(game.eyes.calibrating)
    const sample=simulateEyes(app)
    for(const point of [[0,0],[-1,-1],[1,-1],[1,1],[-1,1]]) sample(...point)
    assert.equal(nodes.eyes.textContent,'Eyes on')
    assert.ok(!game.eyes.calibrating)
    const boxes=[[220,490,400,650],[530,490,700,650],[810,470,930,550]]
    for(const [u,expected] of [[-1,0],[.3,1],[1,2]]) {
      const now=sample(u,-1)
      game.eyes.highlight(boxes,1000,1000,now,true)
      assert.equal(game.eyes.highlight(boxes,1000,1000,now+90,true),expected)
      assert.equal(game.eyes.highlight(boxes,1000,1000,now+200,false),-1)
    }
    sample(0,0,4,true)
    assert.equal(game.eyes.gaze,null)
    await nodes.head.onclick()
    assert.equal(counts.stopped,1)
    assert.equal(counts.closed,1)
    const next=boot(page,app.sessionStorage)
    await next.nodes.head.onclick()
    assert.equal(next.nodes.eyes.textContent,'Eyes on')
    assert.ok(!next.game.eyes.calibrating)
    next.nodes.redoEyes.onclick()
    assert.ok(next.game.eyes.calibrating)
    next.nodes.cancelEyes.onclick()
    assert.ok(next.game.state.tracking)
    assert.equal(next.nodes.eyes.getAttribute('aria-pressed'),'false')
  })

  test(page+' head tracking stays active if the eye model fails',async()=>{
    const {api,nodes,game}=boot(page)
    api.FaceLandmarker.createFromOptions=async()=>{throw Error('unavailable')}
    await nodes.head.onclick()
    assert.ok(game.state.tracking)
    assert.equal(nodes.eyes.getAttribute('aria-pressed'),'false')
    assert.match(nodes.notice.textContent,/Head tracking is still on/)
  })

  test(page+' camera denial leaves keyboard controls available',async()=>{
    const {camera,nodes,game,key}=boot(page)
    camera.getUserMedia=async()=>{throw {name:'NotAllowedError'}}
    await nodes.head.onclick()
    assert.ok(!game.state.tracking)
    assert.ok(!game.eyes.calibrating)
    key('w')
    game.tick(100)
    assert.equal(game.state.drive,1)
  })

  test(page+' disabling the camera during model loading closes the late detector',async()=>{
    const {nodes,api,counts,game}=boot(page)
    let finish, started
    const loading=new Promise(resolve=>{started=resolve})
    api.FaceLandmarker.createFromOptions=()=>new Promise(resolve=>{finish=resolve;started()})
    const start=nodes.head.onclick()
    await loading
    await nodes.head.onclick()
    finish({close(){counts.closed++}})
    await start
    assert.equal(counts.closed,1)
    assert.equal(counts.stopped,1)
    assert.ok(!game.eyes.calibrating&&!game.state.tracking)
  })

  for(const sign of [-1,1]) test(page+' 12 repeated '+(sign<0?'left':'right')+' turns with incomplete return',()=>{
    const {game}=boot(page)
    let t=0, last=0, heading=0
    function hold(angle,n) {
      for(let j=0;j<n;j++)heading=game.pose(angle*sign,t+=50)*sign
    }
    hold(0,10)
    for(let i=0;i<12;i++){
      hold(.089,16)
      assert.ok(heading-last>.6,'turn '+(i+1)+' locked')
      last=heading
      hold(.012,7)
      assert.ok(Math.abs(last-heading)<.01)
    }
    hold(.089,150)
    const locked=heading
    hold(.089,100)
    assert.ok(Math.abs(heading-locked)<.001)
  })

  test(page+' WASD, arrows, shortcut modifiers, key release and blur',()=>{
    const {game,key,events}=boot(page)
    game.fast()
    let t=0
    function step(){game.tick(t+=25);return game.state}
    key('w','keydown',{metaKey:true})
    assert.equal(step().drive,0)
    key('W'); key('ArrowUp'); key('w','keyup')
    assert.equal(step().drive,1)
    key('ArrowUp','keyup'); key('s')
    assert.equal(step().drive,-1)
    key('s','keyup'); key('a')
    assert.ok(step().aimX<0)
    key('a','keyup'); key('ArrowRight')
    step()
    assert.ok(step().aimX>0)
    events.blur.forEach(fn=>fn())
    assert.equal(game.held.size,0)
    assert.equal(step().drive,0)
  })

  test(page+' open both documents from near and far, then close with Escape',()=>{
    const {game,key,nodes}=boot(page)
    game.fast()
    let now=0
    for(const [x,z,id] of [[0,-11.6,0],[0,15,1],[-2.7,1,0],[2.7,-1,1],[0,1.5,0]]){
      game.place(x,z)
      key(String(id+1))
      for(let n=0;game.state.opened<0&&n<1000;n++)game.tick(now+=20)
      assert.equal(game.state.opened,id)
      assert.equal(nodes.paper.hidden,false)
      if(game.distanceToChest(id,x,z)<=game.reach) {
        assert.equal(game.state.px,x)
        assert.equal(game.state.pz,z)
      }
      key('Escape')
      assert.equal(game.state.opened,-1)
      assert.equal(nodes.paper.hidden,true)
    }
  })
}

for (const page of ['index.html','snap/index.html']) {
  test(page+' routes from seeded positions stay continuous and end within reach', t=>{
    const {game:g}=boot(page)
    let checked=0
    for(const id of [0,1]){
      for(let n=0;n<350;n++){
        const x=g.rand()*22-11,z=g.rand()*27-11.8
        if(!g.free(x,z,g.land(x,z)))continue
        g.place(x,z)
        const route=g.walkTo(id)
        assert.ok(route,'unreachable chest from '+[x,z])
        for(let frame=0;route.length&&frame<3000;frame++){
          const a=g.state
          g.walk(1/120)
          const b=g.state
          assert.ok(Math.hypot(a.px-b.px,a.pz-b.pz)<=.038)
        }
        assert.equal(route.length,0)
        assert.ok(g.distanceToChest(id,g.state.px,g.state.pz)<=g.reach+.0001)
        checked++
      }
    }
    assert.ok(checked>400)
    t.diagnostic(checked+' routes')
  })

  test(page+' a held turn, short glance or blocked movement cannot accumulate heading',()=>{
    const {game:g}=boot(page)
    for(let n=0;n<60;n++)g.steeringOffset(1.4,0)
    assert.equal(g.state.aimX,0)
    g.steeringOffset(.9,.04)
    g.steeringOffset(0,.04)
    assert.equal(g.state.aimX,0)
    for(let n=0;n<90;n++)g.steeringOffset(.9,.04)
    assert.equal(g.state.aimX,.9)
    assert.equal(g.steeringOffset(.2,.04),0)
    assert.equal(g.state.aimX,.9)
  })
}

test('shared lens keeps focus sharp, clears motion on stop and respects reduced motion',()=>{
  const {window,nodes}=boot('index.html')
  const w=240,h=144,n=w*h
  const z=new Float32Array(n).fill(.4),src=new Uint32Array(n),out=new Uint32Array(n)
  for(let i=0;i<n;i++)src[i]=i%7<3?0xffffffff:0xff000000
  const pose={x:0,y:0,z:0,yaw:0,pitch:0,cy:1,sy:0,cp:1,sp:0}
  let draw=window.groveLens(nodes.scene,false),now=0
  function frame(gaze=null){
    out.set(src)
    draw(out,z,w,h,130,pose,gaze,false,now+=16)
  }
  frame();frame()
  assert.deepEqual(out,src)
  for(let i=0;i<30;i++)frame([.25,.5])
  const left=w*72+60,right=w*72+180
  assert.equal(out[left],src[left])
  assert.notEqual(out[right],src[right])
  nodes.focusBlur.onclick()
  pose.yaw+=.07
  frame()
  assert.notDeepEqual(out,src)
  frame()
  assert.deepEqual(out,src)
  draw=window.groveLens(nodes.scene,true)
  frame()
  pose.yaw+=.07
  frame([.25,.5])
  assert.deepEqual(out,src)
})
