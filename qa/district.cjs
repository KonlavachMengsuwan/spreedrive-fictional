/* Run against the offline release. Exercise the lesson geometry and the actual controls. */
const {chromium,devices}=require('playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const url=pathToFileURL(process.argv[2]||__dirname+'/../index.html').href
async function test(browser,phone){
 const p=await browser.newPage(phone?{...devices['Pixel 7'],viewport:{width:393,height:854},deviceScaleFactor:1}:{viewport:{width:1440,height:940}})
 const errors=[]
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
 p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Unexpected request '+req.url())})
 await p.context().setOffline(true);p.setDefaultTimeout(10500)
 const tap=sel=>p.locator(sel+':visible').last()[phone?'tap':'click']()
 const block=k=>tap('[data-block="'+k+'"]')
 const snap=async(k,ms=200)=>{
  await p.waitForTimeout(ms)
  const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],.ds-board,.ds-steps,.ds-row')].some(e=>e.scrollWidth-e.clientWidth>2))
  assert(!overflow,'overflow at '+k)
  await p.screenshot({path:__dirname+'/'+k+(phone?'-phone':'-wide')+'.jpg',quality:92})
 }
 await p.goto(url);await p.evaluate(()=>document.fonts.ready)
 if(!phone){
  const checks=await p.evaluate(()=>{
   let n=0
   for(const c of CARS)for(let k=0;k<3;k++)for(const r of [false,true]){
    const y=parkingLayout(c,k,r),m=BerlinDistrict.lessonPath(y,k,drivePhysics(c),r)
    for(const v of m.points)if(y.check(v.x,v.z,v.h).hit)throw Error(c.id+' contact')
    const q=m.points.at(-1)
    if(!y.check(q.x,q.z,q.h).inside)throw Error(c.id+' outside')
    n++
   }
   for(const j of BerlinDistrict.jobs){
    const base={score:100,serious:0,blocks:0,brakes:0,roadEdges:0}
    const fee=r=>BerlinDistrict.result(j,{...base,...r}).paid
    if(!fee({})||fee({})<=fee({blocks:2})||fee({serious:1})||fee({score:null}))throw Error('Incorrect fare')
   }
   return n
  })
  assert.equal(checks,576)
 }
 await block('academy');await snap('academy')
 for(let i=0;i<3;i++){
  await block('tutor/'+i)
  await tap('#ds-play');await p.waitForTimeout(300)
  await block('step/1');await snap('studio'+i)
  await tap('#ds-hard');await tap('#ds-hard')
  if(i===1){
   await block('park');await p.locator('.pk-run #bf-speed').waitFor()
   await tap('.bf-top [data-fb="back"]');await p.locator('#ds-court').waitFor()
  }
  await block('academy')
 }
 await block('road/1');await p.locator('#bf-speed').waitFor()
 await tap('[data-fb="audio"]');await snap('tram-school')
 await tap('.bf-top [data-fb="back"]')
 await tap('[data-go="dismiss"]')
 await block('taxi');await snap('dispatch')
 await block('job/0');await snap('request')
 await block('start');await p.locator('[data-fb=collect]').waitFor()
 if(phone)await p.setViewportSize({width:854,height:393})
 await snap('pickup')
 await tap('[data-fb=collect]');await tap('[data-fb=audio]');await snap('taxi',700)
 await tap('[data-fb=audio]');await tap('.bf-top [data-fb=back]')
 await p.locator('[data-block="job/0"]').waitFor()
 await tap('[data-go="dismiss"]')
 await block('academy');await block('road/0')
 await tap('[data-dd="sound"]')
 await snap('guided')
 assert.deepEqual(errors,[]);await p.close()
 console.log('Passed parking studio, ride requests, live practice and audio',phone?'Android layout':'desktop')
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--enable-unsafe-swiftshader']})
 try{await Promise.all([test(b,false),test(b,true)])}finally{await b.close()}
})()
