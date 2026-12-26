/* Living Berlin. Local, seeded cars follow directed street splines in metres.
   A vehicle keeps its own route, lane, following gap and indicator clocks. */
;(()=>{
'use strict'
const T=THREE,{links,next,options,position,clamp,wrap,neighbours}=BerlinRoads
const {abs,min,max,cos,sin,sqrt,sign,PI}=Math
const mix=(a,b,t)=>a+(b-a)*t
const smooth=k=>(k=clamp(k,0,1),k*k*(3-2*k))
const count=e=>e.one?e.lanes:max(1,Math.floor(e.lanes*.5))
const lane=(e,j)=>e.one?(clamp(j,0,count(e)-1)-(e.lanes-1)*.5)*e.w/e.lanes:(clamp(j,0,count(e)-1)+.5)*e.w/e.lanes
// These are game stops, not a transit timetable. A separate cycle track
// runs between most of our kerbs and shelters. A route may use the only
// traffic lane on a two-way street. Keep clear of the junction at either end.
const busStop=e=>e.rank&&!e.bridge&&e.w>=6.8&&(e.len>=72||e.len>46&&e.id%5===4)?e.len-22:-1
// Simulate selected stops with warning lights (StVO §16(2)), not every stop.
const warningStop=e=>(e.id+(e.rev?1:0))%3!==0
const walkingPace=1.25 // m/s for the simulation, not a statutory numeric limit
const home=e=>e.one?Math.floor(e.lanes*.5):0
const transfer=(e,j,q)=>clamp(j+home(q)-home(e),0,count(q)-1)
// Use the very same fictional meshes and footprint dimensions as in the garage.
function trafficTypes(){
 return ['hatch','saloon','estate','suv'].map((shape,j)=>{
  const candidates=CARS.filter(c=>c.body===shape)
  const c=candidates[j*3%candidates.length]||CARS[(j*27+3)%CARS.length]
  return [c.brand,c.model,c.body,c.length,c.width,c.height,c]
 })
}
const finishes=['#bf4044','#71869d','#dce1e2','#3b6253','#404651','#a99d88','#e4c274','#435d83','#f5ede1','#65928b','#434649']
// Bake the original traffic models, retaining the lamp and body masks. The
// shader controls individual circuits without a draw call for each lamp.
function shape(type,signpost=false){
 const pos=[],nrm=[],col=[],mask=[],idx=[],g=new T.BufferGeometry()
 const bus=!type
 const [brand,model,body,length,width,height]=type||['','','',8.55,2.38,2.99]
 function add(a,c,k){
  const rgb=new T.Color(c),p=a.attributes.position,n=a.attributes.normal,start=pos.length/3
  for(let i=0;i<p.count;i++){
   pos.push(p.getX(i),p.getY(i),p.getZ(i));nrm.push(n.getX(i),n.getY(i),n.getZ(i))
   col.push(rgb.r,rgb.g,rgb.b)
   mask.push(k===4&&p.getZ(i)>0?0:k)
  }
  if(a.index)for(const i of a.index.array)idx.push(i+start)
  else for(let i=0;i<p.count;i++)idx.push(i+start)
  a.dispose()
 }
 const box=(x,y,z,w,h,d,c,k=0)=>add(new T.BoxGeometry(w,h,d).translate(x,y,z),c,k)
 if(signpost){
  // Two-sided green H, route flags, canopy and timetable.
  box(0,1.42,0,.073,3.04,.073,'#455556')
  for(const [r,d,c] of [[.433,.072,'#104e31'],[.382,.082,'#ffe43c']])
   add(new T.CylinderGeometry(r,r,d,32).rotateX(PI*.5).translate(0,2.87,0),c,0)
  for(const d of [-1,1]){
   box(d*.152,2.87,0,.097,.475,.096,'#07522c')
   box(0,2.87,d*.045,.30,.083,.012,'#07522c')
   box(-.18,2.20,d*.046,.24,.135,.022,'#802454')
   box(.099,2.20,d*.046,.22,.046,.023,'#163850')
   box(.43,1.18,3.9+d*1.98,.081,2.49,.081,'#334951')
   box(.17,.18,3.9+d*1.16,.33,.41,.068,'#334951')
  }
  box(0,2.20,0,.69,.27,.078,'#f2f6ec')
  box(0,1.35,0,.39,.68,.056,'#eeeeec')
  for(let i=0;i<6;i++)box(0,1.58-i*.095,.031,.28,.024,.021,i?'#6a8593':'#e4b535')
  box(.0,2.49,3.9,1.43,.144,4.52,'#394950')
  box(-.69,2.49,3.9,.078,.063,4.5,'#ffbe13')
  box(.44,1.24,2.35,.058,2.07,.72,'#536c73')
  box(.40,1.24,2.35,.058,1.57,.63,'#e6dcc0')
  for(let i=0;i<3;i++)box(.36,1.74-i*.27,2.35,.029,.08,.51-i*.085,['#006d6c','#e56431','#30578e'][i])
  box(.17,.42,3.9,.45,.085,2.95,'#995b32')
  box(.42,.695,3.9,.085,.38,2.95,'#a76234')
 }else if(!bus){
  const actor=window.makeCar(type[6],'#a1a1a1','traffic')
  actor.updateMatrixWorld(true)
  actor.traverse(o=>{
   if(!o.isMesh)return
   const c=o.material.color,kind=({'a1a1a1':1,'c41225':2,'6d051b':2,'d4f0ff':3,'ebeff7':4})[c.getHexString()]||0
   add(o.geometry.clone().applyMatrix4(o.matrixWorld),c,kind)
  })
  actor.userData.dispose()
  for(const d of [-1,1]){
   const z=d*(length*.5-.007),y=height*.36
   box(0,y,z,.54,.117,.072,'#f3f4ed')
   box(-d*.242,y,z+d*.036,.05,.115,.008,'#214572')
   for(let j=0;j<7;j++)box(d*(j*.054-.139+(j>1?.038:0)),y,z+d*.038,.03,.063,.008,'#2b3541')
  }
 }else{
  const yellow='#ecb822',ink='#19242d'
  box(0,1.56,0,2.37,2.63,8.52,yellow)
  box(0,1.95,0,2.381,1.31,8.54,ink)
  box(0,2.92,-.27,1.89,.19,4.76,'#ebe9e5')
  box(0,.35,0,2.38,.22,8.56,'#424a4b')
  for(const d of [-1,1]){
   const z=d*4.28
   box(0,1.86,z,2.17,1.05,.03,'#324653')
   box(0,2.52,z,1.63,.24,.06,'#151c21')
   // Amber dot-matrix line identifier, legible from either direction.
   for(const [j,glyph] of ['010110010010111','111101101101111','111101101101111'].entries()){
    for(let i=0;i<15;i++)if(glyph[i]==='1')box(d*((j-1)*.172+(i%3-1)*.039),2.52-(Math.floor(i/3)-2)*.039,z+d*.036,.034,.033,.014,'#ffe077',6)
   }
   box(0,1.23,z,2.07,.05,.05,'#c89421')
   if(d>0){
    // Louvered engine hatch, centre brake lamp and reflectors.
    box(0,2.77,z,.78,.073,.043,'#9b2622',2)
    for(let i=0;i<5;i++)box(0,1.08-i*.066,z,.98,.035,.035,'#5e5036')
    for(const side of [-1,1])box(.81*side,.49,z,.33,.06,.044,'#b52f29')
   }else{
    for(const side of [-1,1]){
     box(1.265*side,2.58,z,.258,.06,.072,'#111922')
     box(1.38*side,2.34,z,.15,.46,.104,'#26313b')
    }
   }
   box(0,.64,z,.50,.122,.055,'#ecebe0')
   box(-d*.215,.64,z+d*.031,.058,.103,.015,'#284875')
   for(let j=0;j<6;j++)box(d*(j*.054-.12),.64,z+d*.048,.028,.063,.01,'#27332f')
   for(const a of [-1,1]){
    box(a*.94,.75,z,.34,.15,.043,d>0?'#971f2a':'#dce1e0',d>0?2:3)
    box(a*1.04,.94,z,.21,.135,.059,'#994815',5)
    box(a*1.13,2.34,z,.086,.185,.054,'#68330b',5)
   }
   for(let j=0;j<8;j++)box(1.194*d,1.94,(j-3.5)*1.034,.015,1.08,.94,'#344855')
   for(const t of [-2.57,2.53]){
    box(1.19*d,.57,t,.037,.79,1,'#202830')
    for(const [w,r,c] of [[.28,.45,'#13181c'],[.296,.265,'#adb5b8']])
     add(new T.CylinderGeometry(r,r,w,16).rotateZ(PI*.5).translate(1.09*d,.45,t),c,0)
   }
  }
  for(const z of [-3.6,.3]){
   box(1.205,1.40,z,.02,2.26,1.04,'#151e23')
   for(const d of [-1,1]){
    box(1.218,1.40,z+.26*d,.02,2.26,.51,'#242a30',8+d)
    box(1.231,1.47,z+.26*d,.02,1.77,.398,'#465d68',8+d)
    box(1.249,1.22,z+.075*d,.03,.69,.019,yellow,8+d)
   }
  }
  for(const z of [-3.97,.78,3.89])for(const d of [-1,1])box(1.204*d,1.02,z,.026,.097,.22,'#954619',5)
 }
 for(const [name,v,w] of [['position',pos,3],['normal',nrm,3],['color',col,3],['circuit',mask,1]])g.setAttribute(name,new T.Float32BufferAttribute(v,w))
 g.setIndex(idx);g.computeBoundingSphere()
 return {g,bus,length,width}
}
function vehicle(shape,id,materials,group,shade){
 const {g,length,width,bus}=shape
 const controls=new T.Vector3(),paint=new T.Color(finishes[id%finishes.length])
 const mat=materials.trim.clone(),door={value:0}
 mat.onBeforeCompile=shader=>{
  shader.uniforms.flow={value:controls}
  shader.uniforms.slide=door
  shader.uniforms.isBus={value:bus}
  shader.uniforms.paint={value:paint}
  shader.vertexShader='attribute float circuit; uniform float slide; uniform bool isBus; uniform vec3 flow, paint; varying vec3 glow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    if(circuit>6.5)transformed.z+=(circuit-8.)*slide;
  `).replace('#include <color_vertex>',`
    #include <color_vertex>
    glow=vec3(0.);
    if(circuit==1.)vColor.rgb=paint;
    if(circuit>1.5){
     bool blink=(flow.y>1.5||position.x*flow.y>.43)&&(!isBus||circuit==5.);
     if(circuit==6.)glow=vec3(2.,1.16,.025);
     else if(blink)glow=vec3(3.1,.71,.005);
     else if(circuit==2.)glow=vec3(1.25,.011,.014)*max(.12+flow.x*.32,flow.z);
     else if(circuit==3.||circuit==4.)glow=vec3(.86,.95,1.)*(.06+flow.x);
    }
  `)
  shader.fragmentShader='varying vec3 glow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=glow;
  `)
 }
 const obj=new T.Mesh(g,mat)
 obj.castShadow=true;obj.receiveShadow=true;obj.visible=false;group.add(obj)
 const shadow=new T.Mesh(shade,materials.shade);shadow.rotation.x=-PI/2;shadow.position.y=.018;shadow.scale.set(width*1.7,length*1.43,1);obj.add(shadow)
 return {kind:'car',id,obj,controls,door,bus,length,width,path:[],pace:.72+(id*37%24)*.01}
}
// Blend incoming/outgoing lane centrelines with a continuous tangent at a
// junction. Short links are common in the source map, so limit each half.
function join(e,i,q,j,d){
 const a=min(e.len*.49,7),b=min(q.len*.49,7)
 const t=(d+a)/(a+b),k=smooth(t)
 const p=position(e,e.len+d,lane(e,i)),n=position(q,d,lane(q,j))
 return [mix(p[0],n[0],k),mix(p[1],n[1],k)]
}
function point(a,s){
 const [e,q]=a.path
 if(a.prev&&s<min(e.len*.49,7))return join(a.prev,a.oldLane,e,a.lane,s)
 if(q&&e.len-s<min(e.len*.49,7))return join(e,a.lane,q,transfer(e,a.lane,q),s-e.len)
 return position(e,s,lane(e,a.lane))
}
function berlinMotorists({scene,materials,mobile,phase}){
 const group=new T.Group();scene.add(group)
 const post=shape(null,true).g,stops=new T.InstancedMesh(post,materials.trim,24)
 stops.frustumCulled=false;stops.count=0;group.add(stops)
 const shapes=[...trafficTypes(),null].map(v=>shape(v)),shade=new T.PlaneGeometry()
 const cars=Array.from({length:mobile?20:29},(_,i)=>vehicle(shapes[[5,9,16].includes(i)?4:i%4],i,materials,group,shade))
 const actors=[],pool=[],nearby=[],stations=[],player={kind:'player'}
 let indexed=new Map()
 let cx,cz,seed,first,last
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function retire(a){a.obj.visible=false;a.path.length=0}
 function release(a){
  if(!a||cars[a.id]!==a)return
  retire(a)
  const i=actors.indexOf(a)
  if(i>=0)actors.splice(i,1)
 }
 function reset(){
  indexed.clear()
  stops.count=stations.length=0;first=true;last=-1;seed=7891;cx=cz=Infinity;actors.length=0
  cars.forEach(retire)
 }
 function refresh(x,z){
  pool.length=0
  for(const e of links){
   if(e.len<14||max(e.x,e.X)<x-185||min(e.x,e.X)>x+185||max(e.z,e.Z)<z-185||min(e.z,e.Z)>z+185)continue
   pool.push(e)
   if(e.back)pool.push(e.back)
  }
  stops.count=stations.length=0
  for(const e of pool){
   const u=busStop(e)
   if(u<0)continue
   const [sx,sz]=position(e,u+4.4,e.w*.5+2.27)
   const stop=indexed.get(e)||{e,u,sx,sz}
   stop.d=(x-sx)**2+(z-sz)**2
   stations.push(stop)
  }
  stations.sort((a,b)=>a.d-b.d)
  stations.splice(24)
  indexed=new Map(stations.map(q=>[q.e,q]))
  for(const {e,sx,sz} of stations){
   stops.setMatrixAt(stops.count++,new T.Matrix4().makeRotationY(-PI*.5-e.angle).setPosition(sx,-.035,sz))
  }
  stops.instanceMatrix.needsUpdate=true
  cx=x;cz=z
 }
 function extend(a){
  const path=a.path
  let d=-a.s
  for(const e of path)d+=e.len
  while(d<81&&path.length<20){
   const e=path[path.length-1]
   const choices=options(e).filter(q=>q.b!==e.a&&abs(wrap(q.angle-e.angle))<2.61)
   if(!choices.length)return
   const rank=q=>abs(wrap(q.angle-e.angle))+(q.n===e.n?0:.35)-q.rank*.08
   choices.sort((u,v)=>rank(u)-rank(v))
   const q=choices.length>1&&!a.bus&&random()<.24?choices[1+Math.floor(random()*(choices.length-1))]:choices[0]
   path.push(q);d+=q.len
  }
 }
 function place(a,e,s,i,v,t,initial=false){
  if(!e||s<3||s>e.len-3||a.bus&&(e.rank===0||e.len<35||e.w<6.7))return false
  const p=position(e,s,lane(e,i)),dist=Math.hypot(p[0]-player.x,p[1]-player.z)
  if(dist>(mobile?155:190)||dist<(initial?5.9:61))return false
  let crowd=0
  for(const b of nearby)if(b!==a){
   if(b.kind==='car'&&(p[0]-b.x)**2+(p[1]-b.z)**2<32*32&&++crowd>=4&&!initial)return false
   const r=(a.length+(b.length||1))*.5+(initial?1.8:5)
   if(abs(p[0]-b.x)<r&&abs(p[1]-b.z)<r&&(p[0]-b.x)**2+(p[1]-b.z)**2<r*r)return false
  }
  a.path.length=0;a.path.push(e)
  Object.assign(a,{s,lane:i,oldLane:i,prev:null,h:e.angle,speed:v,merge:null,indicator:0,braking:false,hold:0,cool:t+2.3,stuck:0,waiting:0,blocker:null,served:null,boarding:false,depart:0,station:'',hazards:false,wasAhead:false,loggedStop:false})
  extend(a)
  ;[a.x,a.z]=point(a,s)
  a.obj.visible=true;nearby.push(a)
  return true
 }
 function change(a,to,t){
  a.merge={from:a.lane,to,start:t,progress:0,distance:clamp(2.5*a.speed,18,31)}
  a.cool=t+7
 }
 function seedRoad(a,state,t){
  const e=state.edge,s=state.s
  if(!e)return
  const i=home(e)
  // Establish a passing car at the first increase in traffic. The same gap
  // checks used by other drivers decide if it can rejoin the centre lane.
  if(a.id===0&&i>0&&place(a,e,s+7,i-1,8.6,t,true)){change(a,i,t);return}
  if(a.id===1&&count(e)>i+1&&place(a,e,s+22,i+1,6,t,true))return
  if(a.id===2){
   let u=s+43
   for(const q of state.path||[]){
    if(u<q.len){if(place(a,q,u,home(q),9,t,true))return;break}
    u-=q.len
   }
  }
  if(a.id===3&&e.back&&place(a,e.back,e.len-s-21,0,7,t,true))return
  if(a.id===4||a.id===6&&i>0){
   // A through vehicle in the left lane can be seen in the side mirror,
   // then in the shoulder view while passing. Keep the rear lane occupied.
   const passing=a.id===6
   if(place(a,e,s-(passing?14:22),passing?i-1:i,passing?10:4,t,true))return
   const back=pool.find(q=>q.b===e.a&&abs(wrap(q.angle-e.angle))<.32&&(!passing||home(q)>0))
   if(back&&place(a,back,back.len-(passing?10:18),home(back)-(passing?1:0),passing?10:5,t,true))return
  }
 }
 function seedBus(a,state,t,initial){
  // Aim one bus towards an upcoming stop on the route and another in
  // opposing traffic. Don't teleport visible vehicles into a near lane.
  let distance=-state.s
  for(const q of state.path||[]){
   const e=a.id===9?q.back:q,u=e?busStop(e):-1
   if(u>0){
    const from=initial?13:76
    const s=e===q?clamp(Math.max(8,from-distance,u-32),8,u-4):u-12
    const along=distance+(q===e?s:e.len-s)
    if(along>=from&&along<152&&place(a,e,s,count(e)-1,min(6,sqrt((u-s)*3.2)),t,initial))return true
   }
   distance+=q.len
   if(distance>170)break
  }
  return false
 }
 function free(a,to,forecast){
  const e=a.path[0],d=lane(e,to)-lane(e,a.lane)
  for(const b of nearby){
   if(a===b)continue
   const x=b.x-a.x,z=b.z-a.z,u=x*e.dx+z*e.dz,r=z*e.dx-x*e.dz
   if(abs(r-d)>(a.width+(b.width||.7))*.5+.66)continue
   const end=u+forecast*((b.speed||0)*cos(b.h-a.h)-a.speed)
   const gap=(a.length+(b.length||1))*.5+2.9
   if(min(u,end)<gap+max(0,a.speed-b.speed)&&max(u,end)>-gap)return false
  }
  return true
 }
 const trackLane=e=>e&&e.rank&&!e.bridge&&e.w>=6.8
 function choose(a,t,dt,env){
  const [e]=a.path,wet=env.wet||0
  const roadFactor=env.kind==='snow'?.62:env.kind==='fog'?.70:1-wet*.17
  const base=(a.bus?.72:a.pace)*roadFactor*(1-.09*(env.rush||0))
  const decel=3.35*roadFactor
  let target=base*e.speed/3.6,limit=Infinity,lead=Infinity,signal=0,stop=false
  let d=-a.s,room=Infinity,blocker=null
  function approach(gap,speed=0){
   target=min(target,sqrt(max(0,2*decel*gap)+speed*speed))
   if(speed<.08)limit=min(limit,max(0,gap))
  }
  if(a.bus){
   const gap=busStop(e)-a.s
   a.station='';a.hazards=false;a.door.value=0
   if(a.served!==e&&gap>=-.12&&gap<42&&a.lane===count(e)-1){
    if(gap<.15&&!a.boarding){a.boarding=true;a.arrive=t;a.depart=t+9.4}
    if(a.boarding&&t>=a.depart){a.served=e;a.boarding=false;a.loggedStop=false}
    else{
     const left=a.depart-t
     a.station=a.boarding?(left<1.65?'leaving':'boarding'):'approach'
     a.hazards=warningStop(e)&&a.station!=='leaving'
     signal=a.station==='leaving'?-1:a.hazards?2:a.boarding?0:1
     approach(gap)
     if(a.boarding){
      limit=0
      a.door.value=.46*smooth(min(t-a.arrive,left-1.65)/.57)
     }
    }
   }
   if(a.served===e&&t-a.depart<2){a.station='leaving';signal=-1}
  }
  for(let j=0;j<a.path.length&&d<68;j++){
   const q=a.path[j],n=a.path[j+1]
   d+=q.len
   if(q.stop){
    const gap=d-(q.stop.line||4.1)-a.length*.5
    const light=phase(q.stop,t)
    if(light!==2&&gap>-.35&&(light!==1||gap>a.speed*a.speed/10)){
     approach(gap);if(gap<2.8)stop=true;room=min(room,d)
    }
   }
   if(!n)break
   const turn=wrap(n.angle-q.angle)
   if(abs(turn)>.43){
    approach(d-6,abs(turn)>1.05?4.4:6.4);room=min(room,d)
    if(d<max(15,a.speed*2.7)&&!signal&&(q.name!==n.name||neighbours[q.b].size>2||abs(turn)>1.15))signal=sign(turn)
   }
   if(q.lanes!==n.lanes||q.one!==n.one)room=min(room,d)
   if(n.speed<q.speed)approach(d,base*n.speed/3.6)
  }
  const dx=cos(a.h),dz=sin(a.h)
  for(const b of nearby){
   if(a===b||abs(b.x-a.x)>58||abs(b.z-a.z)>58)continue
   const x=b.x-a.x,z=b.z-a.z
   const u=dx*x+dz*z,r=dx*z-dz*x
   const person=b.kind==='person'||b.kind==='bike',speed=b.speed||0
   const dl=(b.length||.8)*.5,dw=(b.width||.58)*.5
   const side=sin(b.h-a.h),along=cos(b.h-a.h)
   const extent=abs(side)*dl+abs(along)*dw
   const gap=u-a.length*.5-abs(along)*dl-abs(side)*dw
   if(gap>48)continue
   if(b.bus&&b.station&&b.path[0]?.id===e.id&&abs(along)>.91&&u>=-a.length*.5-b.length*.5){
    if(b.hazards&&b.station==='boarding')approach(gap-1,walkingPace)
    else if(along>0&&gap>0&&r>0&&(b.hazards||b.station==='leaving'))approach(gap-2,b.speed)
   }
   if(u<0)continue
   // Follow a cyclist sharing the carriageway until there is room to pass.
   const margin=b.kind==='bike'&&!trackLane(b.e)&&along>.91?1.5:person?.32:.24
   const same=abs(r)<a.width*.5+extent+margin
   if(same&&(abs(side)<.43||person)){
    const closing=max(0,speed*along)
    const margin=person?2.45:1.55
    const spacing=gap-margin
    if(!person&&along>.75&&gap<22&&speed+1.25<target)lead=min(lead,gap)
    if(spacing<1.6&&closing<.22)blocker=b
    approach(spacing,closing)
    target=min(target,max(0,closing*.58+spacing/(1.32+wet*.55)))
    limit=min(limit,max(0,gap-.72))
    continue
   }
   if(abs(side)>.29&&abs(r)<22&&u<27){
    // Yield to moving traffic predicted to occupy the same conflict point.
    const arrival=-r/(side*max(.1,speed))
    const dist=u+arrival*speed*along
    const own=dist/max(2,a.speed)
    if((same&&gap<4.2)||(arrival>=0&&arrival<3.6&&dist>0&&abs(own-arrival)<(person?2.3:1.26))){
     const give=person||b.kind==='tram'||b===player||same||arrival<own-.28||abs(arrival-own)<=.28&&a.id>b.id
     if(give){
      if(same&&gap<3.6)blocker=b
      approach((same?gap:dist-a.length*.5-extent)-1.9)
     }
    }
   }
  }
  if(!a.bus&&!a.merge&&t>a.cool&&room>max(31,a.speed*3.3)&&count(e)>1&&a.speed>2.8){
   if(lead<22&&a.lane>0&&free(a,a.lane-1,3.25))change(a,a.lane-1,t)
   else if(a.lane<home(e)&&lead===Infinity&&free(a,a.lane+1,3.25))change(a,a.lane+1,t)
  }
  if(a.merge){
   const m=a.merge,elapsed=t-m.start-.89
   if(elapsed<.04&&!free(a,m.to,2.8))a.merge=null
   else{
    signal=sign(m.to-m.from)
    if(elapsed>0)m.progress+=dt*a.speed/m.distance
    a.lane=mix(m.from,m.to,smooth(m.progress))
    if(m.progress>=1)a.merge=null
   }
  }
  if(signal){a.indicator=signal;a.hold=t+.48}
  else if(t>a.hold)a.indicator=0
  const v=clamp(target,max(0,a.speed-5.8*dt),a.speed+(a.bus?1.32:2.27)*dt)
  const movement=min(limit,v*dt)
  a.braking=v<a.speed-.15*dt||movement+.0001<v*dt||v<.35
  a.speed=dt>0?movement/dt:v
  a.blocker=stop||a.speed>.22?null:blocker
  a.stuck=stop||a.speed>.22?0:a.stuck+dt
  a.waiting=a.speed>.22?0:a.waiting+dt
  return movement
 }
 function advance(a,t,dt,env){
  const movement=choose(a,t,dt,env)
  a.s+=movement
  while(a.path[0]&&a.s>=a.path[0].len){
   const e=a.path.shift(),q=a.path[0]
   if(!q){retire(a);return}
   a.prev=e;a.oldLane=a.lane;a.s-=e.len
   a.lane=transfer(e,a.lane,q)
   if(count(q)!==count(e)&&a.merge){a.merge=null;a.lane=Math.round(a.lane)}
   extend(a)
  }
  const [x,z]=point(a,a.s)
  if(movement>.0001){
   const direction=Math.atan2(z-a.z,x-a.x)
   a.h+=clamp(wrap(direction-a.h)*(1-Math.exp(-dt*11)),-dt*2.3,dt*2.3)
  }
  a.x=x;a.z=z
  a.obj.position.set(x,.04,z);a.obj.rotation.y=-PI/2-a.h
  a.controls.set(max(env.night||0,(env.wet||0)*.62),((t*1.42+a.id*.23)%1)<.53?a.indicator:0,a.braking?1:0)
 }
 // Detect circular waits in the compressed street graph. Recycle the least
 // visible participant, preserving legitimate queues and red-light stops.
 function gridlock(){
  for(const a of actors){
   if(a.stuck<5||!a.blocker)continue
   let b=a,remove=a,best=-Infinity
   for(let j=0;j<actors.length&&b?.kind==='car'&&b.stuck>4;j++){
    const x=b.x-player.x,z=b.z-player.z
    const weight=x*x+z*z+(x*cos(player.h)+z*sin(player.h)<0?500:0)
    if(weight>best){remove=b;best=weight}
    b=b.blocker
    if(b===a){release(remove);return}
   }
   if(a.stuck>25&&a.blocker.kind!=='player'&&a.blocker.kind!=='car'){
    release(a);return
   }
  }
 }
 function update(x,z,h,time,dt,level,state={},people=[]){
  if(time<last)reset()
  last=time;actors.length=nearby.length=0
  const env=state.env||{}
  const number=level===0?0:min(cars.length,(level===2?(mobile?17:24):(mobile?10:14))+Math.round((mobile?3:5)*(env.rush||0)))
  if(abs(x-cx)+abs(z-cz)>37)refresh(x,z)
  if(!number){for(const a of cars)retire(a);first=true;return actors}
  Object.assign(player,{x,z,h,width:state.dim?.width||1.86,length:state.dim?.length||4.4,speed:(state.velocity||0)*(state.reverse?-1:1)})
  nearby.push(player,...people)
  for(const a of cars)if(a.path.length){
   const distance=Math.hypot(x-a.x,z-a.z)
   const inFront=(a.x-x)*cos(h)+(a.z-z)*sin(h)>0
   const trapped=a.stuck>10&&distance>49||a.waiting>30&&a.blocker!==player&&distance>12
   const crossing=state.assist&&inFront&&distance<15&&(a.stuck>16||a.waiting>32)
   if(a.id>=number||distance>(mobile?170:206)||trapped||crossing)retire(a)
   else nearby.push(a)
  }
  for(let j=0;j<number;j++){
   const a=cars[j]
   if(a.path.length)continue
   if(a.bus&&a.id!==16)seedBus(a,state,time,first)
   else if(first)seedRoad(a,state,time)
   for(let tries=0;!a.path.length&&tries<12;tries++){
    const e=pool[Math.floor(random()*pool.length)]
    if(!e)break
    const along=(x-e.x)*e.dx+(z-e.z)*e.dz
    const lo=max(6,along-179),hi=min(e.len-6,along+179)
    if(hi<=lo)continue
    const s=mix(lo,hi,random())
    place(a,e,s,a.bus?count(e)-1:Math.floor(random()*count(e)),e.speed*.11,time)
   }
  }
  first=false
  for(let j=0;j<number;j++){
   const a=cars[j]
   if(!a.path.length)continue
   advance(a,time,dt,env)
   if(a.path.length)actors.push(a)
  }
  gridlock()
  return actors
 }
 function dispose(){
  scene.remove(group)
  for(const {g} of shapes)g.dispose()
  for(const a of cars)a.obj.material.dispose()
  stops.dispose();post.dispose();shade.dispose()
 }
 reset()
 return {update,actors,stations,reset,release,dispose}
}
window.berlinMotorists=berlinMotorists
})()
