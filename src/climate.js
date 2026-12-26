/* Living Berlin. Weather, sky, street lighting and road reflections are all
   generated locally. Hours describe an artistic day, independent of date. */
;(()=>{
'use strict'
const T=THREE,{PI,sin,cos,min,max,abs}=Math
const clip=t=>Math.max(0,Math.min(1,t))
const smooth=(a,b,t)=>{const u=clip((t-a)/(b-a));return u*u*(3-2*u)}
const uniform=value=>({value})
function berlinClimate({scene,renderer,camera,materials,lights,sun,mobile,canvas}){
 let seed=3822147
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const c0=new T.Color(),c1=new T.Color()
 const noiseData=new Uint8Array(256*256)
 for(let i=0;i<noiseData.length;i++)noiseData[i]=rand()*255
 const noise=new T.DataTexture(noiseData,256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping
 noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 const skyDir=new T.Vector3(),night=uniform(0),damp=uniform(0),cloud=uniform(0),snow=uniform(0),dusk=uniform(0),clock=uniform(0)
 const haze=uniform(scene.fog.color),high=uniform(new T.Color()),low=uniform(new T.Color()),solar=uniform(skyDir)
 const sky=new T.Mesh(new T.SphereGeometry(2180,32,18),new T.ShaderMaterial({
  uniforms:{haze,high,low,cloud,night,solar,clock,dusk,field:uniform(noise)},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   varying vec3 dir;uniform vec3 haze,high,low,solar;uniform sampler2D field;
   uniform float clock,night,cloud,dusk;
   float n(vec2 p){return texture2D(field,p/256.).r;}
   void main(){
    vec3 v=normalize(dir);float t=smoothstep(-.075,.61,v.y);
    vec3 col=mix(low,high,pow(t,.54));
    vec2 p=v.xz*1.39/max(.028,v.y+.021)+vec2(clock*.013+83.,-18.);
    float f=.5*n(p)+.25*n(2.07*p)+.14*n(4.21*p)+.075*n(8.67*p)+.035*n(17.4*p);
    float cover=smoothstep(.525-cloud*.34,.696-cloud*.1,f)*smoothstep(.006,.142,v.y);
    float facing=max(0.,dot(v,solar));
    float glow=pow(facing,14.);
    vec3 lit=mix(vec3(.8,.87,.96),vec3(1.,.51,.223),dusk);
    vec3 dark=mix(vec3(.52,.61,.68),vec3(.31,.18,.24),dusk);
    vec3 overcast=mix(low*.65,high*1.37,smoothstep(.23,.71,f));
    vec3 clouds=mix(dark,lit,smoothstep(.23,.68,f)+.32*glow);
    clouds=mix(clouds,overcast,max(cloud,night));
    col+=mix(vec3(.12,.141,.15),vec3(1.,.27,.064),dusk)*glow*(1.-cloud)*(1.-night);
    col=mix(col,clouds,cover*.97);
    float disc=1.-smoothstep(.012,.014,length(v-solar));
    col+=vec3(1.,.837,.524)*(disc*4.3+.42*pow(facing,110.)+.7*pow(facing,1300.))*(1.-night)*(1.-cloud)*(1.-.84*cover);
    if(night>.67){
     float star=step(.994,n(floor(v.xy*380.)+.5))*smoothstep(.09,.28,v.y);
     float moon=1.-smoothstep(.009,.011,length(v-normalize(vec3(-.72,.35,.68))));
     col+=vec3(.81,.89,1.)*smoothstep(.67,1.,night)*(star*.36+moon*.88)*(1.-max(cloud,cover));
    }
    gl_FragColor=vec4(mix(haze,col,smoothstep(-.037,.102,v.y)*.87+.13),1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=10;sky.frustumCulled=false;scene.add(sky)
 const beams=[-1,1].map(side=>{
  const headlight=new T.SpotLight('#fff8e4',0,62,.474,.79,1.11)
  scene.add(headlight,headlight.target)
  return {headlight,side}
 })
 // One draw per precipitation type. World-anchored particles move continuously
 // through the driver's frame, also when turning and in the side mirrors.
 const wind=uniform(0),focus=uniform(new T.Vector3()),scale=uniform(1)
 function particles(flakes){
  const n=flakes?(mobile?1600:3900):(mobile?1800:4700),mult=flakes?1:2
  const p=new Float32Array(n*mult*3),a=new Float32Array(n*mult*2)
  for(let i=0;i<n;i++){
   const x=rand()*50,y=rand()*20,z=rand()*50,r=rand()
   for(let j=0;j<mult;j++){
    const k=mult*i+j
    p.set([x,y,z],k*3);a.set([r,j],k*2)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('drop',new T.BufferAttribute(a,2))
  const mat=new T.ShaderMaterial({uniforms:{clock,focus,wind,scale,night},transparent:true,depthWrite:false,
   vertexShader:`
    attribute vec2 drop;
    uniform vec3 focus;
    uniform float clock,wind,scale;
    varying float alpha;
    void main(){
     vec3 q=position;
     float f=drop.x;
     ${flakes?`
     q.x+=sin(clock*1.28+f*128.)*.37-clock*.81;
     q.z+=cos(clock*1.03+f*12.)*.27+clock*.61;
     q.y-=clock*(1.15+.66*f);`:`
     q.x-=clock*1.19;
     q.z+=clock*.85;
     q.y-=clock*(13.5+f*5.);`}
     q=mod(q-focus,vec3(50.,20.,50.))-vec3(25.,0.,25.)+focus;
     ${flakes?'':'q+=drop.y*vec3(.047+wind*.027,.5+wind*.21,-.032);'}
     vec4 v=viewMatrix*vec4(q,1.);
     float d=length(v.xyz);
     alpha=smoothstep(1.6,4.2,d)*(1.-smoothstep(14.,25.,d))*(.57+.43*f);
     gl_Position=projectionMatrix*v;
     ${flakes?'gl_PointSize=clamp(scale*(.022+.034*f)/max(-v.z,.3),1.2,6.);':'alpha*=(.15+wind*.18)*step(f,.52+.48*wind);'}
    }`,
   fragmentShader:`
    uniform float night;
    varying float alpha;
    void main(){
     float a=alpha;
     ${flakes?'a*=1.-smoothstep(.21,.5,length(gl_PointCoord-.5));':''}
     gl_FragColor=vec4(vec3(.91,.935,.97)*(1.-night*.53),a);
     #include <colorspace_fragment>
    }`
  })
  const obj=flakes?new T.Points(geo,mat):new T.LineSegments(geo,mat)
  obj.frustumCulled=false;obj.visible=false;scene.add(obj)
  return obj
 }
 const rain=particles(false),flakes=particles(true)
 // Night windows are lit independently instead of illuminating entire facades.
 for(let i=0;i<5;i++){
  const m=materials['wall'+i]
  const edge=i===2?'vec2(.03,.033)':i===4?'vec2(.06,.274)':'vec2(.18,.15)'
  m.customProgramCacheKey=()=> 'SDwindow'+i
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{night,dusk,low,high})
   shader.vertexShader='varying vec3 facade;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfacade=position;')
   shader.fragmentShader='varying vec3 facade;uniform float night,dusk;uniform vec3 low,high;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 grid=vMapUv*vec2(4.,3.);
    vec2 f=fract(grid);
    vec2 pane=smoothstep(${edge},${edge}+.023,min(f,1.-f));
    float windowMask=pane.x*pane.y*smoothstep(.011,.026,abs(.5-f.x));
    windowMask*=smoothstep(.006,.024,abs(f.y-.603));
    vec2 id=floor(grid)+floor(facade.xz*.031)*11.3+floor(facade.y/10.35);
    vec3 hash3=fract(vec3(id.xyx)*vec3(.1031,.1030,.0973));
    hash3+=dot(hash3,hash3.yzx+33.33);
    float pattern=fract((hash3.x+hash3.y)*hash3.z);
    vec3 reflection=inverseTransformDirection(reflect(normalize(-vViewPosition),normal),viewMatrix);
    vec3 glass=mix(low,high,smoothstep(.03,.61,reflection.y));
    outgoingLight+=glass*(.026+.059*dusk)*windowMask*smoothstep(-.15,.42,reflection.y);
    vec3 light=mix(vec3(1.,.57,.289),vec3(.67,.86,1.),smoothstep(.801,.97,pattern));
    outgoingLight+=light*(.061+pattern*.28+diffuseColor.r*.46)*windowMask*night*step(.723,pattern);
    #include <opaque_fragment>`)
  }
 }
 materials.shops.emissiveMap=materials.shops.map
 // Locate fixtures from the streamed streetlamp batches. The same coordinates
 // drive both the glowing glass and the warm pools of light underneath.
 const lamps=new WeakMap(),fixtures=[]
 const nLamp=mobile?32:72
 const lampPos=new Float32Array(nLamp*3)
 const lampGeo=new T.BufferGeometry(),lampBuf=new T.BufferAttribute(lampPos,3).setUsage(T.DynamicDrawUsage)
 lampGeo.setAttribute('position',lampBuf)
 const lampMat=new T.ShaderMaterial({uniforms:{scale,night,cloud},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`
  uniform float scale;
  varying float power;
  void main(){
   vec4 v=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*v;
   gl_PointSize=clamp(2.65*scale/max(1.,-v.z),5.,144.);
   power=1.-smoothstep(72.,151.,-v.z);
  }`,
 fragmentShader:`
  uniform float night,cloud;varying float power;
  void main(){
   vec2 p=gl_PointCoord-.5;
   float r=length(p)*2.;
   float bloom=pow(max(0.,1.-r),3.)*(.46+.47*cloud)+.62*(1.-smoothstep(.04,.17,r));
   gl_FragColor=vec4(1.,.814,.483,bloom*night*power);
   #include <colorspace_fragment>
  }`})
 const glow=new T.Points(lampGeo,lampMat);glow.frustumCulled=false;scene.add(glow)
 const stamp=canvas(96,96),ctx=stamp.getContext('2d')
 const grad=ctx.createRadialGradient(48,48,0,48,48,48)
 grad.addColorStop(0,'#fff');grad.addColorStop(.4,'#ffffffa0');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
 const stampMap=new T.CanvasTexture(stamp)
 const pools=new T.InstancedMesh(new T.PlaneGeometry(19,19).rotateX(-PI*.5),new T.MeshBasicMaterial({map:stampMap,color:'#ffe3ae',transparent:true,opacity:.08,depthWrite:false,blending:T.AdditiveBlending}),nLamp)
 pools.frustumCulled=false;scene.add(pools)
 const matrix=new T.Matrix4()
 let lastX=Infinity,lastZ=Infinity
 function lampsAt(x,z){
  if(abs(x-lastX)+abs(z-lastZ)<8)return
  lastX=x;lastZ=z;fixtures.length=0
  for(const g of scene.children){
   if(!g.isGroup)continue
   const geometry=g.children.find(o=>o.material===materials.beam)?.geometry
   if(!geometry)continue
   if(!lamps.has(geometry)){
    const pos=geometry.attributes.position,arr=[]
    for(let i=0;i+19<pos.count;i+=20){
     arr.push([(pos.getX(i)+pos.getX(i+5))*.5,(pos.getZ(i)+pos.getZ(i+5))*.5])
    }
    lamps.set(geometry,arr)
   }
   for(const [a,b] of lamps.get(geometry)){
    const d=(a-x)**2+(b-z)**2
    if(d<155**2)fixtures.push([a,b,d])
   }
  }
  fixtures.sort((a,b)=>a[2]-b[2])
  const n=min(nLamp,fixtures.length)
  for(let i=0;i<n;i++){
   const [px,pz]=fixtures[i]
   lampBuf.setXYZ(i,px,7.045,pz);pools.setMatrixAt(i,matrix.makeTranslation(px,.041,pz))
  }
  lampGeo.setDrawRange(0,n);pools.count=n;lampBuf.needsUpdate=pools.instanceMatrix.needsUpdate=true
 }
 // A small mirrored scene texture is projected onto the road in world space.
 // Reuse it across frames and fade to sky at its edges and in the wing mirrors.
 const tex=new T.WebGLRenderTarget(384,240,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
 const mirror=new T.PerspectiveCamera(),mirrorVP=uniform(new T.Matrix4()),reflected=uniform(0)
 const aim=new T.Vector3(),sunColour=uniform(new T.Color()),viewer=uniform(new T.Vector3())
 let lastRef=-100,lastKey=''
 const hide=['street','park','paving','water','paint','shade'].map(k=>materials[k]).concat([rain,flakes,pools]).filter(Boolean)
 function drawWet(time,dt,key){
  if(mobile||damp.value<.08){reflected.value=0;lastRef=-100;return}
  if(time>lastRef&&time-lastRef<.069&&dt>0&&key===lastKey)return
  camera.updateMatrixWorld()
  camera.getWorldDirection(aim)
  mirror.position.copy(camera.position);mirror.position.y*=-1
  aim.y*=-1
  mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1
  mirror.lookAt(aim.add(mirror.position))
  mirror.fov=Math.min(camera.fov+5,110);mirror.aspect=camera.aspect;mirror.near=.15;mirror.far=2600
  mirror.updateMatrixWorld();mirror.updateProjectionMatrix()
  mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  // Linear output from the render target is colour-managed in the main pass.
  const target=renderer.getRenderTarget(),sh=renderer.shadowMap,enabled=sh.autoUpdate,needed=sh.needsUpdate
  const states=hide.map(o=>o.visible)
  try{
   sh.autoUpdate=false;sh.needsUpdate=false
   hide.forEach(o=>o.visible=false)
   renderer.setRenderTarget(tex)
   renderer.render(scene,mirror)
   reflected.value=1;lastRef=time;lastKey=key
   viewer.value.copy(camera.position)
  }finally{
   hide.forEach((o,k)=>o.visible=states[k])
   sh.autoUpdate=enabled;sh.needsUpdate=needed
   renderer.setRenderTarget(target)
  }
 }
 materials.street.customProgramCacheKey=()=> 'SDpavement32'
 materials.street.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{damp,snow,night,low,cloud,solar,sunColour,mirrorVP,reflected,viewer,field:uniform(noise),wetView:uniform(tex.texture)})
  shader.vertexShader='varying vec3 road;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nroad=position;')
  shader.fragmentShader=`
   varying vec3 road;
   uniform sampler2D field,wetView;
   uniform float damp,snow,night,cloud,reflected;
   uniform vec3 low,solar,sunColour,viewer;
   uniform mat4 mirrorVP;
   float tarmac(vec2 p){return texture2D(field,p/256.).r;}
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 p=road.xz;
   vec3 e=road-cameraPosition;
   float d=length(e);
   vec3 ray=normalize(e);
   float patchy=tarmac(p*.56)*.62+tarmac(p*1.98)*.27+tarmac(p*4.2)*.11;
   float grit=(tarmac(p*85.)-.5)*(1.-smoothstep(3.,21.,d));
   float rough=tarmac(p*4.41)-.5;
   float tracks=0.;
   ${renderer.capabilities.isWebGL2?`
    // The local texture coordinate spans the full carriageway. Recover the
    // carriageway width in metres from the surface Jacobian.
    vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);
    float det=ux.x*uy.y-uy.x*ux.y;
    float width=length(dFdx(p)*uy.y-dFdy(p)*ux.y)/max(abs(det),.00000000001);
    float lanes=clamp(floor(width/3.46+.5),1.,7.);
    float crossLane=abs(fract(vMapUv.x*lanes)-.5)*width/lanes;
    float groove=abs(crossLane-.774-.11*rough);
    tracks=(1.-smoothstep(.097,.406,groove))*(1.-smoothstep(20.,90.,d));
    tracks*=smoothstep(5.2,6.6,width);
   `:''}
   float wear=tarmac(p*.196);
   float seam=smoothstep(.478,.5,wear+rough*.008)*(1.-smoothstep(.5,.519,wear+rough*.008));
   outgoingLight*=.928+patchy*.18+grit*.31+rough*.077-.072*tracks-.096*seam;
   float grazing=pow(max(0.,1.-abs(ray.y)),3.);
   vec3 ref=vec3(ray.x,-ray.y,ray.z);
   float sheen=pow(max(0.,dot(ref,solar)),44.);
   outgoingLight+=(1.-night)*(1.-cloud)*sunColour*sheen*(.036+.22*damp)*grazing;
   if(damp>.001){
    float pool=smoothstep(.454,.64,patchy+grit*.054);
    vec3 bounced=low*.31;
    if(reflected>.5){
     vec4 coord=mirrorVP*vec4(road,1.);
     vec2 st=coord.xy/max(coord.w,.01)*.5+.5;
     float edge=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
     if(edge>0.){
      float smear=(.4+.6*(1.-pool))*(1.-smoothstep(5.,68.,d)*.8);
      st+=vec2((tarmac(p*15.3)-.5)*.021,(rough*.036+grit*.058))*smear;
      vec3 spec=texture2D(wetView,st).rgb;
      float spread=.013*smear;
      spec=spec*.6+.2*(texture2D(wetView,st-vec2(0.,spread)).rgb+texture2D(wetView,st+vec2(0.,spread)).rgb);
      bounced=mix(bounced,spec,smoothstep(.0,.04,edge)*(1.-smoothstep(.75,3.8,length(viewer-cameraPosition))));
     }
    }
    float strength=clamp((.033+.21*grazing+.32*pool+.12*grit)*damp,0.,.71);
    outgoingLight=mix(outgoingLight,bounced*(1.+night*.54),strength);
   }
   if(snow>.0){
    float ice=smoothstep(.172,.565,patchy+grit*.106+rough*.143);
    outgoingLight+=snow*(.06+.39*ice)*(1.-tracks*.92)*mix(vec3(.82,.89,.98),vec3(.11,.155,.224),night);
   }
   #include <opaque_fragment>`)
 }
 function update(x,z,h,time,dt,env={}){
  const hour=env.hour??13.25,kind=env.kind||'clear'
  const ice=kind==='snow',mist=kind==='fog',storm=kind==='storm',wet=kind==='rain'||storm
  const dark=night.value=clip(env.night??0),cloudy=cloud.value=storm?.97:mist?1:wet?.8:ice?.93:0
  const sunEdge=max(smooth(16.1,17.91,hour)*(1-smooth(18.14,19.1,hour)),smooth(5.18,6.12,hour)*(1-smooth(6.31,8.34,hour)))
  const warm=dusk.value=sunEdge*(1-cloudy*.94)
  damp.value=ice?0:clip(env.wet??(storm?1:wet?.83:0))
  snow.value=ice?1:0;clock.value=time;wind.value=storm?1:0
  sky.position.copy(camera.position)
  focus.value.set(x,0,z)
  scale.value=camera.projectionMatrix.elements[5]*renderer.domElement.height*.5
  const az=PI*.5+(hour-12.125)*.0831,el=1.012*sin((hour-6)*PI/12.25)
  skyDir.set(cos(az)*cos(el),sin(el),sin(az)*cos(el))
  const mix=(color,day,dawn,over,evening)=>{
   color.set(day).lerp(c0.set(dawn),warm).lerp(c1.set(over),cloudy).lerp(c0.set(evening),dark)
  }
  mix(high.value,'#2666ad','#584887',storm?'#2f4357':mist?'#aab9bf':'#627b91','#060f25')
  mix(low.value,'#e5f2ff','#ffab68',storm?'#899aa7':'#ced7de','#344669')
  mix(scene.fog.color,'#c7e0f3','#ffbd8b',storm?'#8497a7':wet?'#98acbd':'#bdc9d0','#142641')
  scene.fog.density=mist?.021:storm?.0095:ice?.0093:wet?.0042:.0021+.0017*dark+.0015*warm
  mix(lights.color,'#edf6ff','#d0ceef','#c9d8e6','#9ebbe6')
  mix(lights.groundColor,'#c9b9a2','#dfaf98','#b2b7c3','#7794b7')
  mix(sun.color,'#fff0d6','#ffa757','#dae6fa','#b7cfff')
  sunColour.value.copy(sun.color)
  lights.intensity=(1.61+cloudy*(storm?.03:.43)-.32*warm)*(1-.68*dark)
  sun.intensity=2.19*(1-.89*cloudy)*(1-.88*dark)
  const tx=Math.round((x+cos(h)*18)*2)/2,tz=Math.round((z+sin(h)*18)*2)/2
  // Restrict the shadow frustum angle near the horizon to avoid swimming edges.
  if(dark>.97)sun.position.set(tx+42,79,tz-38)
  else sun.position.set(tx+skyDir.x*84,max(20,skyDir.y*84),tz+skyDir.z*84)
  sun.target.position.set(tx,0,tz)
  mix(materials.street.color,'#71757b','#696879','#434a53','#707b8b')
  materials.street.color.multiplyScalar(1-.27*damp.value)
  materials.paving.color.set(ice?'#e7ebee':wet?'#9499a2':'#bdb9ac')
  materials.park.color.set(ice?'#f7faff':'#ebeecd')
  materials.park.emissive.set(ice?'#a2adb9':'#000000').multiplyScalar(1-dark*.84)
  materials.shops.emissive.set('#ffdaac').multiplyScalar(dark*1.6+.1*cloudy)
  materials.beam.color.set('#737982').lerp(c0.set('#fff5cc'),dark)
  glow.visible=pools.visible=dark>.025
  pools.material.opacity=dark*(ice?.062:.125)
  if(glow.visible)lampsAt(x,z)
  for(const {headlight,side} of beams){
   const lateral=side*.73,aim=side*1.35
   headlight.position.set(x+2.03*cos(h)-sin(h)*lateral,.84,z+2.03*sin(h)+cos(h)*lateral)
   headlight.target.position.set(x+21*cos(h)-sin(h)*aim,.12,z+21*sin(h)+cos(h)*aim)
   headlight.intensity=dark*59+cloudy*21
  }
  // Keep the beams allocated while dim to avoid rebuilding scene shaders.
  rain.visible=wet;flakes.visible=ice
  drawWet(time,dt,kind)
 }
 function dispose(){
  noise.dispose();stampMap.dispose();tex.dispose()
  for(const obj of [sky,glow,pools,rain,flakes]){
   obj.geometry.dispose();obj.material.dispose();obj.removeFromParent()
  }
  pools.dispose()
  for(const {headlight} of beams){headlight.removeFromParent();headlight.target.removeFromParent()}
 }
 return {update,dispose}
}
window.berlinClimate=berlinClimate
})()
