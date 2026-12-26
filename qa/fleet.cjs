/* Offline fleet regression. Run from a checkout with Playwright available. */
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const rows=JSON.parse(read('data/cars.json'))
const sources=['vendor/three.min.js','vendor/RoundedBox.js','src/cars.js','src/studio.js',
 'src/signals.js','src/interiors.js','src/wheel.js','src/displays.js','src/cabin.js',
 'src/showdoors.js','src/showinside.js','src/showpanels.js','src/cargo.js']

async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,headless:true,
  args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await p.context().setOffline(true)
  await p.setContent('<canvas width="920" height="500" id="view"></canvas>')
  for(const file of sources)await p.addScriptTag({content:read(file)})
  await p.evaluate(()=>{
   window.renderer=new THREE.WebGLRenderer({canvas:document.getElementById('view')})
   window.environment=studioEnvironment(renderer)
  })
  const styles=new Set()
  let bodies=0
  for(const spec of rows){
   try{
    const result=await p.evaluate(c=>{
     function check(ok,why){if(!ok)throw Error(why)}
     function finite(root){
      root.updateMatrixWorld(true)
      root.traverse(o=>{
       check(o.matrixWorld.elements.every(Number.isFinite),'Invalid transform on '+o.name)
       if(!o.geometry)return
       check(o.geometry.attributes.position.array.every(Number.isFinite),'Invalid geometry on '+o.name)
      })
     }
     const paint=initialColor(c)
     const profile=interiorProfile(c)
     check(profile.matched,'Missing cabin profile')
     const cabin=buildCabin(c,paint,profile,environment)
     for(let i=0;i<3;i++)cabin.update({weather:(i+1)%3,time:20+i,speed:47,limit:50,
      left:true,mode:(i+1)%3,trip:84,angle:.01,lock:.57})
     finite(cabin.scene)
     const first=c.trim==='Kiez'
     if(first){
      cabin.camera.aspect=920/500
      cabin.camera.rotation.x=-.25
      cabin.camera.updateProjectionMatrix()
      renderer.render(cabin.scene,cabin.camera)
     }
     cabin.dispose()
     const vehicle=makeCar(c,paint,true)
     const style=vehicle.drivePoints.shape.style
     const lights=vehicleLights(vehicle,c)
     lights.update({left:true,right:true,night:true,brake:1,reverse:true})
     finite(vehicle)
     lights.dispose()
     vehicle.userData.dispose()
     if(first){
      const car=makeCar(c,paint,'inspect'),parts=car.userData.inspect
      for(const key of Object.keys(parts.groups))parts.set(key,1)
      if(parts.bay.foldable)parts.fold(1)
      finite(car)
      if(c.id==='sim-ostmere-takt-kiez'){
       const load=['large','large','cabin'].map((id,uid)=>({...ShowCargo.types.find(x=>x.id===id),uid}))
       check(ShowCargo.arrange(parts.bay,load),'Weekend luggage does not fit')
      }
      car.userData.dispose()
     }
     return {style,first}
    },spec)
    styles.add(result.style)
    if(result.first)bodies++
   }catch(error){throw new Error(spec.id+' · '+error.message,{cause:error})}
  }
  assert.equal(styles.size,8)
  assert.equal(bodies,32)
  assert.equal(rows.length,96)
  assert.deepEqual(errors,[])
  console.log(rows.length+' cabins and light rigs, '+bodies+' moving-panel models, '+styles.size+' lighting designs.')
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
