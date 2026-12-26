;(()=>{
const T=THREE
const paint=['#f5cb26','#d95342','#2479c1','#75835c','#e8ebee','#8994a1','#252b34','#bf9666','#9280bd']
window.PAINTS=paint
window.initialColor=c=>{
 const k=c.brand+' '+c.model
 const order={'Brannic Hochgrat':5,'Brannic Deck':4,'Jorven Eiland':3,'Jorven Kuppel':6,'Ostmere Fracht':5,'Lumori Fenn':0,'Brannic Kabel':3,'Ostmere Takt':2,'Talveri Kip':1,'Kielwen Wolke':4,'Polvane Kamm':8,'Jorven Arie':7,'Notenau Fluss':2}
 let n=0;for(let s of k)n+=s.charCodeAt(0)
 return paint[order[k]??n%9]
}
window.Studio=function(element,small=false){
 const renderer=new T.WebGLRenderer({canvas:element,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.04,100)
 scene.environment=window.studioEnvironment(renderer)
 const add=(o,x,y,z)=>{scene.add(o);o.position.set(x,y,z);return o}
 add(new T.HemisphereLight(0xfffcf8,0xcad3ec,1.23),0,1,0)
 add(new T.DirectionalLight('#fff8e9',1.14),4.3,5.6,-1.7)
 add(new T.DirectionalLight('#e4f6ff',.92),-4,3.8,1.4)
 const floor=document.createElement('canvas'); floor.width=512;floor.height=256
 const ctx=floor.getContext('2d')
 for(const [w,h,b,op] of [[384,146,23,.32],[335,134,14,.62],[295,114,10,.83]]){
  ctx.filter='blur('+b+'px)';ctx.fillStyle='rgba(10,18,24,'+op+')';ctx.fillRect(256-w/2,128-h/2,w,h)
 }
 const shadeTex=new T.CanvasTexture(floor)
 const shadow=add(new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadeTex,transparent:true,depthWrite:false})),0,.006,0)
 shadow.rotation.x=-Math.PI/2;shadow.rotation.z=Math.PI/2
 let current=null,l=4,w=1.8,h=1.5,ang=.91,tilt=.20,zoom=1,raf=0,frame=null
 function draw(){
  if(!current)return
  let vw=element.clientWidth,vh=element.clientHeight
  if(!vw||!vh)return
  const ar=vw/vh,sc=small?1:Math.min(devicePixelRatio||1,2,Math.sqrt(2350000/(vw*vh)))
  if(Math.abs(renderer.domElement.width-vw*sc)>1||Math.abs(renderer.domElement.height-vh*sc)>1) renderer.setDrawingBufferSize(vw,vh,sc)
  camera.aspect=ar
  let dim=Math.hypot(w,l)
  let dx=Math.abs(Math.sin(ang))*l+Math.abs(Math.cos(ang))*w
  const alone=small?.93:.81
  const hfov=Math.tan(camera.fov*Math.PI/360)
  const horizontal=(.82*dim+.18*dx)/(ar*alone)
  const vertical=(Math.cos(tilt)*h+Math.sin(tilt)*dim*.79)/(small?.87:vw<490?.65:.68)
  let r=(Math.max(horizontal,vertical)/(2*hfov)+.23*w)/zoom
  let y=h*.42
  camera.position.set(Math.sin(ang)*Math.cos(tilt)*r,y+Math.sin(tilt)*r,-Math.cos(ang)*Math.cos(tilt)*r)
  camera.lookAt(0,y,0);camera.updateProjectionMatrix()
  camera.projectionMatrix.elements[9]=small?0:vw<500?.067:.06
  renderer.render(scene,camera)
 }
 function show(spec,color){
  if(current){scene.remove(current);current.userData.dispose?.()}
  current=makeCar(spec,color,false);scene.add(current)
  const d=current.userData.dimensions;l=d.length;w=d.width;h=d.height
  shadow.scale.set(l*1.35,w*1.55,1)
  cancelAnimationFrame(raf)
  ang=small?.965:.92;tilt=small?.19:.19;zoom=1;draw()
 }
 function view(to){
  const [a,t]=({front:[0,.12],side:[Math.PI/2,.095],rear:[Math.PI,.15],top:[1.57,1.42],reset:[.92,.19]})[to]
  let start=performance.now(),from=ang,el=tilt,z=zoom,delta=Math.atan2(Math.sin(a-from),Math.cos(a-from))
  cancelAnimationFrame(raf)
  function step(now){
   let q=Math.min(1,(now-start)/395);if(matchMedia('(prefers-reduced-motion: reduce)').matches)q=1
   const f=1-(1-q)**3
   ang=from+delta*f;tilt=el+(t-el)*f;zoom=z+(1-z)*f;draw();if(q<1)raf=requestAnimationFrame(step)
  }
  raf=requestAnimationFrame(step)
 }
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n)),pointer=new Map()
 const gap=()=>{const [a,b]=pointer.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 function redraw(){if(!frame)frame=requestAnimationFrame(()=>{frame=null;draw()})}
 if(!small){
  new ResizeObserver(redraw).observe(element)
  element.onpointerdown=e=>{cancelAnimationFrame(raf);element.focus({preventScroll:true});element.setPointerCapture(e.pointerId);pointer.set(e.pointerId,e)}
  element.onpointermove=e=>{
   let prev=pointer.get(e.pointerId)
   if(!prev)return
   if(pointer.size>=2){const g=gap();pointer.set(e.pointerId,e);zoom=clamp(zoom*gap()/Math.max(g,1),.7,1.94)}
   else {ang-=(e.clientX-prev.clientX)*.009;tilt=clamp(tilt+(e.clientY-prev.clientY)*.007,.035,1.49);pointer.set(e.pointerId,e)}
   redraw()
  }
  element.onpointercancel=element.onlostpointercapture=element.onpointerup=e=>pointer.delete(e.pointerId)
  element.addEventListener('wheel',e=>{if(e.ctrlKey||Math.abs(e.deltaY)<.1||document.activeElement!==element&&!element.closest('.full'))return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.7,1.94);redraw()},{passive:false})
  element.onkeydown=e=>{
   if(!e.key.startsWith('Arrow'))return
   e.preventDefault();if(e.key==='ArrowRight')ang+=.15;if(e.key==='ArrowLeft')ang-=.15;if(e.key==='ArrowUp')tilt=clamp(tilt+.09,.035,1.5);if(e.key==='ArrowDown')tilt=clamp(tilt-.09,.035,1.5)
   redraw()
  }
 }
 return {show,draw,view,paint(color){current.userData.paint(color);draw()},zoom(add){zoom=clamp(zoom+add,.7,1.94);draw()}}
}
})()
