;(()=>{
'use strict'
const {links,N,next,options,nearest,guide,position,distLabel,places,route,drawMap,credit,wrap,clamp,namesAt}=BerlinRoads
const {cos,sin,abs,PI}=Math
const T=THREE
function pathAhead(edge,target){
 const seq=[edge]
 if(target>=0)seq.push(...route(edge,places[target].target))
 else extend(seq)
 return seq
}
function extend(path){
 while(path.length<22){
  const e=path[path.length-1],choice=options(e)
  const score=q=>abs(wrap(e.angle-q.angle))+(e.name===q.name?0:.24)-.04*q.rank
  path.push(choice.slice().sort((a,b)=>score(a)-score(b))[0])
 }
}
function branch(path,s,side,target){
 let d=-s
 for(let j=0;j<path.length&&d<325;j++){
  const e=path[j];d+=e.len
  let choices=options(e)
  if(choices.length<2)continue
  const score=q=>wrap(q.angle-e.angle)*side
  const sorted=choices.slice().sort((a,b)=>score(b)-score(a)),q=sorted[0]
  if(score(q)<.15)continue
  return {path:path.slice(0,j+1).concat(pathAhead(q,target)),name:q.name,d}
 }
}
function ahead(path,s,offset){
 let i=0,t=s+offset
 while(i<path.length-1&&t>path[i].len){t-=path[i].len;i++}
 return position(path[i],t)
}
function sample(path,s){
 const v=ahead(path,s,0),b=ahead(path,s,2.4),c=ahead(path,s,4.8)
 return [v[0]*.37+b[0]*.36+c[0]*.27,v[1]*.37+b[1]*.36+c[1]*.27]
}
function eventInfo(path,s,time,city){
 let d=-s,turn=null,stop=null
 for(let i=0;i<path.length&&d<260;i++){
  const e=path[i],a=path[i+1];d+=e.len
  if(e.stop&&d>0&&!stop&&d<92)stop={d,event:e.stop,phase:city.phase(e.stop,time),flag:e.stop.flag}
  if(!turn&&a){
   const angle=wrap(a.angle-e.angle)
   if(abs(angle)>.52&&(e.name!==a.name||options(e).length>1||abs(angle)>1.24))turn={angle,d,approach:e,exit:a,name:a.name||namesAt[a.b]||'Next street'}
  }
 }
 return {turn,stop}
}
const ico={back:'M19 12H5m7-7-7 7 7 7',pause:'M8 5v14m8-14v14',camera:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',weather:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',traffic:'M3 11l2-6h14l2 6v8h-4v-2H7v2H3zm0 0h18M6 14h2m8 0h2',assist:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M3 10h18M12 14v8M6 10l6 5 6-5',map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',gas:'M5 15l7-7 7 7',brake:'M5 9l7 7 7-7',audio:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12'}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+ico[k]+'"/></svg>'
const bt=(k,title,label='')=>'<button type="button" aria-label="'+title+'" title="'+title+'" data-fb="'+k+'">'+(ico[k]?icon(k):'')+'<span>'+label+'</span></button>'
// Display the incoming approach's mapped movement arrows while the route is visible.
// This is a preview only. Never infer a lane assignment from an unmarked link.
function junctionGuide(c,turn){
 const e=turn.approach,marks=BLOCKS.lanes?.[e.rev?-1-e.id:e.id]
 if(!marks||marks.length<2||Math.abs(turn.angle)>2.57)return
 const g=c.getContext('2d'),side=turn.angle>0?4:1,n=marks.length,w=Math.min(56,315/n)
 if(!Array.from(marks).some(m=>Number(m)&side))return
 g.save();g.translate((c.width-w*n)/2,11)
 g.fillStyle='#071522ed';g.beginPath();g.roundRect(-5,0,w*n+10,56,11);g.fill()
 Array.from(marks).forEach((m,i)=>{
  const mode=Number(m)
  g.save();g.translate((i+.5)*w,0)
  g.lineWidth=4.5;g.lineCap='round';g.lineJoin='round'
  if(mode&side){g.fillStyle='#d5f780';g.beginPath();g.roundRect(-w/2+2,4,w-4,48,7);g.fill()}
  g.strokeStyle=mode&side?'#15242d':'#acbdc9'
  g.beginPath()
  if(mode){g.moveTo(0,42);g.lineTo(0,27)}
  else{g.moveTo(0,32);g.lineTo(0,35)}
  if(mode&2){g.moveTo(0,27);g.lineTo(0,13);g.lineTo(-7,20);g.moveTo(0,13);g.lineTo(7,20)}
  for(const a of [-1,1])if(mode&(a>0?4:1)){
   g.moveTo(0,34);g.quadraticCurveTo(0,25,8*a,25);g.lineTo(17*a,25);g.lineTo(10*a,18);g.moveTo(17*a,25);g.lineTo(10*a,32)
  }
  g.stroke();g.restore()
 })
 g.restore()
}
function startBerlin(root,spec,paint,onExit,settings){
 const ui=document.createElement('section');ui.className='bf'
 ui.innerHTML='<canvas class="bf-view" aria-label="3D Berlin Free Drive"></canvas><div class="bf-vignette"></div>'+
 '<div class="bf-top"><div class="bf-tool bf-pane">'+bt('back','End drive')+'<div><small>BERLIN · FREE DRIVE</small><strong id="bf-name"></strong></div></div>'+
 '<div class="bf-pane bf-tool bf-actions">'+bt('weather','Change weather','Clear')+bt('traffic','Change traffic','Normal')+bt('camera','Camera (C)','Chase')+bt('assist','Steering assist (F)','Assist')+bt('audio','Toggle sound')+bt('pause','Pause (P)')+'</div></div>'+
 '<div class="bf-map bf-pane"><button data-fb="map" aria-label="Open route map (M)"><canvas width="440" height="285"></canvas><i>N</i></button><div class="bf-credit">'+credit+'</div><div class="bf-to"><strong id="bf-dest"></strong><small id="bf-left"></small></div></div>'+
 '<div class="bf-hud"><div class="bf-pane bf-speed"><div id="bf-limit"></div><strong id="bf-speed">0</strong><small>km/h</small><button title="Switch D / R when stopped (R)" data-fb="gear">D</button></div>'+
 '<div class="bf-pane bf-navigate"><b id="bf-arrow">↑</b><div><strong id="bf-road"></strong><small id="bf-hint"></small></div></div>'+
 '<div class="bf-pane bf-odo"><small>TRIP</small><strong id="bf-km">0 m</strong>'+bt('map','Route map (M)','Map')+'</div></div>'+
 '<div class="bf-keys">W Drive &nbsp; · &nbsp; S Brake &nbsp; · &nbsp; A / D Steer &nbsp; · &nbsp; Arrow keys Look &nbsp; · &nbsp; R Reverse &nbsp; · &nbsp; F Assist &nbsp; · &nbsp; M Map &nbsp; · &nbsp; P Pause</div>'+
 '<div class="bf-touch"><div>'+bt('left','Steer left')+bt('right','Steer right')+'</div><div>'+bt('brake','Brake','Brake')+bt('gas','Accelerate','Drive')+'</div></div>'+
 '<div class="bf-popup" hidden><div class="bf-dialog bf-pane"><div class="trip-head"><h3 id="bf-pause"></h3><span id="bf-odometer"></span></div><div class="trip-map"><canvas width="1320" height="540"></canvas>'+credit+'</div>'+
 '<label class="field">Destination<select id="bf-goal"><option value="-1">Explore without GPS</option>'+places.slice(0,6).map(q=>'<option value="'+q.id+'">'+q.label+'</option>').join('')+'</select></label>'+
 '<p class="note">Tap the map to pin a street. Hold the arrow keys or drag to look around. Press Home or double-click to recenter. Select the wheel for steering assist or manual steering. Brake to a stop before changing gear. This simplified map omits some road and turn restrictions. Traffic and signal timing are simulated.</p>'+
 '<div class="bf-buttons">'+bt('resume','Continue drive','Continue')+bt('reset','Return to route','Reset to road')+bt('restart','Restart route','Restart')+bt('back','End drive','End drive')+'</div></div></div>'
 root.appendChild(ui)
 const find=s=>ui.querySelector(s),el=k=>find('#bf-'+k),ctrl=k=>find('[data-fb="'+k+'"]'),set=(k,v)=>{const a=el(k);if(a.textContent!==v)a.textContent=v}
 set('name',spec.brand+' '+spec.model)
 if(places[6])el('goal').add(new Option('Pin · '+places[6].label,'6'))
 const renderer=new T.WebGLRenderer({canvas:find('.bf-view'),antialias:true,powerPreference:'high-performance'})
 const camera=new T.PerspectiveCamera(61,1,.13,2600),scene=new T.Scene()
 scene.environment=studioEnvironment(renderer);scene.add(camera)
 const parking=Number.isInteger(settings.exercise)&&settings.exercise>=0
 const task=settings.mission
 const yard=parking?parkingGround(scene,renderer,spec,settings.exercise,!!settings.realistic):null
 if(yard)yard.career=!!task
 const city=yard||makeBerlinCity(scene,renderer,camera)
 const player=new T.Group(),body=makeCar(spec,paint,true),dim=body.userData.dimensions
 player.add(body);scene.add(player)
 body.traverse(o=>{if(o.isMesh){o.castShadow=!o.material?.transparent;o.receiveShadow=true}})
 const shadow=new T.Mesh(new T.PlaneGeometry(dim.width*(parking?1.55:1.95),dim.length*(parking?1.30:1.62)),city.materials.shade)
 shadow.rotation.x=-PI/2;shadow.position.y=parking?.048:.018;player.add(shadow)
 const keys=new Set(),pointers=new Map(),cleanups=[]
 let assist=!parking&&settings.assist,target=settings.dest,level=1,weather=0,mode=settings.inside?1:parking?2:0,paused=false,arrived=false,disposed=false,sound=false,audio=null
 let orbit=0,tilt=0,drag=null,autocenter=0,contact=false
 let x,z,h,camH,velocity,s,edge,path,time,reverse,angle,travel,last=0,frame,blocked=Infinity,flash='',until=0,red=false,manualRec=-1,lastMap=-1,noticeAt=0
 const cab=task?.taxi?BerlinDistrict.taxi(ui,scene,player,dim,task):null
 const ev=spec.fuel==='Electric',physics=drivePhysics(spec,dim)
 const cockpit=driverControls(ui,renderer,scene,player,paint,spec,body,physics,()=>paused,()=>sound&&audio?.ctx,parking,centerOutside)
 const practice=parking?parkingSession(ui,scene,spec,dim,settings.exercise,yard,physics,cockpit,bt):null
 const say=(text,d=2.6)=>{flash=text;until=time+d}
 const sky=parking?null:LivingBerlin.atmosphere()
 let mapSpan=435,book,looking=0,held=0,peekUntil=0,viewAngle=0,holdTime=0,heldBy=null,previewFrame=0
 const report=()=>({...book.report(arrived&&target>=0?places[target].label:edge.name||'Berlin',travel,time,sky.env),arrived,drop:cab?.drop,destination:target,origin:settings.start,traffic:level,kind:sky.env.kind,hour:sky.env.hour,assistance:settings.assist})
 function peek(dir){
  if(paused||parking)return
  looking=held=dir;peekUntil=time+1.12
 }
 function release(dir){if(held===dir)held=0}
 const live=parking?null:LivingBerlin.panels(ui,sky,{peek,release,report,preview:()=>{
  weather=sky.env.weather
  if(!previewFrame)previewFrame=requestAnimationFrame(()=>{previewFrame=0;if(!disposed&&paused)render(0)})
 }})
 if(task&&!parking){
  find('.bf-tool small').textContent=cab?'TAXI · '+task.rider.toUpperCase()+' · €'+task.rate.toFixed(2):task.title.toUpperCase()
  el('goal').disabled=true
  find('.lv-route .note').textContent='Destination and conditions are set by the mission. '+task.goal
  for(const node of ui.querySelectorAll('.lv-settings button,.lv-settings select,.lv-settings input,[data-fb="weather"],[data-fb="traffic"]'))node.disabled=true
  find('.lv-settings .note').textContent='Conditions are fixed for this mission. Free Drive lets you change the weather.'
  find('.bf-buttons [data-fb=back]').textContent='Leave mission'
  if(task.manual)ctrl('assist').disabled=true
 }
 function reset(){
  if(!parking&&(task||settings.replay)){
   const preset=task||settings.replay
   sky.set(preset.kind,preset.hour);sky.env.rate=0;sky.env.auto=false
   level=preset.traffic;assist=settings.assist;weather=sky.env.weather
  }
  mapSpan=435;orbit=tilt=0;drag=null
  physics.clear();cockpit.reset();contact=false
  if(parking){
   practice.reset()
   ;({x,z,h}=yard.start);camH=h
   velocity=travel=time=angle=until=last=0;lastMap=-1;reverse=settings.exercise!==2;return
  }
  city.reset()
  contact=false;held=0;red=false;blocked=Infinity
  book=berlinJourney.journey(places[settings.start].label,dim)
  heldBy=null;holdTime=looking=held=peekUntil=viewAngle=0
  const init=guide(settings.start,target)
  cab?.reset(init)
  x=init.point[0];z=init.point[1];edge=init.edge;s=init.s;h=camH=edge.angle;velocity=0;angle=0;travel=0;time=0;reverse=false;arrived=false;lastMap=-1;manualRec=-1;blocked=Infinity;noticeAt=0
  path=pathAhead(edge,target);flash='';until=0;el('goal').value=target;last=0
 }
 reset()
 function controls(){
  ctrl('gear').textContent=reverse?'R':'D'
  ctrl('gear').classList.toggle('bf-on',reverse)
  ctrl('assist').classList.toggle('bf-on',assist)
  ctrl('assist').querySelector('span').textContent=assist?'Assist':'Manual'
  ctrl('audio').classList.toggle('bf-on',sound)
  ctrl('traffic').querySelector('span').textContent=['Quiet','Normal','Busy'][level]
  ctrl('camera').querySelector('span').textContent=['Chase','Driver',parking?'Aerial':'High'][mode]
  ctrl('gas').querySelector('span').textContent=reverse?'Reverse':'Drive'
  ctrl('gas').setAttribute('aria-label',reverse?'Reverse':'Drive')
  cockpit.camera(mode)
  if(live)live.sync()
  else ctrl('weather').querySelector('span').textContent=['Clear','Rain','Night'][weather]
  ctrl('assist').setAttribute('aria-pressed',String(assist))
  ctrl('audio').setAttribute('aria-pressed',String(sound))
 }
 const down=id=>keys.has(id)||Array.from(pointers.values()).includes(id)
 function centerOutside(){
  orbit=tilt=autocenter=0;drag=null
  looking=held=viewAngle=peekUntil=0
 }
 function clear(){
  cockpit.clearPan()
  looking=held=viewAngle=peekUntil=0
  keys.clear();pointers.clear();ui.querySelectorAll('.bf-touch button').forEach(b=>b.classList.remove('bf-on'))
 }
 function plot(){
  const dst=+el('goal').value
  const seq=dst>=0?pathAhead(edge,dst):[]
  const c=find('.bf-dialog canvas')
  drawMap(c,-455,130,7700,seq,s,h,true,dst,-1)
  const ctx=c.getContext('2d')
  ctx.beginPath();ctx.arc(660+(x+455)*1320/7700,270+(z-130)*1320/7700,10,0,PI*2)
  ctx.fillStyle='#57d6ff';ctx.strokeStyle='#13222d';ctx.lineWidth=4;ctx.fill();ctx.stroke()
 }
 function pause(v,tab=0){
  if(practice?.done&&!v)return
  if(task&&arrived&&!v){onExit(report());return}
  paused=v;clear();last=0
  find('.bf-popup').hidden=!v
  if(parking){
   if(v)practice.summary()
  }else if(v){
   set('pause',arrived?'Arrived near '+places[target].label:'Berlin · Trip map');set('odometer',distLabel(travel))
   el('goal').value=arrived?-1:target;plot();live.open(arrived?2:tab)
   if(arrived)set('pause','Arrived near '+places[target].label)
   if(task){
    find('.bf-buttons [data-fb=back]').textContent=cab?(arrived?'View fare':'End ride'):arrived?'Continue':'Leave mission'
    ctrl('resume').hidden=arrived
    ctrl('reset').hidden=arrived||!!task.manual
    ctrl('restart').hidden=arrived
    for(const n of ui.querySelectorAll('[data-tab]'))n.hidden=arrived
   }
  }else if(!task&&(arrived||+el('goal').value!==target||target===6)){
   target=+el('goal').value;arrived=false;path=pathAhead(edge,target);lastMap=-1
  }
  if(!v){hud();find('.bf-popup').classList.remove('editing')}
  if(cab)ui.classList.toggle("ride-paused",paused)
  if(audio)audio.enable(sound&&!paused)
 }
 function center(){
  const nearestPos=nearest(x,z,h)
  if(nearestPos){edge=nearestPos.edge;s=nearestPos.s}
  physics.clear();[x,z]=position(edge,s);h=camH=edge.angle;velocity=0;reverse=false;angle=0;path=pathAhead(edge,target);lastMap=-1;controls()
 }
 function turn(side){
  if(!assist||reverse)return
  const q=branch(path,s,side,target)
  if(q){path=q.path;say((side>0?'Right':'Left')+' in '+distLabel(q.d)+(q.name?' · '+q.name:''));lastMap=-1}
  else say('No '+(side>0?'right':'left')+' turn nearby')
 }
 function action(k){
  if(parking){
   if(k==='back'||k==='next'){onExit(practice.report,k==='next'?(settings.exercise+1)%3:-1);return}
   if(k==='assist'||k==='map'||k==='traffic'||k==='reset')return
   if(!paused&&(k==='guide'||k==='slow')){practice.action(k);return}
  }
  if(k==='back'){onExit(travel>=1?report():null);return}
  if(!parking&&(k==='conditions'||k==='report'||k==='map')){
   const tab=k==='map'?0:k==='conditions'?1:2
   if(!paused)pause(true,tab)
   else if(live.tab===tab)pause(false)
   else live.open(tab)
   return
  }
  if(k==='map'||k==='pause'||k==='resume'){pause(!paused);return}
  if(k==='restart'){target=settings.dest;reset();pause(false);controls();return}
  if(task&&arrived&&k!=='back'&&k!=='resume'&&k!=='pause')return
  if(k==='reset'){cockpit.recenter();center();pause(false);say('Back on the road');return}
  if(paused)return
  if(task&&(k==='weather'||k==='traffic'||k==='assist'&&task.manual))return
  if(k==='collect'&&cab&&!cab.boarded){clear();cab.collect();say(task.rider+' aboard · Follow the route');return}
  if(k==='left'||k==='right')turn(k==='left'?-1:1)
  if(k==='weather'){if(parking)weather=(weather+1)%3;else{sky.next();weather=sky.env.weather}}
  if(k==='traffic')level=(level+1)%3
  if(k==='camera'){mode=(mode+1)%3;centerOutside()}
  if(k==='gear'){
   if(velocity>.065){say('Stop before changing gear');return}
   reverse=!reverse;velocity=0;contact=false
   if(parking){practice.action('gear');say(reverse?'Reverse · Hold W or Reverse':'Drive · Hold W or Drive',1.45)}
   else if(reverse){assist=false;say('Reverse · Hold W or Reverse')}
   else say('Forward gear · Manual steering')
  }
  if(k==='assist'){
   assist=!assist
   if(assist){const speed=reverse?0:velocity;center();velocity=speed}
   say(assist?'Steering assist on · Request turns with A / D':'Manual steering · Use A / D')
  }
  if(k==='audio'){
   try{
    if(!audio)audio=DriveSound.create(spec)
    sound=!sound;audio.enable(sound)
   }catch{say('Sound unavailable')}
  }
  controls()
 }
 function tick(dt){
  if(cab&&!cab.boarded)return
  time+=dt
  if(!parking){
   sky.advance(dt);weather=sky.env.weather
   if(time>peekUntil&&!held)looking=0
   if(looking&&abs(viewAngle)>1.38)book.look(looking,time)
   else if(mode===1&&abs(cockpit.look)>1.12)book.look(Math.sign(cockpit.look),time)
   const targetYaw=looking*1.965
   viewAngle+=(targetYaw-viewAngle)*(1-Math.exp(-dt*13))
   if(Math.abs(viewAngle)<.003)viewAngle=0
  }
  let info=null,guard=false,roadEdge=false
  const v0=velocity
  const throttle=down('gas')||cockpit.pad.gas,brake=down('brake')||down('hard')||cockpit.pad.brake
  const steer=Number(down('right'))-Number(down('left'))||cockpit.pad.axis
  if(!throttle)contact=false
  const motion=physics.step(dt,velocity,{gas:throttle,brake:brake||contact,hard:down('hard'),axis:assist?0:steer,wet:parking?weather===1:sky.env.wet>.3,snow:sky?.env.kind==='snow',parking,reverse,slow:practice?.slow||down('slow')})
  velocity=motion.speed
  if(!parking){
   info=eventInfo(path,s,time,city)
   const stop=info.stop,env=sky.env,near=city.nearby
   red=!!stop&&stop.phase!==2
   if(!reverse&&assist){
    if(cab){
     const left=BerlinRoads.length(path,s)-cab.back
     if(left<75&&left>=-9&&cab.spotDistance(x,z)<80)
      velocity=Math.min(velocity,Math.sqrt(Math.max(0,4.2*(left+1))))
    }
    if(Number.isFinite(near.careLimit))velocity=Math.min(velocity,Math.max(0,near.careLimit))
    const decel=env.kind==='snow'?1.68:env.wet>.5?2.48:3.26
    const brakeAt=(gap,rate,end=0)=>Math.sqrt(end*end+2*rate*Math.max(0,gap))
    const targetSpeed=edge.speed/3.6*(env.kind==='snow'?.64:env.kind==='fog'?.68:env.kind==='storm'?.82:1)
    velocity=Math.min(velocity,Math.max(targetSpeed,v0-decel*dt))
    if(info.turn&&info.turn.d<100)velocity=Math.min(velocity,brakeAt(info.turn.d-3,decel,env.kind==='snow'?3.5:5.25))
    // Scan for lower posted limits on approach. The game uses map values.
    let to=-s
    for(const e of path){
     if(to>80)break
     if(to>0&&e.speed<edge.speed)velocity=Math.min(velocity,brakeAt(to-1,decel,e.speed/3.6))
     to+=e.len
    }
    if(red){
     const space=stop.d-stop.event.line-dim.length*.5
     if(space>=-.04&&!(stop.phase===1&&v0>1&&space<v0*v0/(2*5.7)))
      velocity=Math.min(velocity,brakeAt(space-.8,decel))
    }
    if(blocked<65){
     const keep=near.lead?.kind==='car'?2.15:2.55
     const pace=Math.min(near.speed,Math.max(0,(blocked-keep)*1.5))
     const speed=Math.min(brakeAt(blocked-keep,decel+.2,pace),Math.max(0,(blocked-keep)*.74+pace*.56))
     velocity=Math.min(velocity,speed)
    }
    if(throttle&&velocity<.15&&near.lead&&blocked<4.2){
     heldBy=near.lead
     holdTime+=dt
     if(holdTime>15&&(!red||stop.d-stop.event.line-dim.length*.5>6)){
      // A stalled simulated vehicle can strand a queue at a simplified link.
      if(heldBy.kind==='car')city.motorists.release(heldBy)
      if(heldBy.kind==='bike')city.people.release(heldBy)
      holdTime=0;if(heldBy.kind!=='person')blocked=Infinity
     }
    }else holdTime=0
   }else if(blocked<Math.max(.35,velocity*.15+.24)&&velocity>0){
    guard=v0>.55;velocity=0
   }
  }
  let move=motion.speed===velocity?motion.distance:velocity*dt*(reverse?-1:1)
  travel+=abs(move)
  const prev=h
  if(assist){
   s+=move
   while(s>=edge.len){
    if(path.length===1&&target>=0){
     travel-=s-edge.len;s=edge.len;velocity=0
     if(cab){assist=false;controls();say('Return to the gold zone or restart the ride');return}
     arrived=true;pause(true);return
    }
    s-=edge.len;path.shift()
    if(target<0)extend(path)
    edge=path[0]
   }
   if(velocity>.003){
    const goal=sample(path,s),t=Math.atan2(goal[1]-z,goal[0]-x)
    const raw=position(edge,s)
    const w=1-Math.exp(-dt*(6+velocity*.6))
    x+=(raw[0]-x)*w;z+=(raw[1]-z)*w
    h+=clamp(wrap(t-h)*(1-Math.exp(-dt*7)),-dt*2.7,dt*2.7)
   }
   const targetAngle=move>.0001?Math.atan(physics.wb*wrap(h-prev)/move):0
   angle+=(clamp(targetAngle,-physics.lock,physics.lock)-angle)*(1-Math.exp(-dt*8))
  }else{
   angle=motion.angle
   const next=physics.advance(x,z,h,move,motion.curvature)
   const q=parking?null:nearest(next.x,next.z,next.h)
   if(parking){
    const test=yard.check(next.x,next.z,next.h)
    if(test.hit){
     contact=true;practice.collision(time);travel-=abs(move);move=velocity=0
     say(test.reason+' · Stop and change direction',1.6)
    }else{x=next.x;z=next.z;h=next.h}
   }else if(q&&q.d<q.edge.w/2+.24){
    x=next.x;z=next.z;h=next.h;s=q.s
    if(q.edge!==edge){
     edge=q.edge
     if(path[1]===edge){path.shift();if(target<0)extend(path)}
     else{path=pathAhead(edge,target);manualRec=time}
    }
    if(!cab&&target>=0&&Math.hypot(x-N[places[target].target][0],z-N[places[target].target][1])<10){arrived=true;velocity=0;pause(true);return}
   }else{
    roadEdge=true;travel-=abs(move);move=velocity=0;say('Road edge · Reverse or tap Assist',2)
   }
  }
  if(book){
   book.step({time,travel,x,z,h,edge,s,velocity,signal:cockpit.signal,assist,reverse,move,braking:brake&&(v0-velocity)>dt*4.9,nearby:city.nearby,stop:info.stop,roadEdge,guard})
   if(guard)say('Safety stop · Check around the car',2)
  }
  if(cab?.stop(x,z,velocity,brake,dt)){arrived=true;velocity=0;pause(true);return}
  body.rotation.x=motion.pitch;body.rotation.z=motion.roll
  cockpit.update(dt,move,angle,(velocity<v0-.15*dt&&motion.speed>velocity+.001||guard)?.9:motion.brake,reverse,weather,motion.throttle,sky?.env.night>.43||sky?.env.precip||sky?.env.kind==='fog')
  if(parking&&practice.step(x,z,h,velocity,dt,brake,Math.abs(move)>.00001)){pause(true);return}
  camH+=wrap(h-camH)*(1-Math.exp(-dt*5.2))
  if(audio&&sound)audio.update(time,velocity,motion.throttle,reverse,parking?Number(weather===1):sky.env.wet||0,mode===1,city.nearby?.tramBell,motion.brake)
 }
 function hud(){
  if(parking){
   practice.hud(x,z,h,reverse,velocity,angle,time,time<until?flash:'')
   return
  }
  const {turn,stop}=eventInfo(path,s,time,city),speed=Math.round(velocity*3.6),distance=BerlinRoads.length(path,s)
  let arrow=turn?(turn.angle>0?'↱':'↰'):'↑',line=turn?distLabel(turn.d)+' · '+turn.name:'Continue ahead',alert=''
  if(!assist)line=turn?line:'Manual steering · F for assist'
  if(speed>edge.speed){line='Slow to '+edge.speed+' km/h';alert='warn'}
  if(time<5&&travel===0&&speed===0)line=matchMedia('(pointer:coarse)').matches?'Hold Drive to start · Drag to look':'W to drive · Hold arrows to look'
  if(time<until)line=flash
  if(stop&&stop.d<58&&stop.d-stop.event.line-dim.length*.5>=-.08&&stop.phase!==2&&!reverse){
   const zebra=stop.flag===2
   line=(zebra?'Let pedestrians cross':stop.phase===1?'Amber · Prepare to stop':'Red · Wait for green')+' · '+distLabel(stop.d-stop.event.line-dim.length*.5)
   arrow='●';alert=zebra||stop.phase===1?'warn':'red'
  }
  if(blocked<11&&city.nearby.lead&&alert!=='red'){
   alert='warn';arrow='!'
   const lead=city.nearby.lead
   line=berlinJourney.titleOf(lead)+(reverse?' behind':' ahead')+' · '+distLabel(blocked)
  }
  if(turn&&turn.d<27&&!reverse&&alert===''){
   const right=turn.angle>0
   if(cockpit.signal!==(right?1:-1))line='Signal '+(right?'right (E)':'left (Q)')+' · '+distLabel(turn.d)
   else line='Check '+(right?'right (X)':'left (Z)')+' · '+distLabel(turn.d)
  }
  if(city.nearby.coach&&alert!=='red'&&!(blocked<4&&city.nearby.lead&&city.nearby.lead.kind==='person')){
   arrow='!';line=city.nearby.coach;alert='warn'
  }
  if(cab){
   const cue=cab.proximity(x,z,time)
   if(cue&&(alert===''||!cab.boarded||cab.atZone(x,z)&&velocity<.3)){arrow='P';line=cue;alert='warn'}
  }
  live.observe(city.nearby,looking,cockpit.signal)
  set('road',edge.name||namesAt[edge.b]||'Berlin');set('hint',line);set('arrow',arrow);el('arrow').className=alert
  set('speed',String(speed));set('km',distLabel(travel))
  el('speed').classList.toggle('warn',speed>edge.speed)
  set('limit',String(edge.speed))
  set('dest',target<0?'Explore Berlin':places[target].label)
  set('left',target<0?'GPS off':distLabel(cab?Math.max(0,distance-cab.back):distance))
  if(time-lastMap>.095||lastMap<0){
   const focus=turn&&turn.d<110&&target>=0&&!reverse?Math.max(149,turn.d*4.2):435
   mapSpan+=(Math.min(focus,435)-mapSpan)*.29
   const c=find('.bf-map canvas')
   drawMap(c,x,z,mapSpan,target<0?[]:path,s,h,false,target)
   if(cab)cab.draw(c,x,z,mapSpan)
   if(turn&&turn.d<82&&target>=0&&!reverse)junctionGuide(c,turn)
   lastMap=time
  }
 }
 function render(dt){
  body.visible=mode!==1;player.visible=mode!==1
  player.position.set(x,.054,z);player.rotation.y=-PI/2-h
  if(!drag&&(velocity>.6||mode===1)&&time>autocenter){orbit=wrap(orbit)*Math.exp(-dt*3.1);tilt*=Math.exp(-dt*3.1)}
  if(mode!==1&&camera.fov!==outsideFov){camera.fov=outsideFov;camera.updateProjectionMatrix()}
  const dx=cos(camH+orbit),dz=sin(camH+orbit)
  if(mode===1){
   cockpit.position(camera,{x,z,h,time,shoulder:viewAngle,speed:velocity*3.6,trip:travel,pitch:body.rotation.x,roll:body.rotation.z})
  }else if(!parking&&viewAngle){
   const side=Math.sign(viewAngle)
   const lateral=side*(dim.width*.5+.09),forward=.25
   camera.position.set(x+cos(h)*forward-sin(h)*lateral,Math.max(1.33,dim.height-.12),z+sin(h)*forward+cos(h)*lateral)
   camera.rotation.set(-.138,-PI*.5-h-viewAngle,0,'YXZ')
  }else if(parking&&mode===2){
   const cx=x*.60+yard.target.x*.40,cz=z*.49+yard.target.z*.51+.48
   const zoom=1+Math.max(0,.92-camera.aspect)*.94
   const pitch=clamp(.415-tilt*.115,.045,.93),r=(11.1+Math.min(5.3,Math.hypot(x-yard.target.x,z-yard.target.z)*.425))*zoom
   camera.position.set(cx+r*sin(pitch)*sin(orbit),r*cos(pitch),cz+r*sin(pitch)*cos(orbit))
   camera.lookAt(cx,0,cz)
   cockpit.panOutside(camera,cx,0,cz)
  }else if(parking){
   const gap=dim.length*.5+4.4
   camera.position.set(x-dx*gap,4.52+tilt,z-dz*gap)
   camera.lookAt(x+dx*(reverse?-1:2.5),.20,z+dz*(reverse?-1:2.5))
  }else{
   const high=mode===2,factor=dim.length*.5
   const gap=high?10.4:factor+5.66
   camera.position.set(x-dx*gap,high?10.45+tilt*1.6:dim.height*.7+2.6+tilt,z-dz*gap)
   camera.lookAt(x+dx*(high?5:7),high?-.55:.14-Math.max(0,tilt)*.62,z+dz*(high?5:7))
  }
  if(mode!==1&&!(parking&&mode===2)&&!viewAngle)cockpit.panOutside(camera,x,dim.height*.48,z)
  if(parking)yard.update(x,z,h,time,weather)
  else blocked=city.update(x,z,h,time,dt,level,{edge,s,path,velocity,reverse,assist,dim,signal:cockpit.signal,env:sky.env})
  hud();renderer.render(scene,camera)
  ui.classList.toggle('lv-peeking',abs(viewAngle)>.61)
  cockpit.render({x,z,h,reverse,time,weather,shoulder:abs(viewAngle)>.61,env:sky?.env,driver:mode===1,speed:velocity*3.6,angle,limit:parking?0:edge.speed,trip:travel,
   road:el('road').textContent,hint:el('hint').textContent,turn:el('arrow').textContent==='↱'?1:el('arrow').textContent==='↰'?-1:0,
   parking,clearance:practice?.clearance??Infinity,map:mode===1?find('.bf-map canvas'):null})
 }
 let outsideFov=62
 function fit(){
  const w=Math.max(1,ui.clientWidth),h=Math.max(1,ui.clientHeight)
  renderer.setPixelRatio(Math.min(1.65,devicePixelRatio||1,Math.sqrt(1610000/(w*h))))
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=outsideFov=clamp(62+Math.max(0,1.3-w/h)*21,59,80);camera.updateProjectionMatrix()
  if(paused)render(0)
 }
 function animate(ms){
  if(disposed)return
  frame=requestAnimationFrame(animate)
  if(paused||document.hidden||last&&ms-last<16)return
  const t=last?Math.min(.13,(ms-last)/1000):.016;last=ms
  cockpit.readPad(action)
  let d=t
  while(!paused&&d>0){const step=Math.min(d,1/75);tick(step);d-=step}
  render(t)
 }
 const on=(target,k,fn,opt)=>{target.addEventListener(k,fn,opt);cleanups.push(()=>target.removeEventListener(k,fn,opt))}
 const commands={KeyW:'gas',KeyS:'brake',KeyD:'right',KeyA:'left',Space:'hard',ShiftLeft:'slow',ShiftRight:'slow'}
 const actions={...(parking?{}:{KeyJ:'report',KeyT:'conditions'}),KeyF:'assist',KeyR:'gear',KeyC:'camera',KeyP:'pause',Escape:'pause',KeyM:'map',KeyG:'guide'}
 on(window,'keydown',e=>{
   if(e.target.matches?.('input,select')&&!['Escape','KeyP','KeyT','KeyJ','KeyM'].includes(e.code))return
   if(!parking&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.code==='KeyZ'||e.code==='KeyX')){
    if(!e.repeat)peek(e.code==='KeyZ'?-1:1)
    e.preventDefault();return
   }
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(cab&&!cab.boarded&&e.code==='Enter'){e.preventDefault();action('collect');return}
  const id=commands[e.code],act=actions[e.code]
  if(!id&&!act||paused&&!act)return
  e.preventDefault()
  if(e.repeat)return
  if(act)action(act)
  if(id&&!paused){keys.add(id);if(id==='left'||id==='right')action(id)}
 },true)
 on(window,'keyup',e=>{keys.delete(commands[e.code]);if(e.code==='KeyZ'||e.code==='KeyX')release(e.code==='KeyZ'?-1:1)})
 on(window,'blur',()=>{clear();if(!paused&&travel>0)pause(true)})
 on(document,'visibilitychange',()=>{if(document.hidden&&!paused)pause(true)})
 on(ui,'click',e=>{const b=e.target.closest('[data-fb]');if(b&&!b.closest('.bf-touch'))action(b.dataset.fb)})
 const view=find('.bf-view')
 on(view,'pointerdown',e=>{
  if(paused||drag||mode===1)return
  view.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId}
 })
 on(view,'pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  orbit=wrap(orbit-(e.clientX-drag.x)*.008);tilt=clamp(tilt+(e.clientY-drag.y)*.018,-2.62,3.8)
  drag.x=e.clientX;drag.y=e.clientY
 })
 for(let t of ['pointerup','pointercancel','lostpointercapture'])on(view,t,e=>{
  if(drag&&drag.id===e.pointerId){drag=null;autocenter=time+.8}
 })
 on(view,'dblclick',()=>{if(mode!==1)cockpit.recenter()})
 on(ui,'pointerdown',e=>{
  const b=e.target.closest('.bf-touch button');if(!b||paused)return
  b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.fb);b.classList.add('bf-on')
  if(['left','right'].includes(b.dataset.fb))action(b.dataset.fb);e.preventDefault()
 })
 for(let t of ['pointerup','pointercancel','lostpointercapture'])on(ui,t,e=>{
  const id=pointers.get(e.pointerId);pointers.delete(e.pointerId);if(id)ctrl(id).classList.remove('bf-on')
 })
 if(!parking){
  if(!task)BerlinRoads.allowPin(find('.bf-dialog canvas'),el('goal'),plot)
  on(el('goal'),'change',plot)
 }
 const ro=new ResizeObserver(fit);ro.observe(ui)
 controls();fit();animate(performance.now())
 return ()=>{
  disposed=true;cancelAnimationFrame(frame);cancelAnimationFrame(previewFrame);ro.disconnect();clear();cleanups.forEach(fn=>fn())
  if(audio)audio.ctx.close().catch(()=>{})
  cockpit.dispose();body.userData.dispose?.();scene.environment?.dispose();city.dispose()
  const geo=new Set(),mats=new Set()
  scene.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)for(let m of [].concat(o.material))mats.add(m)})
  geo.forEach(g=>g.dispose());mats.forEach(m=>{m.map?.dispose();m.dispose()})
  renderer.dispose();renderer.forceContextLoss();ui.remove()
 }
}
window.startBerlin=startBerlin
})()
