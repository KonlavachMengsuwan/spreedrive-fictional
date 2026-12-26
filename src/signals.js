/* Driving lights, optics and wheel kinematics. Coordinates in metres, nose at -Z.
   Blink phase and signed travel belong to the simulation. No independent clock. */
;(()=>{
'use strict'
const T=THREE,pi=Math.PI
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const vec=xyz=>new T.Vector3(...xyz)
const zero=[0,0,0,0],reverse=[0,0,1,0],stop=[0,0,0,1]
const amber=[1,.432,.032],ruby=[1,.042,.022],white=[.81,.92,1]
const lamps=new WeakMap()

// Each wheel starts at the same distance from the road. Roll is in the car's
// local frame before the wheel face is mirrored onto the opposite side.
function rolling(body,spec){
 const d=body.userData,base=d.dimensions?.wheelbase||spec.wheelbase||2.58
 const radius=d.wheelRadius||.318
 const bearings=(d.wheels||[]).map(wheel=>({
  wheel,front:wheel.userData.front,offset:wheel.position.x,
  angle:0,initial:wheel.rotation.clone(),mirror:wheel.rotation.z,height:wheel.position.y
 }))
 const up=new T.Vector3(0,1,0),road=new T.Vector3(),suspension=new T.Quaternion()
 function move(delta,distance){
  const turn=Math.tan(clamp(delta,-.695,.695)),k=turn/base
  // The driver can pitch the shell under braking and roll it during cornering.
  // The axle stays horizontal while the suspension takes up that motion.
  road.copy(up).applyQuaternion(suspension.copy(body.quaternion).invert())
  const lean=road.y>.8&&road.y<.999999999
  if(lean)suspension.setFromUnitVectors(up,road)
  for(const w of bearings){
   // Ackermann angles and distance along each tyre's own concentric arc.
   const run=1-w.offset*k,lateral=w.front?turn:0
   const steer=Math.atan2(lateral,run)
   w.angle=(w.angle-distance*Math.hypot(run,lateral)/radius)%(2*pi)
   w.wheel.rotation.set(w.angle,-steer,w.mirror,'YXZ')
   const pos=w.wheel.position
   pos.y=lean?(w.height-pos.x*road.x-pos.z*road.z)/road.y:w.height
   if(lean)w.wheel.quaternion.premultiply(suspension)
  }
 }
 return {move,reset(){for(const w of bearings){
  w.wheel.rotation.copy(w.initial);w.wheel.position.y=w.height
 }}}
}


// Short diagonal sipes and three circumferential grooves run around the
// existing tyre profile. All four moving treads occupy one instanced draw.
function treadMarks(body,shape){
 const {wheels,wheelRadius:r}=body.userData
 const width=shape.tyre?clamp(shape.tyre[1]/1000,.145,.255):clamp(shape.W*.117,.177,.238)
 const pos=[],idx=[]
 function vertex(offset,turn){
  const shoulder=clamp((Math.abs(offset)-.31)/.132,0,1)
  const fraction=(turn*28)%1
  // Match the polygonal tyre, including the flats between radial vertices.
  const radius=(r*(1-.011*shoulder)+.00155)*Math.cos(pi/28)/Math.cos((fraction-.5)*pi/14)
  pos.push(offset*width,radius*Math.sin(turn*2*pi),radius*Math.cos(turn*2*pi))
 }
 function segment(x0,a0,x1,a1,x2,a2,x3,a3){
  const n=pos.length/3
  vertex(x0,a0);vertex(x1,a1);vertex(x2,a2);vertex(x3,a3)
  idx.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 for(let i=0;i<28;i++)for(const x of [-.201,0,.201]){
  segment(x-.015,i/28,x+.015,i/28,x-.015,(i+1)/28,x+.015,(i+1)/28)
 }
 for(let i=0;i<56;i++)for(const side of [-1,1]){
  const t=(i+(side<0?.48:0))/56
  segment(.187*side,t,.311*side,t+.002,.187*side,t+.0021,.311*side,t+.0041)
  segment(.311*side,t+.002,.437*side,t+.003,.311*side,t+.0041,.437*side,t+.0052)
  if(i%2===0)segment(.01*side,t+.005,.169*side,t+.002,.01*side,t+.006,.169*side,t+.003)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({color:'#05070a',roughness:.93,metalness:0,side:T.DoubleSide})
 const set=new T.InstancedMesh(g,m,wheels.length)
 set.name='Tyre siping';set.frustumCulled=false;set.instanceMatrix.setUsage(T.DynamicDrawUsage)
 function sync(){
  for(let i=0;i<wheels.length;i++){wheels[i].updateMatrix();set.setMatrixAt(i,wheels[i].matrix)}
  set.instanceMatrix.needsUpdate=true
 }
 return {set,sync}
}

function bank(){
 const positions=[],indices=[],channels=[],bevel=[]
 // The light pipe follows the panel contour. Curved lips and narrow recessed
 // cuts separate individual LEDs so the surface remains visible when unlit.
 function pipe(at,width,circuit,normal,up,segments=6,sideTint=.9){
  const start=positions.length/3,full=Math.max(1,segments)
  const sections=[[-1.28,-.003,.045],[-1.1,.002,.22],[-.83,.004,.71],
   [-.38,.006,.985],[.45,.006,1],[.85,.004,.855],[1.12,.001,.34],[1.28,-.003,.065]]
  const n=sections.length
  let row=0
  for(let cell=0;cell<full;cell++){
   for(const [u,level] of [[0,.53],[.071,.94],[.521,1],[.929,.94],[1,.53]]){
    const t=(cell+u)/full
    const center=vec(at(t))
    const tangent=vec(at(Math.min(1,t+.002))).sub(vec(at(Math.max(0,t-.002)))).normalize()
    const radial=vec(typeof normal==='function'?normal(t):normal).normalize()
    const face=radial.addScaledVector(tangent,-radial.dot(tangent)).normalize()
    const across=new T.Vector3().crossVectors(face,tangent)
    if(across.dot(vec(up))<0)across.negate()
    const round=1-.245*Math.pow(Math.abs(2*t-1),9)
    for(let i=0;i<n;i++){
     const [a,b,g]=sections[i]
     const q=center.clone().addScaledVector(across,width*round*a*.5).addScaledVector(face,b)
     positions.push(q.x,q.y,q.z);channels.push(...circuit)
     bevel.push(level*g,sideTint)
     if(row>0&&u!==0&&i>0){
      const k=start+n*row+i
      indices.push(k-n-1,k-1,k,k,k-n,k-n-1)
     }
    }
    row++
   }
  }
  return at(.5)
 }
 function compile(uniforms){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('circuit',new T.Float32BufferAttribute(channels,4))
  g.setAttribute('edge',new T.Float32BufferAttribute(bevel,2))
  g.setIndex(indices)
  const material=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms,toneMapped:false,
   vertexShader:`
    attribute vec4 circuit;
    attribute vec2 edge;
    uniform vec4 switches;
    uniform float darkness;
    varying vec3 colour;
    void main(){
     float activeLevel=dot(switches,circuit)+darkness*(1.0-dot(circuit,vec4(1.0)));
     float bevel=edge.x;
     float turn=circuit.x+circuit.y;
     vec3 cold=vec3(.204,.226,.237);
     vec3 unlit=mix(cold,vec3(.122,.091,.065),turn);
     unlit=mix(unlit,vec3(.252,.006,.011),circuit.w);
     unlit*=edge.y*(1.0-.82*darkness)*bevel;
     vec3 glow=mix(vec3(.79,.921,1.0),vec3(1.47,.289,.004),turn);
     glow=mix(glow,vec3(1.67,.019,.012),circuit.w);
     glow*=bevel*(.73+.54*bevel);
     colour=mix(unlit,glow,activeLevel);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
    }`,
   fragmentShader:`
    varying vec3 colour;
    void main(){
     gl_FragColor=vec4(colour,1.0);
     #include <colorspace_fragment>
    }`
  })
  const o=new T.Mesh(g,material);o.name='Light pipes';return o
 }
 return {pipe,compile}
}

// Lens scatter and local reflections share one additive pass. Lens quads turn
// toward the camera. The asphalt reflections stay in the horizontal plane.
function lightSpill(){
 const positions=[],corners=[],axes=[],tints=[],controls=[],lights=[],indices=[]
 function draw(at,dir,w,h,color,energy,signal,head=0,tail=0,ground=false){
  const base=positions.length/3
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   let p=at
   if(ground)p=[at[0]+x*w+.13*y*dir[0],.024,at[2]+y*h]
   positions.push(...p);corners.push(x,y,w,h)
   axes.push(...dir,ground?1:0)
   tints.push(...color,energy)
   controls.push(...signal)
   lights.push(head,tail)
  }
  indices.push(base,base+1,base+2,base+2,base+3,base)
 }
 function halo(at,axis,w,h,c,energy,circuit=zero,head=0,tail=0){
  const p=vec(at).addScaledVector(vec(axis).normalize(),.024)
  draw(p.toArray(),axis,w,h,c,energy,circuit,head,tail)
 }
 function pool(x,z,width,depth,dir,c,energy,signal,tail=0){
  draw([x,0,z],[x>0?1:-1,0,dir],width,depth,c,energy,signal,0,tail,true)
 }
 function compile(uniforms){
  const g=new T.BufferGeometry()
  for(const [name,array,size] of [['position',positions,3],['corner',corners,4],['axis',axes,4],['tint',tints,4],['circuit',controls,4],['running',lights,2]]){
   g.setAttribute(name,new T.Float32BufferAttribute(array,size))
  }
  g.setIndex(indices)
  const material=new T.ShaderMaterial({
   uniforms,side:T.DoubleSide,toneMapped:false,transparent:true,depthTest:true,depthWrite:false,
   blending:T.AdditiveBlending,forceSinglePass:true,
   vertexShader:`
    attribute vec4 corner,axis,tint,circuit;
    attribute vec2 running;
    uniform vec4 switches;
    uniform float darkness;
    varying vec2 coord;
    varying vec4 colour;
    varying float ground;
    void main(){
     vec4 mv=modelViewMatrix*vec4(position,1.0);
     coord=corner.xy;ground=axis.w;
     float source=dot(switches,circuit)+dot(running,vec2(darkness));
     float intensity=source*tint.a;
     float flashing=mix(switches.x,switches.y,step(0.0,position.x));
     if(running.x>0.0)intensity*=1.0-.82*flashing;
     if(running.y>0.0)intensity*=1.0-.46*flashing;
     if(ground<.5){
      vec3 dir=normalize(normalMatrix*axis.xyz);
      float view=dot(dir,normalize(-mv.xyz));
      intensity*=smoothstep(-.21,.625,view)*(.55+.45*darkness);
      mv.xy+=coord*corner.zw;
      mv.z+=.17*corner.w*smoothstep(0.0,.6,view);
     }else{
      vec4 world=modelMatrix*vec4(position,1.0);
      world.y=modelMatrix[3].y+position.y;
      mv=viewMatrix*world;
      intensity*=darkness;
     }
     colour=vec4(tint.rgb,intensity);
     if(intensity<.0001)gl_Position=vec4(0.,0.,2.,1.);
     else gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`
    varying vec2 coord;
    varying vec4 colour;
    varying float ground;
    void main(){
     float r2=dot(coord,coord);
     float fade=max(0.0,1.0-r2);
     if(ground>.5){
      float grain=fract(52.982*fract(dot(floor(coord*vec2(71.0,169.0)),vec2(.06711,.00584))));
      float streak=.868+.163*grain;
      fade*=streak*fade*fade/(1.0+2.7*r2);
     }else{
      float hot=exp(-19.0*r2);
      float beam=exp(-96.0*coord.y*coord.y-4.2*coord.x*coord.x);
      fade*=.37*exp(-3.2*r2)+.39*hot+.34*beam;
     }
     gl_FragColor=vec4(colour.rgb,colour.a*fade);
    }`
  })
  const o=new T.Mesh(g,material);o.name='Lamp scatter and road spill'
  o.renderOrder=3;return o
 }
 return {halo,pool,compile}
}

// Locations use the same normalized bumper coordinates as the lamp housings.
// The underlying projectors account for the car's width, deck height and curvature.
function fit(rig,bank,spill){
 const {style,L}=rig.shape
 // Horizontal start, height, end and height of the turn lamps followed
 // by the main beam centre. Match the eight front treatments in cars.js.
 const optics={
  orbit:[.862,.796,.98,.831,.702,.783],
  bridge:[.767,.629,.937,.678,.584,.703],
  halves:[.567,.559,.828,.559,.687,.701],
  sail:[.558,.637,.739,.661,.676,.794],
  kite:[.631,.778,.897,.914,.661,.817],
  tile:[.436,.59,.873,.649,.691,.792],
  shell:[.463,.659,.785,.764,.633,.801],
  slash:[.646,.639,.827,.841,.704,.727]
 }
 const {pipe}=bank,{halo,pool}=spill
 const up=[0,1,0]
 const third=t=>{const p=rig.high(t);p[2]+=.01;return p}
 const high=pipe(third,.021,stop,[0,0,1],up,14,1.04)
 halo(high,[0,0,1],.443,.176,ruby,.72,stop)
 for(const dir of [-1,1]){
  const blink=dir===1?[0,1,0,0]:[1,0,0,0]
  const front=[dir*.29,0,-1],rear=[dir*.249,0,1]
  function strip(surface,coords,out,width,circuit,segments=7){
   const [x0,h0,x1,h1]=coords
   const vector=surface===rig.front?front:rear
   const at=t=>{
    const p=surface(dir*(x0+(x1-x0)*t),h0+(h1-h0)*t,out)
    p[2]+=vector[2]*(circuit===blink?.009:.004)
    return p
   }
   return pipe(at,width,circuit,vector,up,segments,circuit===reverse?1.38:.79)
  }
  const lamp=(at,a,b)=>halo(at,a,.314,.204,amber,b,blink)
  // Side repeaters wrap around the outer corner of each mirror housing.
  const mirror=rig.mirror[dir]
  if(mirror){
   const angle=t=>.783+.266*t
   const axis=t=>[dir*Math.cos(2*pi*angle(t)),0,Math.sin(2*pi*angle(t))]
   const at=t=>vec(mirror(angle(t),.518)).addScaledVector(vec(axis(t)),.004).toArray()
   pipe(at,.014,blink,axis,up,5,1.13)
   halo(at(.755),[dir,0,-.214],.221,.162,amber,.75,blink)
  }
  const [x0,h0,x1,h1,x,y]=optics[style]||optics.orbit
  const point=strip(rig.front,[x0,h0,x1,h1],.046,.029,blink,7)
  lamp(point,front,.987)
  halo(rig.front(dir*x,y,.064),front,.581,.379,white,.79,zero,1)
  // Stop, turn and reverse lamps have separate power circuits.
  const stacked=style==='halves',haloRear=style==='orbit'||style==='sail'
  const turn=stacked?[.91,.601,.918,.861]:haloRear?[.6,.729,.88,.728]:[.518,.861,.881,.881]
  const back=stacked?[.746,.538,.855,.555]:haloRear?[.438,.788,.588,.791]:[.672,.704,.872,.75]
  const stopAt=stacked?[.781,.772]:haloRear?[.753,.796]:[.733,.81],out=haloRear?.056:.044
  const ta=strip(rig.rear,turn,out,.03,blink)
  const rv=strip(rig.rear,back,out,.031,reverse,5)
  const brake=rig.rear(dir*stopAt[0],stopAt[1],.055)
  lamp(ta,rear,1.037)
  halo(rv,rear,.296,.206,white,.976,reverse)
  halo(brake,rear,.378,stacked?.319:.217,ruby,.643,stop,0,.224)
  const half=L*.5
  pool(ta[0]*1.23,half+.27,.782,1.192,1,amber,.374,blink)
  pool(dir*.791,-half-.218,.758,1.163,-1,amber,.273,blink)
  pool(brake[0],half+.206,.843,1.19,1,ruby,.373,stop,.249)
  pool(rv[0],half+.816,.923,1.696,1,white,.347,reverse)
 }
}

function vehicleLights(body,spec={}){
 lamps.get(body)?.dispose()
 const wheels=rolling(body,spec),rig=body.drivePoints
 const uniforms={switches:{value:new T.Vector4(0,0,0,0)},darkness:{value:0}}
 const holder=new T.Group()
 holder.name='Exterior lighting'
 let previous=-1,disposed=false,saved=[],treads=null
 if(rig){
  const emitters=bank(),spill=lightSpill()
  fit(rig,emitters,spill)
  treads=treadMarks(body,rig.shape)
  holder.add(emitters.compile(uniforms),spill.compile(uniforms),treads.set);body.add(holder)
  saved=[rig.head,rig.tail,rig.lens,rig.stop].map(m=>[m,m.emissive.clone(),m.emissiveIntensity])
  rig.tail.emissive.set('#ff0515');rig.stop.emissive.set('#fc0611')
  rig.lens.emissive.set('#cf0312')
 }
 function update(state={}){
  if(disposed)return
  wheels.move(state.steer||0,state.distance||0)
  if(!rig)return
  treads.sync()
  const night=state.night?1:0
  // A light pedal application also closes the brake-light switch.
  const b=clamp(state.brake||0,0,1),stopLevel=b>.002?.91+.09*b:0
  const value=uniforms.switches.value
  value.set(state.left?1:0,state.right?1:0,state.reverse?1:0,stopLevel)
  uniforms.darkness.value=night
  const level=night+2*stopLevel
  if(previous===level)return
  previous=level
  rig.head.emissiveIntensity=night?2.02:.462
  rig.tail.emissiveIntensity=stopLevel?2.21*stopLevel:night?.48:.03
  rig.lens.emissiveIntensity=stopLevel?.249*stopLevel:night?.047:.006
  rig.stop.emissiveIntensity=2.67*stopLevel
 }
 function dispose(){
  if(disposed)return
  disposed=true
  wheels.reset()
  for(const [m,c,k] of saved){m.emissive.copy(c);m.emissiveIntensity=k}
  for(const o of holder.children){o.geometry.dispose();o.material.dispose()}
  treads?.set.dispose()
  holder.removeFromParent();lamps.delete(body)
 }
 update()
 const control={update,dispose};lamps.set(body,control)
 return control
}
window.vehicleLights=vehicleLights
})()
