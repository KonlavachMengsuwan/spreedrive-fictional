/* Real Web Audio graph rendered off the wall clock, with no speakers or network needed. */
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--enable-unsafe-swiftshader']})
 try{
  const page=await b.newPage()
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(__dirname+'/../index.html').href)
  const audio=await page.evaluate(async()=>{
   const out={}
   for(const fuel of ['Petrol','Electric','Hybrid','Diesel']){
    const ctx=new OfflineAudioContext(1,24000*8,24000)
    const car=CARS.find(c=>c.fuel===fuel)
    const fx=DriveSound.create(car,ctx)
    await fx.ready
    fx.enable(true)
    const stops=[]
    for(let i=1;i<200;i++){
     const t=i/25
     stops.push(ctx.suspend(t).then(()=>{
      fx.update(t,Math.min(18,t*3),t<6?.83:0,false,t>6?.65:0,true,t>6.3,t>6?.4:0)
      ctx.resume()
     }))
    }
    const result=await ctx.startRendering();await Promise.all(stops)
    const pcm=result.getChannelData(0)
    out[fuel]={gear:fx.gear,rpm:fx.rpm,peak:pcm.reduce((x,v)=>Math.max(x,Math.abs(v)),0),
     rms:Math.sqrt(pcm.reduce((x,v)=>x+v*v,0)/pcm.length),
     data:btoa(Array.from(new Uint8Array(Int16Array.from(pcm,x=>x*32767).buffer),n=>String.fromCharCode(n)).join(''))}
   }
   return out
  })
  for(const [name,r] of Object.entries(audio)){
   const raw=Buffer.from(r.data,'base64')
   if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/'+name+'.pcm',raw)
   assert(r.peak>.025&&r.peak<.95&&r.rms>.005)
   assert(name==='Electric'?r.gear===1:r.gear>1)
   console.log(name,r.gear,r.peak.toFixed(3),r.rms.toFixed(3))
  }
 }finally{await b.close()}
})()
