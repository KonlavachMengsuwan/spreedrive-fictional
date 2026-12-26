/* Separate articulated side panels for the inspection model. Lengths in metres.
   The outside of a door is cut from the same wing as its fixed wheel arches. */
;(()=>{
'use strict'
const T=THREE, mix=(a,b,t)=>a+(b-a)*t, sat=t=>Math.max(0,Math.min(1,t))
const smooth=t=>(t=sat(t),t*t*(3-2*t))
const mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))

// Clip using interpolated signed distances and normals. This preserves the
// original shoulder reflections and leaves coincident edges in the shut pose.
function cutWing(mesh,panels,dist,add){
 const {attributes:{position,normal},index}=mesh.geometry
 const vertices=Array.from({length:position.count},(_,i)=>{
  const pos=[position.getX(i),position.getY(i),position.getZ(i)]
  return [...pos,normal.getX(i),normal.getY(i),normal.getZ(i),...dist(pos)]
 })
 const bins=panels.map(()=>({pos:[],norm:[],idx:[],refs:new Map()}))
 function emit(poly,part){
  if(poly.length<3)return
  const {pos,norm,idx,refs}=bins[part]
  const ids=poly.map(v=>{
   if(!refs.has(v)){
    refs.set(v,pos.length/3);pos.push(v[0],v[1],v[2]);norm.push(v[3],v[4],v[5])
   }
   return refs.get(v)
  })
  for(let i=2;i<ids.length;i++)idx.push(ids[0],ids[i-1],ids[i])
 }
 function split(poly,j,part){
  if(poly.every(v=>v[j]>=0))return poly
  if(poly.every(v=>v[j]<=0)){emit(poly,part);return []}
  let a=poly[poly.length-1]
  const left=[],right=[]
  for(const b of poly){
   if(a[j]*b[j]<0){
    const c=mix3(a,b,a[j]/(a[j]-b[j]))
    left.push(c);right.push(c)
   }
   if(b[j]<=0)left.push(b)
   if(b[j]>=0)right.push(b)
   a=b
  }
  emit(left,part)
  return right
 }
 const idx=index.array
 for(let i=0;i<idx.length;i+=3){
  let a=[vertices[idx[i]],vertices[idx[i+1]],vertices[idx[i+2]]]
  a=split(a,6,0) // sill
  if(a.length)a=split(a,7,0) // front wing
  if(a.length)a=split(a,8,1) // front door
  if(a.length&&panels.length===3)a=split(a,9,2) // rear door
  emit(a,0)
 }
 bins.forEach(({pos,norm,idx},i)=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setIndex(idx);add(panels[i],g,mesh.material)
 })
}

window.cutShowWing=cutWing
window.showDoors=function(root,spec,p,parts,body){
 const {W,L,front,end,sillA,sillB,base,deck,side,cab,join,van,swift,retro,solid,glass,black,piano,trim}=p
 const steel=new T.MeshStandardMaterial({color:'#a0a9b3',roughness:.27,metalness:.63,side:T.DoubleSide})
 const cloth=new T.MeshStandardMaterial({color:'#505c67',roughness:.93,side:T.DoubleSide})
 const reflector=new T.MeshStandardMaterial({color:'#9b1920',roughness:.3})
 const groups={},motions={}
 const sill=base+(p.suv||retro||solid?.131:.077)
 const archTop=p.archTop??(retro?.048:swift?.046:solid?.018:van?.031:.028)
 const z=u=>L*(u-.5),uAt=z=>z/L+.5
 const add=(parent,g,m)=>{
  const a=new T.Mesh(g,m)
  a.castShadow=!m.transparent;a.receiveShadow=true;parent.add(a)
  return a
 }
 function surface(parent,m,n,k,fn){
  const pos=[],idx=[]
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   pos.push(...fn(i/n,j/k))
   if(i<n&&j<k){const a=j*(n+1)+i,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(idx);g.computeVertexNormals();add(parent,g,m)
 }
 function strip(parent,m,n,a,b){surface(parent,m,n,1,(t,q)=>mix3(a(t),b(t),q))}
 function line(parent,m,r,fn,n=12){
  const curve=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>new T.Vector3(...fn(i/n))))
  add(parent,new T.TubeGeometry(curve,n*2,r,6,false),m)
 }
 function box(parent,m,xyz,w,h,d,r=.005){
  const a=add(parent,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m)
  a.position.set(...xyz);return a
 }
 for(const item of parts)root.remove(item)
 for(const s of [-1,1]){
  const hasRear=(p.sides|| (p.doors===2?[]:[-1,1])).includes(s)
  const name=s<0?'l':'r'
  const f=groups['f'+name]=new T.Group()
  const r=hasRear?(groups['r'+name]=new T.Group()):root
  const panels=hasRear?[root,f,r]:[root,f]
  const coach=false
  const lead=front+.009,lo=Math.max(sillA+.011,lead),hi=sillB-(solid?.027:.017)
  const trail=van?hi:coach?hi+.037:mix(front,end,.803)
  const frontAt=t=>mix(lo,lead,t**3)
  const postAt=t=>mix(join-.004,join,t)
  const rearAt=t=>van?hi:mix(hi,trail,smooth((t-.265)/.70)**1.39)-.013*Math.sin(Math.PI*t)**3
  const q=(u,y)=>sat((y-sill)/(deck(u)-sill))
  const items=parts.filter(a=>{
   const v=a.geometry.attributes.position
   return s*(a.position.x+a.scale.x*v.getX(0))>0
  })
  const wing=items.find(a=>a.material===body&&a.geometry.attributes.position.count>1000)
  cutWing(wing,panels,([x,y,v])=>{
   const u=uAt(v)
   return [y-sill,u-frontAt(q(lead,y)),u-postAt(q(join,y)),u-rearAt(q(trail,y))]
  },add)
  // Carry over the complete wing mirror, including stalk, indicator and glass.
  for(const m of items.slice(-5))f.add(m)
  const x=s*(W*.5-.133)
  const inner=(u,y,depth=0)=>[x-s*depth,y,z(u)]
  const pillar=(u,t,pad=0)=>{
   const a=uAt(cab(s,0,t)[2]),b=uAt(cab(s,1,t)[2])
   const v=(u-a)/(b-a),xyz=cab(s,v,t,pad)
   xyz[1]+=archTop*Math.sin(Math.PI*sat(v))*t*t
   return xyz
  }
  // Upper frames share exact glass edges. Retain the A and C pillars on
  // the bodyshell, together with a recessed B post under the window trim.
  const a=t=>uAt(cab(s,0,t)[2]),c=t=>uAt(cab(s,1,t)[2])
  const fa=t=>a(t)+.009,fb=t=>join+(p.doors===2&&retro?-.045:.014)*t
  const rb=t=>mix(trail,van?trail:Math.min(c(1)-.023,trail-.008),t)
  const convertible=false
  for(const [u,v] of [[front-.007,lead],[hasRear?trail:join,end]]){
   surface(root,body,23,5,(t,q)=>p.top(mix(u,v,t),s*mix(.896,1,q)))
  }
  const outer=(parent,m,left,right,bottom=0,top=1,pad=0)=>{
   surface(parent,m,14,Math.max(2,Math.round((top-bottom)*15)),(k,q)=>{
    const t=mix(bottom,top,q)
    return pillar(mix(left(t),right(t),k),t,pad)
   })
  }
  outer(root,body,a,fa)
  const flank=convertible?fb:rb
  if(van){
   const left=t=>rb(t)+.014,right=t=>c(t)-.036
   outer(root,piano,rb,left)
   outer(root,body,right,c)
   outer(root,piano,left,right,0,.076)
   outer(root,glass,left,right,.076,.883)
   outer(root,piano,left,right,.883,.942)
   outer(root,body,left,right,.942,1)
   line(root,trim,.012,t=>side(s,mix(trail+.002,end-.052,t),deck(trail)-.116,.005))
  }else outer(root,p.shade&&!retro&&!solid?piano:body,flank,c)
  outer(root,p.shade?piano:body,fa,flank,.942)
  for(const edge of [fa,flank]){
   strip(root,trim,16,t=>pillar(edge(t),t,0),t=>pillar(edge(t),t,-.053))
   line(root,black,.012,t=>pillar(edge(t),t,-.052))
  }
  if(!coach){
   outer(root,black,t=>fb(t)-.012,t=>fb(t)+.012,0,1,-.048)
   for(const h of [-1,1]){
    const edge=t=>fb(t)+h*.012
    strip(root,black,16,t=>pillar(edge(t),t,-.048),t=>pillar(edge(t),t,-.095))
   }
   outer(root,trim,t=>fb(t)-.012,t=>fb(t)+.012,0,1,-.095)
  }
  for(const [parent,l,h] of [[f,fa,fb],[r,fb,rb]]){
   const rear=parent===r
   if(rear&&convertible)continue
   const left=t=>l(t)+(rear?.058:.042)/L
   const right=t=>h(t)-(rear?.067:.058)/L
   outer(parent,body,l,h,0,.042)
   outer(parent,piano,l,h,.042,.076)
   outer(parent,piano,l,h,.883,.942)
   outer(parent,piano,l,left,.076,.883)
   outer(parent,piano,right,h,.076,.883)
   outer(parent,glass,left,right,.076,.883)
   line(parent,piano,.008,q=>pillar(mix(l(.067),h(.067),q),.067,.006))
   if(rear&&(p.suv||van))line(parent,piano,.014,q=>{
    const t=mix(.069,.891,q)
    return pillar(mix(left(t),right(t),.724+.096*q),t,.005)
   })
   for(const edge of [l,h]){
    const edgePt=(q,d)=>pillar(edge(.942*q),.942*q,d)
    strip(parent,black,20,t=>edgePt(t,0),t=>edgePt(t,-.028))
    line(parent,black,.006,t=>edgePt(t,-.028))
   }
   const header=(q,d)=>pillar(mix(l(.942),h(.942),q),.942,d)
   strip(parent,black,16,t=>header(t,0),t=>header(t,-.029))
   line(parent,black,.007,t=>header(t,-.028))
  }
  // Rocker, kick plates, wheel-house returns and the lower B post.
  strip(root,body,32,t=>side(s,mix(lo,hi,t),sill),t=>inner(mix(lo,hi,t),sill,.036))
  box(root,black,inner((lo+hi)/2,(sill+base)/2,.023),.083,sill-base,z(hi)-z(lo))
  for(const [u,v] of [[lo,join],[join,hi]]){
   box(root,trim,inner((u+v)/2,sill+.006,-.048),.124,.014,z(v)-z(u)-.042)
   box(root,steel,inner((u+v)/2,sill+.014,-.049),.039,.004,(z(v)-z(u))*.61,.001)
  }
  if(!coach){
   const bpost=(u,t,d)=>mix3(inner(u,sill,d),pillar(u,0,d-.048),t)
   for(const d of [0,.047])strip(root,black,3,t=>bpost(join-.012,t,d),t=>bpost(join+.012,t,d))
   for(const u of [join-.012,join+.012])strip(root,trim,3,t=>bpost(u,t,0),t=>bpost(u,t,.047))
   box(root,trim,inner(join-.002,sill+.115,.019),.055,.223,.171,.022)
  }
  for(const [edge,dir] of [[frontAt,-1],[rearAt,1]]){
   const jamb=(t,d)=>{
    const u=edge(t),y=mix(sill,deck(u),t)
    return mix3(side(s,u,y,-.007),inner(u+dir*.007,y,.038),d)
   }
   strip(root,body,22,t=>jamb(t,0),t=>jamb(t,1))
   line(root,black,.012,t=>jamb(t,.76))
  }

  for(const parent of panels.slice(1)){
   const rear=parent===r
   const left=rear?postAt:frontAt,right=rear?rearAt:postAt
   const pt=(a,t,d=0)=>{
    const u=mix(left(t),right(t),a),y=mix(sill,deck(u),t)
    return d===0 ? side(s,u,y) : inner(u,y,-.018+d)
   }
   // The folded sheet-metal edge and a moulded, inset interior door card.
   for(const a of [0,1]){
    strip(parent,body,32,t=>pt(a,t),t=>pt(a,t,-.008))
    line(parent,piano,.0037,t=>{
     const v=pt(a,t);v[0]+=s*.0027;return v
    },24)
    line(parent,black,.009,t=>pt(a,t,-.008),20)
   }
   for(const t of [0,1]){
    strip(parent,t?black:body,22,a=>pt(a,t),a=>pt(a,t,-.008))
    line(parent,piano,.0055,a=>pt(a,t))
    line(parent,black,.01,a=>pt(a,t,-.008))
   }
   surface(parent,black,10,26,(a,t)=>pt(a,t,-.008))
   surface(parent,trim,12,23,(a,t)=>pt(mix(.032,.968,a),mix(.032,.968,t),.001))
   surface(parent,cloth,16,6,(a,t)=>pt(mix(.053,.947,a),mix(.49,.81,t)+.04*a,.006))
   line(parent,steel,.0037,a=>pt(mix(.053,.947,a),.809+.04*a,.008))
   // Armrest, pocket, pull handle, switch bank and speaker.
   const span=(right(.5)-left(.5))*L
   const at=(a,t,d)=>pt(a,t,d+.018)
   box(parent,black,at(.495,.495,.008),.084,.093,span*.812,.027)
   box(parent,trim,at(.495,.533,.026),.089,.046,span*.675,.019)
   box(parent,black,at(.59,.232,-.01),.059,.118,span*.543,.023)
   box(parent,piano,at(.59,.305,.001),.049,.016,span*.499,.007)
   box(parent,piano,at(.276,.728,-.007),.026,.082,.172,.012)
   box(parent,steel,at(.27,.732,.008),.022,.025,.121,.009).rotation.x=.089
   box(parent,steel,at(.424,.635,.019),.044,.182,.034,.013).rotation.x=-.48
   box(parent,piano,at(.265,.569,.032),.046,.013,.104,.005)
   for(let j=0;j<(rear?1:2);j++){
    const v=at(.265,.575,.032);v[2]+=j*.037-.017
    box(parent,trim,v,.029,.012,.026,.004)
   }
   const radius=Math.min(.092,span*.117)
   for(const [m,d,scale] of [[black,.003,1],[piano,.011,.885]]){
    const speaker=add(parent,new T.CylinderGeometry(radius*scale,radius*scale,.012,28),m)
    speaker.rotation.z=Math.PI/2;speaker.position.set(...at(.177,.215,d))
   }
   for(let i=-3;i<=3;i++){
    const v=at(.177,.215,.018);v[1]+=i*radius*.19
    box(parent,trim,v,.004,.004,radius*1.52*Math.sqrt(1-(i*.22)**2),0)
   }
   box(parent,reflector,at(.87,.133,.003),.011,.023,.058)
   // Flush upper pulls on cars with hidden rear handles.
   const hidden=rear&&p.hiddenHandle
   if(hidden){
    const handle=t=>pillar(rb(t)-.034/L,t,.014)
    line(parent,trim,.017,q=>handle(.135+.31*q))
    line(parent,piano,.01,q=>{const a=handle(.15+.28*q);a[0]+=s*.015;return a})
   }else if(!rear||!coach){
    const u=rear&&van?join+.042:right(.89)-Math.min(.044,.27*span/L),y=deck(u)-(retro||swift?.112:.138)
    const grip=add(parent,new T.SphereGeometry(1,18,8),trim)
    grip.position.set(...side(s,u,y,.002));grip.scale.set(.01,.029,.081)
    line(parent,body,.016,t=>side(s,u+(.5-t)*.173/L,y+.009+.004*(t-.5),.008+.017*Math.sin(Math.PI*t)))
    box(parent,piano,side(s,u+.013,y+.01,.034),.003,.006,.014,.001)
   }
   const key=(rear?'r':'f')+name
   const opposed=rear&&coach
   const pivot=new T.Vector3(s*(W*.485-.018),0,opposed?z(trail)-.016:z(left(.44))+.036)
   parent.position.copy(pivot);parent.name='Door '+key
   for(const m of parent.children)m.position.sub(pivot)
   root.add(parent)
   motions[key]=v=>{
    if(van&&rear){
     parent.position.x=pivot.x+s*.227*smooth(v/.31)
     parent.position.z=pivot.z+Math.min(span*.95,L*(.952-trail))*smooth((v-.12)/.88)
    }else parent.rotation.y=s*v*(opposed?-1.188:rear?1.115:1.174)
   }
  }
 }
 return {groups,set(key,progress){if(motions[key])motions[key](sat(progress))}}
}
})()
