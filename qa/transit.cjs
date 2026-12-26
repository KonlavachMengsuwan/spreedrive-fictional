/* Run after building. The test pauses real-time drawing, then advances the
   actual car and simulated traffic in fixed steps, with driving inputs.
   A separate static probe checks reversing and tram crossings. */
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {chromium,devices}=require('playwright')
function trafficProbe(){
 const metric={trains:0,bell:0,walk:0,cyclist:0,coach:0,braked:false,rear:false,
  crossing:false,stopped:false,ambient:false}
 let top=0
 const key=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',cancelable:true}))
 key('keydown')
 for(let j=0;j<390&&!paused;j++){
  for(let i=0;i<5;i++)tick(1/75)
  const state={edge,s,path,velocity,reverse,assist,dim,signal:cockpit.signal,env:sky.env}
  blocked=city.update(x,z,h,time,1/15,level,state)
  const near=city.nearby
  metric.trains=Math.max(metric.trains,city.transit.actors.length/3)
  metric.bell+=Number(near.tramBell)
  metric.walk+=Number(city.people.actors.some(q=>q.midblock&&q.crossing))
  metric.cyclist+=Number(city.people.actors.some(q=>q.busBike))
  metric.coach+=Number(near.coach.includes('behind bus'))
  top=Math.max(top,velocity)
  if(near.careType==='person'){
   if(velocity<top-2)metric.braked=true
   if(city.motorists.actors.some(q=>q.braking&&q.speed<2))metric.ambient=true
  }
 }
 key('keyup')
 metric.distance=Math.round(travel)
 // Use a stationary reverse pose with an open view of the road behind.
 const sample=(id,u,reverse,frames)=>{
  city.reset()
  const e=BerlinRoads.links[id],[px,pz]=BerlinRoads.position(e,u)
  const state={edge:e,s:u,path:[e],velocity:0,reverse,assist:false,dim,signal:0,env:sky.env}
  for(let j=0;j<frames;j++){
   city.update(px,pz,e.angle,j/15,1/15,1,state)
   const q=city.nearby
   if(reverse&&q.careType==='rear'&&q.gap<14&&city.people.actors.some(a=>a.midblock&&a.crossing))metric.rear=true
   if(q.coach.includes('Tram crossing'))metric.crossing=true
   if(city.transit.actors.some(a=>a.station))metric.stopped=true
  }
 }
 sample(968,52,true,170)
 sample(2423,0,false,820)
 return metric
}
async function run(){
 const marker='controls();fit();animate(performance.now())'
 const src=readFileSync(__dirname+'/../index.html','utf8')
 assert(src.includes(marker),'Missing driving loop')
 const html=src.replace(marker,()=>'controls();fit();render(.016);window.trafficProbe='+trafficProbe)
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const phone=process.argv.includes('--phone')
  const p=await browser.newPage(phone?{...devices['Pixel 7'],viewport:{width:854,height:393},deviceScaleFactor:1}:{viewport:{width:1280,height:800}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.context().setOffline(true)
  await p.setContent(html)
  await p.evaluate(()=>{
   const root=document.getElementById('drive')
   root.hidden=false
   window.finishProbe=startBerlin(root,CARS[0],'#fdb739',()=>{},{start:0,dest:1,assist:true,inside:true})
  })
  const results=await p.evaluate(()=>trafficProbe())
  await p.evaluate(()=>finishProbe())
  console.log(results)
  assert.deepEqual(errors,[])
  assert(results.trains>=2&&results.bell>0&&results.stopped&&results.crossing,'Trams')
  assert(results.walk&&results.braked&&results.ambient&&results.rear,'Unexpected crossing and rear watch')
  assert(results.cyclist&&results.coach,'Cyclist behind a bus')
  assert(results.distance>100,'Traffic failed to clear')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
