/* Run from the repository root with Node and Playwright installed. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const cars=require('../data/cars.json')
const read=file=>fs.readFileSync(file,'utf8')

// Verify the same ideal steering sequence can reach every target. Exercise
// internals are exposed only in the test VM, never in the published game.
const ctx=vm.createContext({window:{},CARS:cars})
vm.runInContext(read('src/parking.js').replace('window.parkingGround=', 'window.makeYard=exercise;window.parkingGround='),ctx)
vm.runInContext(read('src/dynamics.js'),ctx)
function manoeuvre(i,r,wb,start,target,realistic){
 if(i===1){
  const arc=r*Math.acos(1-(target.z-start.z)/(2*r))
  return [[realistic?.4:.65,0],[arc,1],[arc,-1]]
 }
 return [[i===0?start.x-r-wb/2:-start.x-r+wb/2,0],[r*Math.PI/2,1]]
}
for(const fixed of [false,true])for(const i of [0,1,2]){
 const bays=new Set()
 for(const spec of cars){
  const yard=ctx.window.makeYard(spec,i,fixed),p=ctx.window.drivePhysics(spec)
  const {start,target}=yard
  bays.add(JSON.stringify([target,start]))
  let q=start
  function move(length,turn){
   while(Math.abs(length)>1e-8){
    const step=Math.sign(length)*Math.min(.045,Math.abs(length))
    q=p.advance(q.x,q.z,q.h,(i===2?1:-1)*step,turn/p.radius)
    assert(!yard.check(q.x,q.z,q.h).hit,spec.id+' contact in '+i)
    length-=step
   }
  }
  for(const leg of manoeuvre(i,p.radius,p.wb,start,target,fixed))move(...leg)
  move(i===1?q.x:target.z-q.z,0)
  assert(yard.check(q.x,q.z,q.h).inside,spec.id+' outside bay '+i)
 }
 assert(fixed?bays.size===1:bays.size>1)
}
console.log(cars.length+' cars × 6 exercises, no contacts on reference routes.')
if(process.argv.includes('--geometry'))process.exit()

// Replace animation time with deterministic ticks. No position or score edits.
const hook=`controls();fit()
 window.probe={
  read:()=>({x,z,h,travel,velocity,reverse,paused,ready:practice.done,report:practice.report,check:yard.check(x,z,h),r:physics.radius,wb:physics.wb,start:yard.start,target:yard.target}),
  step:(count,...hold)=>{
   keys.clear()
   for(const k of hold)keys.add(k)
   for(let i=0;i<count&&!paused;i++)tick(1/75)
   keys.clear();render(0)
  },
  run:(metres,side)=>{
   keys.clear();keys.add('slow')
   if(side)keys.add(side<0?'left':'right')
   for(let i=0;i<190&&!paused;i++)tick(1/75)
   const startDist=travel
   keys.add('gas')
   for(let i=0;i<1800&&!paused;i++){
    const stop=velocity*velocity/(2*3.86)+velocity*.066
    if(travel-startDist+stop>=metres)break
    tick(1/75)
   }
   keys.delete('gas');keys.add('brake')
   for(let i=0;i<34&&!paused;i++)tick(1/75)
   keys.clear();render(0)
  }
 };render(.01)`
const {chromium,devices}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const html=read('index.html').replace('controls();fit();animate(performance.now())',()=>hook)
  const errors=[]
  for(const touch of [false,true]){
   const page=await b.newPage(touch?{...devices['Pixel 7'],viewport:{width:393,height:854},deviceScaleFactor:1}:{viewport:{width:1440,height:940}})
   page.setDefaultTimeout(7500)
   page.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
   await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
   await page.goto('http://127.0.0.1/')
   const press=s=>page.locator(s+':visible').first()[touch?'tap':'click']()
   const ask=(k,...args)=>page.evaluate(([k,args])=>{if(k!=='read')probe[k](...args);return probe.read()},[k,args])
   const shot=n=>page.screenshot({path:'qa/park-'+n+(touch?'-phone':'')+'.jpg',quality:90})
   for(const [id,index,realistic,career] of touch?[
    ['sim-ostmere-takt-kiez',0,true,true]
   ]:[
    ['sim-lumori-fenn-kiez',0,false,false],
    ['sim-lumori-fenn-kiez',0,true,false],
    ['sim-brannic-kabel-kiez',1,true,false],
    ['sim-ostmere-takt-kiez',2,true,false]
   ]){
    await page.evaluate(({id,index,realistic,career})=>{
     const root=document.getElementById('drive')
     root.hidden=false
     document.body.classList.add('fullscreen')
     const spec=CARS.find(c=>c.id===id)
     window.finished='missing'
     const end=startBerlin(root,spec,initialColor(spec),report=>{end();root.hidden=true;window.finished=report},{exercise:index,realistic,mission:career?{title:'Weekend challenge'}:null})
    },{id,index,realistic,career})
    const guide=page.locator('.bf-map [data-fb="guide"]')
    assert.equal(await guide.getAttribute('aria-pressed'),String(!realistic))
    if(touch){
     await guide.tap()
     assert.equal(await guide.getAttribute('aria-pressed'),'true')
     await guide.tap()
     await press('[data-fb="pause"]')
     await shot('paused')
     await press('[data-fb="restart"]')
    }
    const {r,wb,start,target}=await ask('read')
    if(index===0&&realistic)await shot('start')
    let q
    for(const leg of manoeuvre(index,r,wb,start,target,realistic))q=await ask('run',...leg)
    if(index===1&&q.x<0)await press('[data-fb="gear"]')
    q=await ask('run',index===1?Math.abs(q.x):target.z-q.z,0)
    assert(!q.ready&&q.check.inside)
    const result=await ask('step',100,'brake')
    console.log(id,result.report?.summary)
    assert(result.ready&&result.paused&&result.report.score>=90&&result.report.contacts===0)
    assert.equal(result.report.realistic,realistic)
    assert.equal(result.report.usedGuide,!realistic)
    assert.equal(result.report.score,await page.evaluate(a=>parkingBest(...a),[id,index,realistic]))
    if(!realistic)assert.equal(await page.evaluate(a=>parkingBest(...a),[id,index,true]),0)
    if(index===0&&realistic)await shot('finish')
    if(touch){
     await page.setViewportSize({width:774,height:353})
     await shot('landscape')
    }
    assert.equal(await page.locator('.bf-buttons [data-fb="restart"]').isVisible(),!career)
    assert.equal(await page.locator('.bf-buttons [data-fb="next"]').isVisible(),!career)
    const restart=!realistic
    if(restart){
     await press('.bf-buttons [data-fb="restart"]')
     assert.equal((await ask('read')).report,null)
     await press('[data-fb="pause"]')
    }
    await press('.bf-buttons [data-fb="back"]')
    assert.deepEqual(await page.evaluate(()=>window.finished),restart?null:result.report)
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
