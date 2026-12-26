/* Only a scored drive may replace a completed drive. Distances use map metres. The score is a
   game mechanic. Inactive checks are excluded, never awarded a perfect result. */
;(()=>{
'use strict'
const {abs,min,max,round}=Math
const {wrap,distLabel}=BerlinRoads
const safe=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x])
const duration=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
const titleOf=q=>q.kind==='tram'?'Tram':q.kind==='bike'?'Cyclist':q.kind==='person'?'Pedestrian':q.bus?'Bus':'Car'
function journey(start,dim){
 const checks=[-Infinity,-Infinity],lamps=[-Infinity,-Infinity],lastEvent={},log=[],trace=[]
 const data={start,checks:0,turns:0,looks:0,signals:0,speeding:0,over:0,peak:0,controlled:0,stops:0,red:0,yields:0,brakes:0,blocks:0,roadEdges:0,unsafe:0,manual:0,forward:0,busFaults:0,bikeFaults:0}
 let routeStep=5,prevLane=null,lastTurn=-Infinity,fast=false,stopped=null,passed=null,hard=false,near=null,edgeHit=false
 function record(key,state,body,good=false,wait=0){
  if(lastEvent[key]!==undefined&&state.time-lastEvent[key]<wait)return
  lastEvent[key]=state.time
  const {time,travel,edge,x,z}=state
  log.unshift({time:Math.floor(time),d:round(travel),street:edge.name||'Berlin',body,good,x:round(x),z:round(z)})
  if(log.length>12)log.pop()
 }
 function look(side,time){
  const k=side>0?1:0
  if(time-checks[k]>.65)data.checks++
  checks[k]=time
 }
 function manoeuvre(state,dir,what){
  if(state.travel-lastTurn<8)return
  lastTurn=state.travel
  const k=dir>0?1:0,which=k?'right':'left'
  const signal=state.time-lamps[k]<1.9,check=state.time-checks[k]<5.5
  const conflicts=state.nearby.conflicts||state.nearby
  const risk=k?conflicts.right:conflicts.left
  data.turns++;data.signals+=+signal;data.looks+=+check
  if(risk)data.unsafe++
  const reason=[!signal?'signal':'',!check?'shoulder check':''].filter(Boolean).join(' and ')
  const desc=what+' '+which+' · '
  record('turn',state,desc+(risk?titleOf(risk)+' alongside':reason?'Missing '+reason:'Signalled and checked'),!risk&&signal&&check)
  checks[k]=-Infinity
 }
 function step(a){
  const {time,travel,x,z,edge,velocity,signal,assist,reverse,move,braking,nearby,stop,roadEdge,guard}=a
  const last=trace.at(-1),v=velocity*3.6
  if(!last||Math.hypot(last[0]-x,last[1]-z)>=routeStep){
   trace.push([round(x),round(z)])
   if(trace.length>192){trace.splice(0,trace.length,...trace.filter((_,i)=>!(i%2)));routeStep*=2}
  }
  if(signal===1||signal===-1)lamps[signal>0?1:0]=time
  if(!assist)data.manual+=abs(move)
  if(!reverse)data.forward+=max(0,move)
  if(nearby.infraction&&time-(lastEvent.care??-100)>5){
   if(nearby.careType==='bike'||/cyclist/i.test(nearby.infraction))data.bikeFaults++
   else data.busFaults++
   record('care',a,nearby.infraction)
  }
  data.peak=max(data.peak,v)
  if(v>edge.speed+.5&&!reverse){
   data.over+=abs(move)
   if(!fast){data.speeding++;record('speed',a,'Over '+edge.speed+' km/h',false,8)}
   fast=true
  }else if(v<edge.speed-1)fast=false
  if(braking&&v>9){
   if(!hard){data.brakes++;record('brake',a,'Hard braking',false,3)}
   hard=true
  }else if(!braking)hard=false
  if(roadEdge&&!edgeHit){data.roadEdges++;record('edge',a,'Reached the road edge',false,4)}
  edgeHit=roadEdge
  if(guard&&time-(lastEvent.guard??-100)>4){
   data.blocks++;record('guard',a,'Safety stop · '+(nearby.lead?titleOf(nearby.lead):'traffic'))
  }
  if(!reverse&&stop){
   const line=stop.d-stop.event.line-dim.length*.5
   const blocked=stop.phase!==2
   const queued=line<34&&nearby.lead?.kind==='car'&&nearby.gap<5
   if(line>-1&&(line<6||queued)&&velocity<.25&&blocked&&stopped!==stop.event){
    stopped=stop.event;data.stops++
    record('stop',a,queued&&line>=6?'Waited behind traffic':stop.flag===1?'Waited at the signal':'Waited for pedestrians',true,1)
   }
   if(line>=0&&line<move&&move>0&&passed!==stop.event){
    passed=stop.event;data.controlled++
    if(stop.phase===2){record('clear',a,stop.flag===1?'Crossed on green':'Cleared the crossing',true,3)}
    if(stop.phase===0||stop.phase===3){
     data.red++
     record('miss',a,stop.flag===1?'Crossed the stop line on red':'Entered an active crossing')
    }
    stopped=null
   }
  }else if(!stop){passed=stopped=null}
  if(nearby.lead&&nearby.lead.kind!=='car'&&nearby.gap<8&&nearby.gap>0&&velocity<.8&&!guard){
   if(!near){data.yields++;record('yield',a,'Waited for '+(nearby.lead.kind==='bike'?'a cyclist':nearby.lead.kind==='tram'?'a tram':'a pedestrian'),true,6)}
   near=true
  }else if(!nearby.lead||nearby.gap>12)near=false
  if(reverse||a.skip){prevLane=null;return}
  // Hysteresis avoids double counting while straddling a dashed line.
  const lateral=(z-edge.z)*edge.dx-(x-edge.x)*edge.dz
  const width=edge.w/edge.lanes,slot=(lateral+edge.w*.5)/width-.5
  const lane=round(slot)
  if(prevLane&&move>0){
   if(prevLane.e!==edge){
    const dh=wrap(edge.angle-prevLane.e.angle)
    if(prevLane.e.b===edge.a&&abs(dh)>.5&&(prevLane.e.name!==edge.name||BerlinRoads.options(prevLane.e).length>1||abs(dh)>1.24))manoeuvre(a,dh,'Turn')
   }else if(!assist&&edge.lanes>1&&abs(slot-prevLane.lane)>.71&&lane>=0&&lane<edge.lanes){
    manoeuvre(a,lane-prevLane.lane,'Lane change')
    prevLane.lane=lane
   }
  }
  if(!prevLane||prevLane.e!==edge)prevLane={e:edge,lane}
 }
 function report(end,travel,time,env){
  const speed=travel?round(100*(1-data.over/travel)):null
  // Require actual opportunities to assess junction or turn behaviour.
  const scored=data.forward>=250&&data.turns+data.controlled>=2
  const support=travel&&data.manual/travel>=.95?'Manual':data.manual>1?'Mixed':'Assisted'
  const weights=[[speed,42]]
  if(data.turns)weights.push([100*data.signals/data.turns,16],[100*data.looks/data.turns,16])
  if(data.controlled)weights.push([100*(1-data.red/data.controlled),26])
  const total=weights.reduce((s,[x,w])=>s+x*w,0)/weights.reduce((s,[,w])=>s+w,0)
  const serious=data.red+data.busFaults+data.bikeFaults+data.unsafe
  const safetyCap=serious?59:data.blocks?79:100
  const score=scored?max(0,min(safetyCap,round(total-6*data.blocks-5*data.roadEdges-3*data.brakes-9*data.unsafe-15*(data.busFaults+data.bikeFaults)))):null
  const summary='Berlin · '+distLabel(travel)+(score===null?' · Provisional':' · '+score+'/100')+' · '+support+' · '+start
  return {...data,score,support,serious,summary,distance:round(travel),elapsed:Math.floor(time),journey:true,end,clock:env.clock,conditions:env.label,limit:speed,log:log.slice(),trace:trace.slice()}
 }
 return {step,report,look}
}
function display(root,d){
 const frac=(v,n)=>n?v+' / '+n:'—'
 const score=d.score??'…',part=d.distance?min(100,round(100*d.manual/d.distance)):0
 const count=(n,label)=>n+' '+label+(n===1?'':'s')
 const tally=[[d.stops,'wait'],[d.checks,'look'],[d.blocks,'safety stop'],[d.brakes,'hard brake'],[d.roadEdges,'road edge'],[d.unsafe,'side conflict']].map(([n,label])=>count(n,label)).join(' · ')
 const stats=[['Time',duration(d.elapsed)],['Peak',round(d.peak)+' km/h'],['Manual',part+'%']]
 const rows=[['Within speed limit',d.limit===null?'—':d.limit+'%',d.limit],
 ['Stop lines respected',frac(d.controlled-d.red,d.controlled),d.controlled?100*(1-d.red/d.controlled):null],
 ['Turns signalled',frac(d.signals,d.turns),d.turns?100*d.signals/d.turns:null],
 ['Shoulder checks',frac(d.looks,d.turns),d.turns?100*d.looks/d.turns:null]]
 const advise=d.score===null?'Provisional. Drive 250 m forward and encounter at least two turns, lane changes or controlled crossings. Untested skills stay blank.':
 d.busFaults?'Watch for the bus hazard lights. Allow room for passengers and for the bus to pull away.':
 d.bikeFaults?'Wait behind riders until you have enough room to pass safely.':
 d.red?'Watch the stop line as well as the signal on your next drive.':
 d.unsafe?'Leave more space beside the car before turning or changing lanes.':
 d.blocks?'Look further ahead and start slowing down sooner.':
 d.looks<d.turns?'Use Z or X to check over your shoulder before changing direction.':
 d.signals<d.turns?'Use Q or E before a turn or lane change.':
 d.limit<97?'Watch for changes to the speed limit.':
 d.roadEdges?'Try a slower approach to tight bends.':
 d.brakes?'Try easing off earlier for a smoother stop.':
 d.turns?'Keep checking alongside before each turn.':'Try a turn with Q or E and check over your shoulder with Z or X.'
 root.innerHTML='<div class="jr-hero"><canvas width="920" height="270" aria-label="Path travelled in Berlin"></canvas><div><span>JOURNEY · '+safe(d.clock)+' · '+safe(d.conditions)+'</span><b>'+safe(d.start)+' → '+safe(d.end)+'</b><strong>'+distLabel(d.distance)+'</strong></div><i style="--score:'+(d.score||0)+'%"><b>'+score+'</b><small>/ 100</small></i></div>'+
 '<div class="jr-stats">'+stats.map(([a,b])=>'<span>'+a+' <b>'+b+'</b></span>').join('')+'</div>'+
 '<div class="jr-rows">'+rows.map(([t,v,n])=>'<div><span>'+t+'</span><i><em style="width:'+(n||0)+'%"></em></i><b>'+v+'</b></div>').join('')+'</div>'+
 '<p class="jr-counts">'+tally+'</p>'+
 '<p class="jr-tip">'+advise+'</p>'+
 (d.log.length?'<h4>Recent moments</h4><ol>'+d.log.map(q=>'<li class="'+(q.good?'good':'')+'"><time>'+duration(q.time)+'</time><span>'+safe(q.body)+'</span><small>'+safe(q.street)+' · '+distLabel(q.d)+'</small></li>').join('')+'</ol>':'')+
 '<p class="note">'+safe(d.support||'Practice')+' · Serious incidents cap the score at 59. A safety intervention caps it at 79. Game feedback includes steering assistance. Turns include lane changes. Unobserved skills are left blank. The game records camera checks and cannot track your eyes.</p>'
 root.querySelector('.jr-hero').insertAdjacentHTML('beforeend',BerlinRoads.credit)
 root.querySelector('.jr-hero a').className='jr-credit'
 const el=root.querySelector('canvas'),points=d.trace
 if(!points.length)return
 const c=el.getContext('2d'),xs=points.map(a=>a[0]),zs=points.map(a=>a[1])
 const x=(min(...xs)+max(...xs))/2,z=(min(...zs)+max(...zs))/2
 const w=max(300,(max(...xs)-min(...xs))*2.7,(max(...zs)-min(...zs))*4.5)
 BerlinRoads.drawMap(el,x-w*.085,z,w,[],0,0,false,-1,-1,true)
 const pt=q=>[round(el.width*(.585+(q[0]-x)/w)),round(el.height*.5+el.width*(q[1]-z)/w)]
 c.beginPath();for(const t of points)c.lineTo(...pt(t))
 c.lineCap=c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#d3f579';c.stroke()
 for(const t of [points[0],points.at(-1)]){c.beginPath();c.arc(...pt(t),10,0,Math.PI*2);c.fillStyle=t===points[0]?'#65dfee':'#d3f579';c.fill()}
}
window.berlinJourney={journey,display,titleOf}
})()
