/* A compact, fictional route through Berlin. Distances are in metres, simulation time in seconds.
   Physics, traffic and intervention rules are illustrative. No vehicle telemetry or map service. */
;(function () {
'use strict'
const icons={
 return:'M19 12H5M12 5l-7 7 7 7',
 cam:'M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 pause:'M8 5v14 M16 5v14',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 rain:'M6 15a4 4 0 0 1-1-8 6 6 0 0 1 11-1 5 5 0 1 1 2 9H6M7 18l-1 3m6-3-1 3m6-3-1 3',
 night:'M19 16A9 9 0 0 1 8 3a9 9 0 1 0 11 13zM18 3v6m-3-3h6',
 traffic:'M5 8l2-5h10l2 5 2 2v7H3v-7zM5 8h14M6 12h2m8 0h2M6 17v3m12-3v3',
 up:'M5 15l7-7 7 7',dn:'M5 9l7 7 7-7',lt:'M15 5l-7 7 7 7',rt:'M9 5l7 7-7 7',go:'M12 21V4m-7 7 7-7 7 7',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6M19 6q6 6 0 12', mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m-6 0 6-6',
 alert:'M12 2L2 20H22zM12 8v5m0 3v1',ok:'M20 6L9 17l-5-5',flag:'M5 21V4l7-1 7 2v9l-7-2-7 1',
}
const svg=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[id]+'"/></svg>'
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),lerp=(x,y,k)=>x+(y-x)*k,pi=Math.PI
const END=800, RIGHT=1.89
const curve=s=>7*Math.cos(s*.021)-7+11*Math.sin(s*.013)
const tangent=s=>Math.atan(-.147*Math.sin(.021*s)+.143*Math.cos(.013*s))
const limits=[[0,50],[165,30],[327,50],[591,30]]
const limitAt=s=>s>=591?30:s>=327?50:s>=165?30:50
const way=s=>s<150?'Alexanderplatz':s<326?'Spandauer Straße':s<432?'Spreeufer':s<595?'Museumsinsel':s<729?'Unter den Linden':'Pariser Platz'
const button=(id,icon,label,desc)=>'<button data-dd="'+id+'" title="'+desc+'" aria-label="'+desc+'">'+svg(icon)+'<span>'+label+'</span></button>'
function startDrive(root,spec,paint,onExit){
 const T=window.THREE
 let disposed=false,frame=0,last=0,mode=0,weather=0,traffic=1,paused=false,finished=false,audio=null,sound=false
 let seed=13493696
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rand()*a.length)]
 const ui=document.createElement('section')
 ui.className='dd-mode'
 ui.innerHTML=`
 <canvas class="dd-scene" aria-label="Driving practice in a fictional Berlin cityscape"></canvas>
 <div class="dd-fade"></div>
 <div class="dd-top">
  <div class="dd-title dd-metal">${button('exit','return','','End drive')}<div><small>BERLIN · PRACTICE</small><strong data-el="name"></strong></div></div>
  <div class="dd-switch dd-metal">
  ${button('weather','sun','Clear','Change weather')}${button('traffic','traffic','Normal','Change traffic')}${button('camera','cam','Chase','Change view (C)')}${button('sound','mute','','Engine audio')}${button('pause','pause','','Pause (P)')}
  </div>
 </div>
 <div class="dd-route dd-metal">
   <div><b data-el="location"></b><span data-el="left"></span></div>
   <div class="dd-meter"><div data-el="bar"></div></div>
 </div>
 <div class="dd-bottom">
  <div class="dd-gauge dd-metal">
   <div class="dd-limit" data-el="limit">50</div>
   <div class="dd-velocity"><b data-el="speed">0</b><div><span data-el="gear">D</span><small>km/h</small></div></div>
   <div class="dd-tach"><span data-el="tach"></span></div>
  </div>
  <div class="dd-tip dd-metal" data-el="coach"><i data-el="glyph"></i><div><b data-el="advice"></b><span data-el="detail"></span></div></div>
  <div class="dd-status dd-metal"><div><b data-el="clean">0</b><small>Good stops</small></div><div><b data-el="warnings">0</b><small>Interventions</small></div></div>
 </div>
 <div class="dd-controls"><span><kbd>W</kbd> Drive</span><span><kbd>S</kbd> Brake</span><span><kbd>A</kbd><kbd>D</kbd> Steer</span><span><kbd>← ↑ ↓ →</kbd> Look</span><span><kbd>Space</kbd> Hard brake</span><span><kbd>P</kbd> Pause</span></div>
 <div class="dd-touch"><div>${button('lt','lt','','Steer left')}${button('rt','rt','','Steer right')}</div><div>${button('dn','dn','Brake','Brake')}${button('up','up','Drive','Accelerate')}</div></div>
 <div class="dd-overlay" hidden><div class="dd-dialog"><small>BERLIN · 800 M PRACTICE ROUTE</small><h2 data-el="dialogtitle"></h2><p data-el="report"></p><div data-el="recap" class="dd-recap"></div>
 <p class="dd-notice">Fictional route and vehicle performance. Bend assist and emergency braking are active.</p>
 <div class="dd-actions"><button data-dd="resume">Resume</button><button data-dd="restart">Restart</button><button data-dd="leave">End drive</button></div>
 </div></div>`
 root.append(ui)
 const el=n=>ui.querySelector('[data-el="'+n+'"]'),btn=n=>ui.querySelector('[data-dd="'+n+'"]')
 const uiEls=Object.fromEntries(Array.from(ui.querySelectorAll('[data-el]'),e=>[e.dataset.el,e]))
 const set=(n,v)=>{const a=uiEls[n];if(a.textContent!==String(v))a.textContent=String(v)}
 const title=[spec.brand,spec.model].filter(Boolean).join(' ')
 set('name',title)
 let renderer
 try{renderer=new T.WebGLRenderer({canvas:ui.querySelector('canvas'),antialias:true,powerPreference:'high-performance'})}
 catch{
   ui.querySelector('.dd-overlay').hidden=false
   set('dialogtitle','3D is unavailable');set('report','Try a WebGL-enabled browser to use driving practice.')
   btn('restart').hidden=btn('resume').hidden=true
   btn('leave').onclick=()=>onExit(null)
   return ()=>ui.remove()
 }
 const sunOffset=new T.Vector3(22,63,38)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.08,460)
 const hemi=new T.HemisphereLight('#edf6ff','#d7bb96',1.78),sun=new T.DirectionalLight('#fff0cb',2.24)
 // A tightly cropped sun frustum concentrates the shadow map around the driving lane.
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const mapSize=window.matchMedia('(pointer:coarse)').matches?768:1536
 sun.castShadow=true;sun.shadow.mapSize.set(mapSize,mapSize)
 Object.assign(sun.shadow.camera,{left:-25,right:25,bottom:-33,top:33,near:.5,far:147})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.042;sun.shadow.bias=-.00022
 scene.add(hemi,sun,sun.target)
 // Small repeatable random field for weather and surface detail, independent of NPC timing.
 let grainSeed=1917248
 const grit=()=>((grainSeed=Math.imul(grainSeed,1664525)+1013904223>>>0)/4294967296)
 const cloudData=new Uint8Array(256*256)
 for(let i=0;i<cloudData.length;i++)cloudData[i]=grit()*255
 const clouds=new T.DataTexture(cloudData,256,256,T.RedFormat)
 clouds.wrapS=clouds.wrapT=T.RepeatWrapping
 clouds.minFilter=clouds.magFilter=T.LinearFilter;clouds.needsUpdate=true
 const sky=new T.Mesh(new T.SphereGeometry(425,24,16),new T.ShaderMaterial({
  uniforms:{high:{value:new T.Color()},low:{value:new T.Color()},clouds:{value:clouds},clock:{value:0},mood:{value:0}},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   varying vec3 dir;uniform vec3 high,low;uniform sampler2D clouds;uniform float clock,mood;
   float n(vec2 p){return texture2D(clouds,p/256.).r;}
   void main(){
    vec3 v=normalize(dir);float t=smoothstep(-.075,.42,v.y);
    vec3 col=mix(low,high,pow(t,.72));
    vec2 p=v.xz*1.72/max(.053,v.y+.035)+vec2(clock*.013+83.,-18.);
    float f=.49*n(p)+.25*n(2.07*p)+.14*n(4.21*p)+.08*n(8.67*p)+.04*n(17.4*p);
    float cover=smoothstep(.462,.706,f)*smoothstep(.005,.145,v.y);
    float shine=pow(max(0.,dot(v,normalize(vec3(.25,.23,-1.)))),27.);
    if(mood>1.5){
     col+=vec3(.039,.039,.058)*cover;
     float star=step(.994,n(floor(v.xy*350.)+.5))*smoothstep(.09,.28,v.y);
     col+=star*.43;
    }else if(mood>.5){
     col*=1.23-cover*.44;
    }else{
     col=mix(col,mix(vec3(.65,.77,.91),vec3(1.,.992,.954),smoothstep(.5,.71,f)),cover*.96);
     col+=shine*vec3(.22,.172,.12);
    }
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=10;scene.add(sky)
 scene.fog=new T.FogExp2(0xd0e1e9,.008)
 const mcache=new Map(),gcache=new Map(),textures=new Map(),bins=new Map(),renderBatches=[]
 const mat=(c,lit=true)=>{
  if(c?.isMaterial)return c
  const k=c+' '+lit
  if(!mcache.has(k))mcache.set(k,lit?new T.MeshLambertMaterial({color:c}):new T.MeshBasicMaterial({color:c}))
  return mcache.get(k)
 }
 const flat=c=>mat(c,false)
 const geo=(type,fn)=>{if(!gcache.has(type))gcache.set(type,fn());return gcache.get(type)}
 const cube=geo('cube',()=>new T.BoxGeometry()),plane=geo('plane',()=>new T.PlaneGeometry()),blob=geo('leaf',()=>new T.DodecahedronGeometry(1,0))
 const drum=(r=1,n=10)=>geo('c'+r+','+n,()=>new T.CylinderGeometry(r,1,1,n))
 const stock=(g,c,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>{
  const segment=Math.floor(-z/72), key=segment+':'+g.id+':'+(c?.isMaterial?c.id:'lit')
  if(!bins.has(key))bins.set(key,{g,m:c?.isMaterial?c:null,segment,data:[]})
  bins.get(key).data.push([x,y,z,w,h,d,ry,rx,rz,c])
 }
 const box=(x,y,z,w,h,d,c,ry=0,rx=0,rz=0)=>stock(cube,c,x,y,z,w,h,d,ry,rx,rz)
 const cyl=(x,y,z,r,h,c,r2=1,n=10)=>stock(drum(r2,n),c,x,y,z,r,h,r)
 const orb=(x,y,z,w,h,d,c)=>stock(blob,c,x,y,z,w,h,d)
 function batch(){
  const helper=new T.Object3D(),white=mat('#ffffff'),color=new T.Color()
  for(const bin of bins.values()){
   const {g,m,data,segment}=bin,mesh=new T.InstancedMesh(g,m||white,data.length)
   data.forEach(([x,y,z,w,h,d,ry,rx,rz,c],i)=>{
    helper.position.set(x,y,z);helper.scale.set(w,h,d);helper.rotation.set(rx,ry,rz,'YXZ');helper.updateMatrix()
    mesh.setMatrixAt(i,helper.matrix);if(!m)mesh.setColorAt(i,color.set(c))
   })
   mesh.castShadow=!m||m.isMeshLambertMaterial&&m.alphaTest>0
   mesh.receiveShadow=!m||m.isMeshLambertMaterial
   mesh.userData.s=segment*72+36;scene.add(mesh);renderBatches.push(mesh)
  }
  bins.clear()
 }
 function texture(id,w,h,draw,options={}){
  if(textures.has(id))return textures.get(id)
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const m=new T.MeshBasicMaterial({map:tex,...options})
  textures.set(id,m);return m
 }
 function lettering(text,bg='#15354d',fg='#ffffff'){
  return texture(text,512,112,(c,w,h)=>{
   c.fillStyle=bg;c.fillRect(0,0,w,h);c.lineWidth=5;c.strokeStyle=fg;c.strokeRect(5,5,w-10,h-10)
   c.font='bold 67px Arial';c.textAlign='center';c.fillStyle=fg
   if(text==='U'){c.save();c.scale(4,1);c.fillText('U',64,80);c.restore()}
   else c.fillText(text,w/2,80,w-34)
  })
 }
 const shade=texture('shadow',128,128,c=>{
  const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'rgba(9,18,26,.76)');g.addColorStop(.58,'rgba(9,18,26,.44)');g.addColorStop(1,'rgba(9,18,26,0)');c.fillStyle=g;c.fillRect(0,0,128,128)
 },{transparent:true,depthWrite:false})
 const glow=texture('glow',128,128,c=>{
  const g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#ffecaa');g.addColorStop(.31,'#ffcd743a');g.addColorStop(1,'#ffbd6500');c.fillStyle=g;c.fillRect(0,0,128,128)
 },{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.2})
 // Vary the pool around each streetlamp with the current weather.
 const spill=texture('spill',256,256,(c,w,h)=>{
   const g=c.createRadialGradient(122,129,2,128,128,127)
   g.addColorStop(0,'#ffdea2bb');g.addColorStop(.52,'#f8b7654f');g.addColorStop(1,'#ffc67800')
   c.fillStyle=g;c.fillRect(0,0,w,h)
 },{transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending})
 const lane='#ecf1ee',rail='#3d4d52'
 const road=mat('#575d63'),lantern=flat('#fff1bd')
 const signals=[114,369,532,729].map((s,i)=>({s,offset:[0,7,13,3][i],lamps:[],type:'signal',stop:s-7}))
 const crossings=[45,267,624].map(s=>({s,type:'cross',stop:s-3.4,walkers:[]}))
 const rights=[203,677].map(s=>({s,type:'priority',stop:s-5}))
 const junctions=[...signals,...rights]
 const events=[...junctions,...crossings].sort((a,b)=>a.s-b.s)
 const closeTo=(s,d,group=events)=>group.some(e=>Math.abs(s-e.s)<d)
 const p2=(s,l)=>{const a=tangent(s);return[curve(s)+l*Math.cos(a),-s+l*Math.sin(a)]}
 const paintLine=(s,l,w,d,c=lane,h=.013)=>{
   const [x,z]=p2(s,l);box(x,h,z,w,.012,d,c,-tangent(s))
 }
 function roadStrip(start,end,left,right,y,c){
  const pos=[],index=[],uv=[]
  for(let i=0;i<=(end-start);i++){
   const s=start+i
   for(const l of [left,right]){const [x,z]=p2(s,l);pos.push(x,y,z);uv.push((l-left)/8,s/9)}
   if(i){const a=i*2;index.push(a-2,a-1,a,a,a-1,a+1)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(index);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
  const strip=new T.Mesh(g,mat(c));strip.receiveShadow=true;scene.add(strip)
 }
 function layer(c,x,y,width,height,colors,vertical=true){
  const g=c.createLinearGradient(x,y,x+(vertical?0:width),y+(vertical?height:0))
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  c.fillStyle=g;c.fillRect(x,y,width,height)
 }
 function surface(c,w,h,amount=10){
  const d=c.getImageData(0,0,w,h),a=d.data
  for(let i=0;i<a.length;i+=4){
   const b=(grit()+grit()-1)*amount
   a[i]+=b;a[i+1]+=b;a[i+2]+=b
  }
  c.putImageData(d,0,0)
 }
 function finish(id,w,h,draw,options={}){
   const map=texture(id,w,h,draw).map
   return new T.MeshLambertMaterial({map,...options})
 }
 // The carriageway's texture U direction spans both lanes. Scuffs, grit and repairs run along each tyre.
 const asphalt=texture('asphalt',1024,1024,(c,w,h)=>{
   layer(c,0,0,w,h,['#959598','#dfdedd','#ecebe9','#e4e3e1','#a2a3a6'],false)
   for(let j=0;j<4;j++){
    c.fillStyle='#19213704'
    for(let k=0;k<200;k++){
      const x=(j+.52)*256+(grit()+grit()-1)*84
      c.fillRect(x,0,grit()*12,h)
    }
   }
   for(let j=0;j<850;j++){
    const x=grit()*w,y=grit()*h
    c.fillStyle=grit()<.5?'#18223606':'#ffffff09'
    c.beginPath();c.ellipse(x,y,grit()*24,grit()*61,0,0,2*pi);c.fill()
   }
   for(let i=0;i<5;i++){
    let x=grit()*w,y=grit()*h;c.beginPath();c.moveTo(x,y)
    for(let j=0;j<23;j++){x+=grit()*14-8;y+=grit()*9;c.lineTo(x,y)}
    c.strokeStyle='#282d3833';c.lineWidth=.9+grit()*1.75;c.stroke()
   }
   surface(c,w,h,61)
 }).map
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping
 const paving=texture('paving',512,512,(c,w,h)=>{
  c.fillStyle='#9e9d94';c.fillRect(0,0,w,h)
  for(let i=-1;i<12;i++)for(let j=0;j<16;j++){
   const x=(i+j%2*.5)*w/12,y=j*h/16,v=216+grit()*28
   c.fillStyle='#fffffc';c.fillRect(x+.7,y+1,w/12-1.6,h/16-1.6)
   c.fillStyle='rgb('+v+','+v+','+(v-7)+')';c.fillRect(x+1.6,y+2,w/12-2.5,h/16-2.6)
  }
  surface(c,w,h,28)
 }).map
 paving.wrapS=paving.wrapT=T.RepeatWrapping
 road.map=asphalt;mat('#c7c1af').map=paving;mat('#b77f70').map=asphalt
 // A Fresnel sheen broken up by the road grit. This keeps rain responsive on phones
 // without rendering a second, mirrored copy of the scene.
 const wetSurface={value:0}
 road.onBeforeCompile=shader=>{
   shader.uniforms.uDamp=wetSurface
   shader.fragmentShader='uniform float uDamp;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(uDamp>0.){
       float n=texture2D(map,vMapUv*vec2(.65,4.2)).g;
       float rough=texture2D(map,vMapUv*vec2(.65,.61)).g;
       float angle=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
       float fresnel=pow(angle,2.8);
       float bright=smoothstep(.22,.74,n)*smoothstep(.19,.62,rough);
       float glint=pow(max(0.,cos((vMapUv.x-.5)*3.14159)),6.);
       outgoingLight+=uDamp*fresnel*(vec3(.11,.14,.17)*(.42+glint)+vec3(.2,.25,.32)*bright);
     }
     #include <opaque_fragment>
   `)
 }
 const sewer=finish('drain',256,256,(c,w,h)=>{
   c.translate(128,128)
   for(const [r,v] of [[128,'#1c2123'],[118,'#656463'],[103,'#262728'],[95,'#797575']]){
    c.fillStyle=v;c.beginPath();c.arc(0,0,r,0,2*pi);c.fill()
   }
   for(let i=0;i<28;i++){
     c.rotate(pi/14);c.fillStyle='#322e2b';c.fillRect(-6,71,12,16);c.fillRect(-3,52,6,12)
   }
   c.fillStyle='#322e2b';c.textAlign='center';c.font='bold 22px Arial';c.fillText('BERLIN',0,8)
   surface(c,w,h,43)
 },{alphaTest:.5})
 const bike=finish('bicycle',160,200,(c,w,h)=>{
   c.fillStyle='#fff';c.lineWidth=7;c.strokeStyle='#fff';c.translate(80,100);c.rotate(-pi/2);c.translate(-100,-80)
   for(const x of [44,156]){c.beginPath();c.arc(x,106,38,0,pi*2);c.stroke()}
   c.beginPath()
   for(const p of [[45,106],[81,46],[133,46],[95,106],[45,106],[95,106],[76,29],[65,29],[87,29]])c.lineTo(...p)
   c.moveTo(156,106);c.lineTo(129,27);c.lineTo(147,27);c.stroke()
 },{alphaTest:.4})
 for(let j=5;j<820;j+=31){
  if(closeTo(j,8))continue
  const [x,z]=p2(j,j%2?-2.13:3.26)
  stock(plane,sewer,x,.017,z,.67,.67,1,-tangent(j),-pi/2)
  for(const d of [-1,1]){
    const [u,v]=p2(j,d*4.83)
    stock(plane,bike,u,.033,v,.84,1.42,1,-tangent(j)+(d<0?pi:0),-pi/2)
  }
 }
 roadStrip(-40,389,-21,21,-.11,'#b3aea2');roadStrip(455,868,-21,21,-.11,'#b3aea2')
 roadStrip(-40,855,-4,4,0,road)
 for(const side of [-1,1]){
  for(const [a,b,w] of [[-40,389,11],[389,455,8],[455,845,11]])roadStrip(a,b,side>0?4:-w,side>0?w:-4,-.01,'#c7c1af')
  roadStrip(-40,845,side>0?4.12:-5.5,side>0?5.5:-4.12,.002,'#b77f70')
 }
 for(let s=-30;s<831;s+=2){
  if(closeTo(s,5.1,junctions))continue
  if(!closeTo(s,3,crossings)&&s%8===0)paintLine(s,0,.135,3.8)
  for(const side of [-1,1]){
   paintLine(s,side*3.79,.125,2.025,lane)
   if(!closeTo(s,3,crossings)){
    const [x,z]=p2(s,side*4.01);box(x,.05,z,.2,.13,2.04,'#c7c9c1',-tangent(s))
   }
  }
 }
 for(const e of junctions){
   const a=tangent(e.s),x=curve(e.s)
   box(x,-.018,-e.s,115,.056,9.2,road,-a)
   for(let j=-5;j<=5;j++){
     if(!j)continue
     const [xx,zz]=p2(e.s,j*7.6);box(xx,.019,zz,3.6,.01,.126,lane,-a)
   }
   if(e.type==='signal'){
    paintLine(e.stop,RIGHT,3.76,.42);paintLine(e.s+7,-RIGHT,3.76,.42)
    for(const direction of [-1,1]){
     const [x,z]=p2(e.s-direction*6.6,direction*4.12),u=direction>0?0:pi
     cyl(x,2.67,z,.082,5.34,rail);box(x,3.8,z,.56,1.57,.34,'#1b242c',u-a)
     if(direction===1){
      box(x-1.11,5.3,z,2.34,.1,.11,rail,-a)
      box(x-2.27,5.34,z,.58,1.6,.39,'#14212a',-a)
     }
     if(direction===1){
       // A low repeater is visible from the driver's seat just behind the stop line.
       const yaw=-a-.47
       box(x-.17,2.025,z-.04,.32,.875,.26,'#1c272c',yaw)
       const loc=[]
       for(let j=0;j<3;j++){
         const m=new T.Mesh(geo('smallBulb',()=>new T.CircleGeometry(.107,16)),flat('#322727'))
         m.position.set(x-.17+Math.sin(yaw)*.169,2.025+(1-j)*.267,z-.04+Math.cos(yaw)*.169)
         m.rotation.y=yaw;scene.add(m);loc.push(m)
       }
       e.lamps.push(loc)
     }
     for(const k of (direction===1?[0,-2.27]:[0])){
      const loc=[]
      for(let j=0;j<3;j++){
       const m=new T.Mesh(geo('bulb',()=>new T.CircleGeometry(.179,16)),flat('#322727'))
       m.position.set(x+k,3.8+(k?1.54:0)+(1-j)*.46,z+direction*.22)
       m.rotation.y=u-a;scene.add(m);loc.push(m)
      }
      e.lamps.push(loc)
     }
    }
   }
 }
 function sign(s,type){
  const crossing=type==='cross',size=crossing?.94:.89
  const [x,z]=p2(s,5.68)
  cyl(x,1.28,z,.043,2.56,rail)
  const m=texture('sign'+type,256,256,(c,w,h)=>{
    if(!crossing){
      c.beginPath();c.arc(128,128,126,0,2*pi);c.fillStyle='#fff';c.fill()
      c.beginPath();c.arc(128,128,109,0,2*pi);c.lineWidth=26;c.strokeStyle='#d82829';c.stroke()
      c.font='bold 115px Arial';c.textAlign='center';c.fillStyle='#1b2022';c.fillText(String(type),128,169)
    }else{
      c.fillStyle='#fff';c.fillRect(0,0,w,h);c.fillStyle='#1461ab';c.fillRect(8,8,240,240)
      c.beginPath();c.moveTo(128,26);c.lineTo(231,221);c.lineTo(25,221);c.fillStyle='white';c.fill()
      c.fillStyle='#161e26';c.beginPath();c.arc(119,87,11,0,2*pi);c.fill()
      c.strokeStyle='#161e26';c.lineWidth=13;c.lineCap='round'
      c.beginPath();c.moveTo(118,109);c.lineTo(129,147);c.lineTo(104,181);c.moveTo(129,147);c.lineTo(159,180);c.moveTo(102,136);c.lineTo(122,111);c.lineTo(150,129);c.stroke()
      for(let j=0;j<5;j++)c.fillRect(51+j*33,196,22,10)
    }
  },{alphaTest:.5})
  stock(plane,m,x,2.64,z+.1,size,size,1,-tangent(s))
 }
 for(const [s,n] of limits)sign(s||29,n)
 for(const e of crossings){
  for(let i=-6;i<=6;i++)paintLine(e.s,i*.875,.45,3.65,lane,.024)
  sign(e.s-2,'cross')
 }
 // Repeated plaster façades, projecting bays and storefronts. Each road section shares instance buffers.
 const stucco=['#f0d7b1','#b1c8cc','#e2c7af','#dcb2a1','#b8c2ad','#e6d9c6','#b6c8cf','#e9c685']
 const trim=['#f2e7d2','#e1dfd5','#d1c5ae'],roof=['#784d43','#5e626a','#5d5352']
 const shops=[['BÄCKEREI','#723e29'],['KINO','#a63a3e'],['BUCHLADEN','#314256'],['KAFFEE','#2d5542'],['BLUMEN','#703a54'],['TAGESBAR','#8e5d23'],['RADHAUS','#254758']]
 // One floor of stonework per strip, varied between blocks. Real ledges and railings
 // sit in front of the atlas so that shadows and parallax follow the camera.
 const plaster=stucco.map((body,idx)=>finish('stone'+idx,1024,224,(c,w,h)=>{
   c.fillStyle=body;c.fillRect(0,0,w,h)
   const brick=idx===3||idx===1
   const high=idx===6||idx===2
   const unit=brick?23:81,row=brick?12:32
   for(let y=0;y<h;y+=row)for(let x=(y/row)%2?-unit*.5:0;x<w;x+=unit){
      c.fillStyle=brick?(grit()<.5?'#7b261c33':'#60130467'):'#fff6de1a'
      c.fillRect(x,y,unit,row)
      c.strokeStyle=brick?'#fce5cc69':'#482b151a';c.lineWidth=brick?1.7:.95;c.strokeRect(x,y,unit,row)
   }
   for(let i=0;i<5;i++){
     const x=512+(i-2)*198
     c.fillStyle='#efe4d4';c.fillRect(x-57,31,114,151)
     layer(c,x-52,36,104,141,['#7895ab','#425870','#2d4353'])
     c.fillStyle='#d9dbc6';c.fillRect(x-3,36,6,141);c.fillRect(x-52,73,104,5)
     c.fillStyle='#fff3d3';c.fillRect(x-62,182,124,5)
     layer(c,x-71,39,133,173,['#392a2238','#392a2224','#38201500'])
     layer(c,x-71,23,142,24,['#392a227d','#38201500'])
     layer(c,x-73,185,146,24,['#392a2271','#38201500'])
     c.fillStyle='#fffae356';c.fillRect(x-55,4,110,15)
     if(!brick){
      c.fillStyle='#fff9de5c';c.fillRect(x-94,6,9,205)
      c.fillStyle='#583e2322';c.fillRect(x-98,6,3,205)
      if(!high){
       c.fillStyle='#fffbdd74';c.beginPath();c.moveTo(x-71,29);c.lineTo(x,7);c.lineTo(x+71,29);c.fill()
       c.strokeStyle='#49302175';c.lineWidth=2;c.stroke()
      }
     }
   }
   layer(c,0,h-11,w,11,['#fff9e885','#37251867','#27161429'])
   layer(c,0,0,w,18,['#40241156','#2c160000'])
   surface(c,w,h,21)
 }))
 function casement(id,colors,curtain){
   const m=finish(id,160,224,(c,w,h)=>{
    layer(c,0,0,w,h,colors)
    c.fillStyle='#0c243951'
    for(let i=0;i<5;i++){
       const y=49+grit()*54;c.fillRect(i*38,y,37,205)
       for(let j=0;j<4;j++)c.clearRect(i*38+6,y+8+j*32,16,19)
    }
    c.globalCompositeOperation='destination-over';c.fillStyle=colors[1];c.fillRect(0,0,w,h)
    c.globalCompositeOperation='source-over'
    for(const d of [0,1]){
      const x=d?w:0
      c.save();c.translate(x,0);if(d)c.scale(-1,1)
      for(let j=0;j<6;j++){
       c.fillStyle=curtain[j%2];c.beginPath();c.moveTo(j*8,0);c.lineTo(j*8+9,0);c.lineTo(j*5+5,149);c.lineTo(j*7+6,224);c.lineTo(j*7,224);c.lineTo(j*5,149);c.fill()
      }
      c.restore()
    }
    c.fillStyle='#d5efff24';c.beginPath();c.moveTo(117,0);c.lineTo(160,0);c.lineTo(45,224);c.lineTo(0,224);c.fill()
    layer(c,0,0,w,41,['#13181fc2','#13181f00'])
    c.strokeStyle='#251809b5';c.lineWidth=9;c.strokeRect(0,0,w,h)
    surface(c,w,h,9)
   })
   m.emissiveMap=m.map
   return m
 }
 const panes=casement('curtain',['#8ca3b5','#547082','#283d4f'],['#e3dbcd88','#ffeec854'])
 const warm=casement('warm',['#e3c195','#efc282','#624331'],['#fbe5be88','#ffc37752'])
 const cool=casement('cool',['#80a2bc','#436178','#1b2b36'],['#d7e3ef38','#b6c1d129'])
 // Storefronts have individual interiors with shaded pendants, display shelves and transom glazing.
 const stores=shops.map(([label,hue],index)=>{
   const m=finish('store'+index,1024,256,(c,w,h)=>{
    c.fillStyle=hue;c.fillRect(0,0,w,h)
    for(let i=0;i<5;i++){
     c.save();c.translate(16+i*200,0)
     layer(c,0,39,190,192,['#100e0b','#73503a','#392a24','#211a16'])
     layer(c,5,45,177,106,['#281e15','#b57f4b','#503222'])
     c.strokeStyle='#170f0b';c.lineWidth=3
     for(const x of [44,138]){
       const y=58+grit()*18
       c.beginPath();c.moveTo(x,44);c.lineTo(x,y);c.stroke()
       const g=c.createRadialGradient(x,y+7,2,x,y+7,42)
       g.addColorStop(0,'#ffecb4');g.addColorStop(.23,'#ffd27287');g.addColorStop(1,'#ffb74a00');c.fillStyle=g;c.fillRect(x-42,y-35,84,86)
       c.fillStyle='#46362a';c.beginPath();c.arc(x,y,11,pi,2*pi);c.fill()
       c.fillStyle='#fff3c7';c.fillRect(x-7,y,14,3)
     }
     if(i!==2){
      for(let j=0;j<3;j++){
       const y=121+j*28
       c.fillStyle='#251c15';c.fillRect(8,y,174,6)
       c.fillStyle='#d59c62';c.fillRect(8,y,174,1)
       for(let k=0;k<15;k++){
         const size=6+grit()*16,x=10+k*11
         c.fillStyle=['#7b4123','#ab5861','#e5bd70','#537171','#b98d47'][Math.floor(grit()*5)]
         if(index===0){c.fillStyle=grit()<.5?'#b9743b':'#dfaa5b';c.beginPath();c.ellipse(x+4,y-5,6,5,.24,0,2*pi);c.fill()}
         else if(index===4){c.fillStyle='#485f33';c.fillRect(x+4,y-size,3,size);c.fillStyle=grit()<.5?'#ed8394':'#eec047';c.fillRect(x,y-size-2,9,8)}
         else{c.fillRect(x,y-size,9,size);c.fillStyle='#e2d3ab';c.fillRect(x,y-size+4,8,2)}
       }
      }
     }
     if(index===1&&i!==2){
       c.fillStyle=['#4d1926','#234454'][i%2];c.fillRect(40,74,112,110)
       c.fillStyle=['#db865b','#eec450'][i%2];c.beginPath();c.arc(96,118,32,0,pi*2);c.fill()
       c.font='700 18px Georgia';c.fillText(i%2?'OST':'SPREE',64,169)
     }
     if(index===6&&i!==2){
       c.fillStyle='#283740';c.fillRect(13,93,166,91)
       c.strokeStyle='#ddaa4c';c.lineWidth=5
       for(const x of [48,138]){c.beginPath();c.arc(x,153,25,0,pi*2);c.stroke()}
       c.beginPath();c.moveTo(48,153);c.lineTo(73,116);c.lineTo(116,116);c.lineTo(138,153);c.moveTo(116,116);c.lineTo(90,153);c.lineTo(48,153);c.moveTo(90,153);c.lineTo(70,105);c.stroke()
     }
     layer(c,0,40,190,184,['#abccea77','#23375933','#6c93a06f'])
     c.fillStyle='#bfd4e62c';c.beginPath();c.moveTo(95,40);c.lineTo(165,40);c.lineTo(66,224);c.lineTo(0,224);c.fill()
     c.strokeStyle='#161e21';c.lineWidth=7;c.strokeRect(1,42,188,183)
     c.fillStyle='#192529';c.fillRect(0,88,190,4);c.fillRect(93,39,5,188)
     c.fillStyle='#d3b88a';c.fillRect(0,92,190,1);c.fillRect(98,39,1,187)
     if(i===2){
       c.fillStyle=hue;c.fillRect(0,57,38,199);c.fillRect(152,57,38,199)
       c.fillStyle='#162425';c.fillRect(34,184,122,72)
       c.fillStyle='#cbab6b';c.fillRect(83,144,3,19);c.fillRect(105,144,3,19)
       c.fillStyle='#f8edd9';c.fillRect(56,115,78,22);c.fillStyle='#222526';c.textAlign='center';c.font='bold 14px Arial';c.fillText('OFFEN',95,131)
     }else{
       c.fillStyle='#161f21';c.fillRect(0,225,190,8)
       c.strokeStyle='#e4cf9963';c.lineWidth=2;c.strokeRect(4,236,182,17)
     }
     c.restore()
    }
    c.fillStyle='#080d1688';c.fillRect(0,0,w,9);c.fillRect(0,34,w,5)
    c.fillStyle='#ffe5ad';c.fillRect(0,7,w,2);c.fillRect(0,35,w,2)
    c.textAlign='center';c.font='bold 20px Georgia';c.fillText(label+'   ·   BERLIN MITTE',508,29)
    surface(c,w,h,13)
   })
   m.emissiveMap=m.map;return m
 })
 const blossoms=finish('flowers',256,80,(c,w,h)=>{
   for(let j=0;j<320;j++){
    const x=grit()*w,y=grit()*h*.86+8
    c.fillStyle=j<260?(grit()<.5?'#5c8e39':'#325331'):(grit()<.5?'#ffe9d0':'#e53353')
    c.beginPath();c.arc(x,y,grit()*5+5,0,2*pi);c.fill()
   }
 },{alphaTest:.5})
 const blackboard=finish('blackboard',192,256,(c,w,h)=>{
   c.fillStyle='#956545';c.fillRect(0,0,w,h)
   c.fillStyle='#192e2a';c.fillRect(12,12,168,232)
   c.strokeStyle='#e7e2bb';c.strokeRect(17,17,158,222)
   c.fillStyle='#fff7e2';c.textAlign='center';c.font='italic bold 34px Georgia';c.fillText('Kaffee',96,60)
   c.font='21px Georgia';c.fillText('• Berlin •',96,91)
   c.lineWidth=5;c.strokeStyle='#fff7e2';c.beginPath();c.arc(98,146,34,0,pi);c.lineTo(64,125);c.lineTo(132,125);c.closePath();c.stroke()
   c.beginPath();c.arc(136,143,12,-pi*.5,pi*.5);c.stroke()
   c.fillRect(44,191,104,4);c.font='italic 22px Georgia';c.fillText('Willkommen',96,223)
   surface(c,w,h,34)
 })
 function building(s,sign,n){
   const [cx,cz]=p2(s,sign*(10.3+rand()*1.5)),a=-tangent(s)-sign*pi/2
   const c=Math.cos(a),q=Math.sin(a),w=14.9,stories=3+Math.floor(rand()*4),h=stories*3.1+4.1
   const body=pick(stucco),edge=pick(trim),cap=pick(roof)
   const part=(x,y,z,dx,dy,dz,col,rot=0)=>box(cx+x*c+z*q,y,cz-x*q+z*c,dx,dy,dz,col,a,rot)
   part(0,h/2-.05,-6,w,h+1,12,body)
   stock(plane,shade,cx,.051,cz,14,24,1,a+pi/2,-pi/2)
   part(0,1.9,-.08,w,3.8,.29,'#ae9983')
   const face=(x,y,z,dx,dy,m,rotation=0)=>stock(plane,m,cx+x*c+z*q,y,cz-x*q+z*c,dx,dy,1,a+rotation)
   const skin=plaster[stucco.indexOf(body)]
   face(0,1.91,.198,w-.1,3.82,stores[n%shops.length])
   for(const direction of [-1,1]){
     face(direction*(w*.5+.031),1.91,-6,11.9,3.8,stores[(n+3)%shops.length],direction*pi/2)
     part(direction*(w*.5-.115),1.96,.233,.22,3.92,.31,edge)
     part(direction*(w*.5-.115),h*.5+1.91,.034,.24,h-3.8,.27,edge)
   }
   part(0,3.83,.14,w+.1,.33,.41,edge)
   part(0,h,.02,w+.27,.49,.79,edge)
   part(0,h+1.15,-6,w-.07,2.1,10.94,cap)
   part(0,h+1.5,-3,w+.35,.45,6.8,cap,.334)
   part(0,h+1.5,-9,w+.35,.45,6.8,cap,-.334)
   part(-4,h+2.55,-5.7,.83,2.4,.84,'#735849')
   for(let j=0;j<stories;j++){
    const y=5.56+j*3.1
    face(0,y,.034,w-0.09,3.1,skin)
    for(const side of [-1,1])face(side*(w*.5+.028),y,-6,11.9,3.1,skin,side*pi*.5)
    for(let k=-2;k<=2;k++){
     const x=k*2.88
     part(x,y,.043,1.79,2.27,.1,edge)
     face(x,y,.163,1.49,1.98,rand()>.72?warm:rand()<.4?panes:cool)
     if(n%2)part(x,y+1.11,.16,2.1,.128,.31,edge)
     part(x,y,.199,.073,1.96,.07,edge)
     part(x,y+.43,.194,1.53,.09,.07,edge)
     part(x,y-1.11,.22,1.89,.12,.36,edge)
    }
    if(n%3===0){
     part(0,y-1.18,.52,5.6,.18,1.19,edge)
     part(0,y-.49,1,5.65,.094,.1,rail)
     for(let k=-4;k<=4;k++)part(k*.69,y-.84,1,.063,.73,.069,rail)
     if(j%2===0)for(const d of [-1,1]){
       part(d*1.86,y-.718,1.13,1.21,.197,.26,'#924b39')
       face(d*1.86,y-.496,1.29,1.33,.366,blossoms)
     }
    }
   }
   for(let k=-2;k<=3;k++)part(k*2.9-1.45,1.59,.23,.112,3.18,.19,'#333634')
   const [text,bg]=shops[n%shops.length]
   for(let j=0;j<9;j++)part(-4.22+j*.58,2.95,.81,.58,.13,1.49,j%2?edge:bg,.28)
   part(-1.9,2.61,1.5,5.2,.3,.07,bg)
   stock(plane,lettering(text,bg),cx+3.88*c+.37*q,3.25,cz-3.88*q+.37*c,5,.95,1,a)
   if(n%shops.length===3){
     const x=sign*5.16
     part(x,.511,1.72,.47,.984,.071,'#8a6142')
     face(x+sign*.262,.614,1.75,.727,1.016,blackboard,sign*pi/2)
     for(const u of [-3.61,-1.59]){
       const px=cx+u*c+1.23*q,pz=cz-u*q+1.23*c
       cyl(px,.738,pz,.417,.078,'#bf936a',1,12)
       cyl(px,.364,pz,.037,.713,rail)
       cyl(px,.065,pz,.233,.11,rail)
       for(const direction of [-1,1]){
         part(u+direction*.677,.392,1.23,.385,.079,.428,'#87512b')
         part(u+direction*.89,.64,1.23,.058,.438,.398,'#9b6946')
         for(const leg of [-1,1])part(u+direction*.677,.178,1.23+leg*.161,.224,.377,.062,rail)
       }
     }
   }
   if(n%4===0){
     part(6,4.7,.98,.12,1.2,1.84,bg)
     for(const d of [-1,1])face(6+d*.081,4.7,.98,1.77,.68,lettering(text,bg),d*pi*.5)
   }
 }
 // Intersecting cutout layers with independent leaf clumps and actual forked trunks.
 const canopies=[0,1,2].map(i=>{
  const leaves=finish('canopy'+i,512,512,(c,w,h)=>{
   const palette=[
    ['#214332','#305939','#467141','#5e8a40','#78a147','#a6c45b','#c4d96b'],
    ['#1e4534','#285637','#376b40','#4a834a','#609a47','#7bb453','#9bc55f'],
    ['#33492e','#435e31','#577835','#749338','#8cac3c','#afc952','#e1d563']
   ][i]
   c.lineCap='round'
   const tufts=[]
   for(let j=0;j<68;j++){
    const a=grit()*pi*2,r=Math.sqrt(grit())*175
    const x=256+Math.cos(a)*r,y=252+Math.sin(a)*r
    tufts.push({x,y,r:27+grit()*45})
    c.strokeStyle='#48392b';c.lineWidth=1+grit()*3
    c.beginPath();c.moveTo(256,285);c.quadraticCurveTo(256+(x-256)*.65,y+57,x,y);c.stroke()
   }
   tufts.sort((a,b)=>b.y-a.y)
   for(const tuft of tufts){
    const base=(1-tuft.y/512)*3.2+grit()*.94
    for(let n=0;n<170;n++){
      const radius=tuft.r*Math.sqrt(grit()),a=grit()*pi*2
      const x=Math.cos(a)*radius,y=Math.sin(a)*radius
      const v=clamp(Math.floor(base-y/tuft.r*2.7+grit()*2.2),0,6)
      const l=2+grit()*5.4
      c.fillStyle=palette[v];c.beginPath();c.ellipse(x+tuft.x,y+tuft.y,l,l*.67,grit()*pi,0,2*pi);c.fill()
    }
   }
   surface(c,w,h,34)
  },{side:T.DoubleSide,alphaTest:.47})
  leaves.emissiveMap=leaves.map;leaves.emissive.set('#898d82')
  return leaves
 })
 const bark=finish('bark',128,256,(c,w,h)=>{
   c.fillStyle='#66513d';c.fillRect(0,0,w,h)
   for(let j=0;j<320;j++){
    c.fillStyle=grit()>.45?'#2619105e':'#cabe8b42';c.fillRect(w*grit(),h*grit(),grit()*4,grit()*48)
   }
   surface(c,w,h,31)
 })
 function tree(s,side){
   const [x,z]=p2(s,side*(6.55+rand()*.41)),k=.79+rand()*.45
   stock(plane,shade,x-.18,.037,z,3.8*k,4.2*k,1,0,-pi/2)
   box(x,.02,z,1.3,.09,1.51,'#52483b',-tangent(s))
   cyl(x,1.95*k,z,.212*k,3.9*k,bark,.65,9)
   const index=Math.floor(grit()*3)
   for(let j=0;j<6;j++){
     const a=j*1.253
     const y=(4.59+(j===0?1.57:rand()))*k
     const r=1+grit()*.6
     const u=x+Math.sin(a)*k*r,v=z+Math.cos(a)*k*r
     const m=canopies[grit()<.84?index:(index+1)%3]
     stock(drum(.47,6),bark,(x+u)*.5,3.31*k,(z+v)*.5,.098*k,2.52*k,.098*k,a,.56)
     stock(plane,m,u,y,v,(3.27+grit())*k,(3.62+grit())*k,1,a*.54-.4,grit()*.53-.11,grit()-.5)
     stock(plane,m,u,y+.21*k,v,3.46*k,3.82*k,1,a*.89+.12,-grit()*.53,grit()-.5)
   }
 }
 for(const side of [-1,1]){
  let n=side>0?1:4
  for(let s=-19;s<834;s+=15.05,n++){
   if(closeTo(s,12,junctions)||s>384&&s<457||s>763||side<0&&(s>460&&s<515||s>300&&s<338)||side>0&&s>70&&s<101)continue
   building(s,side,n)
  }
  for(let s=-16;s<802;s+=12){
   if(closeTo(s,8.5)||s>390&&s<451||s>773||Math.abs(s-165)<7||Math.abs(s-327)<7||Math.abs(s-591)<7)continue
   if(rand()>.16)tree(s,side)
  }
  for(let s=9;s<806;s+=26){
   if(closeTo(s,7)||limits.some(([d])=>Math.abs(s-d)<4))continue
   const [x,z]=p2(s,side*5.91)
   cyl(x,3.05,z,.089,6.1,rail,.67)
   cyl(x,.4,z,.15,.8,rail)
   box(x-side*.94,6.06,z,2.08,.12,.13,rail)
   box(x-side*1.92,5.95,z,1.18,.194,.48,rail)
   box(x-side*1.92,5.845,z,1.04,.063,.425,lantern)
   stock(plane,glow,x-side*1.92,5.76,z+.2,3.7,3.7,1)
   stock(plane,spill,x-side*2.08,.067,z,10.3,12.6,1,0,-pi/2)
  }
  for(let s=8;s<797;s+=26){
   if(closeTo(s,10,junctions)||s>371&&s<465)continue
   const [x,z]=p2(s,side*8.01)
   box(x,.49,z,.55,.13,1.91,'#976857');box(x+side*.27,.735,z,.089,.51,1.88,'#a4734f')
   for(const d of [-.69,.69])box(x,.239,z+d,.43,.48,.082,rail)
  }
 }
 for(const [s,name] of [[15,'Alexanderplatz'],[139,'Spandauer Straße'],[307,'Hackescher Markt'],[448,'Museumsinsel'],[602,'Unter den Linden'],[747,'Pariser Platz']]){
   const [x,z]=p2(s,5.88),a=-tangent(s)
   cyl(x,1.73,z,.078,3.46,rail)
   stock(plane,lettering('U','#1265b8'),x,3.58,z+.16,1.07,1.07,1,a)
   stock(plane,lettering(name,'#f8f6ec','#111b27'),x,2.56,z+.15,3.16,.65,1,a)
 }
 // Office blocks and courtyards form a second row behind the shopfronts.
 const office=finish('office',512,768,(c,w,h)=>{
   layer(c,0,0,w,h,['#c1d2de','#7b8d95','#687274'])
   for(let j=0;j<12;j++)for(let i=0;i<8;i++){
     const x=i*64,y=j*64
     c.strokeStyle='#e7e5df';c.lineWidth=3;c.strokeRect(x,y,64,64)
     layer(c,x+6,y+5,52,43,grit()<.1?['#dedac2','#8899a6']:['#7894a7','#364452'])
     c.fillStyle='#d5dad6';c.fillRect(x+32,y+4,2,43)
     c.fillStyle='#192e3255';c.fillRect(x,y,64,4)
   }
   surface(c,w,h,17)
 })
 for(const side of [-1,1])for(let u=10;u<800;u+=29){
   if(u>374&&u<471)continue
   const x=curve(u)+side*(53+grit()*9), h=16+grit()*24
   box(x,h*.5,-u,25,h,26,office)
 }
 // Berlin's TV tower and roofline, visible over the avenue.
 function tower(x,z,k){
  for(const [y,r,h,c,r2] of [[39,3.42,78,'#d7cdbf',.57],[80,4.3,2,'#8293a1'],[92,2.1,10,'#b5c3c4'],[99,1.13,6,'#a7acb3']])cyl(x,y*k,z,r*k,h*k,c,r2,24)
  stock(geo('tv',()=>new T.SphereGeometry(1,28,18)), '#ced6d7',x,82*k,z,7.15*k,7.1*k,7.15*k)
  for(const j of [0,1,2])cyl(x,(81+j)*k,z,7.2*k,.52*k,j===1?'#354253':'#a7bec1',1,32)
  for(let i=0;i<9;i++)cyl(x,(103+i*2.53)*k,z,(.83-i*.05)*k,2.53*k,i%2?'#f4ebe2':'#cd473a')
  orb(x,125*k,z,.48,.48,.48,flat('#ed4938'))
 }
 tower(curve(125)+9.4,-128,.305)
 for(let s=50;s<800;s+=62){
   const side=rand()<.5?1:-1
   for(let j=0;j<4;j++){
    const h=14+rand()*28
    if(s-j*13<380||s-j*13>459)box(curve(s)+side*(31+j*6.4),h*.5,-s+j*13,14,h,11,office)
   }
 }
 // River and stone parapet
 const spree=finish('river',768,512,(c,w,h)=>{
   layer(c,0,0,w,h,['#437383','#6a9698','#306776','#29536d'])
   for(let i=0;i<4500;i++){
     c.fillStyle=grit()<.48?'#bdd9dd48':'#1e404e41'
     c.fillRect(grit()*w,grit()*h,grit()*22,grit()*2.2)
   }
 })
 spree.map.wrapS=T.RepeatWrapping;spree.map.repeat.x=9
 box(curve(419),-1.38,-419,250,.28,72,spree)
 for(const q of [-1,1]){
  const shore=419+q*35
  for(const d of [-1,1])box(curve(shore)+d*44,-.63,-shore,72,1.42,2,'#827d6d')
  for(let j=-10;j<=10;j++){
   if(Math.abs(j)<2)continue
   const x=curve(shore)+j*7.7
   box(x,-.23,-shore,.75,1.88,2.31,'#645f54')
   box(x,.34,-shore,7.77,.21,.18,rail)
   for(let i=0;i<4;i++)box(x+i*1.93,.19,-shore,.08,.37,.09,rail)
   if(Math.abs(j)>3){
     cyl(x,2,-shore-q*4,.185,4,bark,.7)
     for(const a of [-.38,.8,1.41])stock(plane,canopies[Math.abs(j)%3],x,4.7,-shore-q*4,7.2,6.3,1,a)
   }
  }
 }
 box(0,-1.7,-135,260,2.42,500,'#9b9f82')
 box(0,-1.7,-705,260,2.42,500,'#9b9f82')
 for(const d of [-1,1])for(let i=0;i<70;i++){
  const z=390+rand()*54,x=curve(z)+(rand()*38+8)*d
  box(x,-1.21,-z,rand()*3,.015,.1,'#98c2c7')
 }
 for(const d of [-1,1])for(let s=389;s<455;s+=3){
  const [x,z]=p2(s,d*8),a=-tangent(s)
  box(x,.76,z,.4,.27,3.2,'#b8ab99',a)
  box(x,.36,z,.31,.81,.38,rail,a)
  for(let k=0;k<4;k++)box(x,.42,z+k*.75,.1,.82,.08,rail,a)
 }
 // A copper-domed landmark with smaller cupolas.
 function dome(x,y,z,r){
   cyl(x,y,z,r,r*.79,'#ead2ac',1,16)
   for(let j=0;j<16;j++){
     const a=j*pi/8,xx=x+Math.sin(a)*r,zz=z+Math.cos(a)*r
     box(xx,y,zz,r*.199,r*.574,.13,'#44565b',a)
     box(xx,y,zz,r*.038,r*.59,.217,'#e3ceae',a)
     box(xx,y+.042*r,zz,r*.23,r*.033,.209,'#e3ceae',a)
   }
   cyl(x,y+r*.42,z,r*1.06,r*.11,'#aa8e72',1,16)
   stock(geo('dome',()=>new T.SphereGeometry(1,20,9,0,2*pi,0,pi/2)),'#4b8e7c',x,y+r*.46,z,r,r*1.28,r)
   cyl(x,y+1.88*r,z,r*.181,r*.54,'#527569',.69)
   cyl(x,y+2.24*r,z,.16,r*.42,'#e1b45d')
   box(x,y+2.33*r,z,r*.24,.14,.18,'#e1b45d')
 }
 const museum=finish('portals',960,512,(c,w,h)=>{
   c.fillStyle='#dbc3a3';c.fillRect(0,0,w,h)
   for(let j=0;j<28;j++)for(let i=0;i<24;i++){
    const x=(i-(j%2)*.5)*44,y=j*19
    c.strokeStyle='#5e4d3e51';c.strokeRect(x,y,44,19)
    c.fillStyle=grit()<.5?'#523c2111':'#fff3d619';c.fillRect(x,y,44,19)
   }
   for(let i=0;i<7;i++){
    const x=69+i*137
    c.beginPath();c.arc(x,153,46,pi,2*pi);c.lineTo(x+46,381);c.lineTo(x-46,381);c.closePath()
    c.save();c.clip()
    layer(c,x-49,98,98,290,['#31444a','#4e686b','#8e7962','#334447'])
    c.fillStyle='#203132';for(let j=0;j<10;j++)c.fillRect(x-46,146+j*23,92,4)
    for(let j=-1;j<=1;j++)c.fillRect(x-2+j*22,108,5,275)
    c.restore();c.lineWidth=11;c.strokeStyle='#a88e72';c.stroke();c.lineWidth=3;c.strokeStyle='#f9ebce';c.stroke()
    layer(c,x-58,382,116,17,['#f9ebce','#655245','#ae916d'])
    c.strokeStyle='#a88b65';c.lineWidth=5;c.strokeRect(x-52,415,104,62)
    c.fillStyle='#b79873';c.beginPath();c.arc(x,446,19,0,2*pi);c.fill()
    c.fillStyle='#eddfc7';c.fillRect(x-69,71,12,322)
   }
   for(const y of [10,37,52,76,487])layer(c,0,y,w,17,['#ffeacc','#92785b','#af9673'])
   surface(c,w,h,29)
 })
 const cathedral=curve(481)-26
 box(cathedral,8,-481,30,16,30,museum)
 for(const y of [1.01,12.95,14.61,15.75])box(cathedral,y,-481,30.77,.47,30.79,'#c7af91')
 for(let j=-3;j<=3;j++){
   const x=cathedral+j*4.28
   cyl(x,7.2,-465.49,.47,12.78,'#eddbbe',.92,12)
   for(const y of [1.49,12.76])box(x,y,-465.49,1.24,.8,1.24,'#cdb293')
 }
 dome(cathedral,19,-481,9.6)
 for(const i of [-1,1])for(const j of [-1,1])dome(cathedral+i*12,16,-481+j*12,3.4)
 for(let i=-6;i<=6;i++){
   cyl(cathedral+15,7,-481+2.4*i,.63,14,'#efe0c7')
   box(cathedral+14.92,13.4,-481+2.4*i,1.6,.83,1.7,'#eee0ca')
 }
 // End the route before the Brandenburg Gate.
 const goal=curve(END+17)
 box(goal,-.54,-826,120,1,70,'#d6cbac')
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
    const x=goal+side*(10.44+i*4.77),z=-804+Math.sin(i*.65)*2
    box(x,.24,z,3.1,.71,2.06,'#928473')
    for(let j=-1;j<=1;j++)stock(plane,canopies[(i+2)%3],x+j,.78,z,2.2,1.73,1,j*.48)
  }
  for(let j=0;j<13;j++){
   const x=goal+side*(2.9+j*4.12),z=-854-grit()*8
   for(const a of [-.3,.51])stock(plane,canopies[j%3],x,5,z,12,15,1,a)
  }
 }
 box(goal,-.465,-823,116,1,36,'#d6cbac')
 for(const side of [-1,1]){
   for(let i=0;i<3;i++){
    const x=goal+side*(4+i*5.3)
    for(let j=0;j<3;j++){
     cyl(x,7,-817-j*4.9,1.03,14,'#ecd9b2',.88,16)
     for(const y of [.5,13.35])box(x,y,-817-j*4.9,2.62,1.1,2.57,'#c7ab84')
    }
   }
   box(goal+side*25,5.5,-821,14,11,14,museum)
   for(const y of [1,9.9,11.2])box(goal+side*25,y,-821,15,.74,15,'#c7a983')
   for(let i=0;i<5;i++){
     const x=goal+side*(18.83+i*3.1)
     cyl(x,5.1,-812.95,.59,9.41,'#e6d1ac',.84,12)
     box(x,9.3,-812.95,1.51,.59,1.62,'#b99f7b')
   }
   for(let i=0;i<11;i++){
    const x=goal+side*(11+i*3.3),z=-845-grit()*8
    for(const a of [-.63,.37])stock(plane,canopies[i%3],x,3.49,z,11,10,1,a)
   }
 }
 for(const [y,w,h,c] of [[14,35,1,'#b0906d'],[15.2,34,2,'#e6d1ac'],[16.48,35,.76,'#b69977'],[17.44,33,1.32,'#d8c29d'],[18.4,19,1,'#eee1c5']])box(goal,y,-822,w,h,13,c)
 for(let i=-16;i<=16;i++){
   box(goal+i,15.33,-815.37,.39,1.45,.41,'#c8af86')
   box(goal+i,16.9,-815.37,.67,.29,.34,'#ead2ac')
 }
 for(let i=-1.5;i<2;i++){
  const x=goal+i*1.38
  orb(x,20.44,-820,.61,.82,1.48,'#396954')
  orb(x,21.5,-818.8,.36,.78,.61,'#43806e')
  for(const q of [-1,1])box(x+q*.31,19.5,-819.63,.19,1.4,.24,'#365949')
 }
 cyl(goal,21.6,-822,.21,5.16,'#3d715e')
 orb(goal,23.85,-822,1.6,.4,.3,'#417964')
 for(const s of [-1,1])box(goal+s*1.3,24.3,-822,2,.17,.73,'#38695c',0,0,s*.33)
 batch()
 // Instanced moving actors. Local coordinates are relative to the centre of each car or pedestrian.
 const motion=new Map(),tmp=new T.Object3D(),anchor=new T.Object3D(),matrix=new T.Matrix4(),colorTool=new T.Color()
 function beginTraffic(){for(const v of motion.values())v.count=0}
 function base(x,y,z,r,scale=1){
  anchor.position.set(x,y,z);anchor.rotation.set(0,r,0);anchor.scale.setScalar(scale);anchor.updateMatrix()
 }
 function stamp(g,c,x,y,z,w,h,d,rx=0,rz=0){
  const key=g.id+':'+(c.isMaterial?c.id:'lit')
  let inst=motion.get(key)
  if(!inst){
   inst=new T.InstancedMesh(g,c?.isMaterial?c:mat('#ffffff'),c===taxiPaint?24:512)
   inst.castShadow=!c.isMaterial||c===taxiPaint
   inst.receiveShadow=inst.castShadow
   inst.instanceMatrix.setUsage(T.DynamicDrawUsage);inst.count=0;inst.frustumCulled=false;scene.add(inst);motion.set(key,inst)
  }
  tmp.position.set(x,y,z);tmp.rotation.set(rx,0,rz);tmp.scale.set(w,h,d);tmp.updateMatrix()
  matrix.multiplyMatrices(anchor.matrix,tmp.matrix);inst.setMatrixAt(inst.count,matrix)
  if(!c.isMaterial)inst.setColorAt(inst.count,colorTool.set(c))
  inst.count++
 }
 function flushTraffic(){
  for(const inst of motion.values()){
   inst.instanceMatrix.needsUpdate=true
   if(inst.instanceColor)inst.instanceColor.needsUpdate=true
  }
 }
 // Collapse each ambient car into one vertex-coloured draw. The driver's car retains
 // its individual materials and interactive wheels. Distant traffic uses the low-cost silhouette.
 const taxiPaint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.18,roughness:.36,envMapIntensity:.48})
 const fleet=['#eda72b','#e6e5dc','#335674','#b13936','#416c5b'].map((paint,i)=>{
  const spec=CARS[i*12]
  if(!window.makeCar)return null
  let actor
  try{
   actor=window.makeCar(spec,paint,'traffic')
   actor.updateMatrixWorld(true)
   const pos=[],nrm=[],col=[],idx=[],g=new T.BufferGeometry(),length=actor.userData.dimensions.length
   actor.traverse(o=>{
    if(!o.isMesh)return
    const a=o.geometry.clone().applyMatrix4(o.matrixWorld)
    const rgb=o.material.color.clone()
    if(o.material.emissive)rgb.add(o.material.emissive)
    const start=pos.length/3, p=a.attributes.position,n=a.attributes.normal
    for(let i=0;i<p.count;i++){
      pos.push(p.getX(i),p.getY(i),p.getZ(i));nrm.push(n.getX(i),n.getY(i),n.getZ(i));col.push(rgb.r,rgb.g,rgb.b)
    }
    if(a.index)for(const i of a.index.array)idx.push(i+start)
    else for(let i=0;i<p.count;i++)idx.push(i+start)
    a.dispose()
   })
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(nrm,3))
   g.setAttribute('color',new T.Float32BufferAttribute(col,3))
   g.setIndex(idx);g.computeBoundingSphere()
   return {g,length}
  }catch{return null}finally{actor?.userData.dispose?.()}
 })
 const paintSet=['#e6c944','#e7e5df','#354960','#94584b','#42828a','#adbbc0','#e4daa8']
 const black='#222433',tyre=drum(1,12),brakeGlow=flat('#fc3a2f'),headGlow=flat('#fff2c7')
 function otherCar(pos,side,angle,n,braking=false){
   const variant=fleet[n%fleet.length]
   if(variant&&Math.abs(pos-s)<62){
     const [wx,wz]=p2(pos,side)
     base(wx,.03,wz,-tangent(pos)+angle)
     stamp(plane,shade,0,-.007,0,3.8,variant.length*1.35,1,-pi/2)
     stamp(variant.g,taxiPaint,0,0,0,1,1,1)
     for(const d of [-1,1]){
       if(braking)stamp(cube,brakeGlow,d*.61,.79,variant.length*.5-.043,.26,.09,.068)
       if(weather!==0&&angle===pi)stamp(plane,glow,d*.624,.701,-variant.length*.5-.025,1.58,1.58,1,pi)
     }
     return
   }
   otherCarLow(pos,side,angle,n,braking)
 }
 function otherCarLow(s,side,angle,n,braking){
   const [x,z]=p2(s,side),body=paintSet[n%paintSet.length],sz=1+.1*Math.sin(n)
   base(x,.044,z,-tangent(s)+angle,sz)
   stamp(plane,shade,0,-.013,0,3.55,5.75,1,-pi/2)
   stamp(cube,body,0,.68,0,1.79,.79,4.14)
   stamp(cube,black,0,.3,0,1.72,.23,4.16)
   stamp(cube,body,0,1.32,.19,1.53,.56,2.38)
   stamp(cube,black,0,1.32,.14,1.57,.415,2.43)
   stamp(cube,black,0,1.31,-1.27,1.53,.75,.084,.85)
   stamp(cube,black,0,1.3,1.54,1.53,.66,.05,-.56)
   stamp(cube,'#f4f1de',0,.56,2.08,.56,.14,.02)
   for(const direction of [-1,1]){
    stamp(cube,headGlow,direction*.603,.79,-2.085,.496,.185,.049)
    stamp(cube,braking?brakeGlow:'#982b28',direction*.666,.83,2.085,.377,.16,.049)
    stamp(cube,body,.797*direction,1.33,.16,.045,.53,.129)
    for(const z of [-1.34,1.34]){
     stamp(tyre,'#181c24',.831*direction,.317,z,.34,.245,.34,0,pi/2)
     stamp(tyre,'#a5a9ae',.963*direction,.317,z,.2,.03,.2,0,pi/2)
    }
   }
 }
 const coats=['#f3b33b','#217c72','#c34f43','#526989','#83455a'],skins=['#b77356','#f5cd9e','#935932','#edbb92']
 const shoeColors=['#ddd9c9','#efe9da','#211e23','#634334'],hairColors=['#3c2923','#130e10','#773c26','#c48651','#938679']
 const denim=['#364355','#2f343b','#26374f','#594838','#5e7183']
 const upperLeg=drum(1.3,7),lowerLeg=drum(1.44,7),coatShape=drum(1.13,9)
 const headGeo=geo('head',()=>new T.SphereGeometry(1,9,7))
 function pedestrian(s,offset,angle,index,walk){
   const [x,z]=p2(s,offset),shirt=coats[index%5],skin=skins[index%4]
   const lift=.025*walk*walk, hair=hairColors[index%5], trouser=denim[index%5], long=index%4===1
   const jacket=index%3?shirt:coats[(index+1)%5],strap='#423630'
   base(x,.034,z,-tangent(s)+angle,.965+.069*Math.cos(index))
   stamp(plane,shade,0,.012,0,1.12,.78,1,-pi/2)
   stamp(coatShape,jacket,0,1.074+lift,0,.196,.48,.129,-.043)
   stamp(headGeo,jacket,0,1.287+lift,-.016,.226,.103,.148)
   stamp(cube,'#dbd8cb',0,1.105+lift,-.137,.018,.405,.011)
   stamp(coatShape,skin,0,1.398+lift,-.017,.082,.19,.076)
   stamp(headGeo,shirt,0,1.353+lift,.012,.16,.069,.154)
   stamp(headGeo,skin,0,1.558+lift,-.032,.128,.177,.14)
   stamp(headGeo,hair,0,1.641+lift,-.016,.137,.116,.15)
   stamp(headGeo,hair,0,1.566+lift,.06,.122,.132,.087)
   stamp(headGeo,skin,0,1.536+lift,-.166,.021,.028,.021)
   if(long)stamp(headGeo,hair,0,1.493+lift,.131,.118,.217,.087,-.18)
   if(index%5===2){
    stamp(headGeo,shirt,0,1.699+lift,-.024,.15,.091,.157)
    stamp(headGeo,shirt,0,1.672+lift,-.151,.119,.016,.125)
   }
   if(index%2){
    stamp(headGeo,strap,0,1.11+lift,.166,.183,.243,.126)
    stamp(cube,'#313b49',0,1.043+lift,.26,.247,.168,.093)
    stamp(cube,'#ac875b',0,1.093+lift,.314,.232,.021,.018)
   }
   for(const d of [-1,1]){
    const a=d*walk*.403,b=a+Math.max(0,walk*d)*.115
    const y=lift+.891-.398*Math.cos(a),z=.398*Math.sin(a)
    const ankleZ=z+.39*Math.sin(b)
    stamp(headGeo,'#30252a',d*.052,1.569+lift,-.162,.014,.013,.012)
    stamp(headGeo,skin,d*.118,1.546+lift,-.01,.026,.046,.023)
    if(index%2)stamp(cube,strap,d*.131,1.216+lift,-.128,.033,.301,.036,.13,d*.06)
    stamp(upperLeg,trouser,d*.097,.891+lift-.189*Math.cos(a),.189*Math.sin(a),.079,.46,.084,-a)
    stamp(lowerLeg,trouser,d*.097,y-.177*Math.cos(b),z+.177*Math.sin(b),.059,.432,.062,-b)
    const step=.091+Math.max(0,d*walk)*.084
    stamp(headGeo,shoeColors[index%4],d*.098,step,ankleZ-.042,.083,.073,.15)
    stamp(cube,'#28252b',d*.098,step-.049,ankleZ-.043,.143,.042,.237)
    const shoulder=1.285+lift,elbow=shoulder-.298*Math.cos(a),sleeve=-.298*Math.sin(a),bend=a+.22
    stamp(headGeo,jacket,d*.211,shoulder,-.009,.081,.083,.088)
    stamp(coatShape,jacket,d*.227,shoulder-.154*Math.cos(a),sleeve*.5,.073,.324,.078,a,d*.074)
    stamp(lowerLeg,jacket,d*.242,elbow-.124*Math.cos(bend),sleeve-.124*Math.sin(bend),.05,.282,.052,bend)
    stamp(headGeo,skin,d*.243,elbow-.295*Math.cos(bend),sleeve-.295*Math.sin(bend),.054,.085,.056,bend)
   }
 }
 const streetlife=Array.from({length:94},(_,i)=>({s:-12+9.1*i,l:(rand()<.5?1:-1)*(7.03+rand()*1.92),dir:rand()<.5?-1:1}))
 const lampOn=['#f92312','#ffad07','#19e881'].map((hue,i)=>texture('lampLens'+i,128,128,(c,w,h)=>{
   const g=c.createRadialGradient(64,59,3,64,64,64)
   g.addColorStop(0,['#ff9473','#fff395','#9affc4'][i]);g.addColorStop(.72,hue);g.addColorStop(1,'#321b15')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.fillStyle='#fffde77d'
   for(let y=0;y<16;y++)for(let x=0;x<16;x++){
     c.beginPath();c.arc(4+x*8,4+y*8,1.67,0,pi*2);c.fill()
   }
 })),dark=flat('#17232a')
 const getVec=(s,x,y)=>{const [w,z]=p2(s,x);return new T.Vector3(w,y,z)}
 let len=clamp(Number(spec.length)||4.25,2.1,6),width=clamp(Number(spec.width)||1.79,1.3,2.45),height=clamp(Number(spec.height)||1.52,1,2.2)
 const electric=spec.fuel==='Electric'
 const player=new T.Group()
 scene.add(player)
 let model=null
 try{
  model=window.makeCar(spec,paint,true)
  player.add(model)
  const dim=model.userData.dimensions
  if(dim){len=dim.length;width=dim.width;height=dim.height}
  if(window.studioEnvironment)scene.environment=window.studioEnvironment(renderer)
 }catch(err){
  if(!model){const backup=new T.Mesh(new T.BoxGeometry(width,height*.63,len),mat(paint));backup.position.y=height*.46;player.add(backup)}
  console.warn('Using simplified lighting or body',err)
 }
 const playerShade=new T.Mesh(plane,shade);playerShade.rotation.x=-pi/2;playerShade.scale.set(width*1.98,len*1.44,1);playerShade.position.y=.042;player.add(playerShade)
 const beamMat=texture('beam',128,256,c=>{
   for(const side of [-1,1]){
    c.save();c.translate(64+side*11,127);c.scale(1,2.7)
    const g=c.createRadialGradient(0,0,0,0,0,48);g.addColorStop(0,'#ffedcd8c');g.addColorStop(.62,'#ffefcc33');g.addColorStop(1,'#ffefcc00')
    c.fillStyle=g;c.fillRect(-48,-48,96,96);c.restore()
   }
 },{blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 const beam=new T.Mesh(plane,beamMat)
 beam.position.set(0,.085,-len/2-9);beam.rotation.x=-pi/2;beam.scale.set(8.5,20,1);scene.add(beam)
 const rainPos=new Float32Array(550*6)
 for(let i=0;i<rainPos.length;i+=6){
   const x=rand()*25-12.5,y=rand()*14-2,z=rand()*30-25
   rainPos.set([x,y,z,x+.018,y+.284,z+.079],i)
 }
 const rainGeometry=new T.BufferGeometry();rainGeometry.setAttribute('position',new T.BufferAttribute(rainPos,3))
 const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:'#e4f2ff',opacity:.43,transparent:true,depthWrite:false}))
 rain.frustumCulled=false;scene.add(rain)
 function conditions(){
   const i=weather
   sky.material.uniforms.mood.value=i
   sky.material.uniforms.high.value.set(['#3385cd','#6b7b8b','#081329'][i])
   sky.material.uniforms.low.value.set(['#fcf2d9','#bbc6cb','#594858'][i])
   scene.fog.color.set(['#dbe6f1','#a5b7c5','#19223b'][i]);scene.fog.density=[.005,.014,.008][i]
   hemi.color.set(['#dbeeff','#d7e3ff','#89a3e8'][i]);hemi.intensity=[1.54,1.98,.85][i]
   hemi.groundColor.set(['#dbc8a9','#9ea6ad','#625a73'][i])
   sun.color.set(['#fff0d4','#dde8ff','#b6c8ff'][i]);sun.intensity=[2.92,.76,.51][i]
   road.color.set(['#686b72','#4d5966','#828996'][i])
   spill.opacity=[0,.17,.44][i]
   wetSurface.value=i===1?1:i===2?.18:0
   for(const m of stores){m.emissive.set('#ffe6bb');m.emissiveIntensity=[.31,.53,1.53][i]}
   cool.emissive.set(i===2?'#344d71':'#37556b')
   for(const m of canopies)m.emissiveIntensity=[.79,.52,.064][i]
   glow.opacity=[.03,.52,1][i];warm.emissive.set(['#180c02','#3e2e16','#ffca72'][i])
   panes.emissive.set(i===2?'#546882':'#486583')
   rain.visible=i===1;beam.visible=i>0;beamMat.opacity=i===2?.76:.33
   btn('weather').innerHTML=svg(['sun','rain','night'][i])+'<span>'+['Clear','Rain','Night'][i]+'</span>'
   btn('traffic').querySelector('span').textContent=['Light','Normal','Busy'][traffic]
   btn('camera').querySelector('span').textContent=['Chase','Driver','High'][mode]
   ui.classList.toggle('dd-interior',mode===1)
 }
 const physics=drivePhysics(spec,model?.userData.dimensions)
 const cockpit=driverControls(ui,renderer,scene,player,paint,spec,model,physics,()=>paused,()=>sound&&audio?.ctx)
 const pressed=new Set(),pointers=new Map(),cleanup=[]
 const on=(t,name,fn,opts)=>{t.addEventListener(name,fn,opts);cleanup.push(()=>t.removeEventListener(name,fn,opts))}
 let time=0,s=0,x=RIGHT,v=0,steer=0,yaw=0,faults=0,stops=0,started=false,topSpeed=0,elapsed=0
 let over=0,wrong=0,errorUntil=0,errorMsg='',lastFail=-5,warningKind='',slip=0,lastNotice=''
 let trafficCars=[],leadCars=[]
 const overlay=ui.querySelector('.dd-overlay')
 function resetTraffic(){
  trafficCars=Array.from({length:[2,4,7][traffic]},(_,i)=>({s:s+30+i*[140,66,34][traffic],v:9+rand()*3,i:i+2}))
  leadCars=Array.from({length:[0,1,3][traffic]},(_,i)=>({s:s+(traffic===1?145:80)+i*63,v:7,i:i+4}))
 }
 function reset(){
  time=0;s=0;x=RIGHT;v=0;steer=0;yaw=0;faults=0;stops=0;started=false;finished=false;topSpeed=0;elapsed=0
  over=0;wrong=0;errorUntil=0;lastFail=-5;warningKind='';slip=0;lastNotice=''
  for(const e of events)Object.assign(e,{active:false,saved:false,failed:false,wait:0,start:null,cleared:false})
  physics.clear();cockpit.reset();resetTraffic();pause(false)
 }
 function say(title,desc,kind='quiet',glyph='go'){
  if(lastNotice!==glyph){uiEls.glyph.innerHTML=svg(glyph);lastNotice=glyph}
  if(uiEls.coach.dataset.kind!==kind)uiEls.coach.dataset.kind=kind
  set('advice',title);set('detail',desc)
 }
 const recap=()=>stops+' good stop'+(stops===1?'':'s')+' · '+faults+' intervention'+(faults===1?'':'s')
 const report=()=>({distance:Math.floor(s),infractions:faults,stops,summary:(finished?'Route complete':'Practice drive')+' · '+Math.floor(s)+' m · '+recap()})
 function pause(open){
   cockpit.clearPan();pressed.clear();pointers.clear();ui.querySelectorAll('.dd-down').forEach(e=>e.classList.remove('dd-down'))
   paused=open;overlay.hidden=!open;last=0
   if(audio)audio.enable(!open&&sound)
   if(open){
     set('dialogtitle',finished?'You reached the gate':'Drive paused')
     set('report',title+' · '+Math.floor(s)+' m driven · '+Math.round(topSpeed)+' km/h peak')
     set('recap',recap())
     btn('resume').hidden=finished
     btn('leave').textContent=finished?'Finish drive':'End drive'
   }
 }
 function toggleSound(){
   try{
    if(!audio)audio=DriveSound.create(spec)
    sound=!sound;audio.enable(sound)
    btn('sound').innerHTML=svg(sound?'sound':'mute')
   }catch{btn('sound').hidden=true}
 }
 function fail(type,message){
  if(time-lastFail<1.6&&warningKind===type)return
  faults++;lastFail=time;warningKind=type;errorMsg=message;errorUntil=time+2.7
 }
 function updateScenes(dt){
  for(const e of signals){
   const t=(time+e.offset)%24
   const phase=t<10?'green':t<13?'amber':t<23?'red':'both'
   if(e.phase!==phase){
    e.phase=phase
    for(const set of e.lamps)for(let k=0;k<3;k++){
      set[k].material=[phase==='red'||phase==='both',phase==='amber'||phase==='both',phase==='green'][k]?lampOn[k]:dark
    }
   }
   e.active=phase==='red'||phase==='both'
   e.crossTraffic=t>14&&t<21.5
   e.crossPos=-(t-17.75)*8.3
  }
  for(const e of [...crossings,...rights]){
   if(e.start===null&&e.s-s<36)e.start=time
   const t=e.start===null?-1:time-e.start
   e.walk=t
   e.active=e.type==='cross'?t>=0&&t<8.5:t>=0&&t<5.55
   if(e.type==='priority')e.crossPos=26-t*5.95
  }
  // Opposing drivers yield at the same signals and zebra crossings. Light traffic has no lead car.
  for(const direction of [-1,1]){
   const actors=direction<0?trafficCars:leadCars
   for(const q of actors){
    let target=limitAt(q.s)/3.6*(direction<0?.84:.74)
    const laneEvents=events.filter(e=>direction>0||e.type!=='priority')
    let stop=Infinity
    for(const e of laneEvents){
      if(!e.active&&!(e.type==='signal'&&e.phase==='amber'))continue
      const gap=(e.s-q.s)*direction-(e.s-e.stop)-2.85
      if(gap>-.4)stop=Math.min(stop,gap)
    }
    for(const z of actors)if(z!==q&&(z.s-q.s)*direction>0)stop=Math.min(stop,(z.s-q.s)*direction-6.1)
    target=Math.min(target,Math.sqrt(Math.max(0,stop)*5.6))
    q.v=clamp(target,Math.max(0,q.v-dt*4.3),q.v+dt*2.15)
    q.s+=direction*Math.min(q.v*dt,Math.max(0,stop))
    if(direction<0&&q.s<s-65){q.s=Math.max(s+166,...actors.map(o=>o.s))+[70,52,32][traffic];q.v=9}
   }
  }
 }
 function key(action){return pressed.has(action)||[...pointers.values()].includes(action)}
 function tick(dt){
  time+=dt;updateScenes(dt)
  const gas=key('up')||cockpit.pad.gas,brake=key('dn')||key('hard')||cockpit.pad.brake
  const steering=Number(key('rt'))-Number(key('lt'))||cockpit.pad.axis
  if(gas)started=true
  if(started)elapsed+=dt
  const wet=weather===1
  const motion=physics.step(dt,v,{gas,brake,hard:key('hard'),axis:steering*.48,wet})
  v=motion.speed
  const oldS=s
  // The lesson follows its centreline, retaining assisted return and safety stops.
  yaw=clamp(yaw+motion.distance*motion.curvature-dt*yaw*(steering?1.95:4.7),-.25,.25)
  let nx=x+motion.distance*Math.sin(yaw),next=s+motion.distance*Math.cos(yaw)
  const edge=3.78-width/2-.06
  if(Math.abs(nx)>edge){
   nx=clamp(nx,-edge,edge)
   if(Math.abs(yaw)>.012&&time>slip){fail('edge','Keep out of the cycle lane. Steer back to the right lane.');slip=time+4;v*=.55}
   yaw=0
  }
  if(!steering&&Math.abs(yaw)<.022&&v>.1&&nx>0)nx=lerp(nx,RIGHT,1-Math.exp(-dt*.84))
  if(nx<width/2&&v>0){wrong+=dt;if(wrong>.56){fail('lane','Stay in the right lane. Watch for oncoming traffic.');wrong=-2}}
  else wrong=0
  let behind=Infinity
  for(const car of leadCars){
   const gap=car.s-s-len/2-2.27
   if(gap>-.4){
    behind=Math.min(behind,gap)
    if(gap<1.53&&v>car.v){
     if(v>car.v+.7)fail('follow','Automatic brake. Leave more space to the vehicle ahead.')
     v=Math.min(car.v,Math.max(0,gap-1)/dt);next=s+v*dt
    }
   }
  }
  if(nx<.61&&trafficCars.some(car=>car.s-s>-2&&car.s-s<9)){
    fail('opposite','Oncoming car. Your vehicle was returned to the right lane.')
    nx=RIGHT;v=0;next=s;yaw=0
  }
  x=nx
  const front=s+len*.5
  const target=events.find(e=>e.stop>=front-.04)
  if(target){
   const gap=target.stop-front
   if(target.active){
    if(gap<=10&&v<=.14&&brake&&!target.saved&&!target.failed){
      target.wait+=dt
      if(target.wait>.37){target.saved=true;stops++}
    }
    if(next+len*.5>=target.stop-.026){
      if(!target.saved&&!target.failed&&v>.15){
       const msg={signal:'Red signal. Stop before the line and wait for green.',cross:'Yield to pedestrians intending to cross. Wait until it is clear.',priority:'Give way to vehicles approaching from the right here.'}
       fail('stop',msg[target.type]);target.failed=true
      }
      next=target.stop-len*.5-.026;v=0
    }
   }
  }
  s=Math.min(END,Math.max(s,next))
  const limit=limitAt(s),speed=Math.round(v*3.6)
  topSpeed=Math.max(topSpeed,speed)
  if(speed>limit+1){
   over+=dt
   if(over>.84){fail('fast','Above the posted limit. Ease off and brake.');over=-4}
  }else over=0
  if(s>=END-.015){finished=true;pause(true)}
  steer=motion.angle+Math.atan(physics.wb*(tangent(s+1)-tangent(s-1))*.5)
  if(model){model.rotation.x=motion.pitch;model.rotation.z=motion.roll}
  cockpit.update(dt,s-oldS,steer,v<motion.speed?.95:motion.brake,false,weather,motion.throttle)
  if(audio&&sound)audio.update(time,v,motion.throttle,false,Number(weather===1),mode===1,false,motion.brake)
  if(time<errorUntil)say('Safety intervention',errorMsg,'bad','alert')
  else if(x<width*.5)say('Move right','Use the right lane. Check for oncoming traffic.','warn','alert')
  else if(speed>limit)say('Reduce speed','The posted limit is '+limit+' km/h. Slow down for conditions.','warn','alert')
  else if(behind<Math.max(6,1.3*v))say('Watch your gap','Keep enough space to stop if the car ahead brakes.','warn','alert')
  else if(!started)say('Drive straight to the gate','Hold W or Drive. Brake before crossings. Assisted steering.')
  else if(target&&target.stop-front<54){
    const d=Math.max(0,Math.round(target.stop-front)),m=d+' m · '
    if(target.type==='signal'){
     if(target.active)say(target.phase==='both'?'Red + amber · wait':m+'Red light',target.saved?'Good stop. Wait for green and a clear junction.':'Stop before the white line. Wait for green.','bad','alert')
     else if(target.phase==='amber')say(m+'Amber light','Stop before the junction if you can do so safely.','warn','alert')
     else say(m+'Green light','Check that your exit is clear before entering.','quiet','go')
    }else if(target.type==='cross'){
      if(target.active)say(m+'Pedestrian crossing',target.saved?'Good stop. Wait for everyone to cross.':'Slow down and yield. Stop if needed. No overtaking.','warn','alert')
      else say(m+'Zebra crossing','Watch for people intending to cross. Keep the crossing clear.')
    }else if(target.active)say(m+'Car from the right',target.saved?'Good stop. Check that the junction is clear.':'No priority signs here. Give way to the right.','warn','alert')
    else say(m+'Unsigned junction','Check both ways. Traffic from the right has priority here.')
  }else if(limits.some(([loc,l])=>l===30&&s<loc&&loc-s<47)){
    say('30 km/h ahead','Slow down before passing the speed limit sign.','warn','alert')
  }else if(s>END-55)say('Approaching the gate','Follow the road to finish your drive.','quiet','flag')
  else if(wet)say('Wet road','Allow more room to stop. Reduce speed for poor visibility.')
  else if(weather===2)say('Night driving','Stay within the distance you can see to be clear.')
  else say('Continue straight','Stay right and keep a safe gap. Watch for new signs.')
  set('location',way(s));set('left',Math.ceil(END-s)+' m left')
  set('limit',limit);set('speed',speed);set('gear',brake?'●':'D')
  set('clean',stops);set('warnings',faults)
  uiEls.speed.classList.toggle('dd-fast',speed>limit)
  uiEls.tach.style.transform='scaleX('+clamp(v/18,0,1)+')'
  uiEls.tach.style.background=brake?'#ff8b67':'#d5f279'
  uiEls.bar.style.transform='scaleX('+s/END+')'
 }
 function animateCity(){
   beginTraffic()
   for(const direction of [-1,1])for(const q of direction<0?trafficCars:leadCars){
     if(q.s>s-64&&q.s<s+144&&q.s<END+2)otherCar(q.s,RIGHT*direction,direction<0?pi:0,q.i,q.v<4)
   }
   for(const e of junctions){
    if(e.s<s-17||e.s>s+132)continue
    if(e.type==='priority'){
      if(e.walk>=0&&e.walk<9)otherCar(e.s+2,e.crossPos,pi/2,3)
    }else if(e.crossTraffic){
      otherCar(e.s+1.91,e.crossPos,pi/2,0)
      if(traffic>0)otherCar(e.s-1.91,-e.crossPos+3,-pi/2,1)
      if(traffic===2)otherCar(e.s+1.91,e.crossPos+11,pi/2,2)
    }
   }
   for(const e of crossings){
    if(e.s<s-13||e.s>s+109)continue
    for(let i=0;i<2;i++){
      const delta=e.walk-i*.68,travel=clamp(delta,0,8.52),moving=travel>0&&travel<8.52
      const l=6.24-travel*1.52
      pedestrian(e.s+(i===0?-.44:.45),l,pi/2,i+1,moving?Math.sin(delta*6.7):0)
    }
   }
   for(let j=0;j<streetlife.length;j++){
    const p=streetlife[j],pos=p.s+Math.sin(j*.73+time*.12)*7
    if(pos<s-12||pos>s+79||closeTo(pos,6.1,junctions)||pos>788||pos>389&&pos<455&&Math.abs(p.l)>7.51)continue
    const direction=Math.cos(j*.73+time*.12)>0
    pedestrian(pos,p.l,direction?0:pi,j,Math.sin(j+time*5.4))
   }
   flushTraffic()
   for(const m of renderBatches)m.visible=m.userData.s>s-145&&m.userData.s<s+251&&!(weather===0&&m.material===spill)
   if(weather===1){
     for(let i=0;i<rainPos.length;i+=6){
       const y=(time*14+i*1.736)%14
       rainPos[i+1]=12-y;rainPos[i+4]=12.27-y
     }
     rainGeometry.attributes.position.needsUpdate=true
     rain.position.copy(camera.position)
   }
 }
 function render(){
  player.position.copy(getVec(s,x,.026));player.rotation.y=-tangent(s)-yaw
  player.visible=mode!==1
  cockpit.camera(mode)
  if(mode!==1&&camera.fov!==outsideFov){camera.fov=outsideFov;camera.updateProjectionMatrix()}
  const shift=Math.max(0,1.25-camera.aspect)
  if(mode===1){
   cockpit.position(camera,{x:player.position.x,z:player.position.z,h:-pi/2-player.rotation.y,speed:v*3.6,time,trip:s,pitch:model?.rotation.x||0,roll:model?.rotation.z||0})
  }else{
   const rear=mode===2?11.8:Math.max(7,len*.5+6.04)
   const back=rear+shift*2.2
   camera.position.copy(getVec(s-back,x*.79-yaw*back*.65,(mode===2?7.46:3.26+height*.28)+shift*1.9))
   const finishView=clamp((s-734)/65,0,1)
   camera.lookAt(getVec(s+(mode===2?6.7:5.3),x+yaw*4,(mode===2?1.05:.75)+Math.min(.92,finishView)*2.5))
   cockpit.panOutside(camera,player.position.x,height*.48,player.position.z)
  }
  const target=getVec(s+20,0,.4)
  // Snap the shadow centre to a texel grid while following the player.
  target.x=Math.round(target.x*mapSize/50)*50/mapSize;target.z=Math.round(target.z*mapSize/50)*50/mapSize
  sun.target.position.copy(target);sun.position.copy(target).add(sunOffset)
  spree.map.offset.x=time*.008
  sky.material.uniforms.clock.value=time
  sky.position.copy(camera.position)
  beam.position.copy(getVec(s+9+len*.5,x+yaw*8,.085));beam.rotation.set(-pi/2,-tangent(s)-yaw,0,'YXZ')
  animateCity()
  renderer.render(scene,camera)
  cockpit.render({x:player.position.x,z:player.position.z,h:-pi/2-player.rotation.y,reverse:false,time,weather,driver:mode===1,
   angle:steer,speed:v*3.6,limit:limitAt(s),trip:s,road:way(s),hint:uiEls.advice.textContent,turn:0,parking:false,map:null})
 }
 let outsideFov=59
 function fit(){
  const w=Math.max(ui.clientWidth,1),h=Math.max(ui.clientHeight,1)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6,Math.sqrt(1760000/(w*h))))
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=outsideFov=clamp(59+Math.max(0,1.4-w/h)*18,55,78);camera.updateProjectionMatrix()
  if(paused)render()
 }
 function animate(ms){
  if(disposed)return
  frame=requestAnimationFrame(animate)
  if(paused||document.hidden||last&&ms-last<1000/55-.3)return
  const delta=Math.min(last?(ms-last)/1000:1/60,.14)
  last=ms
  cockpit.readPad(id=>{if(id==='camera')action(id)})
  let dt=delta
  while(dt>.0001&&!paused){const step=Math.min(1/75,dt);tick(step);dt-=step}
  render()
 }
 const commands={KeyW:'up',KeyS:'dn',KeyA:'lt',KeyD:'rt',Space:'hard'}
 function action(id){
  if(disposed)return
  if(id==='exit'||id==='leave'){onExit(started?report():null);return}
  if(id==='restart'){reset();return}
  if(id==='resume'||id==='pause'){if(!finished)pause(!paused);return}
  if(paused)return
  if(id==='camera')mode=(mode+1)%3
  if(id==='sound')toggleSound()
  if(id==='weather')weather=(weather+1)%3
  if(id==='traffic'){traffic=(traffic+1)%3;resetTraffic()}
  conditions()
 }
 on(window,'keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return
   if(!commands[e.code]&&!['KeyP','KeyC','Escape'].includes(e.code))return
   if(e.code==='Space'&&paused)return
   e.preventDefault();e.stopPropagation()
   if(!e.repeat){
    if(e.code==='KeyP'||e.code==='Escape')action('pause')
    else if(e.code==='KeyC')action('camera')
    else if(!paused)pressed.add(commands[e.code])
   }
 },true)
 on(window,'keyup',e=>pressed.delete(commands[e.code]))
 on(window,'blur',()=>{cockpit.clearPan();if(!disposed&&!paused&&started)pause(true);pressed.clear();pointers.clear()})
 on(document,'visibilitychange',()=>{if(document.hidden)cockpit.clearPan();if(document.hidden&&started&&!paused)pause(true);last=0})
 on(ui,'click',e=>{const el=e.target.closest('[data-dd]');if(el&&!el.closest('.dd-touch'))action(el.dataset.dd)})
 on(ui,'pointerdown',e=>{
   const target=e.target.closest('.dd-touch button');if(!target||paused)return
   target.setPointerCapture(e.pointerId);target.classList.add('dd-down');pointers.set(e.pointerId,target.dataset.dd)
   e.preventDefault()
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture'])on(ui,name,e=>{
   const id=pointers.get(e.pointerId)
   if(id){pointers.delete(e.pointerId);btn(id).classList.remove('dd-down')}
 })
 const ro=new ResizeObserver(fit);ro.observe(ui)
 reset();fit();conditions();animate(performance.now())
 return function cleanupDrive(){
  if(disposed)return
  disposed=true
  cancelAnimationFrame(frame);ro.disconnect();cleanup.forEach(fn=>fn());cockpit.dispose()
  if(audio){audio.ctx.close().catch(()=>{})}
  const objects=new Set()
  scene.traverse(o=>{
   if(o.isInstancedMesh)objects.add(o)
   if(o.geometry)objects.add(o.geometry)
   if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){
    objects.add(m);if(m.map)objects.add(m.map)
   }
  })
  for(const item of fleet)if(item)objects.add(item.g)
  objects.add(taxiPaint)
  for(const m of [...textures.values(),...mcache.values()]){objects.add(m);if(m.map)objects.add(m.map)}
  for(const o of objects)o.dispose()
  clouds.dispose();sun.shadow.dispose()
  scene.environment?.dispose?.()
  renderer.dispose();ui.remove()
 }
}
window.startDrive=startDrive
})()
