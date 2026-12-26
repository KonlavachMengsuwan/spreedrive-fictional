/* A single on-demand WebGL scene for the walkaround, overhead cutaway and
   packable props. The same objects are used for both views. */
;(()=>{
'use strict'
const T=THREE,V=T.Vector3,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),pi=Math.PI
const thumbs={}
window.inspectScene=function(el,spec,paint,events){
 const canvas=el.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.04,90),plan=new T.OrthographicCamera(-1,1,1,-1,.05,30)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.985
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.environment=studioEnvironment(renderer)
 const add=(o,x=0,y=0,z=0)=>{scene.add(o);o.position.set(x,y,z);return o}
 const hemi=add(new T.HemisphereLight('#fffef6','#b6c8dc',1.22))
 const sun=add(new T.DirectionalLight('#fff9ec',1.85),3,6,2)
 const fill=add(new T.DirectionalLight('#e5f5ff',.82),-4,2.4,-3)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-3.8,right:3.8,top:3.8,bottom:-3.8,far:16})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.008;sun.shadow.bias=-.0002
 const ground=add(new T.Mesh(new T.PlaneGeometry(19,19),new T.ShadowMaterial({opacity:.16,color:0x1d2b37})))
 ground.rotation.x=-pi/2;ground.receiveShadow=true
 const car=add(makeCar(spec,paint,'inspect')),rig=car.userData.inspect,bay=rig.bay
 const {width:W,length:L,height:H}=car.userData.dimensions
 const floor=document.createElement('canvas');floor.width=512;floor.height=256
 const ctx=floor.getContext('2d')
 for(const [w,h,b,op] of [[387,160,22,.31],[350,140,12,.54],[316,121,7,.79]]){
  ctx.filter='blur('+b+'px)';ctx.fillStyle='rgba(12,21,30,'+op+')';ctx.fillRect(256-w/2,128-h/2,w,h)
 }
 const shade=new T.CanvasTexture(floor)
 const shadow=add(new T.Mesh(new T.PlaneGeometry(L*1.32,W*1.52),new T.MeshBasicMaterial({map:shade,transparent:true,opacity:.96,depthWrite:false})),0,.006)
 shadow.rotation.x=-pi/2;shadow.rotation.z=pi/2
 const load=add(new T.Group()),assets=new Map()
 const highlight=add(new T.Box3Helper(new T.Box3(),0xd3ff62))
 highlight.material.depthTest=false;highlight.material.toneMapped=false;highlight.renderOrder=10;highlight.visible=false
 const border=add(new T.Group()),edging=new T.MeshBasicMaterial({color:'#dcff74',toneMapped:false})
 for(const s of [-1,1])for(const axis of ['x','z']){
  const line=new T.Mesh(new T.BoxGeometry(1,.003,1),edging);border.add(line);line.userData={axis,s}
 }
 const grid=add(new T.GridHelper(1,10,0xacc4d4,0xacc4d4))
 grid.material.transparent=true;grid.material.opacity=.23;grid.material.depthWrite=false
 let width=0,height=0,frame,closed=false,packing=false,overhead=false,selected=0,items=[],space=bay
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const poses={right:[1.58,.175,1,0,H*.49],home:[1.01,.285,1,0,H*.48],side:[-pi/2,.137,1,0,H*.49],rear:[pi,.177,1,0,H*.54],front:[0,.198,1,0,H*.5],top:[pi,pi/2-.001,1,0,H*.5],
  boot:[pi-.26,.264,1.36,L*.21,H*.57],bonnet:[-.39,.655,1.55,-L*.295,H*.565],all:[1.025,.382,1.105,0,H*.58],
  cargo:[pi-.17,.24,1.62,L*.33,bay.floor+.29],seats:[pi-.21,.194,1.62,L*.27,bay.floor+.32]}
 let [a,t,zoom,cz,cy]=poses.home,tween=null
 const state={},anchors={},parts=Object.keys(rig.groups)
 car.updateMatrixWorld(true)
 for(const key of parts){
  const g=rig.groups[key],centre=new T.Box3().setFromObject(g).getCenter(new V())
  if(key.length===2){centre.x=W*.494*(key[1]==='r'?1:-1);centre.y=H*.49}
  if(key==='boot'){centre.z=L*.5-.064;centre.y=bay.floor+.206}
  anchors[key]=g.worldToLocal(centre)
 }
 for(const key of [...parts,'seats'])state[key]={value:0,to:0}
 function animate(key,to,instant=false,delay=0){
  const s=state[key]
  if(!s||s.to===+to&&s.start&&!instant)return
  Object.assign(s,{from:s.value,to:+to,start:performance.now()+delay,duration:instant||reduce.matches?0:key==='seats'?835:620})
  redraw()
 }
 function view(id){
  const target=poses[id]
  if(!target)return
  const shortest=Math.atan2(Math.sin(target[0]-a),Math.cos(target[0]-a))
  tween={from:[a,t,zoom,cz,cy],to:[a+shortest,...target.slice(1)],start:performance.now()}
  redraw()
 }
 function transition(now){
  let active=false
  for(const [key,s] of Object.entries(state)){
   if(s.value===s.to)continue
   const f=s.duration?clamp((now-s.start)/s.duration,0,1):1
   s.value=f===1?s.to:s.from+(s.to-s.from)*f*f*(3-2*f)
   if(key==='seats')rig.fold(s.value)
   else rig.set(key,s.value)
   active=active||f<1
  }
  if(tween){
   const f=reduce.matches?1:clamp((now-tween.start)/565,0,1)
   ;[a,t,zoom,cz,cy]=tween.from.map((v,i)=>v+(tween.to[i]-v)*(1-(1-f)**3))
   if(f===1)tween=null
   else active=true
  }
  return active
 }
 function updateMarkers(){
  const nodes=el.querySelectorAll('[data-marker]')
  for(const node of nodes){
   const key=node.dataset.marker,g=rig.groups[key]
   const side=key.length===2
   const normal=side?(key[1]==='r'?1:-1)*Math.sin(a):(key==='bonnet'?1:-1)*Math.cos(a)
   const pos=g.localToWorld(anchors[key].clone()).project(camera)
   const x=(1+pos.x)*.5*width,y=(1-pos.y)*.5*height
   node.hidden=packing||normal<(side?.37:.16)&&t<1.26||x<20||y<21||x>width-20||y>height-21
   node.style.left=x+'px';node.style.top=y+'px'
  }
 }
 function draw(now){
  frame=0;if(closed)return
  const active=transition(now)
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  if(w!==width||h!==height){
   width=w;height=h;renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,2,Math.sqrt(2350000/(w*h))))
  }
  const ar=w/h
  if(overhead){
   // Reserve the upper corners for the view switch on short screens.
   const margin=Math.max(0,Math.min(.2,47/h-.098))
   const vert=Math.max((space.d+.46)/(1-margin),(W+.22)/ar),z=bay.back-space.d*.5-vert*margin*.5
   Object.assign(plan,{left:-ar*vert*.5,right:ar*vert*.5,top:vert*.5,bottom:-vert*.5})
   plan.position.set(0,8,z);plan.up.set(0,0,-1);plan.lookAt(0,bay.floor,z);plan.updateProjectionMatrix()
  }else{
   camera.aspect=ar
   const yaw=Math.abs(Math.sin(a)),ft=Math.abs(Math.cos(a)),cs=Math.cos(t),st=Math.sin(t)
   const open=Math.max(...parts.filter(k=>k.length===2).map(k=>state[k].value))
   const lid=state.boot.value,bon=state.bonnet.value
   const len=L+lid*(rig.lift?.74:.22),wid=W+.22+open*1.51
   const dx=Math.max(len*yaw+wid*ft*.85,wid*ft+.2,Math.hypot(L,W)*.77)
   const dy=(H+.25+Math.max(lid*.51,bon*.25))*cs+(len*ft+wid*yaw)*st*.83
   const distance=(Math.max(dx/(ar*.88),dy/.85)/(2*Math.tan(camera.fov*pi/360))+.18*L)/zoom
   const z=cz+lid*.26*Math.max(0,2-zoom),y=cy+.16*lid
   camera.position.set(Math.sin(a)*cs*distance,y+st*distance,z-Math.cos(a)*cs*distance)
   camera.lookAt(0,y,z);camera.updateProjectionMatrix()
  }
  renderer.render(scene,overhead?plan:camera)
  updateMarkers()
  if(active)redraw()
 }
 function redraw(){if(!frame&&!closed)frame=requestAnimationFrame(draw)}
 const observer=new ResizeObserver(redraw);observer.observe(canvas)
 function luggage(list,uid,area){
  selected=uid;items=list;space=area
  load.position.set(0,bay.floor+.009,bay.back-space.d/2)
  grid.position.copy(load.position);grid.position.y-=.003;grid.scale.set(space.w,1,space.d)
  border.position.copy(load.position)
  for(const m of border.children){
   const {axis,s}=m.userData
   m.scale.set(axis==='x'?.009:space.w,1,axis==='z'?.009:space.d)
   m.position[axis]=s*(axis==='x'?space.w:space.d)/2
  }
  for(const [id,m] of assets)if(!list.some(o=>o.uid===id)){m.userData.dispose();load.remove(m);assets.delete(id)}
  highlight.visible=false
  for(const o of list){
   let m=assets.get(o.uid)
   if(!m){
    m=ShowCargo.mesh(o);assets.set(o.uid,m);load.add(m)
    m.traverse(obj=>{if(obj.isMesh)obj.userData.uid=o.uid})
   }
   m.rotation.y=o.rot?pi/2:0
   m.position.set(o.x,o.y,o.z)
   if(o.uid===uid&&packing){
    const {w,d,h}=ShowCargo.size(o)
    const v=m.position.clone().add(load.position)
    highlight.box.min.copy(v).add(new V(-w/2,0,-d/2))
    highlight.box.max.copy(v).add(new V(w/2,h,d/2))
    highlight.visible=true
   }
  }
  redraw()
 }
 function mode(pack,planView){
  packing=pack;overhead=pack&&planView
  rig.cutaway(overhead);grid.visible=border.visible=overhead
  highlight.visible=pack&&!!selected
  if(overhead)tween=null
  else view(pack?'cargo':'home')
  redraw()
 }
 // Generate only once per page. Each tile is a view of the real packing model.
 function thumbnails(){
  if(thumbs.large)return thumbs
  const preview=new T.Scene(),cam=new T.OrthographicCamera(-1,1,.72,-.72,.01,20)
  preview.environment=scene.environment;preview.add(hemi.clone(),fill.clone(),sun.clone())
  preview.children.forEach(o=>o.castShadow=false)
  renderer.setDrawingBufferSize(152,110,1)
  for(const type of ShowCargo.types){
   const m=ShowCargo.mesh(type);preview.add(m)
   const r=Math.max(type.w,type.d,type.h)*.8
   cam.position.set(2,2.63,2.83);cam.zoom=(type.id==='custom'?.76:.85)/r;cam.lookAt(0,type.h*.5,0);cam.updateProjectionMatrix()
   renderer.render(preview,cam);thumbs[type.id]=canvas.toDataURL()
   preview.remove(m);m.userData.dispose()
  }
  width=height=0;redraw();return thumbs
 }
 const pointers=new Map(),ray=new T.Raycaster(),plane=new T.Plane(new V(0,1,0),-bay.floor)
 let drag=null,press=null
 function cursor(e){
  const r=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),overhead?plan:camera)
  return ray.ray.intersectPlane(plane,new V())
 }
 function magnify(ratio){if(overhead)return;tween=null;zoom=clamp(zoom*ratio,.64,2.82);redraw()}
 const gap=()=>{const [m,n]=pointers.values();return Math.hypot(m.clientX-n.clientX,m.clientY-n.clientY)}
 canvas.onpointerdown=e=>{
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId,e);tween=null
  if(!packing){press=pointers.size===1?e:null;return}
  const point=cursor(e),hit=ray.intersectObject(load,true)[0]
  if(pointers.size>1||!hit){drag=null;return}
  const id=hit.object.userData.uid,item=items.find(i=>i.uid===id)
  if(!item)return
  events.select(id)
  if(overhead&&point)drag={id,x:item.x-point.x,z:item.z-point.z}
 }
 canvas.onpointermove=e=>{
  const before=pointers.get(e.pointerId);if(!before)return
  if(press&&Math.hypot(e.clientX-press.clientX,e.clientY-press.clientY)>5)press=null
  if(pointers.size>1){
   const g=gap();pointers.set(e.pointerId,e);magnify(gap()/Math.max(g,1));return
  }
  if(overhead&&drag){
   const pos=cursor(e);if(pos)events.move(drag.id,{x:pos.x+drag.x,z:pos.z+drag.z})
  }else if(!overhead){
   a-=(e.clientX-before.clientX)*.009;t=clamp(t+(e.clientY-before.clientY)*.007,.03,1.568);redraw()
  }
  pointers.set(e.pointerId,e)
 }
 function release(e){
  pointers.delete(e.pointerId);drag=null;press=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=release
 canvas.onpointerup=e=>{
  const hitTest=!packing&&press?.pointerId===e.pointerId
  release(e)
  if(hitTest){
   cursor(e)
   let o=ray.intersectObject(car,true)[0]?.object
   while(o&&o.parent!==car)o=o.parent
   const k=parts.find(k=>rig.groups[k]===o)
   if(k)events.part(k)
  }
 }
 canvas.onwheel=e=>{if(!e.ctrlKey&&!overhead){e.preventDefault();magnify(Math.exp(-e.deltaY*.0012))}}
 canvas.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'),z=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
  if(overhead){
   const item=items.find(i=>i.uid===selected)
   if(item)events.move(selected,{x:item.x+x*.03,z:item.z+z*.03})
  }else{tween=null;a+=x*.13;t=clamp(t-z*.097,.03,1.568);redraw()}
 }
 return {bay,parts,view,mode,animate,magnify,thumbnails,luggage,dispose(){
  closed=true;observer.disconnect();cancelAnimationFrame(frame)
  for(const m of assets.values())m.userData.dispose()
  car.userData.dispose();sun.shadow.dispose();scene.environment.dispose();shade.dispose()
  for(const o of [ground,shadow,highlight,grid,...border.children]){o.geometry.dispose();o.material.dispose()}
  renderer.dispose();renderer.forceContextLoss()
 }}
}
})()
