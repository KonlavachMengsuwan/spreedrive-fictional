/* Run the production trip recorder over reproducible, synthetic road traces. */
const assert=require('node:assert/strict')
const vm=require('node:vm')
const {readFileSync}=require('node:fs')
const context={window:{},BerlinRoads:{wrap:t=>t,distLabel:x=>x+' m'}}
vm.runInNewContext(readFileSync(__dirname+'/../src/journey.js','utf8'),context)
function trip({metres=300,reverse=false,lines=2,incident='',assistUntil=Infinity,change=false,overlap=false}={}){
 const recorder=context.window.berlinJourney.journey('Start',{length:4})
 const edge={x:0,z:0,dx:1,dz:0,w:8,lanes:2,name:'Street',speed:30}
 const rider={kind:'bike'}
 for(let tick=1;tick<=metres*4;tick++){
  const d=tick/4,time=d/5
  const nearby={left:null,right:change?rider:null,conflicts:{left:null,right:overlap?rider:null}}
  if(d===50)nearby.infraction=incident==='bike'?'Close pass · cyclist':incident==='bus'?'Passed a bus on hazards':''
  const stop=(lines>=1&&d===10||lines>=2&&d===20)?{d:2.1,event:{line:0},phase:incident==='red'&&d===10?0:2,flag:1}:null
  if(change&&d===230)recorder.look(1,time)
  recorder.step({time,travel:d,x:d,z:change&&d>230?Math.min(2,d-232):-2,velocity:5,
   signal:change&&d>226?1:0,assist:d<=assistUntil,edge,move:.25,reverse,nearby,stop,
   guard:d===30&&incident==='guard'})
 }
 return recorder.report('Finish',metres,metres/5,{clock:10,label:'Clear'})
}
assert.equal(trip({metres:25}).score,null)
assert.equal(trip({metres:249}).score,null)
assert.equal(trip({metres:250}).score,100)
assert.equal(trip({lines:1}).score,null)
assert.equal(trip({reverse:true}).score,null)
assert.equal(trip().support,'Assisted')
assert.equal(trip({assistUntil:100}).support,'Mixed')
assert.equal(trip({assistUntil:0}).support,'Manual')
assert.equal(trip({incident:'guard'}).score,79)
for(const incident of ['red','bike','bus']){
 const r=trip({incident})
 assert.equal(r.serious,1)
 assert.equal(r.score,59)
 assert.equal(r.bikeFaults,Number(incident==='bike'))
 assert.equal(r.busFaults,Number(incident==='bus'))
}
const clear=trip({assistUntil:0,change:true,lines:1})
assert.equal(clear.signals,1)
assert.equal(clear.looks,1)
assert.equal(clear.score,100)
const conflict=trip({assistUntil:0,change:true,overlap:true})
assert.equal(conflict.unsafe,1)
assert.equal(conflict.score,59)
console.log('Passed provisional trips, assistance labels, safety caps, cyclist and bus incidents, and lane changes.')
