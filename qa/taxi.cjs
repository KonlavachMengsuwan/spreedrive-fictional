/* All six taxi fares. In-memory acceleration replaces only the display
   clock. Use touch/desktop menus + keyboard controls. No score overrides. */
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {chromium,devices}=require('playwright')
function runTaxi(){
 const key=(code,type='keydown')=>window.dispatchEvent(new KeyboardEvent(type,{code:'Key'+code,cancelable:true}))
 const tap=k=>{key(k);key(k,'keyup')}
 if(!cab.boarded)throw Error('Missing passenger')
 let lastLook=-10,lastSide=0,waiting=0,longest=0,holding=false
 key('W')
 for(let n=0;n<15*950&&!paused;n++){
  const {turn}=eventInfo(path,s,time,city)
  if(turn&&turn.d<26){
   const side=Math.sign(turn.angle)
   if(cockpit.signal!==side)tap(side>0?'E':'Q')
   if(turn.d<15&&(lastSide!==side||time-lastLook>3)){
    tap(side>0?'X':'Z')
    lastLook=time;lastSide=side
   }
  }
  if(!holding&&cab.atZone(x,z)&&velocity<.25){
   key('W','keyup');key('S');holding=true
  }
  for(let i=0;i<5&&!paused;i++)tick(1/75)
  if(paused)break
  blocked=city.update(x,z,h,time,1/15,level,{edge,s,path,velocity,reverse,assist,dim,signal:cockpit.signal,env:sky.env})
  waiting=velocity<.15?waiting+1:0
  longest=Math.max(longest,waiting)
  if(waiting>15*74)break
 }
 key('W','keyup');key('S','keyup')
 const r=report(),fare=BerlinDistrict.result(task,r)
 render(0)
 return {job:task.i,arrived,drop:cab.drop,distance:r.distance,seconds:r.elapsed,wait:Math.round(longest/15),
  score:r.score,turns:r.turns,signals:r.signals,looks:r.looks,serious:r.serious,...fare,
  issue:arrived&&!r.serious?undefined:{at:edge.id,s,zone:cab.spotDistance(x,z),lead:city.nearby.lead?.kind,blocked,log:r.log}}
}
async function run(){
 const marker='controls();fit();animate(performance.now())'
 const src=readFileSync(__dirname+'/../index.html','utf8')
 assert(src.includes(marker),'Missing driving loop')
 const html=src.replace(marker,()=>'controls();fit();render(.016);window.runTaxi='+runTaxi)
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const phone=process.argv.includes('--phone')
  const p=await browser.newPage(phone?{...devices['Pixel 7'],viewport:{width:854,height:393},deviceScaleFactor:1}:{viewport:{width:1280,height:800}})
  p.setDefaultTimeout(15500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.context().setOffline(true)
  await p.route('http://127.0.0.1/',r=>r.fulfill({contentType:'text/html',body:html}))
  const open=()=>p.goto('http://127.0.0.1/',{timeout:60000})
  const press=s=>p.locator(s+':visible').first()[phone?'tap':'click']()
  const block=(k,inModal=false)=>press((inModal?'#modal ':'')+'[data-block="'+k+'"]')
  const ledger=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('spree.fiction.41'))?.dispatch)
  await open()
  await block('taxi')
  assert.equal(await p.locator('#modal .ds-request').count(),6)
  let total=0
  for(let j=0;j<6;j++){
   await block('job/'+j,true)
   assert(await p.locator('#fare-assist').isChecked())
   await block('start',true)
   await press('[data-fb="collect"]')
   const result=await p.evaluate(()=>runTaxi())
   console.log(JSON.stringify(result))
   assert(result.drop&&result.arrived,'Failed to drop off rider '+j)
   await press('.bf-buttons [data-fb="back"]')
   assert.equal(await p.locator('#modalTitle').textContent(),'Ride complete')
   assert(result.paid>0&&!result.serious)
   assert((await p.locator('#modal .ds-hero h3').textContent()).includes('€'+result.paid.toFixed(2)))
   total=Math.round((total+result.paid)*100)/100
   const data=await ledger()
   assert.equal(data.total,total)
   assert.equal(data.rides,j+1)
   await block('taxi',true)
  }
  await open();await block('taxi')
  assert.equal((await ledger()).total,total)
  assert((await p.locator('#modal .ds-hero h3').textContent()).includes(total.toFixed(2)))
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
