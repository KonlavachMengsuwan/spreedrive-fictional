/* SpreeDrive showroom. Illustrative trim and powertrain layouts, in metres.
   The seat hinge shares the luggage planner's floor, origin and travel. */
;(() => {
'use strict'
const T=THREE,{PI,min,max}=Math
const sides=[-1,1]
const clamp=(v,l,h)=>max(l,min(h,v))
const V=(x,y,z)=>new T.Vector3(x,y,z)

// Bake detail into local coordinates, preserving only the moving assemblies.
// No shared geometry or materials from the body are disposed here.
function batch(group){
 const piles=new Map()
 for(const mesh of group.children){
  if(!piles.has(mesh.material))piles.set(mesh.material,{xyz:[],normal:[],index:[]})
  const {xyz,normal,index}=piles.get(mesh.material),g=mesh.geometry,offset=xyz.length/3
  mesh.updateMatrix()
  g.applyMatrix4(mesh.matrix)
  const {position:p,normal:n}=g.attributes
  for(let i=0;i<p.count;i++){
   xyz.push(p.getX(i),p.getY(i),p.getZ(i));normal.push(n.getX(i),n.getY(i),n.getZ(i))
  }
  for(let i=0;i<(g.index?.count||p.count);i++)index.push(offset+(g.index?g.index.getX(i):i))
  g.dispose()
 }
 group.clear()
 for(const [m,{xyz,normal,index}] of piles){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setIndex(index)
  group.add(new T.Mesh(g,m))
 }
}
window.showInside=function(root,spec,p,bay,body){
 const {L,W,base,deck,front,axles,rad,roofY}=p
 const {floor,back,d,w,extended}=bay
 const profile=window.interiorProfile?.(spec)||{}
 const ev=spec.fuel?spec.fuel==='Electric':p.ev,hybrid=/hybrid/i.test(spec.fuel)
 const materials=[]
 function finish(color,roughness=.72,metalness=.025,glow=0){
  const m=new T.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:.46,
   emissive:glow?color:0,emissiveIntensity:glow})
  materials.push(m);return m
 }
 const dark=finish('#101419'),rubber=finish('#20262c'),graphite=finish('#343d45',.58),
  felt=finish('#424b53',.95),cloth=finish(profile.trim==='light'?'#d8d1c5':'#55626d',.87),
  leather=finish(profile.trim==='light'?'#b9b2a7':'#283038',.61),steel=finish('#a0a9b3',.31,.72),
  alloy=finish('#717f8e',.44,.55),glass=finish('#0b1923',.16,.33),red=finish('#e93f26'),
  accent=finish(profile.accent||'#72c5dd',.49,.12,.17),white=finish('#ebeae5',.62,0,.24)
 const groups=[]
 function makeGroup(name){
  const o=new T.Group();o.name=name;groups.push(o);root.add(o);return o
 }
 const fixed=makeGroup('Cabin and cargo lining')
 let current=fixed
 function add(g,m,x,y,z){
  const o=new T.Mesh(g,m)
  o.position.set(x,y,z);current.add(o);return o
 }
 function box(m,x,y,z,a,b,c,r=0){
  return add(r?new RoundedBoxGeometry(a,b,c,1,r):new T.BoxGeometry(a,b,c),m,x,y,z)
 }
 function disc(m,x,y,z,r,h,n=16){return add(new T.CylinderGeometry(r,r,h,n),m,x,y,z)}
 function ring(m,x,y,z,r,t){return add(new T.TorusGeometry(r,t,6,36),m,x,y,z)}
 function hose(m,r,...pts){
  const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)))
  add(new T.TubeGeometry(curve,pts.length*3,r,7,false),m,0,0,0)
 }
 // Radiator, suspension cups, service reservoirs, fuse box and accessory battery.
 // Keep the entire assembly below the bonnet, even on short, raked noses.
 {
  const yellow=finish('#fac32e'),blue=finish('#2989d4')
  const near=.044,span=front-near-.014,side=W*.35
  const Z=u=>L*(near+u*span-.5),Y=u=>deck(near+u*span)-.048
  const D=span*L
  box(dark,0,Y(0)-.216,Z(.525),W*.61,.193,D*.945,.052)
  box(rubber,0,Y(1)-.186,Z(1),W*.74,.31,.069,.023)
  box(graphite,0,Y(.04)-.07,Z(.04),W*.606,.1,.084,.019)
  box(steel,0,Y(.04)-.014,Z(.045),.135,.018,.062,.007)
  box(dark,0,Y(.04)-.005,Z(.045),.071,.007,.031)
  for(const s of sides){
   const x=s*side*.88,y=Y(.7)
   box(rubber,x,y-.16,Z(.69),.202,.21,D*.6,.049)
   disc(body,x,y-.055,Z(.71),.097,.058)
   disc(steel,x,y-.021,Z(.71),.067,.014)
   disc(rubber,x,y-.012,Z(.71),.041,.014)
   disc(steel,x,y-.002,Z(.71),.014,.018,6)
   for(let i=0;i<3;i++){
    const a=2*PI*i/3
    disc(steel,x+.075*Math.cos(a),y-.021,Z(.71)+.075*Math.sin(a),.011,.016,6)
   }
   for(let i=1;i<5;i++)disc(steel,s*i*side*.21,Y(.04)-.016,Z(.04),.009,.008,6)
   hose(dark,.016,[s*side*.52,Y(.79)-.12,Z(.79)],[s*side*.56,Y(.88)-.07,Z(.88)],[s*side*.87,Y(.91)-.065,Z(.91)])
  }
  // Coolant and brake lines connect the service components to the bulkhead.
  for(const s of sides){
   const x=s*side
   hose(rubber,.018,[x*.89,Y(.235)-.099,Z(.281)],[x*.747,Y(.335)-.123,Z(.411)],
    [x*.736,Y(.535)-.129,Z(.61)],[x*.49,Y(.743)-.084,Z(.819)],[x*.216,Y(.772)-.05,Z(.926)])
   hose(alloy,.009,[x*.774,Y(.857)-.079,Z(.883)],[x*.373,Y(.801)-.063,Z(.822)],
    [x*.322,Y(.743)-.084,Z(.819)],[x*.285,Y(.72)-.126,Z(.798)])
   box(rubber,x*.859,Y(.271)-.143,Z(.264),.116,.123,D*.209,.029)
   box(graphite,x*.276,Y(.827)-.136,Z(.851),.227,.112,D*.183,.025)
  }
  const bx=-side*.64
  box(rubber,bx,Y(.22)-.132,Z(.36),.221,.184,D*.31,.018)
  box(graphite,bx,Y(.22)-.047,Z(.36),.225,.033,D*.31,.013)
  box(white,bx,Y(.22)-.029,Z(.38),.114,.002,D*.116)
  for(let i=0;i<3;i++)box(dark,bx,Y(.22)-.027,Z(.353+i*.025),.081,.002,.006)
  for(const s of sides)box(s<0?red:dark,bx+s*.078,Y(.22)-.019,Z(.274),.049,.025,.053,.007)
  box(rubber,bx,Y(.56)-.087,Z(.645),.175,.135,D*.176,.019)
  for(let i=-2;i<=2;i++)box(graphite,bx+i*.025,Y(.56)-.016,Z(.645),.009,.009,D*.131)
  for(const s of sides){
   const x=s*side*.902,y=Y(.26)
   disc(white,x,y-.101,Z(.291),.054,.136)
   disc(s===1?blue:rubber,x,y-.023,Z(.291),.046,.028)
   box(s===1?blue:yellow,x,y-.008,Z(.291),.058,.007,.014)
  }
  for(let i=0;i<2;i++){
   const x=bx+(i?-.078:.078)
   hose(dark,.011,[x,Y(.22)-.026,Z(.275)],[x,Y(.187)-.04,Z(.203)],
    [bx,Y(.162)-.052-i*.019,Z(.155)],[bx+.153,Y(.137)-.074-i*.022,Z(.147)])
  }
  const cx=side*.073,cy=Y(.28),cz=Z(.52),a=side*.87,b=.45*D
  box(alloy,cx,cy-.207,cz,a+.028,.211,b+.051,.029)
  box(rubber,cx,cy-.103,cz,a+.035,.091,b+.043,.022)
  box(ev?alloy:graphite,cx,cy-.061,cz,a,.114,b,.044)
  if(ev||hybrid){
   const orange=finish('#fa650c',.48),x=ev?cx:side*.578,y=ev?cy:Y(.364)-.017,z=ev?cz:Z(.481)
   if(hybrid)box(alloy,x,y-.079,z,.173,.147,D*.298,.028)
   for(let i=0;i<6;i++)box(steel,x+(i-2.5)*.02,y-.004,z,.008,.01,D*.15)
   for(const i of [0,1]){
    const x0=ev?x-a*.26+i*.064:x+i*.048-.024
    const end=ev?-.147+i*.065:x0-.044
    hose(orange,.013,[x0,y-.078,Z(.35)],[x0,y-.065,Z(.23)],[end,Y(.16)-.046,Z(.166)],[end,Y(.14)-.157,Z(.13)])
    box(dark,x0,y-.068,Z(.316),.044,.044,.058,.007)
   }
   box(yellow,x,y+.002,z,.062,.004,.046)
   box(dark,x,y+.005,z,.007,.002,.031).rotation.y=-.44
  }
  if(!ev){
   for(let i=0;i<clamp(spec.cyl||4,2,6);i++){
    const x=cx-a*.37+.042*i
    box(rubber,x,cy-.002,cz,.021,.009,b*.69,.004)
    hose(alloy,.017,[x,cy-.079,Z(.335)],[x,cy-.087,Z(.233)],[x,cy-.19,Z(.21)])
   }
   box(steel,cx+a*.132,cy-.002,cz,.023,.009,b*.74,.003)
   disc(dark,cx+a*.33,cy-.001,cz,.039,.013,12)
   box(yellow,cx+a*.33,cy+.006,cz,.042,.005,.009)
   ring(yellow,cx+a*.267,cy-.05,Z(.23),.022,.007).rotation.x=.57
   disc(steel,cx+a*.267,cy-.118,Z(.215),.008,.103)
  }
  hose(rubber,.04,[cx+a*.3,cy-.109,Z(.7)],[side*.61,Y(.61)-.087,Z(.624)],[side*.64,Y(.35)-.087,Z(.338)],[side*.48,Y(.197)-.124,Z(.197)])
  for(let i=0;i<7;i++)ring(i===0||i===6?steel:graphite,side*.638,Y(.35)-.086,Z(.36+.022*i),.04,.005)
 }
 // Position front seats against the longest cargo deck rather than the
 // wheelbase alone. Keep the centre console clear of the folding bench.
 const rear=back-d,two=spec.seats===2,travel=bay.foldable?max(0,extended-d):0
 const foot=base+(p.suv||p.retro||p.solid?.13:.077)
 const seatX=W*.212,seatW=min(.525,W*.292)
 const seatY=clamp(roofY-.825,foot+.214,foot+.416)
 const seatZ=two?L*.086:min(.037*L,rear-max(travel,.69)-.158)
 const cowl=(front-.5)*L,dash=min(cowl+.38,seatZ-.608)
 const dashY=min(deck(front)-.05,seatY+.44)
 const cut=(axles[0]-.5)*L+rad+.04
 const tail=(axles[1]-.5)*L-rad-.032
 box(rubber,0,foot-.035,(rear+cowl)*.5,W*.703,.066,rear-cowl+.05)
 box(felt,0,foot-.031,(tail+cut)/2,W-.294,.06,tail-cut,.016)
 box(rubber,0,(dashY+foot)*.5,cowl,W*.718,dashY-foot,.064,.016)
 for(const s of sides){
  const x=s*seatX
  box(graphite,x,foot+.007,seatZ-.603,seatW*.858,.014,.45,.006)
  for(let i=0;i<6;i++)box(rubber,x,foot+.016,seatZ-.782+i*.03,seatW*.664,.006,.009)
  box(rubber,s*(W*.5-.224),foot+.174,cut-.088,.201,.361,.188,.052)
  box(rubber,s*(W*.5-.224),foot+.164,tail+.181,.192,.367,.388,.058)
  if(s<0){
   const pedals=spec.gear==='Manual'?3:2
   for(let i=0;i<pedals;i++){
    const px=x+.118-.125*i
    box(steel,px,foot+.192,dash-.075,.026,.228,.027).rotation.x=-.44
    box(dark,px,foot+.111,dash-.024,i===1?.087:.054,.102,.016,.006).rotation.x=-.47
   }
  }
  // Seat rails, recliner, side bolsters, piping, head restraint and buckle.
  const pad=seatY-foot
  box(rubber,x,foot+pad*.44,seatZ-.197,seatW*.79,pad*.76,.383,.05)
  for(const a of sides)box(alloy,x+a*seatW*.33,foot+.028,seatZ-.208,.038,.043,.481,.007)
  box(leather,x,seatY-.064,seatZ-.2,seatW,.149,.49,.063)
  box(cloth,x,seatY-.005,seatZ-.246,seatW*.683,.061,.393,.029)
  box(leather,x,seatY+.017,seatZ-.079,seatW*.958,.139,.156,.054)
  const rise=clamp(roofY-seatY-.254,.333,.624)
  const tilt=.148
  box(leather,x,seatY+.5*rise,seatZ+.5*rise*tilt,seatW*.952,rise+.048,.124,.058).rotation.x=tilt
  box(cloth,x,seatY+.519*rise,seatZ+.519*rise*tilt-.06,seatW*.65,rise*.886,.054,.024).rotation.x=tilt
  box(rubber,x,seatY+.356*rise,seatZ+.356*rise*tilt+.061,seatW*.737,rise*.44,.027,.013).rotation.x=tilt
  for(const a of sides){
   box(leather,x+a*seatW*.415,seatY+.011,seatZ-.226,seatW*.175,.083,.392,.038)
   box(leather,x+a*seatW*.39,seatY+.461*rise,seatZ+.461*rise*tilt-.065,seatW*.178,rise*.91,.12,.044).rotation.x=tilt
   box(accent,x+a*seatW*.29,seatY+.52*rise,seatZ+.52*rise*tilt-.088,.005,rise*.748,.004).rotation.x=tilt
   disc(steel,x+a*.065,seatY+rise+.038,seatZ+.086,.009,.107)
  }
  box(leather,x,seatY+rise+.114,seatZ+.091,.256,.153,.127,.053).rotation.x=.075
  box(rubber,x-s*seatW*.51,seatY+.025,seatZ-.117,.047,.097,.063,.015)
  box(red,x-s*seatW*.51,seatY+.075,seatZ-.117,.037,.012,.046,.005)
  disc(graphite,x+s*seatW*.485,seatY-.024,seatZ-.049,.043,.029).rotation.z=PI*.5
  box(alloy,x+s*seatW*.499,seatY-.04,seatZ-.198,.019,.018,.081,.008)
 }
 // Centre tunnel, shifter, armrest and cupholders.
 const tunnelY=seatY+.035
 box(rubber,0,(tunnelY+foot)*.5,(dash+seatZ)*.5,.207,tunnelY-foot,seatZ-dash+.079,.041)
 box(graphite,0,tunnelY+.032,dash+.168,.178,.094,.258,.025)
 box(glass,0,tunnelY+.075,dash+.167,.156,.021,.235,.009)
 for(const s of sides)box(steel,s*.084,tunnelY+.079,dash+.166,.007,.008,.221)
 if(!ev){
  disc(steel,0,tunnelY+.105,dash+.124,.018,.071)
  box(leather,0,tunnelY+.153,dash+.125,.057,.061,.077,.022)
 }else box(steel,0,tunnelY+.094,dash+.138,.058,.022,.038,.01)
 for(const s of sides){
  disc(alloy,s*.042,tunnelY+.008,dash+.349,.039,.013)
  disc(dark,s*.042,tunnelY+.013,dash+.349,.033,.01)
 }
 box(leather,0,tunnelY+.067,seatZ-.08,.191,.161,.236,.043)
 // Continue each model's cockpit theme into the exterior inspection model.
 const trim=profile.trim==='paint'?body:profile.trim==='light'?cloth:profile.trim==='wood'?finish('#85674e'):alloy
 const mid=(cowl+dash)/2
 box(rubber,0,dashY-.149,mid,W*.795,.281,dash-cowl+.066,.067)
 box(graphite,0,dashY-.024,mid,W*.785,.144,dash-cowl+.073,.049)
 box(trim,0,dashY-.094,dash+.025,W*.757,.087,.038,.018)
 box(accent,0,dashY-.136,dash+.04,W*.735,.006,.009)
 box(dark,0,(dashY+tunnelY)*.5-.066,dash-.007,.24,dashY-tunnelY+.022,.148,.037)
 box(rubber,seatX,dashY-.221,dash+.025,.439,.132,.029,.013)
 box(alloy,seatX,dashY-.194,dash+.042,.099,.009,.01)
 for(const s of sides){
  for(const x of [s*W*.332,s*.066]){
   if(profile.vent==='round'){
    disc(dark,x,dashY-.092,dash+.045,.045,.02).rotation.x=PI*.5
    ring(steel,x,dashY-.092,dash+.056,.04,.004)
   }else box(dark,x,dashY-.092,dash+.046,.11,.056,.02,.009)
   for(let i=-1;i<=1;i++)box(alloy,x,dashY-.092+.013*i,dash+.057,.063,.003,.004)
  }
  disc(steel,s*.068,dashY-.197,dash+.072,.03,.021).rotation.x=PI*.5
  disc(glass,s*.068,dashY-.197,dash+.083,.026,.01).rotation.x=PI*.5
 }
 const wx=-seatX,wy=dashY-.054,wz=dash+.234
 const round=profile.media==='round',portrait=profile.media==='portrait'
 const sw=portrait?.166:profile.media==='radio'?.165:profile.media==='wide'?.356:round?.213:.253
 const sh=portrait?.248:profile.media==='radio'?.078:round?.213:.155
 const sy=dashY+(portrait?-.039:profile.layout==='integrated'?.011:.058),sz=dash+.078
 if(round){
  disc(rubber,0,sy,sz,.114,.036,32).rotation.x=PI*.5
  disc(glass,0,sy,sz+.017,.104,.013,32).rotation.x=PI*.5
 }else{
  box(rubber,0,sy,sz,sw,sh,.034,.016)
  box(glass,0,sy,sz+.016,sw-.018,sh-.018,.011,.005)
 }
 for(let i=0;i<5;i++){
  box(i===1?white:accent,(i-2)*sw*.131,sy-.194*sh,sz+.024,sw*.085,sh*.098,.004)
  box(i===2?white:alloy,(i-2)*sw*.131,sy+.071*sh,sz+.024,sw*.018,sh*(.15+i*.033),.004)
 }
 const iy=dashY+(profile.layout==='high'?.078:.024)
 box(rubber,wx,iy,dash+.018,.331,.156,.115,.041)
 box(glass,wx,iy,dash+.074,.294,.127,.015,.007)
 for(const s of sides){
  ring(accent,wx+s*.085,iy,dash+.082,.042,.003)
  box(white,wx+s*.085+.01,iy+.012,dash+.086,.003,.036,.004).rotation.z=-.66
 }
 disc(rubber,wx,wy,wz-.106,.053,.229).rotation.x=PI*.5
 ring(dark,wx,wy,wz,.165,.018).rotation.x=-.302
 box(graphite,wx,wy,wz,.338,.043,.05,.02)
 box(steel,wx,wy-.097,wz+.031,.036,.138,.024,.01).rotation.x=-.302
 box(rubber,wx,wy,wz+.024,.151,.117,.063,.03).rotation.x=-.302
 disc(steel,wx,wy,wz+.058,.025,.008).rotation.x=PI*.5-.302
 for(const s of sides){
  box(glass,wx+s*.109,wy,wz+.021,.055,.036,.017,.007)
  box(rubber,wx+s*.125,wy+.016,wz-.101,.186,.018,.023,.009)
  for(let i=-1;i<=1;i++)box(white,wx+s*.109+i*.011,wy,wz+.03,.005,.006,.002)
 }
 // Lined load compartment. The top plane is exactly the solver's y=0.
 const boot=current=makeGroup('Boot lining')
 const well=W*.341-w*.5,belt=deck(.8)-.061,wall=max(.108,belt-floor)
 const midZ=(back+rear)*.5
 box(dark,0,floor-.087,midZ,W*.63,.134,d+.03,.023)
 box(felt,0,floor-.013,midZ,w+.052,.026,d,.009)
 box(rubber,0,floor-.018,back+.023,w*.85,.059,.055,.012)
 box(alloy,0,floor+.008,back+.024,w*.654,.012,.041,.005)
 for(let i=-6;i<=6;i++)box(graphite,i*w*.044,floor+.015,back+.024,.008,.003,.028)
 box(rubber,0,floor-.001,back-.071,.142,.006,.051,.003)
 box(alloy,0,floor+.001,back-.067,.107,.005,.009)
 for(const s of sides){
  box(graphite,s*(w+well)*.5,floor+.5*wall-.065,midZ-.081,well,.13+wall,d-.162,.049)
  box(rubber,s*(w*.5+.027),belt,midZ-.094,.053,.042,d-.188,.017)
  box(felt,s*(w*.5+.029),floor+.226*wall,midZ-.049,.057,.612*wall,d*.58,.045)
  box(white,s*(w*.5+.003),floor+.77*wall,back-.213,.009,.038,.101,.004)
  for(const z of [rear+.081,back-.18]){
   box(rubber,s*(w*.5+.001),floor+.061,z,.016,.081,.071,.008)
   ring(steel,s*(w*.5-.007),floor+.058,z,.021,.004).rotation.y=PI*.5
  }
  for(let i=0;i<5;i++)box(rubber,s*(w*.5+.001),floor+.635*wall+i*.015,rear+d*.212,.008,.007,.123)
 }
 const moving=[]
 if(two){
  box(rubber,0,(belt+foot)*.5,rear-.056,W*.781,belt-foot,.111,.032)
  box(graphite,0,belt-.023,(rear+seatZ)*.5+.082,W*.765,.102,rear-seatZ-.154,.031)
 }else{
  // Use one folding bank for the seats ahead of the luggage floor. The
  // extra row in long seven-seat vans is represented in its stowed position.
  const u=.5+rear/L
  const rake=clamp((u-p.peakBack)/(p.end-p.peakBack),0,1)
  const height=clamp(roofY-floor-.207-rake*(roofY-deck(u)),.332,.64)
  const benchW=min(.72*W,w+.166)
  const seats=spec.seats===4?[-1,1]:[-1,0,1]
  const wide=spec.seats===4?benchW*.5:benchW*.364
  const sideX=(benchW-wide)*.5
  const baseH=max(.174,floor-foot)
  box(rubber,0,foot+(baseH-.097)*.5,rear-.219,benchW-.067,baseH-.097,.436,.06)
  const cushion=current=makeGroup('Rear cushion')
  box(leather,0,-.076,-.251,benchW,.134,.465,.05)
  for(const s of seats){
   const x=s*sideX,sw=s?wide:benchW-2*wide
   box(cloth,x,-.016,-.277,sw*.763,.053,.379,.026)
   if(s)box(red,x-s*sw*.41,.004,-.163,.031,.023,.042,.01)
  }
  const bench=current=makeGroup('Folding backrests')
  for(const s of seats){
   const x=s*sideX,sw=s?wide:benchW-2*wide
   box(leather,x,height*.497,-.069,sw-.004,height,.106,.032)
   box(cloth,x,height*.491,-.117,sw*.754,height*.824,.049,.021)
   box(felt,x,height*.5,-.014,sw-.002,height,.028,.009)
   if(s){
    box(accent,x+s*sw*.327,height*.496,-.142,.005,height*.723,.003)
    // Recessed tether mark and release flaps on the cargo side.
    box(rubber,x,height*.65,-.004,.084,.057,.011,.005)
    box(alloy,x,height*.65,.001,.056,.008,.004)
    box(rubber,x+s*sw*.348,height-.045,-.002,.068,.04,.008,.003)
   }
  }
  const heads=current=makeGroup('Retracting head restraints')
  for(const s of seats){
   const x=s*sideX
   for(const a of sides)disc(steel,x+a*.057,height+.015,-.076,.007,.1)
   box(leather,x,height+.086,-.073,s?.217:.188,.13,.113,.044)
  }
  // The carpeted extension bridges the gap exposed by sliding seat runners.
  const bridge=current=makeGroup('Sliding floor extension')
  const more=max(.001,travel-height)
  box(felt,0,-.018,-.5,w,.036,1)
  moving.push(t=>{
   const lower=clamp(t*2.35,0,1),retract=clamp(t*3.4,0,1)
   const tip=clamp((t-.085)/.915,0,1)
   const angle=-PI*.5*tip
   const slide=more*tip*tip
   cushion.position.set(0,floor-.17*lower,rear)
   for(const part of [bench,heads]){
    part.rotation.x=angle
    part.position.set(0,floor,rear-slide)
    part.scale.y=1+(min(1,travel/height)-1)*tip
   }
   heads.translateY(-.183*retract)
   bridge.position.set(0,floor,rear)
   bridge.scale.z=max(.001,slide)
   bridge.visible=slide>.002
  })
 }
 groups.forEach(batch)
 function fold(progress){
  for(const animate of moving)animate(bay.foldable?clamp(progress,0,1):0)
 }
 fold(0)
 // makeCar owns the attached materials and geometry, including the paint.
 // Finishes that this model did not use never enter its disposal traversal.
 const used=new Set(groups.flatMap(g=>g.children.map(o=>o.material)))
 return {groups,boot,fold,dispose(){for(const m of materials)if(!used.has(m))m.dispose()}}
}
})()
