/* node qa/missions.cjs [--phone] [--weekend]
   Drive every assisted career route in the offline HTML. A test-only hook
   replaces the animation clock in memory. The actual controls, physics,
   city, trip scoring and mission verdict all run in the browser. */
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {chromium,devices}=require('playwright')

function timedDrive(){
 const key=(code,type='keydown')=>window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+code,cancelable:true}))
 const tap=k=>{key(k);key(k,'keyup')}
 let lastLook=-10,lastSide=0,waiting=0,longest=0
 key('W')
 for(let n=0;n<15*900&&!paused;n++){
  const {turn}=eventInfo(path,s,time,city)
  if(turn&&turn.d<26){
   const side=Math.sign(turn.angle)
   if(cockpit.signal!==side)tap(side>0?'E':'Q')
   if(turn.d<15&&(lastSide!==side||time-lastLook>3)){
    tap(side>0?'X':'Z')
    lastLook=time;lastSide=side
   }
  }
  for(let i=0;i<5&&!paused;i++)tick(1/75)
  if(paused)break
  // Advance traffic at 15 fps, omitting the GPU draw between endpoints.
  blocked=city.update(x,z,h,time,1/15,level,{edge,s,path,velocity,reverse,assist,dim,signal:cockpit.signal,env:sky.env})
  waiting=velocity<.15?waiting+1:0
  longest=Math.max(longest,waiting)
  if(waiting>15*70)break
 }
 key('W','keyup')
 return {...report(),wait:Math.round(longest/15)}
}

// Reverse into the Weekend bay using the steering sequence in parking.cjs.
// Use actual keyboard controls and allow time for steering lock and braking.
function timedPark(){
 const input=(code,held)=>window.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code,cancelable:true}))
 const run=n=>{for(let i=0;i<n&&!paused;i++)tick(1/75)}
 const leg=(metres,right=false)=>{
  if(right)input('KeyD',true)
  run(190)
  const start=travel
  input('KeyW',true)
  for(let n=0;n<1800&&!paused;n++){
   if(travel-start+velocity*velocity/(2*3.86)+velocity*.066>=metres)break
   tick(1/75)
  }
  input('KeyW',false)
  input('KeyS',true)
  run(34)
  input('KeyS',false)
  if(right)input('KeyD',false)
 }
 input('ShiftLeft',true)
 leg(yard.start.x-physics.radius-physics.wb/2)
 leg(physics.radius*Math.PI/2,true)
 leg(yard.target.z-z)
 input('ShiftLeft',false)
 input('KeyS',true)
 run(100)
 input('KeyS',false)
 render(0)
 return practice.report
}

async function weekend(page,phone){
 const press=s=>page.locator(s+':visible').first()[phone?'tap':'click']()
 const life=k=>press('[data-life="'+k+'"]')
 const progress=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('spree.fiction.41')).life4)
 const van='sim-ostmere-takt-kiez'
 await press('#life-promo button')
 await life('open/weekend')
 assert.equal(await page.locator('#life-car').inputValue(),van)
 await life('play')
 for(const bag of ['large','large','cabin'])await press('[data-ix="add-'+bag+'"]')
 await press('[data-ix="complete"]')
 assert.equal((await progress()).active.weekend.index,1)
 await life('play')
 await page.locator('#bf-speed').waitFor()
 const trip=await page.evaluate(()=>timedDrive())
 assert(trip.arrived&&trip.score>=95&&!trip.serious,JSON.stringify(trip.log))
 assert.equal(trip.turns,trip.signals)
 assert.equal(trip.turns,trip.looks)
 await press('.bf-buttons [data-fb="back"]')
 assert.equal((await progress()).active.weekend.index,2)
 await life('play')
 await page.locator('.pk-run').waitFor()
 const park=await page.evaluate(()=>timedPark())
 assert(park?.realistic&&park.score>=90&&park.contacts===0,JSON.stringify(park))
 await press('.bf-buttons [data-fb="back"]')
 await page.locator('.life-win').waitFor()
 const bank=await progress()
 assert(!bank.active.weekend)
 const win=bank.best.weekend
 assert.equal(win.car,van)
 assert.equal(win.steps.length,3)
 assert.equal(win.score,Math.round((trip.score+park.score)/2))
 console.log('Weekend complete',phone?'phone':'desktop',win)
 await page.reload()
 assert.deepEqual((await progress()).best.weekend,win)
}

async function main(){
 const html=readFileSync(__dirname+'/../index.html','utf8')
 const marker='controls();fit();animate(performance.now())'
 assert.equal(html.split(marker).length,2,'Expected one free drive entry point')
 const source=html.replace(marker,()=> 'controls();fit();render(.016);window.timedDrive='+timedDrive.toString()+'; window.timedPark='+timedPark.toString())
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const phone=process.argv.includes('--phone')
  const page=await browser.newPage(phone?{...devices['Pixel 7'],deviceScaleFactor:1}:{viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.context().setOffline(true)
  if(process.argv.includes('--weekend')){
   page.setDefaultTimeout(15500)
   await page.route('http://127.0.0.1/',r=>r.fulfill({contentType:'text/html',body:source}))
   await page.goto('http://127.0.0.1/',{timeout:60000})
   await weekend(page,phone)
   assert.deepEqual(errors,[])
   return
  }
  await page.setContent(source)
  const ids=await page.evaluate(()=>BerlinCareer.missions.filter(m=>m.route&&!m.manual).map(m=>m.id))
  for(const name of ['weekend','commute','rain','shelf','winter'])assert(ids.includes(name),name)
  for(const id of ids){
   const result=await page.evaluate(id=>{
    const m=BerlinCareer.missions.find(m=>m.id===id)
    const car=CARS.find(c=>c.id===(m.car||'sim-lumori-fenn-kiez'))
    const root=document.getElementById('drive')
    root.hidden=false
    const [start,dest]=m.route
    const dispose=startBerlin(root,car,'#11c4ab',()=>{},{mission:m,start,dest,assist:true})
    try{
     const r=timedDrive()
     const verdict=BerlinCareer.outcome(m,'drive',r)
     const {score,turns,signals,looks,serious,red,unsafe,blocks,distance,elapsed,wait,arrived}=r
     return {id,car:car.id,score,turns,signals,looks,serious,red,unsafe,blocks,distance,elapsed,wait,arrived,
      fail:verdict.fail,log:verdict.fail?r.log:undefined}
    }finally{dispose()}
   },id)
   console.log(JSON.stringify(result))
   if(result.fail||!result.arrived||result.serious||result.signals!==result.turns||result.looks!==result.turns)
    errors.push(id+' '+(result.fail||'Missed a signal or shoulder check'))
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
