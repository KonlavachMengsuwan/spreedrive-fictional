/* Each vignette plays up to a decision point. The second animation always
   demonstrates the safe outcome. Positions use metres, forward along -Z. */
;(()=>{
'use strict'
const lessons={
 bus:{title:'At the bus stop',steps:[
  ['approach','Both indicators flash','The bus is slowing down','The city bus is still moving towards the yellow H sign. Both indicators are flashing. What do you do?',
   ['Pass at walking speed','Stay behind and slow down','Overtake if the other lane is free'],1,
   'Stay behind the moving bus. You may not overtake a scheduled bus or marked school bus approaching a marked stop with its hazard lights on.',20,'3'],
  ['dwell','Bus stopped · Hazards on','The bus has stopped','The hazard lights are still flashing. The road ahead is clear. When may you pass?',
   ['At the posted speed','At 20 km/h if the doors are shut','At walking pace if passengers are safe'],2,
   'Pass at walking speed only if you can leave enough space without endangering or obstructing passengers. If in doubt, wait. Even without hazard lights, pass a stopped bus cautiously.',20,'1, 4'],
  ['opposite','Same carriageway','What about oncoming traffic?','The stopped bus opposite has its hazards on. There is no central divider. How do you pass it?',
   ['At walking pace if safe, otherwise wait','At the normal speed limit','Accelerate past before it moves'],0,
   'The walking-speed rule also applies to oncoming traffic on the same carriageway. Watch for passengers stepping out. Leave enough room and wait if needed.',20,'4'],
  ['depart','Left indicator flashes','The bus wants to leave','The bus indicates left at a marked stop. Your car is still behind it. How do you respond?',
   ['Close the gap','Leave room and let it pull out','Overtake before it starts'],1,
   'Let the bus leave the marked stop. Slow down early and wait when necessary. Look for anyone crossing close to the front of the bus.',20,'5']
 ]},
 bike:{title:'Sharing the street',steps:[
  ['narrow','Oncoming car','Can you get past?','On this city street, passing now would leave only one metre beside the rider. What do you do?',
   ['Pass slowly in the same lane','Sound the horn and pass','Stay back until there is room'],2,
   'When overtaking on this stretch, leave at least 1.5 m beside the cyclist in town and at least 2 m outside built-up areas. Check ahead and behind. Wait if the gap is too small.',5,'4'],
  ['strip','Dashed line · Bike symbols','Room for two?','A car approaches on a narrow street. A cyclist is riding in the dashed Schutzstreifen beside you. Can you enter it?',
   ['Only if necessary and safe for riders','Any time you indicate','Yes, the cyclist must move aside'],0,
   'This is an advisory cycle strip. You may cross its dashed boundary only when necessary and without putting cyclists at risk. Slow down and let the rider clear the space first. Solid cycle-lane boundaries follow different rules.',0,'340'],
  ['drop','Passenger pickup','Just a quick stop?','A friend is waiting on the pavement. May you pull over in the marked cycle strip to pick them up?',
   ['Yes, for less than three minutes','No, find a permitted place to stop','Yes, with the hazard lights on'],1,
   'Cars may not stop on a marked Schutzstreifen for a pickup, even briefly. Continue to a permitted stopping place and keep the strip clear for riders.',0,'340'],
  ['turn','Right turn ahead','A cyclist on your right','You want to turn right. The cyclist beside you is continuing straight. What is your next move?',
   ['Signal, check and let the rider pass','Turn first once you signal','Stop across the cycle strip'],0,
   'Signal early, check mirrors and look over your right shoulder. Let the cyclist continue straight and keep the strip clear. Look again for pedestrians and other riders before turning.',9,'1, 3']
 ]},
 works:{title:'Construction zone',steps:[
  ['closure','Lane closure ahead','Where do you merge?','Roadworks close the right lane on this one-way street. Both lanes are moving slowly. When should you merge?',
   ['Force your way in immediately','Take turns just before the closure','Drive through the cones'],1,
   'Use the available lane up to the narrowing. Just before the closure, alternate with traffic in the continuing lane. This is the Reißverschlussverfahren, or zipper merge.',7,'4'],
  ['yield','Your lane continues','Leave a gap','The car ahead of you in the continuing lane has just passed the narrowing. A blue car is waiting on your right. Who goes next?',
   ['Your car, because your lane continues','Every car in the ending lane','Let one car merge ahead of you'],2,
   'Allow one vehicle from the ending lane to enter after the car ahead. Follow at a safe distance so both queues can move in turn.',7,'4'],
  ['merge','Your lane ends','Change lanes safely','The blue car has left you space at the closure. How do you move left?',
   ['Indicate, check the gap and merge safely','Move across without signalling','Signal and move without checking'],0,
   'Signal clearly and early. Check mirrors and the blind spot before moving. Even in a zipper merge, change lanes only when you can do so without endangering anyone.',7,'4, 5']
 ]}
}
function source(step){
 const law=step[7],label=law?'§ '+law+' ('+step[8]+')':'Anlage 3 · Zeichen 340'
 return '<a href="https://www.gesetze-im-internet.de/stvo_2013/'+(law?'__'+law:'anlage_3')+'.html" target="_blank" rel="noopener noreferrer">StVO '+label+' ↗</a>'
}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),pi=Math.PI,clamp=n=>Math.max(0,Math.min(1,n)),smooth=k=>(k=clamp(k),k*k*(3-2*k))
function stage(canvas,spec,paint,kind){
 const T=THREE,scene=new T.Scene(),camera=new T.OrthographicCamera(-12,12,10,-10,.2,110)
 const renderer=new T.WebGLRenderer({canvas,antialias:true})
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 scene.background=new T.Color('#bfe0ef')
 const sun=new T.DirectionalLight('#fff1d4',2.45)
 sun.position.set(-11,24,-14)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:80})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.026;sun.shadow.bias=-.00015
 scene.add(sun,new T.HemisphereLight('#fffaff','#c1cee4',1.72))
 const group=(parent=scene,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a}
 const cube=new T.BoxGeometry(),sphere=new T.IcosahedronGeometry(1,1),cylinder=new T.CylinderGeometry(1,1,1,16),mats=new Map()
 const mat=c=>{
  if(c.isMaterial)return c
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.8,flatShading:true}))
  return mats.get(c)
 }
 function mesh(p,g,c,x,y,z,w,h,d){
  const m=new T.Mesh(g,mat(c));p.add(m);m.position.set(x,y,z);m.scale.set(w,h,d)
  m.castShadow=true;m.receiveShadow=true;return m
 }
 const box=(p,c,...v)=>mesh(p,cube,c,...v)
 const oval=(p,c,...v)=>mesh(p,sphere,c,...v)
 const pole=(p,c,x,y,z,r,h)=>mesh(p,cylinder,c,x,y,z,r,h,r)
 function rod(p,c,a,b,r){
  const A=V(...a),B=V(...b),dir=B.clone().sub(A),mid=A.lerp(B,.5)
  const part=pole(p,c,mid.x,mid.y,mid.z,r,dir.length())
  part.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return part
 }
 function decal(p,x,y,z,w,h,draw,flat=false){
  const c=document.createElement('canvas');c.width=256;c.height=Math.round(256*h/w)
  const ctx=c.getContext('2d');draw(ctx,c.width,c.height)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const label=mesh(p,new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false}),x,y,z,w,h,1)
  if(flat)label.rotation.x=-pi/2
  label.castShadow=false;return label
 }
 const sign=(text,bg,fg)=>(g,w,h)=>{
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle'
  g.font='bold '+h*.73+'px sans-serif';g.fillText(text,w/2,h*.54,w*.94)
 }
 const charcoal='#283440',pale='#fff3d7',yellow='#ffbd19',ink='#132438'
 const isBus=kind==='bus',isBike=kind==='bike',isWorks=kind==='works'
 const world=group()
 const lane=box(world,'#505869',0,-.08,0,66,.16,95)
 lane.castShadow=false
 const kerbs=group(world),sideRoad=group(world),strip=group(world),line=group(world)
 function pave(p,x,z,d){
  box(p,'#ccc4b6',x,.04,z,17,.15,d)
  box(p,'#e1ddcd',Math.sign(x)*4.54,.08,z,.17,.19,d)
  for(let k=1;k<d;k+=2)box(p,'#897f75',x,.119,z-d/2+k,17,.008,.02).castShadow=false
 }
 pave(world,-13,0,90);pave(kerbs,13,0,90)
 pave(sideRoad,13,-26,38);pave(sideRoad,13,22,44)
 for(let z=-36;z<=36;z+=4.4)box(line,pale,0,.01,z,.135,.015,2.1).castShadow=false
 // A dashed Schutzstreifen is distinct from a cycle lane with a solid boundary.
 box(strip,'#768582',3.65,.006,0,1.65,.008,70).castShadow=false
 for(let z=-35;z<33;z+=2)box(strip,pale,2.83,.012,z,.12,.014,1).castShadow=false
 for(let z=-28;z<=26;z+=7)decal(strip,3.69,.035,z,1.22,1.9,(g,w,h)=>{
   g.lineWidth=15;g.strokeStyle='white';g.lineJoin='round';g.lineCap='round'
   g.translate(w*.5,h*.5);g.rotate(-pi/2)
   for(let s of [-1,1]){g.beginPath();g.arc(s*103,38,61,0,pi*2);g.stroke()}
   g.beginPath();g.moveTo(-103,38);g.lineTo(-53,-52);g.lineTo(66,-52);g.lineTo(-2,38);g.lineTo(-103,38)
   g.moveTo(-2,38);g.lineTo(-63,-74);g.moveTo(-94,-74);g.lineTo(-41,-74)
   g.moveTo(103,38);g.lineTo(52,-80);g.lineTo(83,-80);g.stroke()
 },true)
 const awnings=['#c36543','#497657','#41556c','#e5ac4e']
 for(let n=-4;n<=4;n++){
  const z=n*8
  const block=group(world,-12,0,z)
  const finish=['#dbac89','#e9d3ac','#9cb0a9','#e2af97'][(n+4)%4]
  const height=8.5+((n+4)%3)*2.5
  box(block,finish,0,height*.5,0,6,height,7.95)
  box(block,'#755f5a',0,height,0,6.4,.4,8)
  for(let j=0;j<3;j++){
   const off=j*2.35-2.35
   box(block,'#394e5b',3,1.55,off,.05,2.65,2.12)
   for(let k=4.7;k<height;k+=2.6){
    box(block,'#eae8db',3,k,off,.15,1.97,1.57)
    box(block,'#486674',3.09,k,off,.05,1.76,1.35)
    box(block,pale,3.14,k,off,.04,1.8,.046)
   }
  }
  box(block,awnings[(n+4)%4],3.54,2.97,0,1.14,.16,7.18).rotation.z=-.22
  for(let j=-3;j<=3;j++)box(block,pale,3.54,3.045,j,1.14,.034,.26).rotation.z=-.22
 }
 function tree(x,z){
  const t=group(world,x,0,z)
  box(t,'#798263',0,.12,0,1.7,.04,1.7)
  pole(t,'#61503a',0,1.65,0,.14,3.3)
  oval(t,'#56855b',0,3.72,0,1.57,1.84,1.62)
  oval(t,'#77a459',.63,3.46,.11,1.1,1.4,1.15)
  oval(t,'#8eb361',-.5,4.38,.2,1.12,1.5,1.07)
 }
 for(let z=-22;z<24;z+=8)tree(-5.65,z)
 for(let z of [-17,20,27])tree(6.7,z)
 for(let z of [-11,5,21]){
  pole(world,charcoal,-4.95,2.8,z,.055,5.6)
  box(world,charcoal,-4.35,5.6,z,1.28,.07,.07)
  box(world,'#b7bebe',-3.52,5.6,z,.82,.16,.28)
 }
 // Vehicle direction is -Z in the showroom templates too.
 function car(s,c){
  const obj=makeCar(s,c,true)
  scene.add(obj);obj.traverse(m=>{if(m.isMesh)m.castShadow=true})
  return obj
 }
 const mine=car(spec,paint),other=car({brand:'Berlin',model:'K',body:'hatch',length:4.08,width:1.75,height:1.52},'#4587dd')
 const marker=group()
 box(marker,'#cdf569',0,.035,.15,.25,.02,1.28)
 for(let s of [-1,1])box(marker,'#cdf569',s*.25,.035,-.23,.23,.02,.91).rotation.y=s*.75
 const actors=group()
 function person(p,x,z,tone){
  const b=group(p,x,.125,z)
  for(const s of [-1,1]){
   box(b,'#38445b',s*.107,.46,0,.155,.8,.19)
   box(b,ink,s*.107,.085,0,.17,.12,.31)
   rod(b,tone,[.22*s,1.34,0],[.28*s,.87,-.08],.083)
  }
  box(b,tone,0,1.10,0,.44,.63,.3)
  oval(b,'#c98658',0,1.594,0,.165,.22,.186)
  oval(b,'#50362d',0,1.718,0,.178,.14,.196)
  return b
 }
 function lamp(p,x,y,z){
  const m=new T.MeshBasicMaterial({color:'#ff9c20'})
  return box(p,m,x,y,z,.39,.26,.08)
 }
 let bus,flashes=[],turnLamps=[],rider,legs=[],wheels=[],waiter,friend,curb
 if(isBus){
  bus=group()
  box(bus,yellow,0,1.52,0,2.57,2.58,9.3)
  box(bus,ink,0,1.86,0,2.594,1.62,9.33)
  box(bus,'#e3dfd9',0,2.845,0,2.5,.09,9)
  box(bus,'#b3c1c6',0,3,.6,1.8,.29,4.7)
  for(let i=0;i<8;i++)box(bus,'#6d828a',0,3.15,-1.23+i*.23,1.45,.02,.1)
  for(const s of [-1,1]){
   for(let j=0;j<6;j++)box(bus,'#364c58',s*1.299,1.86,-3.78+j*1.51,.02,1.31,1.375)
   for(let j of [-3.08,2.92]){
    pole(bus,'#1c2430',1.17*s,.48,j,.48,.42).rotation.z=pi/2
    pole(bus,'#a4a8a6',1.38*s,.48,j,.31,.05).rotation.z=pi/2
    pole(bus,'#555a64',1.41*s,.48,j,.15,.035).rotation.z=pi/2
   }
   box(bus,'#233c50',0,1.68,s*4.68,2.28,1.1,.046)
   box(bus,charcoal,0,.34,s*4.67,2.55,.18,.1)
   for(let side of [-1,1]){
    const x=side*1.02
    box(bus,s>0?'#eb3114':'#f1ecd9',x,.63,s*4.685,.37,.15,.055)
    const lamp1=lamp(bus,x,.91,s*4.692),lamp2=lamp(bus,x,2.57,s*4.692)
    flashes.push(lamp1,lamp2)
    if(side<0)turnLamps.push(lamp1,lamp2)
   }
  }
  for(const z of [-3.98,.49]){
   box(bus,'#101c24',1.32,1.38,z,.05,2.32,1.33)
   for(let i of [-1,1])box(bus,'#35505c',1.35,1.37,z+i*.32,.025,2.02,.52)
  }
  decal(bus,0,2.45,4.711,1.5,.43,sign('M 42',ink,'#ffd344'))
  box(bus,'#faf4e8',0,.66,4.71,.76,.19,.018)
  for(let i=0;i<4;i++)box(bus,charcoal,0,1.3+i*.15,4.72,1.6,.047,.03)
  const shelter=group(actors,6.49,0,-1.6)
  box(shelter,charcoal,0,2.8,0,1.77,.16,4.65)
  for(let z of [-2.15,0,2.15])box(shelter,charcoal,.76,1.46,z,.105,2.7,.1)
  box(shelter,new T.MeshStandardMaterial({color:'#c2e8ef',transparent:true,opacity:.38}),.72,1.43,0,.048,2.52,4.34)
  for(let z of [-1,1])box(shelter,charcoal,.37,.38,z,.25,.5,.16)
  box(shelter,'#986446',.4,.65,0,.53,.1,3)
  const halt=group(actors,5.08,0,-5.24)
  pole(halt,'#576765',0,1.57,0,.057,3.1)
  const h=decal(halt,0,3.52,0,1.44,1.44,(g,w)=>{
   g.lineWidth=16;g.strokeStyle='#00663e';g.fillStyle='#ffde33'
   g.beginPath();g.arc(w/2,w/2,w/2-12,0,pi*2);g.fill();g.stroke()
   g.textAlign='center';g.fillStyle='#00663e';g.font='800 180px sans-serif';g.fillText('H',128,191)
  })
  h.rotation.y=.72;h.position.x=.1;h.position.z=.1
  const stopName=decal(halt,0,2.41,.03,1.96,.49,sign('Lindenplatz','white',ink))
  stopName.rotation.y=.72;stopName.position.x=.12;stopName.position.z=.12
  for(let i=0;i<3;i++)person(actors,5.33+(i%2)*.7,.6+i*.88,['#d05445','#28967b','#efac3a'][i]).rotation.y=pi/2
  waiter=person(actors,5.06,-3.61,'#408cca')
  waiter.rotation.y=pi/2
 }
 if(isBike){
  friend=person(actors,5.26,-1.25,'#427cbe')
  friend.rotation.y=pi/2
  curb=group(actors)
  // Narrow the meeting point with a raised planting bed by the opposite kerb.
  box(curb,'#c7c4b8',-3.13,.14,0,2.88,.27,20)
  box(curb,'#627b59',-3.16,.282,0,2.47,.05,19.65)
  for(let i=0;i<16;i++)oval(curb,i%2?'#7b9955':'#59805d',-3.27+.54*Math.cos(i*1.1),.43,-8.7+i*1.14,.63,.54+(i%3)*.07,.75)
  rider=group()
  for(let s of [-1,1]){
   const w=group(rider,0,.36,s*.57)
   const rim=mesh(w,new T.TorusGeometry(.324,.034,7,24),ink,0,0,0,1,1,1)
   rim.rotation.y=pi/2;wheels.push(w)
   for(let j=0;j<6;j++)box(w,'#b0c1c8',0,0,0,.016,.636,.011).rotation.x=j*pi/6
   box(w,yellow,0,.25,0,.044,.048,.095)
  }
  const chain=[ [0,.36,.57],[0,.35,0],[0,.884,.19],[0,.36,.57],[0,.884,.19],[0,.826,-.39],[0,.35,0] ]
  for(let i=1;i<chain.length;i++)rod(rider,'#00cee5',chain[i-1],chain[i],.047)
  rod(rider,ink,[0,.36,-.57],[0,1.13,-.31],.036)
  rod(rider,ink,[-.34,1.13,-.31],[.34,1.13,-.31],.035)
  oval(rider,ink,0,.92,.19,.13,.06,.18)
  const coat='#ff623a'
  box(rider,coat,0,1.245,.02,.41,.604,.28).rotation.x=-.48
  oval(rider,'#d7986e',0,1.68,-.236,.167,.207,.185)
  oval(rider,'#fff0c4',0,1.807,-.236,.2,.166,.231)
  box(rider,'#ef4e27',0,1.837,-.245,.055,.264,.416)
  box(rider,'#2d4b69',0,1.321,.215,.375,.451,.19).rotation.x=-.48
  box(rider,'#f8cb4f',0,1.376,.304,.323,.063,.029).rotation.x=-.48
  for(let s of [-1,1]){
   rod(rider,coat,[.18*s,1.436,-.079],[.26*s,1.25,-.138],.079)
   rod(rider,'#d7986e',[.26*s,1.25,-.138],[.27*s,1.121,-.324],.06)
   const top=box(rider,ink,0,0,0,.157,.45,.16),shin=box(rider,'#2f4055',0,0,0,.13,.4,.136),foot=box(rider,pale,.134*s,0,0,.143,.097,.241)
   legs.push({top,shin,foot,s})
  }
 }
 if(isWorks){
  const orange='#f56719'
  for(let i=0;i<11;i++){
   const x=i<4?3.9-i*1.14:.48,z=-4.5-i*1.87
   box(actors,ink,x,.055,z,.58,.1,.58)
   mesh(actors,new T.CylinderGeometry(.036,.235,.77,12),orange,x,.486,z,1,1,1)
   mesh(actors,new T.CylinderGeometry(.091,.136,.154,12),pale,x,.603,z,1,1,1)
  }
  const signboard=group(actors,5,0,-3.27)
  pole(signboard,charcoal,0,1.18,0,.066,2.25)
  decal(signboard,0,2.48,0,1.6,1.44,g=>{
   g.fillStyle='white';g.strokeStyle='#db331d';g.lineJoin='round';g.lineWidth=19
   g.beginPath();g.moveTo(128,12);g.lineTo(244,214);g.lineTo(12,214);g.closePath();g.fill();g.stroke()
   g.strokeStyle=g.fillStyle='#131b26';g.lineCap='round';g.lineWidth=13
   g.beginPath();g.arc(126,91,11,0,pi*2);g.fill()
   g.beginPath();g.moveTo(118,109);g.lineTo(99,137);g.lineTo(87,180);g.moveTo(99,137);g.lineTo(125,154);g.lineTo(122,180)
   g.moveTo(114,117);g.lineTo(135,134);g.lineTo(150,133);g.stroke()
   g.lineWidth=5;g.beginPath();g.moveTo(98,107);g.lineTo(176,177);g.stroke()
   g.beginPath();g.moveTo(141,185);g.lineTo(166,165);g.lineTo(193,185);g.fill()
  }).rotation.y=.6
  for(let i=0;i<2;i++)box(actors,charcoal,1.02+2.55*i,.56,-9.3,.14,1.2,.19)
  for(let k=0;k<8;k++)box(actors,k%2?'#ee4830':'#faf8f3',.9+k*.398,1.04,-9.3,.4,.43,.12)
  for(let i=0;i<2;i++)oval(actors,yellow,1.02+2.55*i,1.39,-9.3,.15,.15,.15)
  person(actors,2.24,-11,'#ff6300')
  for(let z of [5,13,-13])for(let x of [-2.2,2.2])if(z>0||x<0){
   box(world,pale,x,.03,z,.145,.024,1.82)
   for(let s of [-1,1])box(world,pale,x+s*.231,.03,z-.64,.142,.024,.82).rotation.y=s*.74
  }
 }
 // Group the static city blocks by geometry and material. Keep switchable
 // road markings separate so every vignette can change its lane layout.
 const staticSets=new Map()
 world.updateMatrixWorld(true)
 for(const child of world.children){
  if([kerbs,sideRoad,strip,line].includes(child))continue
  child.traverse(m=>{
   if(!m.isMesh)return
   const key=m.geometry.id+'/'+m.material.id+'/'+m.castShadow
   if(!staticSets.has(key))staticSets.set(key,[])
   staticSets.get(key).push(m)
  })
 }
 for(const meshes of staticSets.values())if(meshes.length>1){
  const first=meshes[0],merged=new T.InstancedMesh(first.geometry,first.material,meshes.length)
  merged.castShadow=first.castShadow;merged.receiveShadow=true
  meshes.forEach((m,i)=>{merged.setMatrixAt(i,m.matrixWorld);m.removeFromParent()})
  world.add(merged)
 }
 staticSets.clear()
 const rightLamp=lamp(mine,(spec.width||1.7)*.4,.75,(spec.length||4)*.5+.02)
 const leftLamp=lamp(mine,-(spec.width||1.7)*.4,.75,(spec.length||4)*.5+.02)
 // The overhead switch preserves the simulation time and the decision point.
 let top=false,aspect=1
 const base=isBus?21:isWorks?22:17.2
 function framing(){
  const span=top?Math.max(14.5,(base+5)/aspect):Math.max(base*.83,(base+.9)/aspect)
  camera.top=span/2;camera.bottom=-span/2;camera.left=-span*aspect/2;camera.right=span*aspect/2
  const z=isWorks?-1.1:isBus?1.8:-.7
  camera.up.set(top?-1:0,top?0:1,0)
  camera.position.set(top?0:23,top?44:23,(top?0:20)+z)
  camera.lookAt(top?0:isBus?1.82:.42,0,z);camera.updateProjectionMatrix()
 }
 function fit(){
  const w=Math.max(canvas.clientWidth,1),h=Math.max(canvas.clientHeight,1)
  renderer.setSize(w,h,false);aspect=w/h;framing()
 }
 function pose(obj,x,z,ang=0){obj.position.set(x,.04,z);obj.rotation.y=ang}
 function draw(key,approach,outcome,seconds){
  const t=1-(1-approach)**2,q=outcome,u=smooth(q),blink=seconds%.82<.42
  other.visible=false;sideRoad.visible=key==='turn';kerbs.visible=!sideRoad.visible;strip.visible=isBike&&key!=='narrow'
  line.visible=!isBike||key==='turn'
  rightLamp.visible=key==='turn'&&q<.92&&blink
  leftLamp.visible=blink&&q<.92&&(key==='merge'||key==='dwell'&&q>0&&q<.69)
  if(isBus){
   const moving=key==='approach',leaving=key==='depart',opposite=key==='opposite',depart=leaving?q*q:0
   pose(bus,2.89-(moving?1.2*(1-t):0)-1.04*smooth(depart*1.72),-.24+(moving?7-5*t-2*(1-(1-q)**2):0)-depart*7,
    (leaving?.15*Math.sin(pi*clamp(depart*1.72)):0)-(moving?.14*(1-t):0))
   waiter.position.x=5.17-(key==='dwell'?1.29*u:0);waiter.visible=key!=='dwell'||q<.96
   for(const lamp of flashes)lamp.material.color.set(blink&&(!leaving||turnLamps.includes(lamp))?'#ffbf04':'#6d4325')
   if(opposite)pose(mine,-2.25,-9+3.45*t+4.24*q,pi)
   else if(key==='dwell'){
    const change=clamp(q*1.5)
    pose(mine,1.04-2.62*smooth(change),12-2.45*t-5.9*q,.65*Math.sin(pi*change))
   }
   else pose(mine,1.97,14-3.85*t-(moving?.75*u:depart*1.78))
  }else if(isBike){
   const cross=key==='turn',narrow=key==='narrow',drop=key==='drop'
   friend.visible=drop;curb.visible=key==='strip'
   const progress=key==='strip'?smooth((q-.53)/.47):0
   const bikeZ=cross?9-6*t-12*q:narrow?5-6*t-7*q:drop?2.3-5*t-6*q:6-4*t-8*q
   pose(rider,narrow?3.05:3.64,bikeZ)
   const bend=smooth((q-.56)/.44)
   if(cross)pose(mine,1.56+4.1*(1-Math.cos(bend*pi/2))+2.35*smooth((q-.88)/.12),8-5.65*t-4.1*Math.sin(bend*pi/2),-bend*pi/2)
   else pose(mine,(narrow?2.05:1.55)+progress*1.09,9.12-3.76*t-(narrow?6*q:drop?6*q:progress*2.7),-Math.sin(progress*pi)*.47)
   if(!drop&&!cross){
    other.visible=true;pose(other,narrow?-1.12:-.38,-10+6*t+q*(narrow?15:6),pi)
   }
   wheels.forEach(w=>w.rotation.x=bikeZ/.36)
   for(const {top,shin,foot,s} of legs){
    const ang=bikeZ*2+s*pi/2
    const a=V(.124*s,.996,.154),b=V(.14*s,.373+.164*Math.cos(ang),.158*Math.sin(ang))
    const d=b.clone().sub(a),k=a.clone().lerp(b,.5).addScaledVector(V(0,-d.z,d.y).normalize(),Math.sqrt(Math.max(0,.428**2-d.lengthSq()/4)))
    for(const [obj,p,r] of [[top,a,k],[shin,k,b]]){
     obj.position.copy(p).lerp(r,.5);obj.scale.y=p.distanceTo(r)+.045
     obj.quaternion.setFromUnitVectors(V(0,1,0),r.clone().sub(p).normalize())
    }
    foot.position.copy(b);foot.position.z-=.054
   }
  }else{
   other.visible=true
   if(key==='closure'){
    pose(mine,2.15,12-t*5-u*5);pose(other,-2.1,7-5*t-6*u)
   }else if(key==='yield'){
    pose(mine,-2.14,10-3.9*t-2*u)
    pose(other,2.1-4.24*u,4-3*t-8*q,Math.sin(pi*q)*.68)
   }else{
    pose(other,-2.14,12-4*t-5*q)
    pose(mine,2.1-4.24*u,4-3*t-8*q,Math.sin(pi*q)*.68)
   }
  }
  const offset=(spec.length||4)*.5+1.23
  pose(marker,mine.position.x+offset*Math.sin(mine.rotation.y),mine.position.z+offset*Math.cos(mine.rotation.y),mine.rotation.y)
  renderer.render(scene,camera)
 }
 fit()
 return {draw,fit,view(){top=!top;framing();return top},dispose(){
  const resources=new Set()
  scene.traverse(m=>{if(m.isInstancedMesh)resources.add(m);if(m.isMesh){resources.add(m.geometry);for(const mat of [m.material].flat()){resources.add(mat);if(mat.map)resources.add(mat.map)}}})
  for(const r of resources)r.dispose()
  sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss();scene.clear()
 }}
}
window.streetSchool=function(root,spec,paint,kind,onExit){
 const {title,steps}=lessons[kind],n=steps.length
 const intro=kind==='works'?'ROADWORKS':kind==='bus'?'TRANSIT':'CYCLING'
 const el=document.createElement('section')
 el.className='ss'
 el.setAttribute('aria-label',title)
 el.innerHTML='<header><button type="button" aria-label="Exit street lesson" data-school="exit">← <span>Exit</span></button><h2>'+title+'</h2><strong></strong></header>'+
 '<div class="ss-main"><div class="ss-scene"><canvas aria-label="3D street scene"></canvas><div class="ss-scene-tag"></div><div class="ss-views"><button data-school="replay">↻ Replay</button><button data-school="view" aria-pressed="false">Top view</button></div><i></i></div>'+
 '<aside><div class="ss-content"><div class="ss-head"></div><div class="ss-track"></div><div class="ss-question"></div></div></aside></div>'
 root.appendChild(el)
 const find=s=>el.querySelector(s),screen=find('.ss-scene'),aside=find('aside'),panel=find('.ss-question')
 const carView=stage(find('canvas'),spec,paint,kind)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let pos=0,answers=[],frame,disposed=false,since=performance.now(),last=0
 const done=()=>answers.length>pos
 const correct=i=>answers[i]===steps[i][5]
 const count=()=>answers.filter((_,i)=>correct(i)).length
 const clean=()=>{
  if(disposed)return
  disposed=true
  cancelAnimationFrame(frame);watcher.disconnect()
  window.removeEventListener('keydown',keyDown)
  carView.dispose();el.remove()
 }
 const finish=complete=>{
  const hits=count(),score=Math.round(100*hits/n)
  clean()
  onExit(complete?{school:kind,correct:hits,total:n,passed:hits>=n-1,score,summary:title+' · '+hits+' / '+n+' correct'}:null)
 }
 function advance(t){
  if(disposed)return
  const ended=done(),sec=(t-since)/1000,ratio=clamp(sec/(ended?(steps[pos][0]==='dwell'?5:3.2):2.55))
  if(t-last>32||ratio===1){
   carView.draw(steps[pos][0],ended?1:ratio,ended?ratio:0,ratio===1?0:t/1000);last=t
   find('.ss-scene i').style.transform='scaleX('+ratio+')'
  }
  if(ratio<1)frame=requestAnimationFrame(advance)
 }
 function replay(instant=false){
  cancelAnimationFrame(frame);last=-60;since=performance.now()-(instant?6000:0)
  advance(performance.now())
 }
 function display(){
  const q=steps[pos],answered=done(),good=correct(pos)
  find('header strong').textContent=count()+' / '+n+' correct'
  find('.ss-head').innerHTML='<b>'+intro+'</b><span>Decision '+(pos+1)+' of '+n+'</span>'
  find('.ss-track').innerHTML=steps.map((s,i)=>'<i class="'+(i<answers.length?(correct(i)?'yes':'no'):i===pos?'now':'')+'"></i>').join('')
  find('.ss-scene-tag').textContent=answered?'Safe response':q[1]
  find('canvas').setAttribute('aria-label',q[3])
  screen.classList.toggle('answered',answered)
  panel.innerHTML='<h3 tabindex="-1">'+(answered?(good?'Good call':'Let’s review'):q[2])+'</h3>'+
   (answered?'<div class="ss-feedback '+(good?'':'ss-wrong')+'">'+(good?'':'<div class="ss-tip">Your choice · '+q[4][answers[pos]]+'</div>')+'<strong>'+(good?'✓ ':'→ ')+q[4][q[5]]+'</strong><p>'+q[6]+'</p></div>':
    '<p>'+q[3]+'</p><div class="ss-options">'+q[4].map((s,i)=>'<button data-school="'+i+'"><b>'+(i+1)+'</b>'+s+'</button>').join('')+'</div>')+
   (answered?'<div class="ss-actions">'+source(q)+'<button data-school="next">'+(pos===n-1?'Finish':'Next')+' →</button></div>':'<div class="ss-tip">The lime arrow marks your car. Get '+(n-1)+' of '+n+' right to pass.</div>')
  aside.scrollTop=0;find('h3').focus({preventScroll:true})
  replay(reduced)
 }
 function action(k){
  if(disposed)return
  if(k==='exit'){finish(false);return}
  if(k==='view'){
   const button=find('[data-school="view"]'),top=carView.view()
   button.setAttribute('aria-pressed',String(top));button.textContent=top?'Street view':'Top view'
   cancelAnimationFrame(frame);last=-60;advance(performance.now());return
  }
  if(k==='replay'){replay();return}
  if(k==='next'&&done()){
   if(pos+1===n){finish(true);return}
   pos++;display()
  }else if(!done()&&/^[012]$/.test(k)){
   answers.push(Number(k));display()
  }
 }
 function keyDown(e){
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
  let k=e.key==='Escape'?'exit':/^[123]$/.test(e.key)?String(+e.key-1):e.key==='Enter'&&e.target===find('h3')?'next':''
  if(k){e.preventDefault();action(k)}
 }
 el.onclick=e=>{const b=e.target.closest('button[data-school]');if(b)action(b.dataset.school)}
 const watcher=new ResizeObserver(()=>{if(!disposed){carView.fit();cancelAnimationFrame(frame);last=-60;advance(performance.now())}})
 watcher.observe(screen)
 window.addEventListener('keydown',keyDown)
 display()
 return clean
}
})()
