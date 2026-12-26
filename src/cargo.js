;(()=>{
// Dimensions include protrusions (handles, wheels, frame). All distances are metres.
// Keep canonical dimensions on the item so repeated quarter-turns don't change them.
const types=[
 ['large','Large suitcase',50,75,30,'#1266af'],
 ['cabin','Cabin case',40,55,23,'#ee6731'],
 ['pack','Backpack',31,45,20,'#218a79'],
 ['groceries','Shopping bag',32,22,36,'#d7ad71'],
 ['flat','Flat-pack shelf',38,122,9,'#be915a'],
 ['buggy','Folded stroller',53,84,32,'#8e668d'],
 ['bike','Bike · front wheel off',79,139,36,'#e3ac23'],
 ['custom','Custom box',40,40,30,'#be8856']
].map(([id,name,w,d,h,color])=>({id,name,w:w/100,d:d/100,h:h/100,color}))
const eps=1e-6
function size({w,d,h,rot}){return rot?{w:d,d:w,h}:{w,d,h}}
function valid({w,d,h}){return [w,d,h].every(n=>Number.isFinite(n)&&n>eps)}
function bounds(item){
 const {w,d,h}=size(item),{x,z,y}=item
 return {l:x-w/2,r:x+w/2,b:z-d/2,f:z+d/2,lo:y,hi:y+h}
}
function supported(box,others){
 const {l,r,b,f,lo,hi}=box
 let area=0,centre=false
 for(const o of others){
  const w=Math.min(r,o.r)-Math.max(l,o.l),d=Math.min(f,o.f)-Math.max(b,o.b)
  if(w<=eps||d<=eps)continue
  if(lo<o.hi-eps&&hi>o.lo+eps)return false
  if(Math.abs(o.hi-lo)<=eps){
   area+=w*d
   const x=(l+r)/2,z=(b+f)/2
   if(o.l<=x+eps&&o.r>=x-eps&&o.b<=z+eps&&o.f>=z-eps)centre=true
  }
 }
 // Permit small overhangs and loads spanning two level boxes, never a floating load.
 return lo<=eps || (centre && area>=.9*(r-l)*(f-b)-eps*eps)
}
function otherItems(items,item){return items.filter(o=>o!==item&&(item.uid==null||o.uid!==item.uid))}
function fits(bay,items,item){
 if(!valid(bay)||!valid(item)||![item.x,item.z,item.y].every(Number.isFinite))return false
 const a=bounds(item)
 return a.l>=-bay.w/2-eps&&a.r<=bay.w/2+eps&&a.b>=-bay.d/2-eps&&a.f<=bay.d/2+eps&&
  a.lo>=-eps&&a.hi<=bay.h+eps&&supported(a,otherItems(items,item).map(bounds))
}
// Candidate centres align with walls or existing item edges. A drag adds its
// exact target and the projection onto each edge, so it remains continuous.
function axis(span,n,others,a,b,target){
 const end=Math.max(0,(span-n)/2),points=new Set([-end,end])
 const add=x=>{if(x>=-end-eps&&x<=end+eps)points.add(Math.max(-end,Math.min(x,end)))}
 if(target!=null)add(Math.max(-end,Math.min(target,end)))
 for(const box of others){
  add(box[a]-n/2);add(box[b]+n/2)
  add(box[a]+n/2);add(box[b]-n/2)
  add((box[a]+box[b])/2)
 }
 return [...points].sort((a,b)=>a-b).filter((x,i,arr)=>!i||x-arr[i-1]>eps)
}
function candidates(bay,others,item,near,limit,budget){
 const {w,d,h}=size(item)
 if(w>bay.w+eps||d>bay.d+eps||h>bay.h+eps)return []
 const xs=axis(bay.w,w,others,'l','r',near?.x),zs=axis(bay.d,d,others,'b','f',near?.z)
 const levels=[...new Set([0,...others.map(o=>o.hi)])].filter(y=>y+h<=bay.h+eps).sort((a,b)=>a-b)
 const out=[]
 for(const y of levels)for(const z of zs)for(const x of xs){
  if(budget&&--budget.left<0)return out
  if(!supported({l:x-w/2,r:x+w/2,b:z-d/2,f:z+d/2,lo:y,hi:y+h},others))continue
  const p={...item,x,z,y}
  if(!near){
   out.push(p)
   if(out.length>=limit)return out
  }else{
   const distance=(x-near.x)**2+(z-near.z)**2
   if(!out.length||distance<out[0].distance-eps)out[0]={p,distance}
  }
 }
 return near?out.map(v=>v.p):out
}
function place(bay,items,item,near=null){
 if(!valid(bay)||!valid(item))return null
 return candidates(bay,otherItems(items,item).map(bounds),item,near,1)[0]||null
}
function arrange(bay,items){
 if(!valid(bay)||!items.every(valid)||items.reduce((v,p)=>v+p.w*p.d*p.h,0)>bay.w*bay.d*bay.h+eps)return null
 if(items.some(({w,d,h})=>h>bay.h+eps||Math.max(w,d)>Math.max(bay.w,bay.d)+eps||Math.min(w,d)>Math.min(bay.w,bay.d)+eps))return null
 // Keep the caller's order and identity. Try broad bases first, then long pieces.
 // Cap collision probes, including failed attempts, to bound backtracking.
 const result=[],stack=[],needsStack=items.reduce((a,p)=>a+p.w*p.d,0)>bay.w*bay.d+eps
 for(const weight of [p=>p.w*p.d,p=>Math.max(p.w,p.d),p=>p.w*p.d*p.h]){
  const order=items.map((_,i)=>i).sort((a,b)=>weight(items[b])-weight(items[a]))
  const budget={left:30000}
  function pack(n){
   if(n===order.length)return true
   if(budget.left<=0)return false
   // Mirroring a complete layout across either axis is equivalent. Only
   // try one corner for the first item in each orientation.
   const i=order[n],item=items[i],limit=n?6:1
   const choices=candidates(bay,stack,item,null,limit,budget)
   if(Math.abs(item.w-item.d)>eps)choices.push(...candidates(bay,stack,{...item,rot:!item.rot},null,limit,budget))
   choices.sort((a,b)=>a.y-b.y || (a.z+size(a).d/2)-(b.z+size(b).d/2))
   // A matching footprint can make a particularly useful stable stack.
   // Try it explicitly even when all candidate slots are floor placements.
   for(let j=0;j<n;j++){
    const base=result[order[j]]
    if(item.w!==base.w||item.d!==base.d)continue
    const p={...item,x:base.x,z:base.z,y:base.y+base.h,rot:base.rot}
    if(p.y+p.h<=bay.h+eps&&supported(bounds(p),stack)){
     const duplicate=choices.findIndex(v=>v.y===p.y&&v.rot===p.rot&&Math.abs(v.x-p.x)<eps&&Math.abs(v.z-p.z)<eps)
     if(duplicate>=0)choices.splice(duplicate,1)
     choices.splice(!needsStack&&choices[0]?.y===0?1:0,0,p)
     break
    }
   }
   for(const p of choices){
    result[i]=p;stack.push(bounds(p))
    if(pack(n+1))return true
    stack.pop()
    if(budget.left<=0)break
   }
   return false
  }
  if(pack(0))return result
 }
 // A valid hand-packed layout can occasionally beat the bounded search.
 return items.every(p=>fits(bay,items,p))?items.map(p=>({...p})):null
}
// Centimetre-scale models. Batch coloured geometry into just a few draw calls
// per item. Baking the final bounds also keeps selection and the fit test aligned.
function mesh(item){
 const T=THREE,root=new T.Group(),batches=new Map(),pi=Math.PI
 const type=types.find(t=>t.id===item.id)||types[types.length-1]
 const paint=item.color||type.color,ink='#232835',tyre='#141820',chrome='#b9c3cf',paper='#fcf5e3'
 const shade=(c,f)=>new T.Color(c).multiplyScalar(f)
 const V=p=>new T.Vector3(...p)
 function part(g,c,p,rot,finish='satin'){
  if(rot)g.applyQuaternion(rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot)))
  g.translate(...p)
  const {position,normal}=g.attributes,col=new T.Color(c)
  if(!batches.has(finish))batches.set(finish,{position:[],normal:[],color:[],index:[]})
  const b=batches.get(finish),base=b.position.length/3
  for(let i=0;i<position.count;i++){
   b.position.push(position.getX(i),position.getY(i),position.getZ(i))
   b.normal.push(normal.getX(i),normal.getY(i),normal.getZ(i))
   b.color.push(col.r,col.g,col.b)
  }
  for(let i=0;i<(g.index?.count||position.count);i++)b.index.push(base+(g.index?g.index.getX(i):i))
  g.dispose()
 }
 function box(c,x,y,z,w,h,d,r=0,rot=null,finish){
  const g=r?new window.RoundedBoxGeometry(w,h,d,2,Math.min(w/2,h/2,d/2,r)):new T.BoxGeometry(w,h,d)
  part(g,c,[x,y,z],rot,finish)
 }
 function rod(c,a,b,r,finish,r2=r){
  const delta=V(b).sub(V(a))
  part(new T.CylinderGeometry(r2,r,delta.length(),10),c,V(a).lerp(V(b),.5).toArray(),
   new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()),finish)
 }
 function tube(c,points,r,finish){
  part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(V)),18,r,8),c,[0,0,0],null,finish)
 }
 function ring(c,x,y,z,r,t,rot=[pi/2,0,0],finish){
  part(new T.TorusGeometry(r,t,8,36),c,[x,y,z],rot,finish)
 }
 function fruit(c,x,y,z,w,h,d){
  part(new T.SphereGeometry(1,14,10).scale(w,h,d),c,[x,y,z])
 }
 function label(x,y,z,s){
  box(paper,x,y,z,10*s,.17,7*s)
  let dx=-4
  for(const w of [.45,.15,.3,.2,.3,.55,.3,.15,.6,.35,.15,.5,.75,.2]){
   box(ink,x+(dx+w/2)*s,y+.1,z+1.25*s,w*s,.08,2*s)
   dx+=w+.25
  }
  for(let j=0;j<2;j++)box(ink,x-s*(1+j),y+.1,z-(1+j)*s,(6-2*j)*s,.08,.33*s)
 }
 function wheel(x,y,z,r){
  ring(tyre,x,y,z,r*.78,r*.22,[0,pi/2,0])
  rod(ink,[x-1.6,y,z],[x+1.6,y,z],r*.71)
  rod(chrome,[x-1.7,y,z],[x+1.7,y,z],r*.42,'metal')
  rod(ink,[x-1.83,y,z],[x+1.83,y,z],r*.2)
 }
 switch(item.id){
 case 'large': case 'cabin':{
  const cabin=item.id==='cabin',trim=shade(paint,.6)
  box(paint,0,14,-1,50,28,66,5.5)
  box(ink,0,13,-1,50.4,2.4,66.4,1.1)
  box(trim,0,13,-1,50.6,.65,66.6,.3)
  for(let i=-3;i<=3;i++){
   const k=cabin?.14:0
   box(paint,i*5.6,27.7,-1,3.8,2.4,cabin?46:54,1.15,[0,k,0])
  }
  for(const sign of [-1,1]){
   for(const y of [5,22]){
    box(ink,sign*19,y,31,8,7,3,1.4)
    wheel(sign*19,y,34.4,3.2)
   }
   box(ink,sign*8,14,-34,3,4,3,1.25)
   box(ink,25,14,sign*7-1,2.3,4,3,1)
  }
  box(tyre,25.9,14,-1,2,3,15,.9)
  box(tyre,0,14,-35.5,17,3.4,2.3,1.1)
  box(chrome,0,29,-18,8,1,4,.5,null,'metal')
  box(ink,0,29.52,-18,6,.1,2)
  box(paper,0,29.61,-18,4,.1,.4)
  box(ink,-25,13,9,1.8,5,12,.8)
  for(const z of [6,9,12])box(chrome,-26,13,z,.25,3,1)
  break
 }
 case 'pack':{
  const trim=shade(paint,.56),tan='#d09a68'
  for(const s of [-1,1]){
   tube(ink,[[s*6,7,-16],[s*8,2,-14],[s*10,1,8],[s*12,6,16]],1.5)
   box(ink,s*9,2,0,6,3,27,1.5)
  }
  tube(ink,[[-5,9,-18],[-4,9,-22],[4,9,-22],[5,9,-18]],1)
  box(trim,0,8,1,29,12,41,6)
  box(ink,0,10,1,29.4,2,41.4,1)
  box(paint,0,12,1,29,10,41,5)
  box(trim,0,17,10,24,7,17,3.5)
  box(paint,0,18,8,24.5,6.6,14,3.2)
  box(ink,0,21.3,6,20,.6,.7,.25)
  box(chrome,7,21.6,7,1.4,.4,3,.2)
  box(tan,0,17.1,-9,6,.5,6,.2,[0,pi/4,0])
  for(const s of [-1,1]){
   box(ink,s*1.1,17.42,-9,.55,.2,3)
   box(trim,s*14,9,11,4,8,16,2)
   box(ink,s*14.5,10,1,4.2,9,2,.8)
  }
  break
 }
 case 'groceries':{
  const kraft=shade(paint,.74)
  box(kraft,0,.4,0,32,.8,22)
  for(const s of [-1,1]){
   box(kraft,s*15.8,13,0,.4,26,22)
   box(paint,0,13,s*10.8,32,26,.42)
   box(kraft,0,25.4,s*11,32,.7,.2)
   tube(kraft,[[-6,24,10.5*s],[-5,32,10*s],[0,34,10*s],[5,32,10*s],[6,24,10.5*s]],.52)
   for(let j=0;j<3;j++)box('#386452',0,9+j*2,s*11.05,14-j*3,1,.16)
  }
  // Two cartons under the fruit, visible through the top of the bag.
  box(paper,5,10.8,0,20,20.4,19.5,.45)
  box('#5a8262',5,20,0,20.1,1.2,19.6)
  box(kraft,5,21,0,.2,.12,19)
  for(const z of [-5,5]){
   rod('#396345',[-10,9,z],[-10,28,z],4)
   rod('#396345',[-10,28,z],[-10,30,z],4,'satin',1.8)
   rod('#386452',[-10,30,z],[-10,35,z],1.8)
   rod(chrome,[-10,35,z],[-10,36,z],1.93,'metal')
   rod(paper,[-10,21,z],[-10,26,z],4.08)
   for(let i=0;i<2;i++){
    const x=-1+9*i,y=25.5
    fruit(z<0?'#b9bf44':'#d6422a',x,y,z,4.45,4.8,4.45)
    rod('#604231',[x,y+4,z],[x+.5,y+6.5,z],.28)
    fruit('#4b8937',x+1.4,y+5.2,z+1,1.4,.42,1.6)
   }
  }
  break
 }
 case 'buggy':{
  const trim=shade(paint,.55)
  box(trim,0,13,0,38,12,56,5)
  box(paint,0,20,7,40,9,39,4.5,[.08,0,0])
  for(let i=0;i<3;i++)box(i%2?trim:paint,0,22+i*1.3,-21+i*6,42-i,11,12,5,[.25,0,0])
  for(const s of [-1,1]){
   const x=s*22
   wheel(x,8,-31,8);wheel(x,12,30,10)
   rod(ink,[x,8,-31],[x,22,32],1.5)
   rod(chrome,[x,12,30],[x,25,-36],1.55,'metal')
   rod(ink,[x,15,7],[x,25,-36],1.8)
   rod(ink,[x,6,-25],[x,22,19],1)
   rod(ink,[x-s*2,17,6],[x+s*2,17,6],4.2)
   rod(chrome,[x+s*2,17,6],[x+s*2.35,17,6],2.7,'metal')
   box(ink,s*10,21,5,3.5,9,44,1,[.1,0,0])
   box(chrome,s*10,26,5,4.3,1,5,.45)
  }
  tube(ink,[[-22,25,-35],[-20,26,-40],[0,26,-41],[20,26,-40],[22,25,-35]],1.9)
  rod(ink,[-22,22,32],[22,22,32],1.8)
  break
 }
 case 'bike':{
  // Front wheel removed, bars turned parallel to the frame. Drive side up.
  const metal=(a,b,r)=>rod(chrome,a,b,r,'metal')
  const rx=-8,rz=34,cy=16
  ring(tyre,rx,cy,rz,31.5,2.4)
  ring(chrome,rx,cy,rz,29.3,1,[pi/2,0,0],'metal')
  ring(ink,rx,cy,rz,28.5,.75)
  for(let i=0;i<28;i++){
   const a=i*pi/14
   metal([rx,cy+(i%2?3:-3),rz],[rx+29*Math.cos(a),cy,rz+29*Math.sin(a)],.135)
  }
  metal([rx,cy-6,rz],[rx,cy+6,rz],2.4)
  rod(paint,[-13,cy,-6],[33,cy,10],2)
  rod(paint,[-13,cy,-6],[16,cy,-54],2.75)
  rod(paint,[23,cy,6],[24,cy,-51],2.3)
  rod(paint,[14,cy,-55],[29,cy,-49],3.1)
  for(const s of [-1,1]){
   const hub=[rx,cy+6*s,rz]
   rod(paint,hub,[23,cy,6],1.3);rod(paint,hub,[-13,cy,-6],1.25)
   rod(ink,[17,cy,-54],[8,cy,-58+5*s],2.4)
   metal([8,cy,-58+5*s],[-8,cy,-65+5*s],1.5)
   rod(ink,[-8,cy,-65+5*s],[-7,cy,-65+5*s],2.1)
   const z=-6+s*15
   rod(ink,[-13,cy+s*7,-6],[-13,cy+s*7,z],1.75)
   metal([-13,cy+s*7,z],[-13,cy+s*17,z],.85)
   box(ink,-13,cy+s*13,z,6,9,2,1)
  }
  rod(ink,[-13,9,-6],[-13,23,-6],3)
  ring(ink,-13,22,-6,8.5,1.3)
  for(let i=0;i<5;i++){
   const a=i*pi*2/5
   rod(ink,[-13,22,-6],[-13+8*Math.cos(a),22,-6+8*Math.sin(a)],1.2)
  }
  metal([rx,21,rz],[rx,23,rz],5)
  for(const s of [-1,1])rod(ink,[-13+9*s,22,-6],[rx+5*s,22,rz],.58)
  metal([28,cy,8],[36,cy,11],1.5)
  box(ink,36,cy,14,5,16,10,2.5)
  box(ink,36,cy,5,4,7,18,2)
  rod(ink,[25,cy,-50],[33,cy,-45],2.1)
  rod(ink,[33,cy,-67],[33,cy,-21],1.4)
  for(const z of [-67,-32]){
   rod(tyre,[33,cy,z],[33,cy,z+11],2.1)
   metal([31,cy,z+6],[28,cy,z+10],.55)
  }
  tube(ink,[[31,cy,-32],[22,23,-42],[0,22,-35],[-13,23,-8]],.44)
  break
 }
 default:{
  const flat=item.id==='flat'
  const w=item.w*100,d=item.d*100,h=item.h*100,s=Math.min(1,w/28,d/30,h/6)
  const tape=shade(paint,1.35)
  box(paint,0,h/2,0,w,h,d,s*.35)
  box(tape,0,h/2,0,5*s,h+s*.15,d+s*.15)
  box(shade(paint,.52),0,h+.1*s,0,.24*s,.05*s,d)
  for(const sign of [-1,1]){
   box(flat?paper:tape,0,h/2,sign*d*.35,w+.25*s,h+.23*s,flat?2.5*s:4.7*s)
   for(const z of [-d/2,d/2])box(shade(paint,.45),sign*w*.36,h*.5,z,w*.26,.16*s,.14*s)
  }
  label(-.25*w,h+.15,s*2,s)
  if(flat){
   for(const sign of [-1,1])box('#365473',0,h+.13,sign*d*.24,w*.65,.16,3)
   box(ink,9,h+.15,0,1.6,.15,9)
   box(ink,7,h+.15,0,5,.15,1.4)
  }
 }
 }
 const model=new T.Group()
 for(const [finish,b] of batches){
  const g=new T.BufferGeometry()
  for(const key of ['position','normal','color'])g.setAttribute(key,new T.Float32BufferAttribute(b[key],3))
  g.setIndex(b.index)
  const metal=finish==='metal'
  const m=new T.MeshStandardMaterial({vertexColors:true,metalness:metal?.75:.05,roughness:metal?.28:.65})
  const obj=new T.Mesh(g,m)
  obj.castShadow=obj.receiveShadow=true
  model.add(obj)
 }
 const extent=new T.Box3().setFromObject(model),c=extent.getCenter(new T.Vector3()),s=extent.getSize(new T.Vector3())
 model.scale.set(item.w/s.x,item.h/s.y,item.d/s.z)
 model.position.set(-c.x,-extent.min.y,-c.z).multiply(model.scale)
 root.add(model)
 root.name=type.name
 root.rotation.y=item.rot?pi/2:0
 root.userData.dispose=()=>model.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
 return root
}
window.ShowCargo={types,mesh,place,fits,arrange,size}
})()
