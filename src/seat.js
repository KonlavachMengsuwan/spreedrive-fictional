;(()=>{
'use strict'
const {abs,min,max,cos,sin,PI}=Math
const clip=(v,l,h)=>Math.max(l,Math.min(h,v))
const ico={
 seat:'M6 3a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM3 8l2 9a3 3 0 0 0 3 2h8M7 8l2 6h8l4 6M10 7l2 3h4',
 screen:'M3 4h18v13H3zM8 21h8m-4-4v4M7 9h4v4H7zm8 0h2m-2 4h2',
 quiet:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 close:'M6 6l12 12M6 18 18 6'
}
const icon=k=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+ico[k]+'"/></svg>'
const btn=(k,name,key)=>'<button data-seat="'+k+'" title="'+name+' ('+key+')" aria-label="'+name+' ('+key+')">'+icon(k)+'<span>'+name+'</span></button>'
function makeSeat(ui,renderer,environment,spec,paint,isPaused){
 const view=renderer.domElement,profile=interiorProfile(spec),model=buildCabin(spec,paint,profile,environment)
 const slot='spree.fiction.41.seat.1.'+(spec.id||profile.key)
 const prefs={height:0,distance:0,width:0,pitch:0}
 try{
  const prev=JSON.parse(localStorage.getItem(slot))
  for(const key in prefs)if(Number.isFinite(prev?.[key]))prefs[key]=prev[key]
 }catch{}
 const guided=ui.classList.contains('dd-mode')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let active=false,drag=null,mode=0,look=0,dip=0,last=0,returnAt=0,clean=false,stopped=true
 let tap=null,portraitGlance=false,glance=0
 const cleanup=[]
 const on=(t,k,f,opt)=>{t.addEventListener(k,f,opt);cleanup.push(()=>t.removeEventListener(k,f,opt))}
 const dock=document.createElement('div'),menu=document.createElement('div')
 dock.className='cab-dock';menu.className='cab-seat';menu.hidden=true
 dock.innerHTML=btn('screen','Display','B')+btn('seat','Seat','I')+btn('quiet','Focus','U')
 const ranges=[['height','Eye height',-4,5,'cm'],['distance','Seat distance',-4,10,'cm'],['width','Field of view',-9,11,'°'],['pitch','View tilt',-5,10,'°']]
 menu.innerHTML='<header><b>Driver position</b><button data-seat="close" aria-label="Close seat settings">'+icon('close')+'</button></header>'+
  ranges.map(([k,label,min,max])=>'<label>'+label+'<output data-read="'+k+'"></output><input type="range" min="'+min+'" max="'+max+'" step="1" data-adjust="'+k+'"></label>').join('')+
  '<p>Hold the arrow keys or drag to look around. Release the keys to return. Home or a double-tap faces forward. Tap the centre screen or use B to change pages.</p><footer><button data-seat="default">Reset seat</button><button data-seat="done">Done</button></footer>'
 ui.append(dock,menu)
 const by=k=>ui.querySelector('[data-seat="'+k+'"]')
 const buttons=()=>{by('seat').setAttribute('aria-expanded',String(!menu.hidden));by('quiet').setAttribute('aria-pressed',String(clean))}
 function labels(){
  for(const [k,,lo,hi,u] of ranges){
   const el=menu.querySelector('[data-adjust="'+k+'"]')
   const v=prefs[k]=clip(prefs[k],lo,hi)
   el.value=v
   menu.querySelector('[data-read="'+k+'"]').value=(v>0?'+':'')+v+(u==='cm'?' ':'')+u
  }
  buttons()
 }
 function save(){try{localStorage.setItem(slot,JSON.stringify(prefs))}catch{}}
 function recenter(){glance=look=dip=0;drag=null;portraitGlance=false}
 function page(next){
  mode=next
  const label='Display (B) · '+['Navigation','Handling','Vehicle'][mode]
  by('screen').title=label
  by('screen').setAttribute('aria-label',label)
 }
 function change(name){
  if(isPaused()||!active)return
  if(name==='seat')menu.hidden=!menu.hidden
  if(name==='close'||name==='done')menu.hidden=true
  if(name==='default'){for(const k in prefs)prefs[k]=0;recenter();save();labels()}
  if(name==='quiet'){
   menu.hidden=true;clean=!clean;ui.classList.toggle('cab-focus',clean)
   by('quiet').querySelector('span').textContent=clean?'Controls':'Focus'
   by('quiet').setAttribute('aria-label',clean?'Show controls (U)':'Focus (U)')
  }
  if(name==='screen'){
   page((mode+1)%3)
   if(model.camera.aspect<1&&stopped){look=.37;dip=.14;returnAt=0;portraitGlance=true}
  }
  buttons()
 }
 labels();page(0)
 for(const b of [...dock.children,...menu.querySelectorAll('button')])b.onclick=()=>change(b.dataset.seat)
 on(menu,'input',e=>{prefs[e.target.dataset.adjust]=+e.target.value;labels();save()})
 on(window,'keydown',e=>{
  if(!active||isPaused()||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  const k={KeyB:'screen',KeyI:'seat',KeyU:'quiet'}[e.code]
  if(k){e.preventDefault();change(k)}
 },true)
 const locate=e=>{
  const r=view.getBoundingClientRect()
  return model.hit((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
 }
 on(view,'pointerdown',e=>{
  if(!active||isPaused()||drag)return
  view.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,look,dip,travel:0}
 })
 on(view,'pointermove',e=>{
  if(!active||isPaused())return
  if(!drag){view.style.cursor=locate(e)?'pointer':'grab';return}
  if(e.pointerId!==drag.id)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  drag.travel=max(drag.travel,Math.hypot(x,y))
  if(drag.travel<5)return
  portraitGlance=false
  const k=2.2/max(430,min(innerHeight,innerWidth))
  look=clip(drag.look-x*k,-1.23,1.35);dip=clip(drag.dip-y*k,-.23,.57)
  view.style.cursor='grabbing'
 })
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(view,event,e=>{
  if(drag?.id!==e.pointerId)return
  if(event==='pointerup'&&drag.travel<5){
   const q=locate(e)
   if(q){
    const circle=profile.media==='round',split=circle?.09:.147
    if(q.y>(circle?.75:profile.media==='radio'?.73:.79))page(q.x<.5-split?0:q.x>.5+split?2:1)
    else page((mode+1)%3)
   }else if(e.pointerType==='touch'){
    if(tap&&e.timeStamp-tap.t<385&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<27){recenter();tap=null}
    else tap={x:e.clientX,y:e.clientY,t:e.timeStamp}
   }
  }
  drag=null;returnAt=last+.9;view.style.cursor='grab'
 })
 on(view,'dblclick',e=>{if(active&&!locate(e))recenter()})
 function show(open){
  active=open;ui.classList.toggle('in-seat',open)
  if(!open){
   recenter();menu.hidden=true;clean=false;ui.classList.remove('cab-focus')
   by('quiet').querySelector('span').textContent='Focus';by('quiet').setAttribute('aria-label','Focus (U)')
   view.style.cursor='';buttons()
  }
 }
 function frame(cam,s,pan){
  const dt=clip(s.time-last,0,.15)
  if(s.time<last||portraitGlance&&cam.aspect>=1)recenter()
  last=s.time;stopped=abs(s.speed)<.5
  if(!drag&&abs(s.speed)>1&&last>returnAt){
   const fade=reduced?0:Math.exp(-dt*5.7)
   look*=fade;dip*=fade
  }
  const portrait=cam.aspect<1,veryWide=cam.aspect>1.92
  const rest=portrait?.213:veryWide?.157:.167
  const seatZ=prefs.distance/100,seatY=prefs.height/100
  const fov=clip(55+prefs.width+min(28,max(0,1.48-cam.aspect)*28),46,91)
  const lean=reduced?0:s.roll*.38
  const fore=reduced?0:s.pitch*.53
  const vertical=reduced?0:min(1,abs(s.speed)/41)*(.0009*sin(s.trip*1.94)+.00065*cos(s.trip*.51))
  const swing=s.shoulder||0
  // Keep the outside world and the cabin aligned. A dedicated shoulder
  // check takes precedence over a side glance while Z or X is active.
  glance=clip(look+pan.yaw,-1.55,1.55)
  const pitch=rest+clip(dip+pan.pitch,-.35,.57)+prefs.pitch*PI/180-min(1,abs(swing))*.095
  const centered=glance+(portrait?.084:.06)
  const yaw=swing+centered*(1-min(1,abs(swing)))
  const ox=lean*.29,oy=seatY+vertical,oz=seatZ+fore*.49-min(1,abs(swing))*.16
  const lateral=-model.offset+ox,forward=.065-oz
  cam.position.set(s.x+cos(s.h)*forward-sin(s.h)*lateral,profile.seat+oy,s.z+sin(s.h)*forward+cos(s.h)*lateral)
  cam.rotation.set(-pitch+fore,-PI*.5-s.h-yaw,lean,'YXZ')
  const eye=model.camera
  eye.position.set(ox,oy,oz);eye.rotation.set(-pitch,-yaw,lean*.41,'YXZ')
  if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
  if(eye.fov!==fov||eye.aspect!==cam.aspect){eye.fov=fov;eye.aspect=cam.aspect;eye.updateProjectionMatrix()}
 }
 function render(s){
  if(!active)return
  const alert=guided&&ui.querySelector('.dd-tip')?.dataset.kind!=='quiet'
  ui.classList.toggle('cab-alert',!!alert)
  model.update({...s,mode})
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.clearDepth();renderer.render(model.scene,model.camera)}
  finally{renderer.autoClear=clear}
 }
 function dispose(){show(false);cleanup.forEach(f=>f());model.dispose();menu.remove();dock.remove()}
 return {show,render,frame,recenter,dispose,get look(){return glance}}
}
window.makeSeat=makeSeat
})()
