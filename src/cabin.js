/* SpreeDrive · left-hand drive. Metres relative to the nominal driver's eyes.
   Local -Z points through the windscreen. The cockpit has a separate depth pass
   so street meshes, raindrops and point lights cannot pass through the fascia. */
;(()=>{
'use strict'
const T=THREE,{PI,sin,cos,min,max,abs}=Math
const clip=(v,l,h)=>Math.max(l,Math.min(h,v))
const V=(x,y,z)=>new T.Vector3(x,y,z)
function makeTexture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function hide(kind){
 let seed=2170
 function random(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 const t=makeTexture(384,192,(c,w,h)=>{
  const pic=c.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const j=(y*w+x)*4
   const v=kind==='fabric'?203+23*sin((x+y)*PI*.5)+17*sin(x*PI*.58)+random()*23:
    kind==='wood'?204+13*sin(y*.75+2*sin(x*.016)+2*sin(y*2.7))+25*random()+14*sin(y*.12):
    kind==='carbon'?156+((x>>2)+(y>>3)&1)*69+21*cos((x-y)*PI*.5):
    kind==='dot'?((x+4*(y>>3)%8)%8<4&&y%8<4?55:206+random()*35):209+random()*46
   pic.data[j]=pic.data[j+1]=pic.data[j+2]=v;pic.data[j+3]=255
  }
  c.putImageData(pic,0,0)
 })
 t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
// Bake the non-moving parts by material after shaping the dashboard and doors.
function pack(group){
 const piles=new Map(),geos=new Set()
 group.updateMatrixWorld(true)
 group.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,m=o.material
  if(!piles.has(m))piles.set(m,[])
  piles.get(m).push(o);geos.add(g)
 })
 group.clear()
 for(const [m,meshes] of piles){
  const count=meshes.reduce((n,o)=>n+o.geometry.attributes.position.count,0)
  const pos=new T.BufferAttribute(new Float32Array(count*3),3),norm=new T.BufferAttribute(new Float32Array(count*3),3)
  const uv=new T.BufferAttribute(new Float32Array(count*2),2),ind=[]
  const a=new T.Vector3(),nrm=new T.Matrix3()
  let j=0
  for(const o of meshes){
   const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,f=g.attributes.uv
   nrm.getNormalMatrix(o.matrixWorld)
   for(let i=0;i<(g.index?.count||p.count);i++)ind.push(j+(g.index?g.index.getX(i):i))
   for(let i=0;i<p.count;i++,j++){
    a.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);pos.setXYZ(j,a.x,a.y,a.z)
    a.fromBufferAttribute(q,i).applyNormalMatrix(nrm);norm.setXYZ(j,a.x,a.y,a.z)
    if(f)uv.setXY(j,f.getX(i),f.getY(i))
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',pos);geo.setAttribute('normal',norm);geo.setAttribute('uv',uv);geo.setIndex(ind)
  group.add(new T.Mesh(geo,m))
 }
 geos.forEach(g=>g.dispose())
}
window.buildCabin=function(spec,paint,p,environment){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.022,6)
 scene.environment=environment
 const base=new T.Group();scene.add(base)
 const {layout,cluster,media,trim,vent}=p
 const woven=trim==='fabric',discDisplay=media==='round',quiet=layout==='tower'&&trim==='light',utility=['van','mpv'].includes(spec.body)
 const raised=layout==='high',joined=layout==='joined',pan=layout==='panorama',island=layout==='island',tall=media==='portrait'
 const widePanel=media==='wide',bright=trim==='light'||trim==='paint'
 const compact=spec.body==='city'||discDisplay||spec.length<4,boxy=utility||spec.body==='suv'
 const W=clip((spec.width||1.8)*.5-.087,.69,.97),X=clip(W*.457,.33,.417)
 const L=X-W,R=X+W
 const matte=(color,roughness=.69,metalness=.04,opt={})=>new T.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:.35,...opt})
 const flat=(color,opt={})=>new T.MeshBasicMaterial({color,toneMapped:false,...opt})
 const grain=hide('skin'),pattern=hide(woven||discDisplay?'fabric':trim),holes=hide('dot')
 grain.repeat.set(3.2,1.3);pattern.repeat.set(3.5,1.55)
 const dark=matte('#101316',.9),black=matte('#080b0f',.54),gloss=matte('#0d1218',.22,.39),glass=matte('#14191e',.16,.22),rubber=matte('#1a1e23',.79)
 const hideMat=matte('#303439',.78,.025,{map:grain,bumpMap:grain,bumpScale:.0018})
 const pad=matte(boxy?'#414448':'#34383f',.76,.04,{map:grain})
 const under=matte('#23262c',.84,.01,{map:grain})
 const silver=matte('#c4cbd0',.29,.76,{envMapIntensity:.9}),graphite=matte('#586069',.44,.55,{envMapIntensity:.65})
 const skin=matte('#393d43',.64,.18,{map:holes}),pillar=matte(bright||quiet||discDisplay?'#b9b8b2':'#515356',.83,.012,{map:grain})
 const accent=new T.Color(p.accent),colour=matte(accent,.48,.21),piping=matte(accent,.46,.19,{emissive:accent,emissiveIntensity:.24})
 const fabricColor=woven?'#5c7286':discDisplay?'#767b74':quiet?'#777c83':bright?'#959994':utility?'#545955':({fabric:'#666971',alloy:'#818b95',wood:'#89694f',carbon:'#42464a',light:'#b2b2ab',satin:'#61696f',paint:paint})[trim]||'#42474c'
 const fabric=matte(fabricColor,trim==='paint'?.27:.62,trim==='alloy'?.52:.09,{map:pattern})
 const painted=matte(paint,.25,.44,{envMapIntensity:.63})
 const fixColor=flat('#c6d0db'),shadow=flat('#06090d')
 const geo=new Map()
 const add=(parent,g,m,x=0,y=0,z=0)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);parent.add(a);return a}
 const child=(parent,x,y,z)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a}
 function block(parent,m,x,y,z,w,h,d,r=0){
  const key=[w,h,d,r].join()
  if(!geo.has(key))geo.set(key,r?new RoundedBoxGeometry(w,h,d,r>=.012?3:1,r):new T.BoxGeometry(w,h,d))
  return add(parent,geo.get(key),m,x,y,z)
 }
 const box=(...a)=>block(base,...a)
 function tube(parent,m,points,r,n=10){
  const c=new T.CatmullRomCurve3(points.map(q=>V(...q)))
  return add(parent,new T.TubeGeometry(c,n,r,6,false),m)
 }
 function rod(parent,m,x,y,z,r,d){
  const a=add(parent,new T.CylinderGeometry(r,r,d,36),m,x,y,z)
  a.rotation.x=PI/2;return a
 }
 function ring(parent,m,x,y,z,r,t){
  return add(parent,new T.TorusGeometry(r,t,8,48),m,x,y,z)
 }
 function label(w,h,draw,options={}){
  return flat('#fff',{map:makeTexture(w,h,draw),transparent:true,depthWrite:false,...options})
 }
 function plane(parent,m,x,y,z,w,h){
  return add(parent,new T.PlaneGeometry(w,h),m,x,y,z)
 }
 function plaque(parent,text,x,y,z,width,height,ink='#ecf1f3',weight=700){
  return plane(parent,label(384,72,c=>{
   c.fillStyle=ink;c.font=weight+' 52px Manrope,Arial';c.textAlign='center';c.textBaseline='middle'
   c.fillText(text,192,37,372)
  }),x,y,z,width,height)
 }
 function outline(parent,m,coords,z,depth,edge){
  const s=new T.Shape()
  coords.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath()
  return add(parent,new T.ExtrudeGeometry(s,{depth,bevelEnabled:edge>0,bevelThickness:edge,bevelSize:edge,bevelSegments:3}),m,0,0,z)
 }
 // Sweep a closed, padded cross section through the width of the vehicle.
 function sweep(material,section,curve=.055){
  const pos=[],uv=[],idx=[],rows=28,cols=section.length
  for(let j=0;j<=rows;j++){
   const f=j/rows,u=2*f-1,x=X+u*W
   for(let i=0;i<cols;i++){
    const [y,z]=section[i]
    pos.push(x,y+.008*u*u,z+curve*u*u-(z>-1? .074:0))
    uv.push(f,i/(cols-1))
    if(i>0&&j){const a=j*cols+i;idx.push(a-cols-1,a-1,a,a-cols-1,a,a-cols)}
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals();material.side=T.DoubleSide;add(base,g,material)
 }
 // Paint and curved ridges on the bonnet seen through the windscreen.
 const hoodEnd=clip((spec.length||4.15)*.47,1.55,2.25)
 const bonnetY=-.352+((spec.body==='suv'||boxy)?.031:0)
 const hood=box(painted,X,bonnetY-.105,-(hoodEnd+1.02)/2,W*1.95,.16,hoodEnd-.97,.065)
 hood.rotation.x=-.113
 for(const sign of [-1,1]){
  const ridge=box(painted,X+sign*W*.76,bonnetY-.027,-(hoodEnd+1.02)/2,.087,.033,hoodEnd-.94,.016)
  ridge.rotation.set(-.113,-sign*.095,0)
 }
 const upper=boxy?-.204:island?-.237:-.217
 sweep(under,[[-.89,-1.03],[-.85,-.618],[-.53,-.588],[-.42,-.624],[-.314,-.673],[-.294,-.73],[-.295,-1.04]])
 sweep(hideMat,[[-.352,-.695],[upper-.059,-.705],[upper-.022,-.725],[upper-.004,-.755],[upper,-.813],[upper-.002,-.852],[upper-.015,-.946],[upper-.045,-1.072],[-.303,-1.125],[-.413,-1.115]])
 sweep(fabric,[[-.441,-.63],[-.415,-.614],[-.39,-.616],[-.328,-.647],[-.30,-.671],[-.276,-.703],[-.266,-.725],[-.324,-.745]])
 const stripeY=upper-.065
 function crossTrim(m,y,z,r,a=L+.04,b=R-.04){
  const pts=Array.from({length:11},(_,i)=>{const x=a+(b-a)*i/10,u=(x-X)/W;return [x,y+.008*u*u,z+.055*u*u-.074]})
  tube(base,m,pts,r,30)
 }
 crossTrim(black,stripeY,-.693,.011)
 crossTrim(piping,stripeY+.004,-.683,.00235)
 crossTrim(woven||discDisplay?hideMat:graphite,-.418,-.614,.008)
 // Demister, speaker grilles, scalloped dash stitching.
 for(const side of [-1,1]){
  box(skin,X+side*.481,upper-.015,-.947,.231,.013,.087,.006).rotation.x=-.12
  for(let j=0;j<3;j++)box(black,X+side*.361,upper-.022-j*.002,-.976-j*.011,.491,.007,.005,.002)
 }
 box(gloss,X,upper-.02,-1.002,.064,.021,.039,.009)
 const runningStitch=label(1536,64,(c,w)=>{
  c.strokeStyle='#e2e4e6';c.lineWidth=4;c.setLineDash([13,7])
  for(const y of [16,49]){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
 })
 if(!boxy)plane(base,runningStitch,X+.389,-.388,-.655,.752,.009)
 // Door panels, tapered A pillars, rubber window reveals and headlining.
 const roof=spec.body==='van'?.246:compact?.172:.202
 box(hideMat,X,roof+.087,.949,2*W,.148,2.78,.044)
 box(black,X,roof+.029,-.412,2*W,.071,.047,.021)
 for(let sign of [-1,1]){
  const x=X+sign*W
  const door=child(base,x,0,0);door.rotation.y=-sign*PI/2
  block(door,under,0,-.644,0,1.55,.724,.077,.034)
  block(door,hideMat,0,-.296,.014,1.63,.092,.103,.038)
  block(door,black,0,-.255,.002,1.67,.019,.02,.006)
  block(door,fabric,0,-.397,.043,1.48,.154,.047,.02)
  block(door,piping,0,-.334,.066,1.42,.003,.004,.0013)
  block(door,hideMat,0,-.508,.046,1.35,.098,.161,.044)
  block(door,black,sign*.35,-.378,.069,.247,.067,.041,.018)
  block(door,silver,sign*.34,-.374,.093,.132,.015,.015,.006).rotation.z=sign*.07
  block(door,skin,sign*.579,-.277,.081,.142,.094,.038,.019)
  block(door,gloss,sign*.23,-.464,.122,.191,.021,.092,.009)
  for(let i=0;i<4;i++)block(door,graphite,sign*.23+(i%2-.5)*.064,-.451,.124+(i<2?.017:-.017),.053,.009,.026,.004)
  const bot=V(x-sign*.018,-.302,-.925),top=V(x-sign*.114,roof+.071,-.317)
  const mid=bot.clone().lerp(top,.5),direction=top.clone().sub(bot)
  for(const [material,off,w,d] of [[black,0,.088,.086],[pillar,sign*-.008,.079,.095],[hideMat,sign*-.01,.067,.098]]){
   const pillarPart=box(material,mid.x+off,mid.y,mid.z,w,direction.length()+.05,d,.024)
   pillarPart.quaternion.setFromUnitVectors(V(0,1,0),direction.clone().normalize())
  }
  box(pillar,x-sign*.078,roof+.03,.918,.107,.099,2.78,.038)
  box(under,x-sign*.013,-.6,1.545,.103,.70,1.72,.032)
  box(fabric,x-sign*.034,-.393,1.265,.071,.152,.925,.022)
  box(hideMat,x-sign*.052,-.293,1.296,.115,.091,.947,.034)
  box(hideMat,x-sign*.054,-.51,1.306,.182,.103,.917,.029)
  box(gloss,x-sign*.094,-.364,1.13,.052,.072,.235,.022)
  box(silver,x-sign*.128,-.36,1.145,.019,.016,.134,.006)
  box(piping,x-sign*.073,-.336,1.253,.011,.003,.84,.001)
  box(pillar,x-sign*.025,-.019,1.924,.144,.62,.49,.032)
  box(black,x-sign*.055,-.015,1.76,.084,.61,.094,.018)
  box(black,x-sign*.031,-.255,1.245,.087,.038,1.048,.012)
  box(pillar,x-sign*.039,-.012,.72,.084,.625,.098,.021)
  box(black,x-sign*.045,-.012,.72,.073,.574,.113,.021)
 }
 // Wiper pivots lie on the plane of the glass, beyond the dashboard lip.
 const wipers=[]
 for(const side of [-1,1]){
  const g=child(scene,X+.208+side*.32,-.294,-1.095)
  const arm=child(g,0,0,0);g.rotation.x=.72
  block(arm,black,-.167,0,0,.35,.013,.016,.005)
  block(arm,rubber,-.349,.014,0,.527,.019,.018,.006)
  block(arm,graphite,-.349,.02,.011,.515,.003,.004,.001)
  block(arm,black,-.299,.009,.026,.095,.025,.02,.007)
  wipers.push(arm)
 }
 // Recessed vents, individual blades, bright adjusters and bezel geometries.
 function outlet(x,y,z,w,h,style=vent,yaw=0){
  const g=child(base,x,y,z-.050);g.rotation.set(-.19,yaw,0,'YXZ')
  const b=(m,a,b,c,W,H,D,r)=>block(g,m,a,b,c,W,H,D,r)
  if(style==='round'){
   const r=min(h/2,w/2)
   rod(g,black,0,0,0,r+.007,.039);ring(g,silver,0,0,.022,r,.003)
   rod(g,shadow,0,0,.023,r-.002,.004)
   for(let i=-2;i<=2;i++)b(graphite,0,i*r*.31,.028,2*r*Math.sqrt(.81-(i*.31)**2),.0029,.008,.001)
   b(silver,0,0,.036,.034,.007,.008,.003);return
  }
  b(dark,0,0,-.066,w+.006,h+.012,.112,.005)
  const hex=style==='cross'||style==='hex',depth=hex?.027:.021
  if(hex){
   for(const [m,inset,ds] of [[dark,0,0],[style==='cross'?colour:graphite,.004,.004],[black,.009,.009]]){
    const l=w/2-inset,d=h/2-inset,c=min(l,d)*.43
    outline(g,m,[[-l+c,-d],[l-c,-d],[l,-d+c],[l,d-c],[l-c,d],[-l+c,d],[-l,d-c],[-l,-d+c]],-.022,depth+.012+ds,.002)
   }
  }else{
   b(black,0,0,-.015,w+.009,h+.009,.05,.011)
   b(woven?gloss:graphite,0,0,.01,w,h,.018,.006)
   b(shadow,0,0,.019,w-.006,h-.006,.003,.0015)
  }
  if(style==='vertical'){
   for(let i=-2;i<=2;i++)b(rubber,i*w*.15,0,depth+.004,.004,h-.009,.011,.002)
   b(silver,0,-.004,depth+.012,w*.57,.008,.005,.002)
  }else{
   const n=style==='slit'?3:5
   for(let i=0;i<n;i++){
    const u=i/(n-1)-.5
    b(rubber,0,u*h*.65,depth+.004,w-(hex?.024+abs(u)*.021:.011),.004,.012,.0015).rotation.x=.28
    b(graphite,0,u*h*.65+.0017,depth+.01,w-(hex?.027+abs(u)*.023:.013),.0008,.001)
   }
   if(style==='cross'){
    for(let i of [-1,1])b(colour,i*w*.165,.009,.045,w*.38,.007,.01,.002).rotation.z=i*.52
    b(colour,0,-.013,.045,.009,h*.32,.01,.003)
    b(silver,0,0,.051,.03,.008,.008,.003)
   }else{
    b(gloss,0,0,depth+.009,min(.055,w*.35),.014,.016,.005)
    b(silver,0,.002,depth+.018,min(.049,w*.31),.004,.004,.0015)
   }
  }
 }
 const sideH=vent==='round'?.102:vent==='slit'?.051:vent==='vertical'?.126:.081
 for(const sign of [-1,1]){
  const x=X+sign*(W-.119)
  outlet(x,upper-.082,-.614,vent==='vertical'?.068:.14,sideH,vent,-sign*.17)
 }
 // Instrument pod and centre stack. Bezel outlines use true fillets in the face plane.
 const clusterW=p.hud?.331:raised?.26:pan?.273:cluster==='mono'?.192:cluster==='dials'?.25:.26
 const clusterH=p.hud?.059:raised?.099:cluster==='mono'?.096:cluster==='dials'?.116:.107
 const mediaW=({radio:.177,portrait:quiet?.19:.198,square:.212,wide:.316,round:.248})[media]||(widePanel?.298:woven?.235:.263)
 const mediaH=mediaW/({radio:3.3,portrait:.81,square:1,wide:2.25,round:1,landscape:1.67})[media]
 const displays=makeDisplays(spec,{...p,clusterAspect:clusterW/clusterH,mediaAspect:mediaW/mediaH})
 const targets=[]
 function display(group,map,w,h,r,round=false){
  const m=flat('#fff',{map,side:T.DoubleSide})
  let face
  if(round)face=add(group,new T.CircleGeometry(w/2,80),m,0,0,.003)
  else{
   const shape=new T.Shape(),x=-w/2,y=-h/2
   shape.moveTo(x+r,y);shape.lineTo(-x-r,y);shape.quadraticCurveTo(-x,y,-x,y+r)
   shape.lineTo(-x,-y-r);shape.quadraticCurveTo(-x,-y,-x-r,-y)
   shape.lineTo(x+r,-y);shape.quadraticCurveTo(x,-y,x,-y-r)
   shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y)
   const g=new T.ShapeGeometry(shape),uv=g.attributes.uv,v=g.attributes.position
   for(let i=0;i<uv.count;i++)uv.setXY(i,v.getX(i)/w+.5,v.getY(i)/h+.5)
   face=add(group,g,m,0,0,.003)
  }
  targets.push(face)
  return face
 }
 const rim=raised||boxy?.008:.015
 function bezel(g,w,h,back=.046,border=.013){
  block(g,dark,0,0,-back*.5-.006,w+border*2+.009,h+border*2+.008,back,rim)
  block(g,graphite,0,0,-.009,w+border*2+.002,h+border*2+.002,.012,.005)
  block(g,gloss,0,0,-.005,w+border*2,h+border*2,.011,.005)
 }
 const podZ=p.hud?-1.003:raised?-.859:-.674
 const podY=p.hud?-.158:raised?-.159:cluster==='dials'?-.25:-.243
 const pod=child(base,0,podY,podZ)
 pod.rotation.x=-.19
 if(cluster!=='none'){
  const cowl=!p.hud&&!pan&&!joined&&!raised&&cluster!=='mono'
  if(cowl){
   const w=clusterW/2+.033,h=clusterH/2+.031
   const brow=boxy?.017:.044
   outline(pod,hideMat,[[-w,-h],[w,-h],[w,h-brow],[w-brow,h],[-w+brow,h],[-w,h-brow]],-.146,.127,.012)
   block(pod,hideMat,0,h,-.011,2*w-brow,.019,.09,.009)
   block(pod,black,0,h-.01,-.008,2*w-brow-.01,.006,.076,.003)
   for(let d of [-1,1])block(pod,dark,d*(w-.006),-.008,-.021,.021,h*1.6,.083,.01)
  }
  if(raised&&!p.hud){
   const b=clusterW*.5
   outline(pod,hideMat,[[-b-.045,-.084],[b+.045,-.084],[b+.04,.05],[b+.016,.074],[-b-.016,.074],[-b-.04,.05]],-.138,.128,.009)
   block(pod,graphite,0,.067,-.004,2*b+.045,.007,.025,.003)
  }
  bezel(pod,clusterW,clusterH,p.hud?.08:.065,pan?.018:.012)
  display(pod,displays.cluster,clusterW,clusterH,.006)
 }
 const cx=joined?(compact?.317:.328):pan?.338:layout==='integrated'?max(.371,X):X
 const cy=discDisplay?-.258:tall?-.27:media==='radio'?-.286:layout==='integrated'?-.269:pan?-.248:joined?-.242:raised?-.207:widePanel?-.205:-.216
 const cz=discDisplay?-.616:layout==='integrated'||tall?-.628:pan?-.662:joined?-.642:-.661
 const dash=child(base,cx,cy,cz);dash.rotation.set(-.16,joined?-.224:pan?-.114:quiet||discDisplay?0:boxy?-.176:-.126,0,'YXZ')
 const bottom=-mediaH*.5
 if(discDisplay){
  rod(dash,dark,0,0,-.046,.137,.082);ring(dash,silver,0,0,-.004,.129,.0045)
  rod(dash,gloss,0,0,-.004,.129,.009)
  ring(dash,black,0,0,.001,.125,.002)
 }else{
  if(joined||pan){
   const cover=child(base,.163,-.245,-.689)
   cover.rotation.x=-.186
   block(cover,gloss,0,0,-.012,.103,.15,.043,.012)
  }
  if(layout==='integrated')block(dash,hideMat,0,0,-.094,mediaW+.094,mediaH+.087,.136,.023)
  else if(!quiet)block(dash,dark,0,-.064,-.096,mediaW+.002,mediaH,.129,.023)
  if(media==='radio'){
   block(dash,black,0,0,-.039,.306,.107,.068,.018)
   for(const d of [-1,1]){
    rod(dash,silver,d*.122,0,.002,.023,.02);rod(dash,gloss,d*.122,0,.009,.021,.022)
    ring(dash,graphite,d*.122,0,.02,.018,.0014)
   }
  }
  bezel(dash,mediaW,mediaH,.044,pan?.012:.011)
 }
 const mediaFace=display(dash,displays.media,mediaW,mediaH,.008,discDisplay)
 if(island||tall){
  for(const d of [-1,1])outlet(cx+d*(mediaW*.5+(discDisplay?.075:.059)),-.292,-.659,discDisplay?.058:.065,.15,'vertical')
 }else if(vent==='round'&&layout==='tablet'){
  for(const d of [-1,0,1])outlet(cx+.094*d,cy+bottom-.068,-.589,.077,.077,'round')
 }else{
  const type=vent==='round'?'rect':vent==='vertical'?'slit':vent
  const gap=max(.133,mediaW*.467)
  const ventY=min(-.308,cy+bottom-(type==='slit'?.05:.067))
  for(let d of [-1,1])outlet(cx+gap*d*.5,ventY,-.599,gap-.007,type==='slit'?.043:.064,type)
 }
 // Utility cars have a durable nameplate. Woven cabins use a wraparound
 // panel with three short accent stitches and a small set of vents.
 if(utility){
  block(base,pad,.826,-.333,-.628,.527,.098,.107,.018)
  plaque(base,spec.model.toUpperCase(),.82,-.329,-.571,.25,.056,'#bbbdba',800)
 }else if(woven||quiet){
  box(fabric,.81,-.331,-.647,.522,.129,.075,.016)
  crossTrim(piping,-.254,-.661,.004,.578,R-.119)
  for(let i=0;i<3;i++)box(piping,.657+.026*i,-.344,-.608,.009,.029,.005,.002).rotation.z=-.49
  plaque(base,spec.brand.toUpperCase(),.857,-.347,-.606,.194,.026,'#e1e4eb')
  outlet(.805,-.296,-.623,.325,.025,'slit')
 }else if(pan||widePanel){
  outlet(.805,-.296,-.623,.427,.036,'slit')
  crossTrim(piping,-.33,-.61,.0027,.59,R-.067)
 }
 // Auxiliary controls, climate panel, lower centre tunnel and console.
 const controls=child(base,cx,discDisplay?-.44:tall?-.452:layout==='integrated'?-.476:-.417,-.563)
 controls.rotation.set(-.32,quiet||discDisplay?0:-.096,0,'YXZ')
 const slab=(m,x,y,z,w,h,d,r)=>block(controls,m,x,y,z,w,h,d,r)
 slab(under,0,-.083,-.119,.32,.263,.173,.038)
 if(!quiet){
  const n=discDisplay?5:raised?7:9
  const gap=discDisplay?.043:raised?.036:.029
  slab(dark,0,0,-.012,n*gap+.025,.053,.041,.013)
  const switches=label(1080,110,(c,w,h)=>{
   c.textAlign='center';c.textBaseline='middle'
   const labels=n===9?['↟','A/C','−','✣','△','+','AUTO','↻','☼']:n===7?['▦','♫','✣','△','▣','☏','☼']:['P','◉','I/O','△','✣']
   for(let i=0;i<n;i++){
    const hazard=labels[i]==='△'
    c.fillStyle=hazard?'#ff634e':'#f1f3f5';c.font=(hazard?'700 72':'600 43')+'px Arial'
    c.fillText(labels[i],(i+.5)*w/n,h*.5,w/n*.84)
   }
  })
  for(let i=0;i<n;i++){
   const x=(i-(n-1)/2)*gap
   slab(gloss,x,0,.009,gap-.002,.032,.02,.004)
   slab(raised||discDisplay?silver:graphite,x,-.016,.016,gap-.003,raised?.009:.004,raised?.036:.01,.002)
  }
  plane(controls,switches,0,.001,.02,n*gap,.025)
  if(widePanel||pan){
   slab(gloss,0,-.043,.003,.271,.029,.026,.004)
   for(const i of [-1,1])for(let t=0;t<14;t++)
    slab(t<7?flat('#6099ec'):flat('#e97861'),i*.083+(t-7)*.004,-.043,.017,.003,.003,.001)
   slab(silver,0,-.043,.017,.046,.004,.002)
  }else if(!discDisplay){
   slab(black,0,-.066,-.01,.26,.073,.042,.016)
   for(const d of [-1,1]){
    rod(controls,rubber,d*.095,-.065,.017,.031,.023)
    ring(controls,silver,d*.095,-.065,.027,.028,.0027)
    for(let i=0;i<32;i++){
     const a=i/16*PI
     slab(graphite,d*.095+.03*cos(a),-.065+.03*sin(a),.019,.0016,.0016,.012)
    }
    rod(controls,gloss,d*.095,-.065,.029,.024,.004)
    slab(fixColor,d*.095,-.046,.032,.002,.006,.003)
    plaque(controls,d<0?'AUTO':'SYNC',d*.095,-.065,.033,.039,.011)
   }
   slab(gloss,0,-.063,.014,.101,.038,.016,.005)
   plaque(controls,'21.0°    ✣    21.0°',0,-.062,.023,.088,.015,'#c7e9fc')
  }
 }
 if(!quiet&&!discDisplay&&!tall){
  const tray=child(base,cx,-.65,-.329);tray.rotation.x=-1.24
  block(tray,rubber,0,0,0,.279,.451,.132,.045)
  block(tray,graphite,0,.012,.057,.231,.379,.029,.014)
  block(tray,gloss,0,.014,.072,.216,.362,.011,.005)
  if(spec.gear==='Manual'){
   rod(tray,under,0,0,.095,.075,.042)
   rod(tray,silver,0,0,.164,.015,.11)
   const ball=add(tray,new T.SphereGeometry(.038,20,14),hideMat,0,0,.234)
   ball.scale.z=1.2;rod(tray,graphite,0,0,.276,.025,.004)
   plaque(tray,'1 3 5',0,.008,.279,.048,.013)
   plaque(tray,spec.gears===6?'2 4 6':'2 4 R',0,-.008,.279,.048,.013)
  }else{
   block(tray,hideMat,-.046,.04,.109,.063,.106,.066,.025)
   block(tray,silver,-.046,.04,.14,.059,.079,.011,.005)
   block(tray,gloss,-.046,.04,.146,.048,.07,.008,.003)
   plaque(tray,'P',-.046,.043,.151,.088,.02)
  }
 }
 // The carpet runs under both footwells to meet the base of the dash.
 box(black,X,-.925,.66,2*W,.12,3.54)
 box(under,X,-.436,2.093,2*W,.826,.138,.04)
 box(hideMat,X,-.54,1.66,2*W-.218,.465,.186,.06)
 box(black,X,-.71,-.848,2*W,.48,.12)
 // Column, stalks and a pivot axis inclined towards the footwell.
 const column=child(scene,0,raised?-.363:-.298,raised?-.556:-.532)
 column.rotation.x=raised?-.24:-.318
 const wheel=buildWheel(spec,p)
 wheel.scale.multiplyScalar(raised?.882:compact?.98:1);column.add(wheel)
 const jacket=child(base,...column.position.toArray());jacket.rotation.copy(column.rotation)
 rod(jacket,dark,0,-.016,-.095,.055,.114)
 block(jacket,under,0,-.03,-.155,.17,.109,.217,.022)
 for(const d of [-1,1]){
  tube(jacket,rubber,[[.048*d,0,-.135],[.123*d,.003,-.123],[.202*d,.004,-.077]],.011)
  const stalk=child(jacket,.196*d,.004,-.086)
  stalk.rotation.set(-.02,-d*.32,d*.14,'YXZ')
  block(stalk,black,0,0,0,.101,.032,.04,.012)
  for(const sign of [-1,1])block(stalk,graphite,sign*.028,0,0,.003,.0325,.041,.001)
  plaque(stalk,d<0?'◀    AUTO    ▶':'OFF    INT    ≋',0,0,.021,.081,.013)
 }
 pack(base)
 const mediaInverse=mediaFace.matrixWorld.clone().invert()
 const ray=new T.Raycaster(),flatFace=new T.Plane(V(0,0,1),0)
 function hit(u,v){
  ray.setFromCamera({x:u*2-1,y:1-v*2},camera)
  const q=ray.ray.clone().applyMatrix4(mediaInverse).intersectPlane(flatFace,new T.Vector3())
  if(!q||abs(q.x)>mediaW*.53||abs(q.y)>mediaH*.54||discDisplay&&q.length()>.126)return null
  return {x:q.x/mediaW+.5,y:.5-q.y/mediaH}
 }
 const sky=new T.HemisphereLight(0xfffcf4,0x939aad,1.44)
 const sun=new T.DirectionalLight('#fff3e0',1.45),fill=new T.DirectionalLight('#c3dcff',.91)
 sun.position.set(-2.6,3.8,1.5);fill.position.set(1,1,-1.7)
 const foot=new T.PointLight(accent,0,.89,2);foot.position.set(.26,-.182,-.22)
 scene.add(sky,sun,fill,foot)
 let weather=-1
 function update(s){
  if(weather!==s.weather){
   weather=s.weather
   const night=weather===2
   sky.color.set(night?'#899fca':weather===1?'#e1e9fa':'#fffcf4')
   sky.intensity=night?.61:1.55;sun.intensity=[1.49,.62,.16][weather]
   fill.intensity=[.94,.76,.44][weather];piping.emissiveIntensity=night?1.31:.24
   foot.intensity=night?.038:0
   scene.environment=night?null:environment
  }
  for(const arm of wipers)arm.rotation.z=(s.env?s.env.precip:weather===1)?-.056-.612*(1-cos(s.time*(s.env?.kind==='storm'?7.84:s.env?.kind==='snow'?3:4.9))):0
  wheel.rotation.z=-s.angle*(raised?7.53:8.15)/s.lock
  displays.update(s)
 }
 function dispose(){
  const parts=new Set([displays.cluster,displays.media,pattern,grain,holes])
  scene.traverse(o=>{
   if(o.geometry)parts.add(o.geometry)
   if(o.material)for(const m of [].concat(o.material)){
    parts.add(m)
    for(const tex of [m.map,m.normalMap,m.bumpMap,m.roughnessMap,m.alphaMap])if(tex)parts.add(tex)
   }
  })
  for(const a of parts)a.dispose()
 }
 return {scene,camera,update,dispose,hit,offset:X}
}
})()
