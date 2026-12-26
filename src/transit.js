/* Real tram track polylines, fictional service. Track, body and collision
   coordinates all use local metres. Each articulated section rides its own
   pair of bogies. Signals and running times are chosen for the simulation. */
;(()=>{
'use strict'
const T=THREE,{position,nearest,clamp,wrap}=BerlinRoads
const {abs,min,max,cos,sin,hypot,sqrt,PI}=Math
function corridor(pts,id){
 const parts=[],stations=[]
 let length=0
 for(let j=1;j<pts.length;j++){
  const [x,z,stop]=pts[j-1],[X,Z]=pts[j],len=hypot(X-x,Z-z)
  if(len<.01)continue
  const road=nearest((x+X)/2,(z+Z)/2)
  const e={x,z,X,Z,angle:Math.atan2(Z-z,X-x),dx:(X-x)/len,dz:(Z-z)/len,s:length,len,
   separate:!road||road.d>road.edge.w*.5+1.6,stop}
  parts.push(e)
  if(stop)stations.push(e.s)
  length+=len
 }
 function sample(s){
  let a=0,b=parts.length
  while(a+1<b){const m=(a+b)>>1;if(parts[m].s<=s)a=m;else b=m}
  const e=parts[a],d=s-e.s
  return {x:e.x+e.dx*d,z:e.z+e.dz*d,h:e.angle}
 }
 return {id,length,parts,stations,sample}
}
// Static rails, wire, masts and platform boards share the existing tile batches.
function draw(b,e){
 const L=e.len
 if(e.separate)b.strip('trim',e,-.05,L+.05,-1.34,1.34,.01,'#8e9282')
 for(const v of [-.718,.718]){
  b.strip('trim',e,-.07,L+.07,v-.098,v+.098,.026,'#383c40')
  b.strip('trim',e,-.045,L+.045,v-.04,v+.04,.031,'#c2c1bb')
 }
 const wire='#384144'
 b.strip('trim',e,-.04,L+.04,-.026,.026,5.24,wire)
 b.quad('trim',[e.x,5.22,e.z,e.X,5.22,e.Z,e.X,5.26,e.Z,e.x,5.26,e.z],1,1,wire)
 for(let s=Math.ceil(e.s/31)*31-e.s;s<L;s+=31){
  let arm=2
  for(;arm<=12;arm+=.75){
   const q=nearest(...position(e,s,arm))
   if(!q||q.d>q.edge.w*.5+1.66)break
  }
  if(arm>12)continue
  const [x,z]=position(e,s,arm),[a,c]=position(e,s,(arm-.35)/2)
  b.bar(x,-.1,z,.144,6.17,.144,'#4e595e')
  b.bar(a,5.55,c,.084,.093,arm+.35,'#454e56',e.angle)
  b.bar(e.x+e.dx*s,5.24,e.z+e.dz*s,.078,.36,.078,'#3f5055')
 }
 if(!e.stop)return
 const post=position(e,0,2.1),road=nearest(...post)
 if(road&&road.d<road.edge.w/2+.92)return
 const box=(s,r,y,w,h,d,c,k)=>{const [x,z]=position(e,s,r);b.bar(x,y,z,w,h,d,c,e.angle,k)}
 box(0,2.1,-.08,.091,3.8,.091,'#384449')
 box(0,2.1,2.81,.12,.87,.87,'#176144')
 box(0,2.1,2.87,.128,.75,.75,'#ffd748')
 for(let j of [-1,1])box(0,2.1+j*.16,3,.14,.49,.09,'#166847')
 box(0,2.1,3.204,.14,.09,.39,'#166847')
 box(0,2.1,2.42,.09,.32,.78,'#723950')
 box(0,2.1,1.21,.112,.55,.44,'#e1e9e9')
 box(0,2.1,1.61,.12,.055,.44,'#39838a')
}
// One baked mesh per carriage. Vertex colours keep windows, cab, glass,
// badges and lighting to a single draw for each instanced fleet section.
function carriage(end){
 const pos=[],rgb=[],idx=[],lit=[]
 function add(g,color,glow=0){
  const c=new T.Color(color),p=g.attributes.position,start=pos.length/3
  for(let i=0;i<p.count;i++){
   pos.push(p.getX(i),p.getY(i),p.getZ(i));rgb.push(c.r,c.g,c.b);lit.push(glow)
  }
  for(const i of g.index.array)idx.push(i+start)
  g.dispose()
 }
 const box=(x,y,z,w,h,d,c,g=0,r=0)=>add(new T.BoxGeometry(w,h,d).rotateZ(r).translate(x,y,z),c,g)
 const dark='#172330',glass='#334958',yellow='#f8b934',edge='#e29917',iron='#49515b',ivory='#ffecd1'
 box(0,.29,0,7.36,.32,2.04,dark)
 box(0,1.84,0,7.44,2.96,2.33,yellow)
 box(0,2.11,0,7.454,1.75,2.356,dark)
 box(0,.46,0,7.46,.21,2.34,edge)
 box(0,3.36,0,7.43,.107,2.2,'#746a55')
 box(0,3.52,0,4,.23,1.7,'#b2b3af')
 // Dark flexible connection between successive carriages.
 if(end!==-1){
  box(-4,1.77,0,.60,2.96,1.94,'#30343a')
  for(let i=0;i<5;i++)box(-3.76-i*.117,1.77,0,.053,2.99,2.01,iron)
 }
 if(!end){
  for(const k of [-.19,.19]){
   box(-.64,4.01,k,2.02,.067,.067,dark,0,.413)
   box(-.56,4.78,k,1.91,.068,.068,dark,0,-.384)
  }
  box(-1.43,5.18,0,.116,.099,1.31,iron)
 }
 for(const s of [-1,1]){
  const panel=(x,y,w,h,c,g=0,d=1.18)=>box(x,y,s*d,w,h,.018,c,g)
  for(const x of [-2.33,2.33]){
   add(new T.CylinderGeometry(.33,.33,.15,12).rotateX(PI/2).translate(x,.356,s*.91),'#272830')
   add(new T.CylinderGeometry(.19,.19,.16,12).rotateX(PI/2).translate(x,.356,s*.92),iron)
  }
  for(const x of [-3.08,-1.89,-.58,.58,1.89,3.08]){
   panel(x,2.1,1.055,1.39,glass,.17)
   panel(x,2.69,1.055,.15,'#566975',.25,1.195)
   panel(x,2.57,1.055,.025,dark,0,1.195)
   if(abs(x)<2)panel(x,1.57,.96,.30,'#263543',.08,1.196)
  }
  const door=end?end*1.72:0
  panel(door,1.57,1.65,2.39,dark,0,1.20)
  for(const j of [-1,1]){
   const x=door+j*.397
   panel(x,1.59,.732,2.26,glass,.15,1.216)
   panel(x,1.36,.73,.11,yellow,0,1.23)
   panel(x,.84,.73,.53,'#242f39',0,1.23)
  }
  panel(door,.36,1.65,.094,ivory,0,1.203)
  for(const v of [-2.77,-.88,1.01,2.9])if(abs(v-door)>1.02){
   panel(v,1.03,.82,.057,'#ffe6c8')
   panel(v,.909,.48,.046,'#faecc8')
  }
  for(let i=0;i<8;i++)panel(-.86+.25*i,3.50,.11,.11,iron,0,.853)
 }
 if(end){
  const face=(y,z,h,w,c,g=0,x=3.978)=>box(end*x,y,z,.027,h,w,c,g)
  box(end*3.804,1.60,0,.32,2.30,2.23,dark)
  box(end*3.87,.879,0,.285,.83,2.26,yellow)
  box(end*3.793,2.93,0,.34,.66,2.23,dark,0,end*.33)
  face(2.03,0,1.23,2.01,'#334c62',-.06)
  face(2.81,0,.436,2.06,'#0e1722',0,4.078)
  face(1.47,0,.123,2.03,'#192a38',0,4.007)
  face(1.27,0,.077,2.17,'#d98a22',0,4.024)
  face(.585,0,.096,2.19,'#cd801d',0,4.033)
  face(.79,0,.121,.46,'#48382e',0,4.022)
  face(.79,0,.083,.392,'#222d33',0,4.04)
  if(end===1){
   face(1.762,-.16,.33,.406,'#263845',0,4.001)
   add(new T.CylinderGeometry(.113,.113,.215,9).translate(4.0,2.023,-.16),'#223342',0)
  }
  for(const j of [-1,1]){
   face(.95,.804*j,.291,.441,dark,0,4.023)
   face(.98,.804*j,.089,.34,end===1?'#e7fbff':'#fa3314',1.8,4.048)
   face(.89,.804*j,.043,.30,'#ffb53b',.48,4.048)
   box(4.028*end,1.642,.5*j,.023,.31,.033,'#182633',0,-.027)
   face(1.79,.5*j,.027,.72,'#172a38',0,4.044)
   face(2.50,.50*j,.035,.94,'#4c687a',-.06,4.004)
  }
  // Amber destination board with compact pixel lettering.
  const bits=['111010010010010','101101111001001','000000000000000','101111111101101','111010010010111','111010010010010','111010010010010','111100110100111']
  for(let n=0;n<bits.length;n++)for(let i=0;i<15;i++)if(bits[n][i]==='1')
   face(2.93-.060*Math.floor(i/3),(15-n*4-i%3)*.06*end,.052,.050,'#ffa82b',1.75,4.103)
 }
 const g=new T.BufferGeometry()
 for(const [k,v,w] of [['position',pos,3],['color',rgb,3],['lit',lit,1]])g.setAttribute(k,new T.Float32BufferAttribute(v,w))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
function fleet(scene,mobile){
 const night={value:0},mat=new T.MeshLambertMaterial({vertexColors:true})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.dusk=night
  shader.vertexShader='attribute float lit; varying vec3 emission; uniform float dusk;\n'+shader.vertexShader.replace('#include <color_vertex>',[
   '#include <color_vertex>','emission=lit>.4?lit*vColor.rgb:lit<0.?-lit*dusk*vec3(.39,.63,1.):lit*dusk*vec3(1.,.72,.41);'
  ].join('\n'))
  shader.fragmentShader='varying vec3 emission;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',[
   '#include <emissivemap_fragment>', 'totalEmissiveRadiance+=emission;'
  ].join('\n'))
 }
 const parts=[1,0,-1].map(k=>{
  const m=new T.InstancedMesh(carriage(k),mat,mobile?9:15)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
  m.castShadow=true;m.receiveShadow=true;m.count=0;scene.add(m)
  return m
 })
 const tmp=new T.Matrix4()
 return {
  update(actors,env){
   night.value=env.night||0
   for(const m of parts)m.count=0
   for(const a of actors){
    const m=parts[a.piece]
    if(m.count<m.instanceMatrix.count)m.setMatrixAt(m.count++,tmp.makeRotationY(-a.h).setPosition(a.x,.03,a.z))
   }
   for(const m of parts)m.instanceMatrix.needsUpdate=true
  },
  dispose(){
   for(const m of parts){scene.remove(m);m.geometry.dispose();m.dispose()}
   mat.dispose()
  }
 }
}
function transit({scene,mobile,bin}){
 const lines=(window.TRACKS?.lines||[]).map(corridor)
 for(const line of lines)for(const e of line.parts)bin((e.x+e.X)/2,(e.z+e.Z)/2).s.push(e)
 const render=fleet(scene,mobile),trains=[],actors=[]
 const api={lines,actors,draw,reset,update,holdPoint,dispose:render.dispose}
 // Treat paired tracks as one crossing. When a train is using the far
 // track, leave the near one clear too. Project onto the real lane, since
 // a sideways offset moves the intersection several metres on a diagonal.
 const mapped=new Map()
 function crossings(e){
  if(mapped.has(e))return mapped.get(e)
  const [x,z]=position(e,0),out=[]
  for(const line of lines)for(const rail of line.parts){
   const f=e.dx*rail.dz-e.dz*rail.dx
   if(abs(f)<.32)continue
   const u=((rail.x-x)*rail.dz-(rail.z-z)*rail.dx)/f
   if(u<0||u>e.len)continue
   const v=((rail.x-x)*e.dz-(rail.z-z)*e.dx)/f
   if(v<0||v>rail.len)continue
   const control=(BerlinRoads.N[e.a][2]===1&&u<30)||(BerlinRoads.N[e.b][2]===1&&e.len-u<30)
   out.push({u,s:v+rail.s,line,f:abs(f),control})
  }
  mapped.set(e,out)
  return out
 }
 function holdPoint(state){
  if(!traffic||state.reverse)return Infinity
  let d=-state.s,first=Infinity
  const w=(state.dim?.width||1.86)/2,l=(state.dim?.length||4.5)/2
  // Paired lines may straddle a node in the road graph.
  const projected=[]
  for(const e of state.path||[]){
   if(d>60)break
   for(const p of crossings(e)){
    const dist=d+p.u
    if(dist<=60&&dist>0)projected.push({p,dist,stop:dist-l-(1.4+w)/p.f-.9})
   }
   d+=e.len
  }
  // At a mapped signal the approach is already timed. Keep the primary
  // moving-tram sensor there, avoiding an extra stop in the junction.
  for(const {p,dist,stop} of projected)for(const a of trains){
   if(p.line!==a.line||p.control||projected.some(q=>q.p.control&&abs(q.dist-dist)<11))continue
   const away=p.s-a.s
   if(away< -15||away>15+min(43,4*a.speed+6))continue
   if(away>16&&a.speed<.3&&!a.hold)continue
   const eta=dist/max(3,state.velocity)
   if(away>15&&a.speed>.1&&(away+14)/a.speed<eta-.8)continue
   let entry=stop
   for(const q of projected)if(q.dist<dist&&q.dist>dist-11)entry=min(entry,q.stop)
   if(entry>=-.65)first=min(first,entry)
  }
  return first
 }
 let traffic=-1,previous=-1
 function reset(){
  trains.length=actors.length=0;traffic=previous=-1
  api.tramBell=false;api.tramDist=Infinity
  render.update(actors,{})
 }
 function locate(train,s,dt=0){
  const line=train.line
  train.s=s
  const p=line.sample(s)
  train.x=p.x;train.z=p.z
  train.stop=line.stations.find(d=>d>s+.01)??Infinity
  if(!dt){train.speed=7;train.hold=0;train.bell=false}
 }
 function populate(level){
  traffic=level
  if(!level)return
  for(const line of lines){
   const count=max(1,Math.round(line.length/(level===2?224:326)))
   const gap=(line.length-31)/count
   // Place one of the first trains just ahead of the east-side start.
   const offset=(line.id===1?768:line.id===0?657:77+65*line.id)%gap
   for(let j=0;j<count;j++){
    const train={line,parts:[],id:trains.length}
    locate(train,16+offset+j*gap)
    for(let i=0;i<3;i++)train.parts.push({kind:'tram',piece:i,id:train.id,width:2.44,length:8.05})
    trains.push(train)
   }
  }
 }
 function update(x,z,h,time,dt,level,state,vehicles){
  if(time<previous||traffic!==level){reset();populate(level)}
  previous=time;dt=clamp(dt||0,0,.2)
  const near=[],env=state.env||{},range=mobile?195:247
  api.tramBell=false;api.tramDist=Infinity
  for(const a of trains){
   const line=a.line,s=a.s
   const gap=min(a.stop,line.length-14)-s
   const braking=env.kind==='snow'?1.31:1.75
   let room=gap,v=min(10.3,sqrt(max(0,2*braking*gap)))
   const dist=(x-a.x)**2+(z-a.z)**2
   if(gap<.012){
    if(!a.hold)a.hold=time+(a.stop<line.length-14?6.3:12)
    if(time>=a.hold){
     a.hold=0
     if(a.s>=line.length-14.02){
      // A section ending in view becomes a waiting terminal train.
      if(dist>100**2)locate(a,14)
     }else a.stop=line.stations.find(d=>d>s+.02)??Infinity
    }
   }
   // Slow for bends, approaching stops and preceding trams.
   if(dist<(range+55)**2){
    const p=line.sample(s+12),q=line.sample(s+29)
    const bend=abs(wrap(p.h-q.h))
    if(bend>.10)v=min(v,max(3.62,6.52-bend*2.7))
    const dx=cos(p.h),dz=sin(p.h)
    const yieldTo=(X,Z,H,W,L)=>{
     const u=(X-p.x)*dx+(Z-p.z)*dz,r=(Z-p.z)*dx-(X-p.x)*dz
     if(u<-.04||u>40||abs(r)>7)return
     const al=abs(cos(H-p.h)),cr=abs(sin(H-p.h))
     if(abs(r)>1.24+(W*al+L*cr)*.5)return
     const margin=max(0,u-(W*cr+L*al)*.5-.55)
     room=min(room,margin);v=min(v,sqrt(3.8*margin))
    }
    yieldTo(x,z,h,state.dim?.width||1.86,state.dim?.length||4.5)
    for(const c of vehicles)if(c.kind!=='person'||c.crossing)yieldTo(c.x,c.z,c.h,c.width,c.length)
   }
   for(const b of trains)if(a.line===b.line&&b.s>s){
    const margin=max(0,b.s-s-28)
    room=min(room,margin);v=min(v,sqrt(3.5*margin))
   }
   a.speed=max(0,min(a.speed+dt*1.23,v))
   const delta=min(dt*a.speed,max(0,room))
   a.s+=delta
   const loc=line.sample(a.s)
   a.x=loc.x;a.z=loc.z;a.d=dist
   if(dist<range*range)near.push(a)
  }
  actors.length=0
  near.sort((a,b)=>a.d-b.d)
  near.splice(mobile?9:15)
  for(const a of near){
   const d=sqrt(a.d)
   api.tramDist=min(api.tramDist,d)
   if(d<37&&a.speed>2&&!a.bell){a.ringUntil=time+1.6;a.bell=true}
   if(time<a.ringUntil)api.tramBell=true
   if(d>57)a.bell=false
   for(const q of a.parts){
    const s=a.s+(1-q.piece)*8.01,p=a.line.sample(s-3.13),u=a.line.sample(s+3.13)
    q.x=(p.x+u.x)*.5;q.z=(p.z+u.z)*.5
    q.h=Math.atan2(u.z-p.z,u.x-p.x);q.speed=a.speed
    q.waiting=a.speed<.1;q.station=!!a.hold
    actors.push(q)
   }
  }
  render.update(actors,env)
  return actors
 }
 reset()
 return api
}
window.berlinTransit=transit
})()
