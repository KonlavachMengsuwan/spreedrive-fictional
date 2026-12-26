/* Living Berlin. All actors use the same metre-scale, right-handed skeleton
   with X forward, Y up, Z to the right. Reuse a handful of instance buffers
   across the main view, mirror feeds and shadow pass. */
;(()=>{
'use strict'
const {cos,sin,PI,min,max,hypot,abs,sqrt}=Math
const T=THREE
const paint=['#ed8c32','#0e8586','#e4544b','#6279a6','#ecbe54','#1e394a','#876481','#648266','#af502e','#213458']
const skin=['#e6a478','#8a513b','#f2caac','#774736','#d6a073','#edb992','#ab684a']
const hair=['#33251f','#2a221f','#bd863e','#261c1d','#523127','#b1a69a','#372a25']
const dark='#1e2732',iron='#525862',steel='#aeb8bf',cream='#f3ecdb'
function crowdMesh(scene,mobile){
 const mats=[new T.MeshLambertMaterial({vertexColors:false}),new T.MeshBasicMaterial()]
 const parts=[],colors=new Map(),spin=new T.Quaternion(),rotate=new T.Quaternion()
 const body=new T.Matrix4(),local=new T.Matrix4(),pos=new T.Vector3(),size=new T.Vector3()
 const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1),dir=new T.Vector3()
 function pool(geometry,capacity,material=mats[0],shadow=true){
  const mesh=new T.InstancedMesh(geometry,material,capacity)
  mesh.frustumCulled=false;mesh.castShadow=shadow;mesh.receiveShadow=shadow
  mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh);parts.push(mesh);return mesh
 }
 const orb=pool(new T.SphereGeometry(1,mobile?7:9,mobile?5:6),868)
 const post=pool(new T.CylinderGeometry(.84,1,1,7),980)
 const box=pool(new T.BoxGeometry(),460)
 const rim=pool(new T.TorusGeometry(1,.061,6,26),24)
 const glint=pool(new T.BoxGeometry(),64,mats[1],false)
 const umbrellas=new T.MeshLambertMaterial({side:T.DoubleSide})
 mats.push(umbrellas)
 const canopy=pool(new T.SphereGeometry(1,10,4,0,2*PI,0,PI*.483),36,umbrellas)
 const blobShape=new T.CircleGeometry(1,10)
 const shade=new T.MeshBasicMaterial({transparent:true,opacity:.27,depthWrite:false,color:'#15192a',side:T.DoubleSide})
 mats.push(shade)
 const ground=pool(blobShape,50,shade,false)
 function add(mesh,c,x,y,z,w,h,d,q){
  const i=mesh.count
  if(i>=mesh.instanceMatrix.count)return
  local.compose(pos.set(x,y,z),q,size.set(w,h,d)).premultiply(body)
  mesh.setMatrixAt(i,local)
  if(!colors.has(c))colors.set(c,new T.Color(c))
  mesh.setColorAt(i,colors.get(c))
  mesh.count++
 }
 const egg=(c,x,y,z,w,h,d,angle=0)=>add(orb,c,x,y,z,w,h,d,rotate.setFromAxisAngle(Z,angle))
 const bar=(c,x,y,z,w,h,d,angle=0)=>add(box,c,x,y,z,w,h,d,rotate.setFromAxisAngle(Z,angle))
 function tube(c,x,y,z,X,Y2,Z,r,t=r){
  dir.set(X-x,Y2-y,Z-z)
  const len=dir.length()
  if(len>.0001)add(post,c,(x+X)/2,(y+Y2)/2,(z+Z)/2,r,len,t,rotate.setFromUnitVectors(Y,dir.divideScalar(len)))
 }
 function bike(a,p,near){
  const frame=['#e54e33','#418fb5','#ffae24','#237358','#478c87','#b5aea7'][a.id%6]
  for(const s of [-1,1]){
   const x=s*.54
   add(rim,dark,x,.35,0,.33,.33,.406,rotate.setFromAxisAngle(Z,0))
   tube(steel,x,.35,-.054,x,.35,.054,.023)
   if(near){
    for(let i=0;i<6;i++){
     const w=-a.distance/.33+i*PI/6
     const d=cos(w)*.314,h=sin(w)*.314
     tube(steel,x-d,.35-h,0,x+d,.35+h,0,.004)
     if(i===0)bar('#e8a23c',x+d*.76,.35+h*.76,0,.065,.028,.038,w)
    }
   }
   tube(iron,.54,.35,.032*s,.399,.805,.03*s,.017)
   tube(frame,-.54,.35,.037*s,-.013,.32,.034*s,.014)
   tube(frame,-.54,.35,.037*s,-.161,.773,.03*s,.013)
   const z=s*.137
   tube(iron,-.011,.32,z*.6,-.011+s*cos(p)*.161,.32-s*sin(p)*.161,z*.8,.012)
   bar(dark,-.011+s*cos(p)*.161,.32-s*sin(p)*.161,z,.112,.026,.097)
  }
  tube(frame,-.013,.32,0,-.165,.798,0,.028)
  tube(frame,-.013,.32,0,.428,.713,0,.032)
  tube(frame,-.171,.771,0,.405,.829,0,.023)
  tube(frame,.42,.702,0,.39,.86,0,.028)
  tube(iron,-.165,.775,0,-.2,.89,0,.019)
  egg(dark,-.164,.9,0,.134,.03,.085,-.04)
  tube(iron,.391,.827,0,.391,.988,0,.014)
  tube(iron,.391,.977,0,.485,1,0,.016)
  tube(iron,.483,1,-.294,.483,1,.294,.015)
  for(const d of [-1,1])tube(dark,.483,1,.191*d,.483,1,.294*d,.021)
  if(near){
   tube(iron,-.55,.29,.07,.00,.23,.07,.008)
   tube(iron,-.55,.386,.07,-.01,.411,.07,.008)
   tube(iron,.00,.32,-.07,0,.32,.07,.083)
   bar(iron,-.546,.749,0,.43,.031,.167)
   tube(iron,-.54,.35,.086,-.707,.73,.081,.013)
   tube(iron,-.54,.35,-.086,-.707,.73,-.081,.013)
   if(a.id%2)bar('#5b3940',-.576,.613,.134,.281,.245,.147)
  }
  add(glint,'#ff2716',-.746,.73,0,.036,.044,.086,rotate.setFromAxisAngle(Z,0))
  add(glint,'#fff6d2',.51,.921,0,.077,.064,.066,rotate.setFromAxisAngle(Z,0))
 }
 // Solve thigh and calf in the sagittal plane, keeping ankles on the
 // pedals at every crank angle and on the surface during the stance phase.
 function person(a,time,env,distance){
  const n=a.id,riding=a.kind==='bike',near=distance<(mobile?27:42)
  const kid=!riding&&n%11===7,senior=!riding&&n%9===5
  const scale=riding?1:kid?.73:.918+n%7*.025
  const pace=min(1,a.speed/.99),p=riding?a.crank:a.distance*5.0/scale
  const coat=paint[n%paint.length],face=skin[n%skin.length],cut=senior?'#c5c6c1':hair[n%hair.length]
  const jeans=['#253950','#34353e','#263a3c','#615246'][n%4]
  const stand=riding?(a.footDown||0):0
  const x=riding?-.176+.062*stand:0,y=riding?.973-.064*stand:.916-.038*pace*abs(cos(p))
  const lean=riding?.47-.119*stand:senior?.13:.027+.04*pace+.012*sin(time*1.93+n)*(1-pace)
  const sx=x+.516*sin(lean),sy=y+.516*cos(lean),head=sx+.146*sin(lean)+.012,hy=sy+.205
  body.compose(pos.set(a.x,a.y,a.z),spin.setFromAxisAngle(Y,-a.h),size.setScalar(scale))
  add(ground,'#ffffff',0,.015,0,riding?.91:.35,.24,1,rotate.setFromAxisAngle(X,-PI/2))
  if(riding)bike(a,p,near)
  // Distant people use the same gait with a reduced silhouette.
  if(!near&&!riding){
   tube(coat,sx,sy+.051,0,x,y-.06,0,.151,.208)
   egg(face,head,hy,0,.122,.147,.112);egg(cut,head-.027,hy+.072,0,.123,.113,.121)
   for(const side of [-1,1]){
    const f=side*cos(p)*pace
    tube(jeans,.292*f,.006,.094*side,x,y,.091*side,.091)
    tube(coat,sx-.226*f,sy-.478,.244*side,sx,sy,.172*side,.079)
   }
   if(n%3!==1&&(env.kind==='storm'||env.kind==='rain')){
    add(canopy,['#efac2a','#953951','#233858','#316779'][n%4],.158,1.94,.101,.589,.22,.59,rotate.setFromAxisAngle(Z,0))
    tube(iron,.158,1.018,.102,.158,2.184,.102,.012)
   }
   return
  }
  // Layered hem, jacket, sleeves and small variations in costume.
  tube(coat,sx,sy,0,x,y-.029,0,.146,.204)
  egg(coat,sx,sy-.018,0,.129,.114,.211,-lean)
  egg(jeans,x,y-.018,0,.131,.108,.174)
  egg(coat,x,y+.015,0,.155,.091,.204)
  tube(face,sx,sy+.017,0,head,hy-.043,0,.072)
  egg(face,head,hy,0,.114,.142,.103)
  egg(cut,head-.034,hy+.056,0,.118,.123,.114)
  if(riding){
   egg(cream,head-.007,hy+.106,0,.161,.099,.131)
   if(near)for(const d of [-1,1])egg(iron,head,hy+.189,d*.057,.091,.012,.014)
  }else if(n%4===2){
   egg(cut,head-.127,hy-.023,0,.064,.124,.088,.1)
  }else if(n%6===1){
   egg(coat,head-.016,hy+.12,0,.14,.09,.121)
   egg(coat,head+.104,hy+.087,0,.105,.017,.106)
  }
  if(near){
   egg(face,head+.104,hy-.013,0,.032,.033,.026)
   for(const side of [-1,1]){
    egg(face,head-.015,hy-.005,side*.102,.032,.039,.018)
    egg(dark,head+.105,hy+.008,side*.044,.008,.01,.009)
   }
   if(senior||riding){
    bar('#354458',head+.105,hy+.008,0,.026,.041,.19)
    for(const s of [-1,1])tube(iron,head+.106,hy+.027,.09*s,head-.01,hy+.044,.10*s,.007)
   }
   bar(iron,x+.13+sin(lean)*.255,y+cos(lean)*.244,0,.009,.429,.011,-lean)
   egg(n%3?coat:cream,sx-.01,sy+.068,0,.128,.071,.139)
  }
  if(riding||n%3===0||kid){
   const bag=riding?(n%2?'#e39319':'#253445'):kid?'#bf3d61':'#433432'
   egg(bag,sx-.212,sy-.123,0,.109,.213,.184,-lean)
   bar(bag,sx-.223,sy-.141,0,.16,.295,.286,-lean)
   bar(cream,sx-.31,sy-.108,0,.02,.027,.275,-lean)
   for(const s of [-1,1])tube(bag,sx-.053,sy+.09,s*.139,sx+.112,sy-.17,s*.136,.021)
  }
  const cover=!riding&&n%3!==1&&(env.kind==='storm'||env.kind==='rain')
  if(cover){
   const c=['#efac2a','#953951','#233858','#316779'][n%4]
   add(canopy,c,.20,1.94,.101,.589,.22,.59,rotate.setFromAxisAngle(Z,0))
   tube(iron,.201,1.018,.102,.201,2.184,.102,.012)
  }
  for(const side of [-1,1]){
   // Rest one foot on the ground while waiting at the lights.
   const rest=side>0?stand:0
   const z=side*(riding?.137+.084*rest:.093),swing=side*cos(p)*pace
   const fx=riding?(-.061+side*cos(p)*.161)*(1-rest)-.16*rest:.299*swing
   const fy=riding?(.401-side*sin(p)*.161)*(1-rest)+.079*rest:.079+.123*max(0,-side*sin(p))**2*pace
   const dx=fx-x,dy=fy-y,d=hypot(dx,dy),bend=sqrt(max(.0002,.433**2-.25*d*d))/d
   const kx=x+dx*.5-dy*bend,ky=y+dy*.5+dx*bend
   tube(jeans,kx,ky,z,x,y,z*.81,.095)
   tube(jeans,fx,fy,z,kx,ky,z,.073)
   if(near)egg(jeans,kx,ky,z,.079,.087,.078)
   egg(n%3?dark:cream,fx+.052,fy-.016,z,.147,.058,.068)
   if(near)bar(riding?cream:'#b6bcc0',fx+.054,fy-.059,z,.255,.029,.109)
   const carry=cover&&side>0
   const elbowX=riding?sx+.084:sx-.116*swing-.035
   const elbowY=sy-(riding?.286:.296)
   const handX=riding?.482:carry?.201:sx-.226*swing+.055
   const handY=riding?1.014:carry?1.114:sy-.552+.06*swing*swing
   const handZ=carry?.106:.25*side
   tube(coat,elbowX,elbowY,.235*side,sx,sy,.172*side,.083)
   tube(coat,handX,handY,handZ,elbowX,elbowY,.235*side,.068)
   if(near){
    egg(coat,sx,sy,.175*side,.078,.073,.079)
    egg(coat,elbowX,elbowY,.235*side,.068,.073,.07)
   }
   egg(riding?dark:face,handX,handY,handZ,.052,.065,.05)
  }
 }
 return {
  draw(actors,time,env,x,z){
   parts.forEach(m=>m.count=0)
   for(const a of actors)person(a,time,env,hypot(a.x-x,a.z-z))
   for(const mesh of parts){
    mesh.visible=mesh.count>0
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
   }
  },
  dispose(){
   for(const m of parts){scene.remove(m);m.geometry.dispose();m.dispose()}
   mats.forEach(m=>m.dispose())
  }
 }
}
function berlinPeople({scene,mobile,phase}){
 const {links,position,options,nearest,clamp,wrap}=BerlinRoads
 const batch=crowdMesh(scene,mobile),actors=[],riders=[],walks=new Map()
 const incoming=new Map()
 for(const link of links)for(const e of link.one?[link]:[link,link.back]){
  if(!incoming.has(e.b))incoming.set(e.b,[])
  incoming.get(e.b).push(e)
 }
 const hash=i=>((Math.imul(i+1,2654435761)^(i*35477))>>>0)/4294967296
 const track=e=>e.rank&&!e.bridge&&e.w>=6.8
 // On minor streets the rider uses the roadway itself, not the pavement.
 const bikeOffset=e=>e.w*.5+(track(e)?.74:-.94)
 const adjoining=(e,back=false)=>{
  const choices=back?incoming.get(e.a)||[]:options(e)
  let best=null,score=2.49
  for(const q of choices){
   if(q.id===e.id)continue
   const cost=abs(wrap(e.angle-q.angle))+(q.n===e.n?0:.19)+(track(q)?0:.17)
   if(cost<score){score=cost;best=q}
  }
  return best
 }
 const actor=(id,kind='person')=>({id,kind,x:0,z:0,h:0,y:0,speed:0,distance:0,waiting:false,crossing:false,
  width:kind==='bike'?.63:.54,length:kind==='bike'?1.85:.55})
 let jay=null,nextCrossing=0,occurrence=0,busRider=null,lastBus=null
 let prevT=-1,ox=Infinity,oz=Infinity,footways=[],nearby=[],nextBike=0,serial=0
 function reset(){
  jay=busRider=lastBus=null;nextCrossing=occurrence=0
  actors.length=riders.length=0;walks.clear();ox=oz=Infinity;prevT=-1;nextBike=serial=0
 }
 // A stranded rider may be recycled by the route recovery controller.
 function release(a){
  const i=riders.indexOf(a)
  if(i<0)return false
  riders.splice(i,1)
  const n=actors.indexOf(a)
  if(n>=0)actors.splice(n,1)
  return true
 }
 function populate(x,z){
  const roads=[]
  for(const e of links){
   if(e.len<15||x<min(e.x,e.X)-145||x>max(e.x,e.X)+145||z<min(e.z,e.Z)-145||z>max(e.z,e.Z)+145)continue
   const s=clamp((x-e.x)*e.dx+(z-e.z)*e.dz,0,e.len)
   const d=hypot(e.x+e.dx*s-x,e.z+e.dz*s-z)
   if(d<145)roads.push({d,e})
  }
  roads.sort((a,b)=>a.d-b.d)
  nearby=roads.map(o=>o.e)
  footways=nearby.filter(e=>!e.bridge&&e.len>21).slice(0,20)
  ox=x;oz=z
 }
 // Near crossings we keep one state per person and physical crossing.
 // The light releases the walker. A blocked crossing delays the actual step.
 function crosswalks(x,z,time,dt,level,local,inside,stationary){
  const keep=new Set()
  let count=0
  for(const ev of local){
   if(count>=(mobile?6:9)||hypot(ev.x-x,ev.z-z)>116)continue
   keep.add(ev)
   const e=ev.e
   const id=e.id*13+2
   let pair=walks.get(ev)
   if(!pair){
    pair=[0,1].map(n=>({...actor(id+n),from:(n?-1:1)*(id%2?1:-1),progress:0,active:false}))
    walks.set(ev,pair)
   }
   const progress=ev.walk(time)
   const width=e.w+(track(e)?3.82:2.07)
   for(let j=0;j<(level===2||level===1&&id%3===0?2:1);j++){
    const a=pair[j],shift=j?-.78:.51
    const through=a.id%9===5?.996:.82+.036*(a.id%4)
    const target=progress<0?-1:clamp((progress-j*.036)/through,0,1)
    if(target>=0&&!a.active){
     a.active=true;a.progress=prevT<0||!a.ready?target:0
    }
    const now=a.progress
    const pace=1/(through*10)
    let step=0,along=0
    a.detour??=0
    if(a.active&&now<1){
     const goal=target<0?1:target
     const wish=min(goal,now+dt*pace)
     const [xx,zz]=position(e,e.len+shift+a.detour,a.from*width*(.5-wish))
     const blocked=inside(xx,zz,.42)
     if(!blocked)step=max(0,wish-now)
     // If the car stops across the crossing, a person already on the
     // road can go around the bonnet or boot instead of freezing there.
     a.delay=blocked&&stationary?(a.delay||0)+dt:0
     if(a.delay>.64&&now>0&&abs(a.detour)<5.4)along=(j?-1:1)*dt*1.11
    }
    const lateralNow=a.from*width*(.5-now)
    if(!along&&a.detour&&abs(lateralNow)>width*.37)along=clamp(-a.detour,-dt,dt)
    a.detour+=along
    a.progress+=step;a.distance+=hypot(step*width,along);a.ready=true
    const lateral=a.from*width*(.5-a.progress)
    const [xx,zz]=position(e,e.len+shift+a.detour,lateral)
    a.x=xx;a.z=zz;a.h=e.angle+(along?Math.atan2(-a.from*step*width,along):-a.from*PI*.5)
    a.y=abs(lateral)<e.w/2+(track(e)?1.46:0)?.042:-.043
    a.speed=dt>0?hypot(step*width,along)/dt:0
    a.crossing=a.progress>0&&a.progress<.99999
    a.waiting=!a.crossing
    if(a.active&&a.progress>=.99999){
     a.h+=PI
     if(progress<0){a.active=false;a.from*=-1;a.progress=0}
    }
    actors.push(a);count++
   }
  }
  for(const ev of walks.keys())if(!keep.has(ev))walks.delete(ev)
 }
 // People wait *behind* the cycle track. A boarding passenger crosses
 // the track only when a bus has come to rest with its doors open.
 function passengers(x,z,t,transit){
  if(!transit)return
  let count=0
  for(const stop of transit.stations){
   const {e,u,sx,sz}=stop
   if(hypot(sx-x,sz-z)>84)continue
   const bus=transit.actors.find(v=>v.bus&&v.path[0]===e&&v.boarding)
   if(bus&&stop.boardedAt!==bus.arrive){
    stop.boardedAt=bus.arrive;stop.waiting=[null,null]
    stop.repopulate=bus.depart+9
   }
   if(!bus&&t<stop.repopulate)continue
   for(let j=0;j<2;j++){
    const id=e.id*7+5+j,side=e.w*.5+1.91
    const front=u+(j?-.3:3.59)
    if(bus&&stop.waiting[j]===null&&t>=bus.arrive+.8+j*1.63&&bus.depart-t>3.74){
     // Don't step in front of a passing rider. Allow a waiting one to
     // yield, then let the same rider resume as soon as the track clears.
     const [a,b]=position(e,front,e.w*.5+.74)
     const blockage=riders.some(q=>hypot(a-q.x,b-q.z)<(q.waiting?.85:4.4))
     if(!blockage)stop.waiting[j]=t
    }
    const progress=bus&&stop.waiting[j]!==null?clamp((t-stop.waiting[j])*.57,0,1):0
    if(progress>=1)continue
    const distance=progress*2.17
    const [px,pz]=position(e,front,side-distance)
    if(actors.some(a=>abs(a.x-px)<.38&&abs(a.z-pz)<.38))continue
    actors.push({...actor(id),x:px,z:pz,h:e.angle-PI*.5,y:progress>.14?.046:-.04,
     speed:progress>0?1.24:0,distance,crossing:progress>.11,waiting:progress===0})
   }
   if(++count>=2)break
  }
 }
 // Intermittent mid-block foot traffic. Select a point that leaves
 // a clear view and braking distance. The walker approaches the kerb
 // before committing, waiting for occupied lanes to clear.
 function midblock(x,z,h,time,dt,level,state,inside,traffic){
  if(!level){jay=null;return}
  // A low-speed reversing case uses the visible road behind the car.
  // Never create a crossing inside the blind area or across a waiting queue.
  if(!jay&&state.reverse&&time>=nextCrossing){
   nextCrossing=time+1.5
   const e=state.edge,u=state.s-15
   if(!e.bridge&&u>12&&abs(wrap(e.angle-h))<.25){
    const from=1,span=e.w*.5+(track(e)?1.96:1.04)
    const [a,b]=position(e,u,0)
    if(!traffic.actors.some(v=>hypot(a-v.x,b-v.z)<9))
     jay={...actor(1397+e.id),midblock:true,rear:true,e,from,span,u,born:time,pace:1.62,detour:0}
   }
  }
  if(!jay&&time>=nextCrossing&&state.velocity>.7&&!state.reverse){
   nextCrossing=time+1.35
   const minimum=max(36,state.velocity*2+state.velocity**2/(state.env?.kind==='snow'?3:5.5))
   let along=-state.s
   for(const e of state.path||[]){
    if(along>minimum+44)break
    const u=max(14,minimum-along)
    const length=e.len-u
    if(!e.bridge&&u>=13&&length>max(16,(e.stop?.line||4)+8)&&abs(wrap(e.angle-h))<.32){
     const from=occurrence%3===2?-1:1,span=e.w*.5+(track(e)?1.96:1.04)
     const [a,b]=position(e,u,from*span)
     const nearRoad=nearest(a,b)
     const bus=traffic.stations.some(s=>s.e.id===e.id&&abs(s.u-u)<12)
     if((!nearRoad||nearRoad.d>nearRoad.edge.w*.5+.7)&&!bus){
      jay={...actor(713+e.id+occurrence),midblock:true,e,from,span,u,born:time,pace:1.55+.47*hash(e.id+occurrence),detour:0}
      occurrence++;break
     }
    }
    along+=e.len
   }
  }
  if(!jay)return
  const a=jay,{e,u,span,from,pace}=a
  const [X,Z]=position(e,u,0)
  const dx=cos(h),dz=sin(h),approach=(X-x)*dx+(Z-z)*dz
  const braking=(state.velocity||0)**2/(state.env?.kind==='snow'?3.2:5.6)
  const clear=traffic.actors.every(c=>{
   const f=(X-c.x)*e.dx+(Z-c.z)*e.dz
   const r=(Z-c.z)*e.dx-(X-c.x)*e.dz
   if(abs(r)>span+1.35)return true
   return abs(f)>c.length*.5+.87+max(0,f*cos(c.h-e.angle)>0?c.speed**2/6.2:0)
  })
  if(!a.crossing&&time-a.born>.65&&clear&&
    (approach>max(8,braking+3)||approach<-(state.reverse?max(7,braking+3):6))&&hypot(X-x,Z-z)<64)a.crossing=true
  let d=a.distance
  if(a.crossing){
   const next=d+pace*dt
   const [px,pz]=position(e,u+a.detour,from*(span-next))
   if(inside(px,pz,.47)||traffic.actors.some(c=>{
    const f=(px-c.x)*cos(c.h)+(pz-c.z)*sin(c.h)
    const r=(pz-c.z)*cos(c.h)-(px-c.x)*sin(c.h)
    return abs(f)<c.length*.5+.42&&abs(r)<c.width*.5+.35
   })){
    if(abs(state.velocity)<.15&&a.detour<6)a.detour+=dt
   }else d=next
  }
  const r=from*(span-d)
  ;[a.x,a.z]=position(e,u+a.detour,r)
  a.y=abs(r)<e.w/2+(track(e)?1.46:0)?.042:-.043
  a.h=e.angle-from*PI*.5;a.waiting=a.distance===d
  a.speed=a.waiting?0:pace;a.distance=d
  if(d>2*span||time-a.born>23||hypot(a.x-x,a.z-z)>93){
   jay=null;nextCrossing=time+(level===2?18:32)+hash(a.id)*10
  }else actors.push(a)
 }
 function pavements(x,z,t,level){
  const target=(mobile?[4,9,13]:[6,14,20])[level]
  let count=0
  for(const e of footways){
   const buffer=min(8,e.len*.16),run=e.len-2*buffer
   const perEdge=level===0?1:level===1?2:3
   for(let j=0;j<perEdge;j++){
    const id=e.id*11+23+j,side=(j+e.id)%2?1:-1
    const pace=id%9===5?.91:id%11===7?1.52:1.04+hash(id+67)*.56
    const dist=t*pace+hash(id+13)*2*run
    const u=dist%(2*run)
    const s=buffer+(u>run?run*2-u:u)
    const off=side*(e.w*.5+(track(e)?2.23:1.82)+(j===2?.437:-.18))
    const [xx,zz]=position(e,s,off)
    if(hypot(xx-x,zz-z)>106)continue
    const q=nearest(xx,zz)
    if(q&&q.d<q.edge.w/2+(track(q.edge)?1.69:.5))continue
    if(actors.some(b=>abs(b.x-xx)<.54&&abs(b.z-zz)<.54))continue
    actors.push({...actor(id),x:xx,y:-.04,z:zz,h:e.angle+(u>run?PI:0),speed:pace,distance:dist})
    if(++count>=target)return
   }
  }
 }
 // Join adjacent track centrelines with a continuous bend, so a change
 // in lane count or bearing never teleports a cyclist across the junction.
 function pose(a){
  const {e,s,prev,next}=a
  const p=position(e,s,bikeOffset(e))
  const before=prev&&s<min(e.len*.45,6.7),other=before?prev:next
  const r=min(e.len*.45,6.7)
  const d=before?s:e.len-s
  if(other&&d<r){
   const left=before?prev:e,right=before?e:next
   const u=position(left,left.len,bikeOffset(left)),v=position(right,0,bikeOffset(right))
   const blend=(before?-1:1)*.5*(1-d/r)**2
   p[0]+=(v[0]-u[0])*blend;p[1]+=(v[1]-u[1])*blend
  }
  a.x=p[0];a.z=p[1]
  a.shared=!track(e)
  a.y=a.shared?.032:.035
 }
 function seed(e,s,distance,x,z,first=false){
  if(!e)return
  let prev=adjoining(e,true),next=adjoining(e),u=s+distance
  for(let n=0;n<12&&(u<0||u>e.len);n++){
   if(u<0){
    if(!prev)return
    next=e;e=prev;u+=e.len;prev=adjoining(e,true)
   }else{
    if(!next)return
    prev=e;u-=e.len;e=next;next=adjoining(e)
   }
  }
  if(u<0||u>e.len)return
  const a={...actor(serial,'bike'),e,s:u,prev,next,crank:0,speed:4.54,cruise:4.25+.94*hash(13*serial+1)}
  pose(a);a.h=e.angle
  if(hypot(a.x-x,a.z-z)<(first?4:24)||riders.some(b=>hypot(a.x-b.x,a.z-b.z)<9))return
  riders.push(a);serial++
 }
 function cycling(x,z,time,dt,level,state,inside){
  const limit=(mobile?[2,4,6]:[2,6,8])[level]
  if(prevT<0){
   seed(state.edge,state.s,-9.6,x,z,true)
   seed(state.edge,state.s,16,x,z,true)
   nextBike=time+10
  }
  if(time>nextBike&&riders.length<limit){
   // Alternate a rider approaching from behind with one on the route.
   seed(state.edge,state.s,serial%2?-31:58,x,z)
   nextBike=time+8+hash(serial)*4
  }
  const n=nearby.length
  for(let j=0;j<min(16,n*2)&&riders.length<limit-(time<nextBike?1:0);j++){
   const k=Math.floor(time*.25)+j
   const e=nearby[k%n]
   if(!track(e)&&state.edge&&track(state.edge))continue
   seed(e.back&&hash(e.id+k)<.49?e.back:e,hash(3*e.id+k)*e.len,0,x,z)
  }
  const adverse=['snow','storm'].includes(state.env?.kind)
  for(let j=riders.length-1;j>=0;j--){
   const a=riders[j],e=a.e
   if(hypot(a.x-x,a.z-z)>143||j>=limit){riders.splice(j,1);continue}
   const dx=cos(a.h),dz=sin(a.h)
   let limitSpeed=a.cruise*(adverse?.78:1)
   let room=Infinity
   const stopAt=gap=>{
    room=min(room,max(0,gap))
    limitSpeed=min(limitSpeed,sqrt(max(0,4.52*gap)))
   }
   let distance=e.len-a.s,link=e,atLight=false
   for(let i=0;i<6&&distance<33;i++){
    const control=link.stop,stop=control?distance-control.line-.99:Infinity
    if(control&&stop>-.025&&phase(control,time)!==2){stopAt(stop);atLight=stop<2;break}
    const q=i===0?a.next:adjoining(link)
    if(!q){stopAt(distance-1);break}
    if(abs(wrap(q.angle-link.angle))>.44&&distance<8)limitSpeed=min(limitSpeed,2.52)
    link=q;distance+=link.len
   }
   const check=b=>{
    const f=(b.x-a.x)*dx+(b.z-a.z)*dz
    if(f<.01||f>10)return
    const side=abs((b.x-a.x)*dz-(b.z-a.z)*dx)
    if(side<(b.kind==='bike'?.86:.67))stopAt(f-(b.kind==='bike'?2.36:1.71))
   }
   for(const b of riders)if(a!==b)check(b)
   for(const b of actors)if(b.kind==='person'&&b.crossing)check(b)
   // Leave more room before crossing the driver's path than when riding parallel.
   const cross=Math.abs(sin(a.h-state.heading))||0
   const margin=.5+.76*cross
   for(let k=.5;k<=10;k+=.5)if(inside(a.x+k*dx,a.z+k*dz,margin)){stopAt(k-1.53);break}
   const step=clamp(limitSpeed,a.speed-4*dt,a.speed+1.55*dt)
   a.speed=max(0,limitSpeed<.1?0:step)
   const advance=min(dt*a.speed,room)
   if(dt>0)a.speed=advance/dt
   // A congested crossing on the simplified road graph can leave a rider
   // and two vehicles yielding to one another indefinitely. Recycle once
   // the entire signal has had a chance to clear.
   a.stuck=!atLight&&a.speed<.06?(a.stuck||0)+dt:0
   if(a.stuck>26){riders.splice(j,1);continue}
   a.s+=advance;a.distance+=advance;a.crank+=advance*1.25
   while(a.s>a.e.len&&a.next){
    a.s-=a.e.len;a.prev=a.e;a.e=a.next;a.next=adjoining(a.e)
   }
   if(a.s>=a.e.len-.99&&!a.next){riders.splice(j,1);continue}
   const px=a.x,pz=a.z
   pose(a)
   if(advance>.0001){
    const aim=Math.atan2(a.z-pz,a.x-px)
    a.h+=clamp(wrap(aim-a.h),-2*dt,2*dt)
   }
   a.waiting=a.speed<.08
   a.footDown=clamp((a.footDown||0)+(a.waiting?dt*2.7:-dt*3.1),0,1)
   a.crossing=false
   actors.push(a)
  }
 }
 // The rider behind a bus must decide whether to wait or move out.
 // Check the adjacent lane including approaching cars in the rear, and
 // hold back at a hazard stop or when the bus is about to leave.
 function behindBus(x,z,h,t,dt,level,state,inside,traffic){
  if(!traffic||!level){busRider=null;return}
  if(!busRider){
   for(const bus of traffic.actors){
    if(!bus.bus||!bus.station||bus.station==='leaving')continue
    const e=bus.path[0],distance=hypot(bus.x-x,bus.z-z)
    if(!e||e===lastBus||bus.s<18||distance<28||distance>119||!state.path?.includes(e))continue
    const s=bus.s-11,side=e.w*.5-1.42,[X,Z]=position(e,s,side)
    if(inside(X,Z,6)||traffic.actors.some(v=>hypot(v.x-X,v.z-Z)<5)||
       riders.some(r=>hypot(r.x-X,r.z-Z)<3))continue
    busRider={...actor(++serial,'bike'),x:X,z:Z,h:e.angle,e,s,side,bus,busBike:true,
     shared:true,y:.039,speed:4.71,cruise:4.71,crank:0,born:t}
    lastBus=e;break
   }
  }
  if(!busRider)return
  const a=busRider,{e,bus}=a
  if(hypot(a.x-x,a.z-z)>132){busRider=null;return}
  const serving=bus.path[0]===e&&bus.station
  const lane=e.w*.5-e.w/e.lanes*.5
  const gap=bus.s-a.s
  // Check a corridor 23 metres behind, including the player's front bumper.
  function clear(X,Z,H,V,L,W){
   const f=(X-a.x)*e.dx+(Z-a.z)*e.dz
   const r=(Z-e.z)*e.dx-(X-e.x)*e.dz
   if(abs(r-lane+2.42)>W*.5+1.6)return true
   return f<-max(23,V*3.4)-L*.5||f>gap+14+L*.5
  }
  if(!a.passing&&serving&&bus.boarding&&!bus.hazards&&bus.depart-t>6.4&&
      gap>=7&&gap<=14&&(e.one?e.lanes>=2:e.lanes>=4)&&
      clear(x,z,h,state.velocity||0,state.dim?.length||4.5,state.dim?.width||1.86)&&
      traffic.actors.every(v=>v===bus||clear(v.x,v.z,v.h,v.speed,v.length,v.width))){
   a.passing=true;a.origin=a.s;a.stop=bus.s
  }
  if(!serving&&!a.exit)a.exit=a.s
  const reserve=serving&&!a.passing?max(0,gap-7.5):Infinity
  const rate=a.passing?4.12:min(4.71,sqrt(4.3*reserve))
  const step=min(dt*clamp(rate,max(0,a.speed-3*dt),a.speed+dt*1.83),reserve)
  const s=a.s+step
  const smooth=k=>(k=clamp(k,0,1),k*k*(3-2*k))
  const target=a.passing?lane-2.51:e.w*.5-1.42
  const shift=a.passing?smooth((s-a.origin)/max(1,a.stop-a.origin-4.9)):1
  const back=a.passing?smooth((s-a.stop-6.5)/8):a.exit?smooth((s-a.exit)/7):0
  const r=e.w*.5-1.42+(target-(e.w*.5-1.42))*shift+(bikeOffset(e)-target)*back
  const [X,Z]=position(e,s,r)
  const safe=!inside(X,Z,.97)&&traffic.actors.every(v=>{
   const dx=X-v.x,dz=Z-v.z
   return abs(dx*cos(v.h)+dz*sin(v.h))>v.length*.5+1||abs(dz*cos(v.h)-dx*sin(v.h))>v.width*.5+.41
  })&&actors.every(q=>hypot(q.x-X,q.z-Z)>(q.kind==='bike'?1.91:.84))
  if(safe&&step>.0001){
   a.h+=clamp(wrap(Math.atan2(Z-a.z,X-a.x)-a.h),-2*dt,2*dt)
   a.x=X;a.z=Z;a.s=s;a.distance+=step;a.crank+=step*1.25
  }
  a.speed=dt>0&&safe?step/dt:0
  a.waiting=a.speed<.08
  a.footDown=clamp((a.footDown||0)+(a.waiting?dt*2.7:-dt*3.1),0,1)
  if(back>=.99||s>e.len-7||t-a.born>25){
   if(back>=.99){a.busBike=false;a.shared=false;a.prev=adjoining(e,true);a.next=adjoining(e);riders.unshift(a)}
   busRider=null
  }else actors.push(a)
 }
 function update(x,z,h,time,dt,level,state={},local=[],transit=null){
  if(time<prevT)reset()
  dt=clamp(dt||0,0,.2)
  const dx=cos(h),dz=sin(h),w=(state.dim?.width||1.86)/2,l=(state.dim?.length||4.5)/2
  const inside=(X,Z,r)=>abs((X-x)*dx+(Z-z)*dz)<l+r&&abs((X-x)*dz-(Z-z)*dx)<w+r
  if(abs(x-ox)+abs(z-oz)>14)populate(x,z)
  actors.length=0
  crosswalks(x,z,time,dt,level,local,inside,abs(state.velocity||0)<.15)
  if(level>0)passengers(x,z,time,transit)
  if(transit)midblock(x,z,h,time,dt,level,state,inside,transit)
  pavements(x,z,time,level)
  cycling(x,z,time,dt,level,{...state,heading:h},inside)
  behindBus(x,z,h,time,dt,level,state,inside,transit)
  batch.draw(actors,time,state.env||{},x,z)
  prevT=time
  return actors
 }
 return {update,reset,actors,release,dispose(){reset();batch.dispose()}}
}
window.berlinPeople=berlinPeople
})()
