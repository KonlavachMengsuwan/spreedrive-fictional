/* Self-contained taxi dispatch and parking classroom. No external accounts or telemetry. */
;(()=>{
'use strict'
const {places,guide,distLabel,position}=BerlinRoads
const $=id=>document.getElementById(id)
const jobs=[
 ['Mika',0,5,8.5,'clear','Morning at the museum','I have a timed ticket, but there’s no need to rush. Watch for trams.'],
 ['Noa',5,0,13,'clear','Meeting a friend','I’m meeting a friend by the television tower. Please watch the busy crossings.'],
 ['Leni',1,3,18.3,'rain','After the concert','The rain is getting heavier. A gentle ride would be lovely.'],
 ['Toni',4,2,17.5,'clear','Golden hour','I’ve brought my camera. Let’s go to the park before the sun sets.'],
 ['Ari',3,5,21,'clear','Last show','The theatre just let out. It’s a busy night in Mitte.'],
 ['Eli',2,1,7.5,'snow','Early shift','It snowed overnight. I’d rather arrive late than slide through a junction.']
].map(([rider,start,end,hour,kind,title,goal],i)=>{
 const dist=guide(start,end).dist
 return {i,rider,route:[start,end],hour,kind,title,goal,traffic:2,dist,taxi:true,rate:Math.round((4+dist*.0023)*10)/10}
})
const fmt=x=>'€'+Number(x).toFixed(2)
const seat=(target,k)=>places[target.route[k]].label
const link=(op,label,cls='btn')=>'<button type="button" class="'+cls+'" data-block="'+op+'">'+label+'</button>'
const result=(job,r)=>{
 const comfort=Math.max(0,100-7*r.brakes-12*r.roadEdges-15*r.blocks)
 const points=Math.min(r.serious?40:100,Math.round(.7*(r.score??0)+.3*comfort))
 const stars=Math.max(1,Math.min(5,Math.round(points/20)))
 const tip=stars===5&&r.blocks===0?2:stars>=4?1:0
 return {ride:job.i,stars,comfort,tip,paid:r.serious||r.score==null?0:Math.round((job.rate+tip)*100)/100}
}
const modeArt=(taxi)=>'<svg viewBox="0 0 64 54" aria-hidden="true">'+(taxi?
 '<path fill="#f3a533" d="M25 13V6h14v7M8 29l6-14q1-3 6-3h24q5 0 6 3l6 14"/><path fill="#244054" d="M13 29l6-13h26l6 13"/><path stroke="#121a28" stroke-width="8" stroke-linecap="round" d="M12 41v6m40-6v6"/><rect width="56" height="19" x="4" y="26" rx="7" fill="#ffca59"/><path stroke="#fff9ce" stroke-width="5" stroke-linecap="round" d="M11 33h8m26 0h8"/><path stroke="#614033" stroke-width="4" d="M23 39h18M10 44h44"/><path fill="#815635" d="M25 6h4v4h-4zm8 0h4v4h-4zm-4 4h4v3h-4z"/>':
 '<rect x="7" y="2" width="36" height="36" rx="8" fill="#76dfd1"/><path stroke="#173444" fill="none" stroke-width="4" d="M20 31V11H28a6 6 0 0 1 0 12h-8"/><path fill="#f69c57" d="M33 48l10-26q2-4 5 0l11 26"/><path fill="#fff9dd" d="M40 30h11l2 5H38zm-5 12h21l2 5H34"/><path stroke="#e07c38" stroke-width="5" stroke-linecap="round" d="M31 49h30"/>')+'</svg>'
function create(api){
 const {data,save,current,modal,drive,showLesson}=api
 const ledger=data.dispatch??={rides:0,total:0,stars:0,best:{}}
 const host=$('city-modes')
 host.innerHTML=link('taxi',modeArt(true)+'<span><small>ON DUTY</small>Taxi shift</span>','ds-card cab')+link('academy',modeArt(false)+'<span><small>LEARN</small>Driving school</span>','ds-card lessons')
 const tripName=m=>seat(m,0)+' → '+seat(m,1)
 let jobId=0,car=null,park=0,hard=false,anim=0
 function dispatch(){
  car=current()
  const rating=ledger.rides?(ledger.stars/ledger.rides).toFixed(1)+' ★':'—'
  modal('Taxi shift','<div class="ds-hero cab">'+modeArt(true)+'<div><small>BERLIN DISPATCH</small><h3>'+ledger.rides+' rides · '+fmt(ledger.total)+'</h3><span>'+rating+' average · Game fares</span></div></div>'+
  '<div class="ds-current">'+car.brand+' '+car.model+' · '+car.trim+'<span>Change cars in Showroom</span></div>'+
  '<div class="ds-board">'+jobs.map(j=>link('job/'+j.i,'<span class="ds-tag">'+Math.floor(j.hour).toString().padStart(2,'0')+':'+String(Math.round(j.hour%1*60)).padStart(2,'0')+' · '+j.kind+'<b>'+fmt(j.rate)+'</b></span><strong>'+j.title+'</strong><span>'+tripName(j)+'</span><small>'+distLabel(j.dist)+' · '+(ledger.best[j.i]?'Best '+ledger.best[j.i]+' ★':'New request')+'</small>','ds-request')).join('')+'</div>',true)
 }
 function request(i){
  jobId=i
  const j=jobs[i],plan=guide(...j.route)
  modal(j.title,'<div class="ds-rider"><b>'+j.rider[0]+'</b><div><strong>'+j.rider+' · 1 passenger</strong><p>“'+j.goal+'”</p></div></div>'+
   '<div class="ds-current">'+tripName(j)+'<span>'+distLabel(j.dist)+' · '+fmt(j.rate)+'</span></div>'+
   '<div class="trip-map"><canvas id="fare-route" width="1320" height="540"></canvas>'+BerlinRoads.credit+'</div>'+
   '<p>Collect your passenger at the start. Follow the route into the gold drop-off zone. Stop and hold <b>S</b> or <b>Brake</b> for one second to finish.</p>'+
   '<p class="note">Ride smoothly for a tip. No time bonus. Serious incidents void the fare. This is a fictional simulation.</p>'+
   '<label class="ds-check"><input id="fare-assist" type="checkbox" checked> Steering assist</label>'+
   '<div class="ds-row">'+link('taxi','← Requests')+link('start','Accept ride →','cta')+'</div>')
  BerlinRoads.drawMap($('fare-route'),-455,130,7700,plan.path,plan.s,0,true,j.route[1],j.route[0])
 }
 function ride(){
  const m=jobs[jobId],assist=$('fare-assist').checked
  drive(car,true,-1,false,null,{mission:m,assist,done:r=>{
   if(!r?.arrived||!r.drop){dispatch();return}
   const fare=result(m,r)
   if(fare.paid){
    ledger.rides++;ledger.stars+=fare.stars;ledger.total=Math.round((ledger.total+fare.paid)*100)/100
    ledger.best[jobId]=Math.max(ledger.best[jobId]||0,fare.stars)
    save()
   }
   modal(fare.paid?'Ride complete':'Fare void','<div class="ds-hero cab">'+modeArt(true)+'<div><small>'+m.rider.toUpperCase()+' · '+distLabel(r.distance)+'</small><h3>'+fmt(fare.paid)+' &nbsp; '+('★'.repeat(fare.stars))+'</h3><span>'+(fare.paid?'Includes '+fmt(fare.tip)+' tip':'Try again for a safe ride')+'</span></div></div>'+
   '<div class="ds-current">'+tripName(m)+'</div><p>Driving '+(r.score??'—')+'/100 · Comfort '+fare.comfort+'/100</p><p>'+(r.serious?'Check your journey report for the serious incident.':r.score==null?'The route was too short to assess.':r.brakes||r.blocks?'Try easing off earlier at crossings.':'Smooth ride. Your passenger arrived safely.')+'</p>'+
   '<div class="ds-row">'+link('job/'+jobId,'Retry ride')+link('taxi','Next passenger →','cta')+'</div>')
  }})
 }
 function academy(){
  car=current()
  modal('Driving school','<div class="ds-hero lessons">'+modeArt(false)+'<div><small>PRACTICE AREA</small><h3>Parking studio</h3><span>'+car.brand+' '+car.model+' · '+car.trim+'</span></div></div>'+
   '<p class="ds-desc">Watch the wheels, pause at a reference point, then take the controls in the same car.</p>'+
   '<div class="ds-trio">'+['Reverse bay','Parallel parking','Forward bay'].map((t,i)=>link('tutor/'+i,'<b>0'+(i+1)+'</b>'+t+' →','ds-tile')).join('')+'</div>'+
   '<h3>Street school</h3><div class="ds-trio">'+['Bus stops','Cycling','Roadworks'].map((t,i)=>link('lesson/'+i,t+' →','ds-tile')).join('')+'</div>'+
   '<h3>On the road</h3><div class="ds-trio">'+['Guided course','Tram district','Busy junctions'].map((t,i)=>link('road/'+i,t+' →','ds-tile')).join('')+'</div>'+
   '<p class="note">Try the 800 m guided course first. Then practise on a busy simulated route through central Berlin. Look both ways before crossing tracks. Expect people to cross between marked crossings.</p>',true)
 }
 function tutor(index){
  park=index
  const yard=parkingLayout(car,park,hard),model=drivePhysics(car)
  const {name,target,start}=yard
  const moves=lessonPath(yard,park,model,hard)
  modal(name+' · Parking studio','<div class="ds-current">'+car.brand+' '+car.model+'<span>'+target.length.toFixed(2)+' × '+target.width.toFixed(2)+' m bay</span></div>'+
   '<div class="ds-demo"><canvas width="1140" height="560" id="ds-court" aria-label="Animated parking path with wheel angles"></canvas><div><button id="ds-play">Play</button><input id="ds-seek" aria-label="Manoeuvre position" type="range" min="0" max="1000" value="0"></div></div>'+
   '<div class="ds-steps">'+moves.phases.map((p,i)=>link('step/'+i,i+1+' · '+p.title,'ds-step')).join('')+'</div><p id="ds-tip" aria-live="polite"></p>'+
   '<label class="ds-check"><input type="checkbox" id="ds-hard" '+(hard?'checked':'')+'> Realistic bay · path off by default</label>'+
   '<div class="ds-row">'+link('academy','Back')+link('park','Practise in 3D →','cta')+'</div>')
  const canvas=$('ds-court'),seek=$('ds-seek'),play=$('ds-play')
  $('ds-hard').onchange=e=>{hard=e.target.checked;tutor(park)}
  let last=0,playing=false,at=0
  function redraw(){
   const i=Math.round((moves.points.length-1)*at/1000),p=moves.points[i]
   drawLesson(canvas,yard,car,moves,p)
   $('ds-tip').textContent=moves.phases[p.phase].tip
   document.querySelectorAll('.ds-step').forEach((q,j)=>q.setAttribute('aria-pressed',String(j===p.phase)))
   seek.value=at;play.textContent=playing?'Pause':at>=1000?'Replay':'Play'
  }
  function frame(t){
   if(!canvas.isConnected||!$('modal').open||!playing)return
   if(last)at=Math.min(1000,at+Math.min(80,t-last)/12)
   last=t;if(at>=1000)playing=false
   redraw()
   if(playing)anim=requestAnimationFrame(frame)
  }
  play.onclick=()=>{playing=!playing;last=0;cancelAnimationFrame(anim);if(at>=1000)at=0;redraw();if(playing)anim=requestAnimationFrame(frame)}
  seek.oninput=()=>{playing=false;at=+seek.value;redraw()}
  document.querySelectorAll('.ds-step').forEach((b,i)=>b.onclick=()=>{at=moves.phases[i].index/(moves.points.length-1)*1000;playing=false;redraw()})
  redraw()
 }
 document.addEventListener('click',ev=>{
  const label=ev.target.closest('[data-block]')?.dataset.block
  if(!label||!$('drive').hidden)return
  const [action,value]=label.split('/')
  if(action==='taxi')dispatch()
  if(action==='job')request(+value)
  if(action==='start')ride()
  if(action==='academy')academy()
  if(action==='tutor')tutor(+value)
  if(action==='lesson'){api.close();showLesson(['bus','bike','works'][+value])}
  if(action==='park')drive(car,true,park,false,null,{bay:hard,done:()=>tutor(park)})
  if(action==='road'){
   if(!+value){drive(car,false,-1,false,null,{done:academy});return}
   const zone=value==='1'
   drive(car,true,-1,true,null,{mission:{title:zone?'Tram district':'Busy junctions',goal:zone?'Check the tram tracks at side streets.':'Anticipate merging traffic and follow the lane arrows.',route:zone?[5,0]:[3,0],kind:'clear',hour:zone?13:16.5,traffic:2},assist:true,done:academy})
  }
 })
}

// The studio traces a low-speed path with the same rear axle and steering lock as the 3D car.
function lessonPath(yard,i,model,hard){
 const points=[],phases=[],{start,target}=yard,r=model.radius,w=model.wb
 let q=start
 function leg(title,tip,dist,turn=0){
  phases.push({title,tip,index:points.length})
  const frames=Math.max(42,Math.round(Math.abs(dist)*22))
  for(let n=0;n<frames;n++){
   points.push({...q,phase:phases.length-1,turn:turn*model.lock})
   q=model.advance(q.x,q.z,q.h,(i===2?1:-1)*dist/frames,turn/r)
  }
 }
 const first=[start.x-r-w/2,hard?.4:.65,-start.x-r+w/2][i]
 leg('Line up','Look around and check both mirrors. '+(i===2?'Drive forward ':'Reverse straight ')+first.toFixed(2)+' m in this exercise. Stop to set the steering.',first)
 if(i===1){
  const angle=Math.acos(1-(target.z-start.z)/(2*r))
  leg('Right','At walking pace, reverse at full right lock. Stop at about '+Math.round(angle*180/Math.PI)+'°. Watch your front corner swing out.',angle*r,1)
  leg('Left','Check the front corner and both ends of the space. Reverse with full left lock until the car is parallel to the kerb.',angle*r,-1)
 }else leg('Turn right',i===2?'Use full right lock at a crawl. Check the inside rear wheel and the outside front corner.':'Reverse at full right lock. Scan behind, then check the front left corner as the nose swings out.',r*Math.PI/2,1)
 const final=i===1?q.x:target.z-q.z
 leg('Centre','Straighten the wheels. '+(i===2||final<0?'Move forward ':'Reverse ')+Math.abs(final).toFixed(2)+' m. Check both gaps, centre the car and hold Brake.',final)
 points.push({...q,phase:phases.length-1,turn:0})
 return {points,phases}
}
function drawLesson(c,yard,car,moves,p){
 const g=c.getContext('2d'),{target:a}=yard,parallel=a.h===0
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#192532';g.fillRect(0,0,c.width,c.height)
 const scale=parallel?55:39
 g.translate(570,parallel?265:146);g.scale(scale,scale)
 g.lineWidth=.025;g.strokeStyle='#253547';g.beginPath()
 for(let n=-16;n<=16;n++){g.moveTo(-16,n);g.lineTo(16,n);g.moveTo(n,-16);g.lineTo(n,16)}g.stroke()
 const rect=(x,z,L,W,r,col,stroke=false)=>{
  g.beginPath();g.roundRect(x-L/2,z-W/2,L,W,r)
  if(stroke){g.strokeStyle=col;g.stroke()}else{g.fillStyle=col;g.fill()}
 }
 function at(q,fn){g.save();g.translate(q.x,q.z);g.rotate(q.h);fn();g.restore()}
 at(a,()=>{rect(0,0,a.length,a.width,.08,'#365441');g.lineWidth=.09;rect(0,0,a.length,a.width,.08,'#ceff85',true);g.strokeStyle='#dcffab';g.beginPath();g.moveTo(-.56,0);g.lineTo(.56,0);g.lineTo(.09,-.4);g.moveTo(.56,0);g.lineTo(.09,.4);g.stroke()})
 function carShape(q,l,w,main=false){
  at(q,()=>{
   rect(0,.1,l+.1,w+.05,.37,'#0004')
   rect(0,0,l,w,.35,main?'#f8bc54':'#425871')
   rect(-l*.035,0,l*.62,w*.9,.27,main?'#293542':'#26394e')
   rect(-l*.087,0,l*.35,w*.82,.15,main?'#f5cb6b':'#506881')
   for(const side of [-1,1]){
    rect(l*.44,side*w*.32,.12,.33,.06,main?'#fffbd9':'#8ca2bc')
    rect(-l*.46,side*w*.29,.09,.31,.05,main?'#e35240':'#865463')
    if(main)for(const d of [-1,1])at({x:d*car.wheelbase*.5,z:side*(w*.5-.05),h:d===1?q.turn:0},()=>rect(0,0,.62,.18,.05,'#060e19'))
   }
  })
 }
 for(const o of yard.obstacles)if(o.kind==='car')carShape(o,o.length,o.width)
 g.strokeStyle='#8fe8dc';g.setLineDash([.18,.16]);g.lineWidth=.076;g.beginPath()
 moves.points.forEach((v,i)=>i?g.lineTo(v.x,v.z):g.moveTo(v.x,v.z));g.stroke();g.setLineDash([])
 for(const leg of moves.phases){
  const q=moves.points[leg.index];g.fillStyle='#9ff6e2';g.beginPath();g.arc(q.x,q.z,.125,0,Math.PI*2);g.fill()
 }
 carShape(p,car.length,car.width,true)
}
function taxi(ui,scene,player,dim,job){
 const T=THREE
 const panel=document.createElement('div')
 panel.className='fare-wrap'
 panel.innerHTML='<div class="fare-ticket"><small>TAXI · '+seat(job,0)+'</small><strong>'+job.rider+' → '+seat(job,1)+'</strong><p>Stop in the gold zone. Hold Brake for one second.</p><button data-fb="collect">Pick up · Enter</button></div>'
 ui.appendChild(panel)
 const sign=document.createElement('canvas');sign.width=256;sign.height=92
 const g=sign.getContext('2d');g.fillStyle='#ffcb48';g.fillRect(0,0,256,92)
 g.fillStyle='#111c29';g.textAlign='center';g.font='900 76px sans-serif';g.fillText('TAXI',128,74)
 const tex=new T.CanvasTexture(sign);tex.colorSpace=T.SRGBColorSpace
 const lamp=new T.Mesh(new T.BoxGeometry(.61,.20,.21),new T.MeshBasicMaterial({map:tex}))
 lamp.position.set(0,dim.height+.087,.012);player.add(lamp)
 const group=new T.Group();scene.add(group)
 const guest=new T.Group();group.add(guest)
 function part(parent,shape,col,x,y,z){
  const obj=new T.Mesh(shape,new T.MeshStandardMaterial({color:col}));obj.position.set(x,y,z);parent.add(obj);return obj
 }
 for(const x of [-.105,.105]){
  part(guest,new T.BoxGeometry(.15,.83,.16),'#354862',x,.44,0)
  part(guest,new T.BoxGeometry(.17,.13,.28),'#192d38',x,.09,.05)
 }
 part(guest,new T.CylinderGeometry(.201,.25,.6,10),'#e68534',0,1.095,0)
 part(guest,new T.SphereGeometry(.18,14,10),'#b87950',0,1.56,0)
 part(guest,new T.SphereGeometry(.19,14,10,0,Math.PI*2,0,1.42),'#332229',0,1.61,0)
 const arm=part(guest,new T.BoxGeometry(.16,.71,.18),'#e68534',.34,1.57,0);arm.rotation.z=-.42
 part(guest,new T.BoxGeometry(.14,.55,.16),'#e68534',-.233,1.1,0)
 const dest=new T.Group();group.add(dest)
 const paint=new T.MeshBasicMaterial({color:0xffce52,transparent:true,opacity:.85,depthWrite:false})
 function strip(x,z,l,w){
  const n=new T.Mesh(new T.BoxGeometry(l,.017,w),paint);n.position.set(x,.081,z);dest.add(n)
 }
 for(const k of [-1,1]){strip(0,k*1.48,18,.112);strip(9*k,0,.12,3)}
 const post=new T.Mesh(new T.ConeGeometry(.52,1,6),paint);post.rotation.z=Math.PI;post.position.y=3.12;dest.add(post)
 let boarded=false,held=0,drop=false,spot=null
 function reset(init){
  boarded=drop=false;held=0;guest.visible=true;panel.hidden=false;dest.visible=false
  const p=position(init.edge,init.s+4.4,init.edge.w/2+1.15)
  guest.position.set(p[0],.09,p[1]);guest.rotation.y=Math.PI-init.edge.angle
  let back=0
  for(const e of [...init.path].reverse()){
   if(e.len>27||back>68){spot={e,s:Math.max(0,e.len-17),back:back+Math.min(17,e.len)};break}
   back+=e.len
  }
  if(!spot)spot={e:init.path.at(-1),s:0,back:init.path.at(-1).len}
  const [x,z]=position(spot.e,spot.s);dest.position.set(x,0,z);dest.rotation.y=-spot.e.angle
 }
 function collect(){boarded=true;panel.hidden=true;guest.visible=false;dest.visible=true}
 function spotDistance(x,z){return Math.hypot(x-dest.position.x,z-dest.position.z)}
 function atZone(x,z){
  const u=x-dest.position.x,v=z-dest.position.z,e=spot.e
  return Math.abs(u*e.dz-v*e.dx)<2.4&&Math.abs(u*e.dx+v*e.dz)<9
 }
 function stop(x,z,v,brake,dt){
  held=atZone(x,z)&&v<.3&&brake?held+dt:0
  if(held>=1)drop=true
  return drop
 }
 function proximity(x,z,t){
  const d=spotDistance(x,z)
  post.position.y=3.09+Math.sin(t*3)*.2
  if(!boarded)return 'Pick up '+job.rider
  if(atZone(x,z))return 'Hold Brake · '+Math.floor(held*100)+'%'
  if(d<95)return 'Gold drop-off zone · '+distLabel(d)
  return ''
 }
 function draw(c,x,z,span){
  const g=c.getContext('2d'),s=c.width/span,d=dest.position
  const dx=(d.x-x)*s,dz=(d.z-z)*s
  if(Math.abs(dx)>c.width/2||Math.abs(dz)>c.height/2)return
  g.save();g.translate(c.width/2+dx,c.height/2+dz)
  g.strokeStyle='#ffcf54';g.lineWidth=6;g.beginPath();g.arc(0,0,23,0,Math.PI*2);g.stroke();g.restore()
 }
 return {reset,collect,stop,proximity,spotDistance,atZone,draw,get back(){return spot.back},get boarded(){return boarded},get drop(){return drop}}
}
window.BerlinDistrict={create,taxi,jobs,lessonPath,result}
})()
