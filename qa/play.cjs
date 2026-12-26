/* Exercise the self-contained file offline. */
const {chromium,devices}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const url=pathToFileURL(process.argv[2]||__dirname+'/../index.html').href
const target='offline'
async function test(browser,phone){
 const p=await browser.newPage(phone?{...devices['Pixel 7'],viewport:{width:393,height:854},deviceScaleFactor:1}:{viewport:{width:1440,height:940}})
 p.setDefaultTimeout(18000)
 const errors=[]
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
 p.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url())})
 await p.context().setOffline(true)
 const get=sel=>p.locator(sel+':visible').first()
 const tap=sel=>get(sel)[phone?'tap':'click']()
 const go=k=>tap('[data-go="'+k+'"]')
 const ix=k=>tap('[data-ix="'+k+'"]')
 const snap=async id=>{
   await p.waitForTimeout(500)
   await p.screenshot({path:__dirname+'/'+target+'-'+id+(phone?'-phone':'-wide')+'.jpg',type:'jpeg',quality:92})
 }
 const fresh=async()=>{await p.reload({timeout:60000});await p.evaluate(()=>document.fonts.ready)}
 const result=await p.goto(url,{waitUntil:'load',timeout:60000})
 await p.evaluate(()=>document.fonts.ready)
 assert.deepEqual(await p.evaluate(()=>[CARS.length,new Set(CARS.map(c=>c.id)).size,Object.keys(SHOTS).length,CARS.every(c=>c.simulated&&c.id.startsWith('sim-')&&c.price>0&&c.price<=35000&&SHOTS[c.brand+' '+c.model]?.startsWith('data:image'))]),[96,96,32,true])
 const start=phone?393:1440
 for (const width of phone?[320,360,393,735,854,393]:[736,768,875,876,1024,1280,1440]){
   await p.setViewportSize({width,height:width===854?393:phone?854:940})
   const size=await p.evaluate(()=>{
     let btn=document.querySelector('.game-notice')
     return [document.documentElement.scrollWidth-innerWidth,btn.scrollWidth-btn.clientWidth,btn.clientHeight]
   })
   assert(size[0]<=0&&size[1]<=0&&size[2]>=40,'Check '+width+'px header '+size)
 }
 assert.equal(await get('#game-maker').textContent(),'Konlavach Mengsuwan')
 assert.match(await get('.game-notice').textContent(),/Fictional prices and specs/)
 assert.match(await get('#config .variant').textContent(),/Kiez/)
 console.log(target,phone?'Phone':'Laptop',await get('#results').textContent())
 await snap('showroom')
 await tap('.game-notice')
 assert.match(await get('dialog .disclaimer').innerText(),/earns no money/)
 await tap('.disclaimer summary')
 assert.match(await get('.disclaimer details').innerText(),/kein Geld/)
 assert.equal(await p.locator('#modal').evaluate(d=>d.scrollWidth-d.clientWidth),0)
 await tap('#modal [data-go=dismiss]')
 await tap('#config [data-go^="compare:"]')
 await go('variants');await tap('#modal [data-go="select:sim-lumori-fenn-spree"]')
 await tap('#config [data-go^="compare:"]');await tap('#nav [data-go=versus]')
 assert.match(await get('#page').innerText(),/fictional/i)
 assert.equal(await p.locator('.comparison thead th').count(),3)
 await tap('#diff');await p.waitForTimeout(2100);await snap('compare')
 let downloaded=p.waitForEvent('download');await tap('#page [data-go=csv]')
 let csv=fs.readFileSync(await (await downloaded).path(),'utf8')
 for(const word of ['Fictional','Kiez','Spree','Konlavach Mengsuwan'])assert(csv.includes(word))
 assert.doesNotMatch(csv,/https?:\/\/|undefined|NaN/)
 await go('rules');await tap('[data-lesson="0"]');await tap('[data-lesson="next"]');await tap('[data-lesson="read"]')
 assert.equal(await p.locator('.lesson a').count(),13)
 await go('home');await go('variants');await tap('#modal [data-go="select:sim-lumori-fenn-kiez"]')
 await tap('#config .show-open');await ix('open')
 assert.equal(await get('.ix-total').textContent(),'6 / 6 open')
 await ix('pack');await ix('add-large');await ix('add-pack');await ix('fold');await ix('add-flat')
 assert.equal(await get('.ix-count').textContent(),'3 items')
 await ix('orbit');await p.waitForTimeout(1100);await snap('pack')
 await fresh()
 if(phone)await p.setViewportSize({width:854,height:393})
 await tap('#config .cta');await tap('#pk-tab');await tap('[data-go^="park0:"]')
 await get('.pk-run #bf-speed').waitFor()
 await snap('parking')
 await fresh();await tap('#views .inside')
 await get('#bf-speed').waitFor()
 if(phone){
   const rect=await get('[data-fb="gas"]').boundingBox()
   const cdp=await p.context().newCDPSession(p)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:0}]})
   await p.waitForTimeout(3100)
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await cdp.detach()
 }else{
   await p.keyboard.down('w');await p.waitForTimeout(1800);await p.keyboard.down('ArrowRight');await p.waitForTimeout(680);await p.keyboard.up('ArrowRight');await p.keyboard.up('w')
 }
 let speed=Number(await get('#bf-speed').textContent())
 assert(speed>0)
 await p.waitForTimeout(700);await snap('drive')
 assert.deepEqual(errors,[]);await p.close()
 console.log('Passed. Free Drive reached',speed,'km/h.')
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,args:['--enable-unsafe-swiftshader']})
 try{for(let phone of [false,true])await test(b,phone)}finally{await b.close()}
})()
