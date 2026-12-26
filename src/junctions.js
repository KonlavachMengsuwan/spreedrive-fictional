/* Living Berlin. Signal plans and lane paint use the same directed approach
   as the driver and the other road users. Phases are simulated in seconds. */
;(()=>{
'use strict'
const {links,neighbours,N,position,canvas}=BerlinRoads
const {cos,sin,abs,min,max,PI}=Math
const T=THREE
function buildPlans(){
 const arms=new Map(),events=[],physical=[]
 for(const link of links){
  for(const e of link.one?[link]:[link,link.back]){
   delete e.stop
   if(!arms.has(e.b))arms.set(e.b,[])
   arms.get(e.b).push(e)
  }
 }
 for(const [id,approaches] of arms){
  const [x,z,code]=N[id],junction=neighbours[id].size>=3
  const main=approaches.slice().sort((a,b)=>b.rank-a.rank||b.w-a.w||b.len-a.len)[0]
  // Supplement major intersections only if no nearby mapped control exists.
  const extra=!code&&neighbours[id].size>=4&&main.rank>=2&&approaches.length>=2&&
    approaches.every(e=>e.len>=17&&!N[e.a][2])&&
    approaches.some(e=>abs(sin(main.angle-e.angle))>.62&&e.rank>=1)
  if(!code&&!extra)continue
  const flag=code||1
  const offset=((Math.floor((x+z)/98)*9)%36+36)%36
  const placed=[]
  for(const e of approaches){
   if(e.len<1.6)continue
   const otherAxis=abs(sin(main.angle-e.angle))>.707
   const seed=offset+(otherAxis?18:0)
   const width=max(...approaches.map(q=>q.w))
   const shift=junction?min(width*.5+2.35,max(0,e.len-5)):0
   const line=shift+3.95
   const [px,pz]=position(e,e.len-shift,0)
   const event={x:px,z:pz,flag,e,id,seed,shift,line,junction,extra,
    walk(t){
     const u=(t+seed)%36-(flag===2?2:18)
     return u>=0&&u<=10?u*.1:-1
    }}
   e.stop=event;events.push(event)
   const duplicate=placed.some(q=>abs(sin(q.e.angle-e.angle))<.32&&Math.hypot(q.x-px,q.z-pz)<3)
   event.mark=!duplicate
   if(duplicate)continue
   placed.push(event)
   physical.push({...event,e:shift?{...e,len:e.len-shift,X:px,Z:pz}:e})
  }
 }
 return {events,physical}
}
function phase(ev,t){
 const v=(t+ev.seed)%36
 if(ev.flag===2)return v<13?0:2
 return v<13?2:v<16?1:v<35?0:3
}
function junctions(scene,materials,mobile){
 const {events,physical}=buildPlans()
 const tex=(w,h,draw)=>{
  const c=canvas(w,h);draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
 }
 const cycle=tex(256,416,(c,w,h)=>{
  c.strokeStyle='#fff';c.lineWidth=12;c.lineJoin=c.lineCap='round'
  for(const y of [81,335]){c.beginPath();c.arc(128,y,62,0,2*PI);c.stroke()}
  c.beginPath()
  for(const [x,y] of [[128,335],[180,212],[88,212],[128,335],[160,145],[88,212],[128,81],[83,212],[72,234],[108,234],[76,234],[76,195]])c.lineTo(x,y)
  c.moveTo(160,145);c.lineTo(193,141);c.lineTo(193,182);c.stroke()
 })
 materials.cycle=new T.MeshLambertMaterial({side:T.DoubleSide,map:cycle,alphaTest:.55})
 // The compact lane hints match directed, unambiguous approach links only.
 // Keep arrows in the lane, clear of the junction and any crossing line.
 const lanes=window.BLOCKS?.lanes||{}
 function directions(b,e){
  const marks=lanes[e.rev?-1-e.id:e.id]
  if(!marks)return
  const w=e.w/e.lanes,r=e.w/2
  const stop=e.len-(e.stop?e.stop.line:neighbours[e.b].size>2?5:1)
  for(let u=stop-5;u>(neighbours[e.a].size>2?7.2:3.45);u-=28){
   for(let i=0;i<marks.length;i++){
    const code=Number(marks[i]),v=r-(marks.length-i-.5)*w
    if(!code)continue
    const paint='#efeee6'
    const line=(y,Y,x,X)=>b.strip('paint',e,u+y,u+Y,v+x,v+X,.043,paint)
    function tip(pts){
     const xyz=pts.flatMap(([s,l])=>{const [x,z]=position(e,u+s,v+l);return [x,.043,z]})
     b.face('paint',xyz,[0,1,2],[0,0,1,0,1,1],paint)
    }
    line(-2.44,code&2?1.05:.36,-.105,.105)
    if(code&2)tip([[.99,-.51],[2.65,0],[.99,.51]])
    for(const side of [-1,1])if(code&(side>0?4:1)){
     const y=code&2?-.23:.14
     line(y-.23,y+.23,0,side*.73)
     tip([[y-.72,side*.61],[y,side*1.35],[y+.72,side*.61]])
    }
   }
  }
 }
 function paving(b,e,c,r){
  for(const side of [-1,1]){
   const track=e.rank&&!e.bridge&&e.w>=6.8&&(side>0||!e.one)
   const start=r+(track?1.55:.23)
   const [x,z]=position(e,c,side*(start+.47)),q=BerlinRoads.nearest(x,z)
   if(q&&q.d<q.edge.w*.5+.19)continue
   const strip=(a,d,f,t,y,col)=>b.strip('paint',e,c+a,c+d,side*(start+f),side*(start+t),y,col)
   // Light tactile blocks in a dark border, behind the cycle track.
   strip(-1.61,1.61,0,.98,-.024,'#585a5d')
   strip(-1.52,1.52,.07,.9,-.018,'#e1ddc8')
   for(let v=-1.42;v<1.46;v+=.21)strip(v,v+.046,.11,.84,-.008,'#93958f')
  }
 }
 function mark(b,e){
  const r=e.w/2,l=e.len
  if(e.rank&&!e.bridge&&e.w>=6.8){
   for(const side of e.one?[1]:[1,-1]){
    const f=neighbours[e.a].size>2?min(l*.45,5):0
    const to=l-(neighbours[e.b].size>2?min(l*.45,5):0)
    if(to-f<1)continue
    b.strip('street',e,f,to,(r+.02)*side,(r+1.49)*side,.009,'#85c4ad',(to-f)/19)
    b.strip('paint',e,f,to,(r+1.44)*side,(r+1.51)*side,.022,'#e0e1ce')
    const q=side>0?e:e.back
    if(to-f>13){
     for(let s=side>0?f+6:l-to+6;s<(side>0?to:l-f)-2;s+=32){
      b.strip('cycle',q,s,s+2.15,r+.21,r+1.29,.033)
     }
    }
   }
  }
  for(const q of e.one?[e]:[e,e.back]){
   directions(b,q)
   const ev=q.stop
   if(!ev)continue
   const stop=l-ev.line,c=l-ev.shift
   const a=q.one?-r+.16:0
   if(ev.flag===1)b.strip('paint',q,stop-.19,stop+.18,a,r-.16,.037)
   if(ev.mark){
    if(c>2.5)paving(b,q,c,r)
    if(ev.flag===2){
     for(let u=-r+.22;u<r-.48;u+=.93)b.strip('paint',q,c-2,c+2,u,u+.48,.039)
    }else{
     for(let j of [-1,1])for(let u=-r+.12;u<r;u+=.82)
      b.strip('paint',q,c+1.86*j-.104,c+1.86*j+.104,u,min(r,u+.46),.036)
    }
   }
   if(q.rank&&q.w>=6.8&&!q.bridge){
    b.strip('street',q,c-2.22,c+2.22,r+.03,r+1.42,.022,'#f08972')
    if(ev.flag===1)b.strip('paint',q,stop-.1,stop+.1,r+.05,r+1.41,.039)
   }
  }
 }
 // The signal faces and poles are instanced. The two housings on a broad
 // approach always read the same schedule, even on a reversed road link.
 const meshes=[],dummy=new T.Object3D(),resources=[]
 function batch(geo,mat,n){
  const m=new T.InstancedMesh(geo,mat,n)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
  m.count=0;scene.add(m);meshes.push(m);resources.push(geo,mat)
  return (x,y,z,heading,w,h,d,color)=>{
   const i=m.count
   if(i>=n)return
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,-heading-PI*.5,0)
   dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
   if(color)m.setColorAt(i,color)
   m.count++
  }
 }
 const poles=batch(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0xffffff}),600)
 const lens=batch(new T.SphereGeometry(1,14,9),new T.MeshBasicMaterial({color:0xffffff}),150)
 const flare=tex(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [v,a] of [[0,1],[.14,.67],[.34,.23],[.67,.055],[1,0]])g.addColorStop(v,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 resources.push(flare)
 const halo=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:flare,blending:T.AdditiveBlending,transparent:true,opacity:.63,depthWrite:false}),80)
 const cross=tex(256,256,(c,w,h)=>{
  c.fillStyle='white';c.fillRect(0,0,w,h);c.fillStyle='#13529b';c.fillRect(8,8,240,240)
  c.fillStyle='#fff';c.beginPath();c.moveTo(128,23);c.lineTo(237,219);c.lineTo(19,219);c.closePath();c.fill()
  c.fillStyle='#172334';c.beginPath();c.arc(136,96,11,0,2*PI);c.fill()
  c.strokeStyle='#172334';c.lineWidth=14;c.lineCap='round'
  c.beginPath();c.moveTo(96,186);c.lineTo(124,150);c.lineTo(128,117);c.lineTo(98,139);c.moveTo(129,116);c.lineTo(160,136);c.moveTo(124,150);c.lineTo(155,186);c.stroke()
  for(let i=0;i<6;i++)c.fillRect(49+i*28,199,18,8)
 })
 resources.push(cross)
 const sign=batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:cross}),25)
 // The crossing icons use direct geometric drawings. Their signal uses the
 // same release window as the people waiting on this specific approach.
 function pedestrian(walk){
  const map=tex(128,256,c=>{
   c.fillStyle='#13222b';c.fillRect(0,0,128,256)
   for(let i=0;i<2;i++){
    c.save();c.translate(64,64+128*i)
    c.beginPath();c.arc(0,0,56,0,PI*2)
    c.fillStyle='#091419';c.fill()
    const active=+walk===i
    c.fillStyle=c.strokeStyle=active?i?'#62fca6':'#ff4a42':'#263336'
    c.beginPath();c.arc(i?8:0,-33,9,0,PI*2);c.fill()
    c.lineWidth=12;c.lineCap='round';c.lineJoin='round'
    c.beginPath()
    const paths=i?[[[4,-17],[-2,7]],[[-24,4],[-14,-14],[4,-17],[19,-2],[28,-4]],[[-21,34],[-9,24],[-3,6],[12,17],[18,35]]]:
       [[[0,-17],[0,7]],[[-32,-11],[32,-11]],[[-7,33],[-6,7],[6,7],[7,33]]]
    for(const points of paths){
     c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p)
    }
    c.stroke();c.restore()
   }
  })
  resources.push(map)
  return batch(new T.PlaneGeometry(),new T.MeshBasicMaterial({map}),38)
 }
 const walking=pedestrian(true),waiting=pedestrian(false)
 const button=new T.Color('#f5b431')
 const metal=new T.Color('#5c6468'),dark=new T.Color('#182128'),off=new T.Color('#303536'),edge=new T.Color('#c0c6c2'),bulbs=['#ff3427','#ffb520','#13f292'].map(x=>new T.Color(x))
 let ox=Infinity,oz=Infinity,near=[],walkers=[]
 function update(x,z,t,env){
  if(abs(x-ox)+abs(z-oz)>19){
   const sortByRange=list=>list.filter(q=>abs(x-q.x)<200&&abs(z-q.z)<200).sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2)
   near=sortByRange(events).slice(0,19)
   walkers=sortByRange(physical).slice(0,12)
   ox=x;oz=z
  }
  meshes.forEach(m=>m.count=0)
  for(const ev of near){
   const {e,flag}=ev,q=phase(ev,t),wide=e.w>8.5&&flag===1
   const a=e.angle,s=e.len-ev.line+1.44,r=e.w*.5,edgeX=r+(e.rank&&!e.bridge&&e.w>=6.8?1.77:.45)
   const [px,pz]=position(e,s,edgeX)
   const mast=wide?6.48:3.85
   poles(px,mast/2,pz,a,.133,mast,.134,metal)
   if(flag===2){sign(px-e.dx*.12,3.04,pz-e.dz*.12,a,.86,.86,1);continue}
   function face(u,y){
    const [X,Z]=position(e,s,u)
    const b=(z,v,w,h,d,c)=>poles(X-e.dx*z,y+v,Z-e.dz*z,a,w,h,d,c)
    b(.11,0,.532,1.314,.28,dark)
    b(.244,0,.509,1.299,.026,edge);b(.258,0,.477,1.264,.03,dark)
    for(let i=0;i<3;i++){
     const v=.395-i*.395,on=i===q||q===3&&i!==2
     b(.366,v+.174,.345,.033,.242,dark)
     lens(X-e.dx*.295,y+v,Z-e.dz*.295,a,.146,.146,.046,on?bulbs[i]:off)
     if(on){
      const size=.81+env.night*.49
      halo(X-e.dx*.367,y+v,Z-e.dz*.367,a,size,size,1,bulbs[i])
     }
    }
   }
   face(edgeX,3.08)
   if(ev.mark){
    for(let side of [-1,1]){
     const [fx,fz]=position(e,s,side*(side<0&&e.one?r+.47:edgeX))
     const closest=BerlinRoads.nearest(fx,fz)
     if(closest&&closest.d<closest.edge.w*.5+.14)continue
     const direction=a+side*PI*.5
     if(side<0)poles(fx,1.27,fz,a,.096,2.54,.096,metal)
     poles(fx,2.1,fz,direction,.326,.602,.234,dark)
     poles(fx,1.02,fz,direction,.17,.253,.205,button)
     const icon=ev.walk(t)>=0?walking:waiting
     icon(fx-.12*cos(direction),2.1,fz-.12*sin(direction),direction,.287,.574,1)
    }
   }
   if(wide){
    const side=e.one?0:r*.5
    const [mx,mz]=position(e,s,(side+edgeX)/2)
    poles(mx,6.42,mz,a,edgeX-side+.14,.12,.135,metal)
    face(side,5.84)
   }
  }
  for(const m of meshes){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
  return walkers
 }
 return {events,physical,phase,mark,update,dispose(){for(const m of meshes){scene.remove(m);m.dispose()}resources.forEach(o=>o.dispose())}}
}
window.berlinJunctions=junctions
window.berlinSignals={buildPlans,phase}
})()
