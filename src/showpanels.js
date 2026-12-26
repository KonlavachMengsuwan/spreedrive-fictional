/* Move the original exterior on physical pivots. Nose is -Z, left is -X.
   All coordinates in metres. Only used in the full-detail inspector. */
;(()=>{
'use strict'
const T=THREE,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),mix=(a,b,t)=>a+(b-a)*t
const lerp=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t)),V=a=>new T.Vector3(...a)
const cm=v=>Math.round(v*100)/100
// A conservative, square-edged planning volume. The catalogue doesn't give the
// opening, wheel tub spacing or load floor dimensions, even when it lists litres.
window.showBay=function(spec,{W,H,L,van,deck}){
 const w=cm(clamp(W*.62,.90,1.3)),back=L*.5-.155
 const floor=clamp(.17+H*.28,.51,.73)
 const usableHeight=Math.min(H-floor-.21,deck(1)-floor+.023)
 const target=spec.boot?spec.boot/1000:w*L*(van?.238:.179)*.44
 const d=cm(clamp(target/(w*(van?.57:.44)),L*.14,L*.265))
 const h=cm(clamp(target/w/d,.27,Math.max(.275,usableHeight)))
 const foldable=spec.seats>2&&!!(spec.foldseats||spec.fold)
 const extended=foldable?cm(Math.min(L*.45,d+.82)):d
 return {w,d,h,extended,back,floor,foldable}
}
window.showPanels=function(root,spec,p,refs,body,combine){
 const {L,W,H,top,front,end,deck,screen,piano,trim,black}=p
 const bay=showBay(spec,p),{floor}=bay
 const doors=showDoors(root,spec,p,refs.parts,body)
 const inside=showInside(root,spec,p,bay,body)
 const roof=new T.Group(),bonnet=new T.Group(),boot=new T.Group(),links=new T.Group()
 root.add(roof,bonnet,boot,links)
 const groups={...doors.groups,bonnet,boot}
 bonnet.name='Bonnet';boot.name='Boot lid';roof.name='Roof';links.name='Gas struts'
 const lift=spec.body!=='coupe'&&spec.body!=='saloon'
 roof.add(...refs.roof)
 ;(lift?boot:roof).add(...refs.glazing)
 if(refs.bonnet.length)bonnet.add(...refs.bonnet)
 root.remove(refs.topSurface)
 const add=(parent,g,m)=>{
  if(!g.attributes.position.count){g.dispose();return}
  const obj=new T.Mesh(g,m)
  obj.castShadow=!m.transparent;obj.receiveShadow=true;parent.add(obj);return obj
 }
 function patch(parent,m,n,k,fn){
  const pos=[],idx=[]
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   pos.push(...fn(i/n,j/k))
   if(i<n&&j<k){const a=j*(n+1)+i,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1)}
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(idx);g.computeVertexNormals();add(parent,g,m)
 }
 const span=(parent,m,a,b,n=24)=>patch(parent,m,n,1,(t,q)=>lerp(a(t),b(t),q))
 const line=(parent,m,r,fn,n=28)=>{
  const path=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>V(fn(i/n))))
  return add(parent,new T.TubeGeometry(path,n*2,r,7,false),m)
 }
 const box=(parent,mat,xyz,w,h,d,r=.009)=>{
  const mesh=add(parent,new RoundedBoxGeometry(w,h,d,1,r),mat)
  mesh.position.set(...xyz);return mesh
 }
 // Bonnet outer skin, its folded edge and the moulded soundproof liner.
 const start=.037,stop=front-.007
 const hood=(t,f,pad=0)=>top(mix(start,stop,t),f*mix(.773,.896,t),pad)
 patch(root,body,14,54,(a,b)=>top(a*start,b*2-1))
 patch(bonnet,body,31,54,(a,b)=>hood(a,2*b-1))
 patch(bonnet,trim,20,28,(a,b)=>hood(a,b*2-1,-.024))
 patch(bonnet,black,18,24,(a,b)=>hood(.102+a*.799,(b*2-1)*(.78+.076*Math.sin(a*Math.PI)),-.034))
 for(const s of [-1,1]){
  patch(root,body,36,9,(a,b)=>top(mix(start,stop,a),s*mix(mix(.773,.896,a),1,b)))
  span(bonnet,body,t=>hood(t,s),t=>hood(t,s,-.024))
  span(root,black,t=>hood(t,s,-.005),t=>hood(t,s*.96,-.102))
  line(bonnet,piano,.0029,t=>hood(t,s))
  line(bonnet,trim,.011,t=>hood(.156+.679*t,s*(.63-.43*t),-.038))
  line(bonnet,trim,.012,t=>hood(.085+.832*t,s*.90,-.025))
  line(root,black,.012,t=>screen(false,s*t,0,-.013))
 }
 for(const i of [0,1]){
  span(bonnet,body,t=>hood(i,2*t-1),t=>hood(i,2*t-1,-.024))
  line(bonnet,piano,.003,t=>hood(i,2*t-1))
 }
 span(root,black,t=>top(stop,2*t-1,-.018),t=>screen(false,2*t-1,0))
 box(bonnet,trim,hood(.075,0,-.039),.13,.017,.041)
 box(bonnet,piano,hood(.075,0,-.052),.069,.023,.02)
 // Split the rear fascia and lights on a common seam. Preserve the plate's
 // texture and keep its mounting block together if it straddles the sill.
 const plate=refs.tail.filter(o=>o.material.map).at(-1)
 const low=plate&&Math.abs(plate.position.y-floor)<.082?plate.position.y+(plate.position.y>floor?-.077:.077):floor
 const cut=Math.min(W*.337,p.width(1,1)*.924)
 for(const o of refs.tail){
  o.updateMatrix()
  const g=o.geometry
  if(!g.boundingBox)g.computeBoundingBox()
  const b=g.boundingBox.clone().applyMatrix4(o.matrix)
  if(b.max.y<=low||b.min.x>=cut||b.max.x<=-cut)continue
  if(o.material.map||b.min.y>=low&&b.min.x>=-cut&&b.max.x<=cut){
   boot.add(o);continue
  }
  const copy=g.clone().applyMatrix4(o.matrix)
  if(!copy.index)copy.setIndex(Array.from({length:copy.attributes.position.count},(_,i)=>i))
  cutShowWing({geometry:copy,material:o.material},[root,boot],([x,y])=>[y-low,x+cut,x-cut],add)
  copy.dispose();root.remove(o)
 }
 const edge=t=>screen(true,2*t-1,0)
 const tail=(t,q)=>refs.face(t*cut/p.width(1,q),q)
 // The opening boundary follows the shoulder curve all the way from
 // the base of the glazing to the fascia, including wraparound corners.
 const fraction=t=>mix(1,cut/p.width(1,1),t)
 const lid=(a,t)=>{
  const panel=top(mix(end,1,a),fraction(a)*t)
  const glass=edge(.5+.5*t),start=top(end,t)
  return panel.map((v,i)=>v+(glass[i]-start[i])*(1-a))
 }
 patch(boot,body,11,45,(a,b)=>lid(a,b*2-1))
 // Fascia lining curves inside the outer skin, clear of the loading floor.
 const atEnd=(t,a)=>{
  const q=(low-p.base)/(deck(1)-p.base)
  return tail(t,mix(q,1,a))
 }
 const liner=(t,a)=>{
  const v=atEnd(t,a);v[2]-=.04;return v
 }
 patch(boot,trim,24,8,(t,a)=>liner(t*2-1,a))
 span(boot,black,t=>liner(2*t-1,0),t=>atEnd(t*2-1,0))
 span(boot,trim,t=>liner(2*t-1,1),t=>lid(.97,2*t-1))
 line(boot,black,.003,t=>atEnd(2*t-1,0))
 line(root,trim,.014,t=>{const a=atEnd(t*2-1,0);a[2]-=.029;return a})
 const handle=liner(0,.29);handle[2]-=.027
 box(boot,black,handle,.244,.065,.028)
 box(boot,trim,[handle[0],handle[1]-.02,handle[2]-.021],.203,.017,.025)
 for(const s of [-1,1]){
  const inner=t=>lid(t,s)
  patch(root,body,26,18,(a,b)=>{
   const pt=top(mix(end,1,a),s*mix(1,fraction(a),b))
   pt[0]-=s*.006*b*(1-a);pt[1]+=.002*b*(1-a)
   return pt
  })
  line(boot,piano,.003,inner)
  line(boot,piano,.003,t=>atEnd(s,t))
  span(boot,black,t=>atEnd(s,t),t=>liner(s,t))
  line(root,black,.014,t=>liner(s,t))
  line(root,black,.015,t=>screen(true,s*.976,t,-.018))
  const lip=t=>[s*Math.min(bay.w*.5,cut-.008),mix(floor,deck(1)-.047,t),bay.back-.036]
  span(root,trim,lip,t=>liner(s,t))
  span(root,trim,t=>lid(t,s),t=>{const a=lid(t,s);a[0]-=s*.021;a[1]-=.033;return a})
  if(lift)line(boot,trim,.016,t=>screen(true,s*.94,t,-.026))
 }
 const pivot=(group,v)=>{
  group.position.set(...v)
  for(const obj of group.children)obj.position.sub(group.position)
 }
 pivot(bonnet,hood(1,0,-.023))
 pivot(boot,lift?screen(true,0,1):edge(.5))
 for(const group of [...Object.values(groups),roof])combine(group)
 const struts={bonnet:[],boot:[]}
 const chrome=new T.MeshStandardMaterial({color:'#c1d0d5',metalness:.71,roughness:.2})
 function piston(key,base,end){
  const fixed=V(base),group=groups[key],moving=V(end).sub(group.position)
  const rod=add(links,new T.CylinderGeometry(.006,.006,1,9),chrome)
  const sleeve=add(links,new T.CylinderGeometry(.012,.012,1,9),black)
  const up=new T.Vector3(0,1,0)
  struts[key].push(t=>{
   rod.visible=sleeve.visible=t>.035
   const dest=moving.clone().applyQuaternion(group.quaternion).add(group.position)
   const vec=dest.clone().sub(fixed),l=vec.length()
   rod.quaternion.setFromUnitVectors(up,vec.normalize());sleeve.quaternion.copy(rod.quaternion)
   rod.position.copy(fixed).lerp(dest,.5);rod.scale.y=l
   sleeve.position.copy(fixed).lerp(dest,.736);sleeve.scale.y=l*.527
  })
 }
 for(const s of [-1,1]){
  piston('bonnet',hood(.68,s*.97,-.048),hood(.395,s*.934,-.035))
  if(lift)piston('boot',screen(true,s*.934,.155,-.044),screen(true,s*.934,.57,-.04))
  else piston('boot',liner(s*.94,.42),lid(.62,s*.945))
 }
 function set(key,t){
  const g=groups[key];if(!g)return
  if(key==='bonnet'||key==='boot'){
   g.rotation.x=(key==='bonnet'?1.22:lift?-1.82:-1.67)*t
   for(const fn of struts[key])fn(t)
  }else doors.set(key,t)
 }
 set('boot',0);set('bonnet',0)
 return {groups,bay,set,lift,fold:t=>inside.fold(t),cutaway(on){
  roof.visible=boot.visible=links.visible=!on
 },dispose:()=>inside.dispose()}
}
})()
