/* Parametric scale models. Body coordinates are in metres, nose at -Z.
   Styling cues are illustrative. Simulated dimensions take precedence over profile defaults. */
;(()=>{
'use strict'
const T=THREE,pi=Math.PI, sin=Math.sin,cos=Math.cos,abs=Math.abs
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),mix=(a,b,t)=>a+(b-a)*t
const sat=x=>clamp(x,0,1),smooth=x=>(x=sat(x),x*x*(3-2*x))
const V=a=>new T.Vector3(...a),lin=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const tcolor=c=>c?.isColor?c:new T.Color(c)
const studios=new WeakMap()
window.studioEnvironment=function(renderer){
 if(studios.has(renderer))return studios.get(renderer)
 const sky=new T.Scene()
 sky.background=new T.Color('#939fab')
 const panels=[]
 function panel(w,h,color,x,y,z,tilt=0){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false}))
  m.position.set(x,y,z);m.lookAt(0,0,0);m.rotateZ(tilt);sky.add(m);panels.push(m)
 }
 panel(28,28,'#393c44',0,-2.8,0)
 for(const s of [-1,1]){
  panel(17,7,'#171c25',s*6,1,0)
  panel(17,7,'#2e3442',0,.6,s*6.3)
  panel(11,.66,new T.Color(3.2,3.54,4),s*5.8,1.45,0,s*.07)
  panel(12,1.8,new T.Color(2.7,2.95,3.1),s*3.65,4.1,.5,.04)
  panel(11,.36,new T.Color(3.25,3.1,3.0),s*.1,.57,s*5.2,.03)
  panel(7,1.85,new T.Color(1.95,2.1,2.4),0,3.05,s*4.4,.07)
  panel(1.45,7,new T.Color(1.85,1.96,2.3),s*4.9,1,3.7)
 }
 panel(4.5,9,new T.Color(1.14,1.26,1.36),0,5.75,.05,.22)
 const gen=new T.PMREMGenerator(renderer),target=gen.fromScene(sky,0,.1,30),texture=target.texture
 gen.dispose();for(const m of panels){m.geometry.dispose();m.material.dispose()}
 studios.set(renderer,texture);texture.addEventListener('dispose',()=>studios.delete(renderer))
 return texture
}
// Body engineering profiles use a shared topology, so every panel still fits
// the moving door, tailgate and bonnet meshes. Stations run nose to tail.
// Glass onset, front/rear roof stations, rear glass end, belt height/rise,
// bonnet height and arch cladding. Fractions apply to each model's dimensions.
const envelopes={
 city:  [.229,.406,.806,.932,.636,.061,.525,.009],
 hatch: [.261,.446,.782,.926,.659,.066,.551,.006],
 suv:   [.283,.438,.844,.947,.654,.061,.574,.029],
 estate:[.271,.434,.873,.952,.644,.036,.524,.004],
 saloon:[.293,.475,.733,.876,.662,.069,.521,0],
 coupe: [.332,.489,.689,.852,.655,.079,.498,0],
 mpv:   [.212,.371,.888,.954,.618,.04,.542,.019],
 van:   [.204,.336,.911,.963,.593,.027,.529,.022]
}
// Signature, profile, windscreen offset, tail extension, shoulder rise,
// bonnet offset, glass roof. Offsets use thousandths.
const ateliers={
 Lumori:  ['orbit','fluid', -17,-15,  3,-28,true],
 Brannic: ['bridge','solid',  9,  3,-19, 21,false],
 Ostmere: ['halves','solid', -8,  8, -8,  6,false],
 Talveri: ['sail','retro',  -19,-32,  6, 14,true],
 Kielwen: ['kite','swift',   15,-34, 18,-19,false],
 Polvane: ['tile','solid',    4, 17,-14, 14,true],
 Jorven:  ['shell','fluid',   4,-16, 10, -8,false],
 Notenau: ['slash','swift', -12,-24, 21,  1,false]
}
function profile(spec){
 const body=spec.body||'hatch',coupe=body==='coupe',suv=body==='suv',van=body==='mpv'||body==='van'
 const L=spec.length||4.16,W=spec.width||1.78,H=spec.height||1.52,B=spec.wheelbase||L*.632
 const [nose,rise,fall,tail,belt,rake,hood,guard]=envelopes[body]||envelopes.hatch
 const [style,shape,a,b,c,h,glass]=ateliers[spec.brand]||ateliers.Lumori
 const ev=spec.fuel==='Electric',retro=shape==='retro',solid=shape==='solid',swift=coupe||shape==='swift'
 const seed=[...String(spec.model||'')].reduce((v,ch)=>(33*v+ch.charCodeAt(0))%709,23)
 const offset=((seed%17)-8)*.001
 const front=nose+a*.001+offset-(ev?.009:0)
 const peak=rise+a*.0007+offset*.5-(ev?.006:0)
 const peakBack=fall+b*.001-offset*.65
 const end=Math.min(.966,tail+b*.00045+offset*.6)
 const slope=rake+c*.001+offset*.5,face=hood+h*.001+offset
 const arch=guard+(solid?.013:0)
 const rail=van||body==='estate'||suv&&solid
 const tyre=String(spec.tyre||'').match(/(\d{3})\/(\d{2})\s*R\s*(\d{2})/i)
 const rim=tyre?+tyre[3]:17
 const doors=spec.doors<4?2:4
 const shade=spec.trim==='Nacht'||glass&&spec.trim!=='Spree'
 const hiddenHandle=swift&&doors===4
 return {L,W,H,B,suv,van,ev,coupe,retro,solid,swift,tyre,rim,style,front,peak,peakBack,end,belt,slope,face,arch,rail,shade,doors,hiddenHandle}
}
function makeCar(spec={},hexColor='#d34436',lowDetail=false){
 const inspect=lowDetail==='inspect'
 const p=profile(spec)
 if(inspect)p.sides=p.doors===2?[]:[-1,1]
 const {L,W,H,B,suv,van,ev,coupe,front,peak,peakBack,end,belt,slope,face,rim,arch,style,rail,shade,doors,tyre,retro,solid,swift,hiddenHandle}=p
 const stamped=spec.alloy!=null&&spec.alloy!=='Standard'
 const brandCode=[...String(spec.brand||'')].reduce((n,c)=>n+c.charCodeAt(0),0)
 const traffic=lowDetail==='traffic',lite=!!lowDetail&&!inspect,d=(a,b,c)=>traffic?c:lite?b:a
 const root=new T.Group(),wheels=[],mats=new Set(),geos=new Set()
 root.name=[spec.brand,spec.model,spec.trim].filter(Boolean).join(' ')
 function material(color,metalness=.1,roughness=.4,opt={}){
  const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...opt});mats.add(m);return m
 }
 const body=lite?material(hexColor,.37,.275,{envMapIntensity:.61}):new T.MeshPhysicalMaterial({
  color:hexColor,metalness:.485,roughness:.292,envMapIntensity:.59,side:T.DoubleSide,
  clearcoat:.56,clearcoatRoughness:.166
 })
 mats.add(body)
 const glass=material('#132331',.39,.102,{envMapIntensity:.535,transparent:!lite,opacity:lite?1:inspect?.52:.814,depthWrite:lite})
 const black=material('#11151a',.13,.42),piano=material('#090d12',.22,.175),silver=material('#d5d9dc',.72,.185),alloy=material('#939fa9',.64,.261),tire=material('#17181c',.015,.82),metal=material('#39424b',.5,.4)
 const lamp=material('#d4f0ff',.31,.155,{emissive:'#d6f1ff',emissiveIntensity:1.55})
 const red=material('#c41225',.36,.19,{emissive:'#fa0925',emissiveIntensity:.7})
 const lens=material('#6d051b',.4,.175),ivory=material('#ebeff7',.18,.35)
 // Driving-only mounting surfaces. Keep the daytime running lights and the
 // high-mounted brake strip on independent circuits after mesh batching.
 const rig=lite&&!traffic?{shape:p,mirror:{},tail:red,lens,head:lamp,stop:material('#590a16',.28,.19)}:null
 if(rig)Object.defineProperty(root,'drivePoints',{value:rig})
 const optics=lite?metal:material('#344051',.62,.105,{envMapIntensity:.84})
 const trim=lite?metal:material('#2b3038',.22,.465)
 const gap=lite?black:material('#07090d',.01,.71)
 const contrast=shade?piano:body
 const gpool=new Map()
 function geo(key,make){if(!gpool.has(key))gpool.set(key,make());return gpool.get(key)}
 function mesh(g,m,x=0,y=0,z=0,par=root){
  const obj=new T.Mesh(g,m);par.add(obj);obj.position.set(x,y,z);obj.castShadow=!m.transparent;obj.receiveShadow=true;geos.add(g);return obj
 }
 function box(x,y,z,w,h,depth,m,r=0,par=root){
  if(r&&!traffic)return mesh(geo('b'+[w,h,depth,r],()=>new RoundedBoxGeometry(w,h,depth,lite?1:2,r)),m,x,y,z,par)
  let a=mesh(geo('unit',()=>new T.BoxGeometry()),m,x,y,z,par);a.scale.set(w,h,depth);return a
 }
 function oval(x,y,z,a,b,c,m,par=root){let o=mesh(geo('s',()=>new T.SphereGeometry(1,d(22,14,9),d(13,9,6))),m,x,y,z,par);o.scale.set(a,b,c);return o}
 function path(pts,r,m,par=root){
  if(lite&&pts.length>9){const count=pts.length;pts=lin(Math.ceil(count*.61),t=>pts[Math.round(t*(count-1))])}
  let a=pts.map(V),curve=pts.length===2?new T.LineCurve3(a[0],a[1]):new T.CatmullRomCurve3(a)
  return mesh(new T.TubeGeometry(curve,pts.length===2?1:pts.length*d(2,1,1),r,d(6,4,4),false),m,0,0,0,par)
 }
 function patch(m,n,k,fn,par=root){
  const g=new T.BufferGeometry(),v=[],idx=[]
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   v.push(...fn(i/n,j/k));if(i<n&&j<k){let a=j*(n+1)+i,b=a+n+1;idx.push(a,b,a+1,b,b+1,a+1)}
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals()
  return mesh(g,m,0,0,0,par)
 }
 function textPlate(x,y,z,w,h,text,color,bg,frontFace,borders=false){
  if(traffic)return
  const ca=document.createElement('canvas'),ct=ca.getContext('2d')
  ca.width=512;ca.height=Math.max(54,Math.round(ca.width*h/w))
  ct.fillStyle=bg;ct.fillRect(0,0,ca.width,ca.height)
  let offset=0
  if(borders){
   ct.fillStyle='#203f97';ct.fillRect(0,0,44,ca.height)
   ct.fillStyle='#f9d775'
   for(let j=0;j<12;j++){ct.beginPath();ct.arc(22+13*sin(j*pi/6),28+13*cos(j*pi/6),2.3,0,2*pi);ct.fill()}
   ct.font='bold 32px sans-serif';ct.textAlign='center';ct.fillStyle='#ffffff';ct.fillText('D',22,ca.height-14);offset=20
  }
  ct.textAlign='center';ct.textBaseline='middle'
  ct.fillStyle=color;ct.font='bold '+Math.floor(ca.height*.71)+'px Arial';ct.fillText(text,256+offset,ca.height*.545,465-offset*2)
  const map=new T.CanvasTexture(ca);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mt=material(0xffffff,.06,.37,{map});const obj=mesh(new T.PlaneGeometry(w,h),mt,x,y,z);if(frontFace)obj.rotation.y=pi
 }
 const half=W*.5
 const rad=tyre?clamp(rim*.0127+tyre[1]*tyre[2]*.00001,.265,.426):clamp(Math.min(W*.194,H*.227)+(suv?.014:0),.279,.412)
 const rimRad=Math.min(rad*.766,rim*.0127+.009)
 const bias=coupe?.514:van||spec.body==='estate'?.45:solid?.485:ev?.486:.522
 const fw=clamp((L-B)*bias,rad+.165,L-B-rad-.165)
 const axles=[fw/L,(fw+B)/L]
 const base=clamp(rad*(suv?.527:van?.495:.425),.12,.245)
 const cut=rad+(solid?.049:swift?.026:.033)
 const sillA=axles[0]+cut/L,sillB=axles[1]-cut/L
 const peakAt=(x,c,w)=>Math.exp(-((x-c)**2)/(w*w))
 const deck=u=>H*(belt+slope*(u-.42)-.76*slope*Math.max(0,u-.84)+(face-(belt-slope*.42))*Math.pow(Math.max(0,1-u/(front+.05)),1.54)-.026*Math.pow(u,11)+(swift?.017:retro?.012:.004)*peakAt(u,.795,.12)+.008*peakAt(u,axles[0],.086))
 const near=u=>Math.min(...axles.map(c=>abs(c-u)*L))
 const shapeN=solid?2.81:swift?2.13:2
 const lip=u=>{let dx=near(u);return dx>cut?base:rad+cut*Math.pow(Math.max(0,1-(dx/cut)**shapeN),1/shapeN)}
 // A continuous return around both bumper corners. The shoulder turns inwards on
 // the doors and rises up over each tyre, with a second crease below the sill.
 const transition=u=>{
  const t=sat(u*L/.607)
  return (1-t)**2*(1+1.58*t)
 }
 const zpos=(u,x,q=1)=>{
  const curl=(retro?.124:swift?.096:solid?.047:.079)*x*x+(retro?.107:solid?.089:.092)*x**8
  const crown=(retro?.086:swift?.068:.046)*q**7
  return L*(u-.5)+(transition(u)-transition(1-u))*(.044+curl+.072*(q-.43)**2+.02*(1-q)**6+crown-.019*peakAt(q,.297,.155))
 }
 const width=(u,q)=>{
  const hood=Math.exp(-u*L/.188),tail=Math.exp(-(1-u)*L/.183),wheels=peakAt(near(u),0,.41)
  let w=.983-.012*cos(u*2*pi)-(retro?.166:solid?.103:swift?.15:.12)*(hood+tail)
  w-=(retro?.11:solid?.059:swift?.089:.076)*q**(retro?4:8)
  const beltQ=.852+(solid?.049:swift?.035:.024)*cos(u*2*pi)+.04*(u-.46)
  w+=((solid?.01:.005)*peakAt(q,beltQ,.044)-.007*peakAt(q,beltQ-.051,.046))*(1-.59*(hood+tail))
  w-=.048*(1-q)**4
  w-=(swift?.033:solid?.017:.015)*peakAt(q,.186+.081*u,.105)*sin(u*pi)
  w+=.007*peakAt(q,.114+.065*u,.042)*sin(u*pi)
  w+=.012*peakAt(near(u),cut,.176)*sin(q*pi)+.028*wheels*sin(q*pi)
  if(swift)w+=.047*peakAt(u,.747,.115)*peakAt(q,.712,.185)-.044*peakAt(u,.624,.153)*peakAt(q,.516,.132)
  if(solid)w+=.023*peakAt(u,.809,.13)*peakAt(q,.806,.1)
  if(!solid&&!retro)w-=.015*peakAt(q,.447+.164*u,.163)*sin(u*pi)
  return half*mix(w,Math.max(w,.988),smooth(1-abs(near(u)-cut)/.179)*smooth((.671-q)/.413))
 }
 const bumperLift=(u,q)=>.036*(transition(u)+transition(1-u))*(1-q)**3
 function side(s,u,y,pad=0){
  let q=(y-base)/(deck(u)-base)
  return [s*(width(u,q)+pad),y+bumperLift(u,q),zpos(u,1,q)]
 }
 function top(u,f,pad=0){
  const x=abs(f),band=Math.max(0,1-u/(front+.01)),rib=mix(solid?.616:swift?.442:.54,.833,1-band)
  const valley=(solid?.017:retro?.006:.012)*peakAt(x,rib,.081)-(solid?.012:.004)*peakAt(x,rib-.13,.094)
  const curvature=(retro?.052:swift?.038:.028)*(1-x*x)+.022*(1-x**8)
  const hood=(valley+(solid?.011:.001)*Math.exp(-((x/.49)**6)))*sin(Math.pow(band,.86)*pi)
  return [f*width(u,1),deck(u)+curvature+hood+pad,zpos(u,f)]
 }
 const us=[...lin(d(82,29,12),q=>q),.005,.014,.025,.04,.06,.94,.96,.976,.99,.996]
 for(const a of axles)for(const s of [-1,1]){
  us.push(a+s*(cut+.001)/L,a+s*(cut+.008)/L,a+s*(cut+.025)/L)
  for(const u of lin(d(17,12,7),q=>a+s*cut/L*sin(pi*.5*q)))us.push(u)
 }
 const seq=[...new Set(us.filter(u=>u>=0&&u<=1).map(u=>+u.toFixed(7)))].sort((a,b)=>a-b)
 const stations=seq.length-1, at=q=>seq[Math.round(q*stations)]
 // Weld normals only along adjoining exterior surfaces. Body gaps and sharp
 // intentional edges such as the lower valance retain their separate normals.
 const wings=[],transverse=d(58,26,10)
 function joinEdges(a,b,count,atA,atB,weight=1){
  const one=a.geometry.attributes.normal,two=b.geometry.attributes.normal
  const p=new T.Vector3(),v=new T.Vector3(),avg=new T.Vector3()
  for(let i=0;i<=count;i++){
   const j=atA(i),k=atB(i)
   p.fromBufferAttribute(one,j);v.fromBufferAttribute(two,k)
   const sign=p.dot(v)<0?-1:1
   avg.copy(p).addScaledVector(v,sign).normalize()
   p.lerp(avg,weight).normalize()
   v.lerp(avg.multiplyScalar(sign),weight).normalize()
   one.setXYZ(j,p.x,p.y,p.z);two.setXYZ(k,v.x,v.y,v.z)
  }
 }
 const topSurface=patch(body,stations,transverse,(a,b)=>top(at(a),b*2-1))
 const heights=lite?[0,.03,.069,.112,.187,.246,.38,.54,.674,.744,.815,.852,.89,.92,.962,.987,1]:lin(43,q=>1-(1-q)**1.17)
 for(const s of [1,-1]){
  const wingSurface=patch(body,stations,heights.length-1,(a,b)=>{
   const u=at(a),y=mix(base,deck(u),heights[Math.round(b*(heights.length-1))])
   return side(s,u,Math.max(y,lip(u)))
  })
  wings.push(wingSurface)
  joinEdges(topSurface,wingSurface,stations,i=>i+(s===1?transverse*(stations+1):0),i=>i+(heights.length-1)*(stations+1),.63)
  // Arched fender and recessed liner around the tyre.
  for(const u of axles){
   const a0=-Math.asin((rad-base)/cut),a1=pi-a0
   function archPoint(q,dist=0,pad=0){
    let a=mix(a0,a1,q),dy=(cut+dist)*sin(a),dx=(cut+dist)*cos(a)
    if(shapeN!==2&&a>=0&&a<=pi){dy=(cut+dist)*Math.pow(Math.max(0,sin(a)),2/shapeN);dx=(cut+dist)*Math.sign(cos(a))*Math.pow(abs(cos(a)),2/shapeN)}
    if(a<0||a>pi)dx=(a<0?1:-1)*(cut+dist)
    return side(s,u+dx/L,Math.max(base,rad+dy),pad)
   }
   const n=d(61,28,16)
   patch(black,n,1,(q,v)=>archPoint(q,0,-.224*v))
   patch(arch?trim:body,n,5,(q,v)=>archPoint(q,(arch?.023:.015)*v+arch*v,.004+.009*sin(pi*v)))
   if(!lite)path(lin(51,q=>archPoint(q,(arch?.023:.015)+arch,.003)),.0022,arch?piano:body)
   patch(black,n,1,(q,v)=>{const a=archPoint(q,0,-.20);a[1]=mix(base,a[1],v);return a})
  }
  patch(black,20,3,(t,j)=>side(s,mix(sillA,sillB,t),base+j*(suv?.109:.047),.012))
  if(!traffic){
   path(lin(18,q=>side(s,mix(sillA+.007,sillB-.008,q),base+(suv?.067:.041)+.02*q,.016)),suv?.009:.005,suv&&!solid?alloy:piano)
   if(solid)patch(trim,17,3,(a,b)=>side(s,mix(sillA,sillB,a),base+b*(.13-.054*peakAt(a,.12,.17)),.015))
   if(!inspect)path(lin(30,q=>top(.005+q*(front-.005),s*mix(solid?.765:swift?.619:.695,.921,q),.002)),.003,gap)
  }
 }
 box(0,base+.029,0,W*.76,.066,L*.837,black,.017)
 // The shoulder, glazing and roof form one passenger cell. Window framing
 // is generated in length coordinates so each B-pillar meets the door cut.
 const crown=shade&&!lite?material('#090c10',.34,.234,{envMapIntensity:.35}):shade?contrast:body,archTop=retro?.049:solid?.019:swift?.035:.028
 const roll=retro?.082:solid?.046:.057
 const roofY=H-(rail?.045:0)-archTop-roll
 const au=q=>mix(front,peak,q-(retro?.112:solid?.056:.073)*sin(q*pi))
 const du=q=>mix(end,peakBack,q-(retro?.141:swift?.098:solid?.054:.065)*sin(q*pi))
 const cellWidth=van?.85:solid?.818:retro?.726:swift?.718:.772
 function pillar(s,u,q,pad=0){
  const y=mix(deck(u)+.002,roofY,q)+(retro?.061:solid?.021:.033)*sin(q*pi)
  const x=mix(width(u,1)-.006,half*cellWidth,q)+(retro?.054:solid?.026:.034)*sin(q*pi)
  return [s*(x+pad),y,zpos(u,1)]
 }
 function cab(s,a,q,pad=0){
  return pillar(s,mix(au(q),du(q),a),q,pad)
 }
 function screen(back,f,q,pad=0){
  const u=(back?du:au)(q),v=pillar(1,u,q)
  return [f*v[0],v[1]+mix(.052,roll,q)*(1-f*f),v[2]+(back?1:-1)*((.123-.062*q)*(1-f*f)+pad)]
 }
 function roof(f,a,pad=0){
  const f0=screen(false,f,1),f1=screen(true,f,1)
  return [mix(f0[0],f1[0],a),roofY+roll*(1-f*f)+archTop*sin(pi*a)+pad,mix(f0[2],f1[2],a)]
 }
 const refs=inspect?{parts:[...wings],topSurface,bonnet:[]}:null
 const roofStart=root.children.length
 patch(crown,d(30,14,8),d(18,9,5),(a,b)=>roof(2*a-1,b))
 if(!traffic){
  // Shark-fin antenna and roof seam.
  const xyz=roof(0,.854)
  oval(...xyz,.029,.022,.079,crown)
  patch(contrast,4,8,(a,b)=>[xyz[0]+sin(a*2*pi)*(.026-.022*b),xyz[1]+.041*b,xyz[2]+.057*b+cos(a*2*pi)*(.072-.063*b)])
  for(const s of [-1,1])path(lin(23,u=>roof(s*.924,u,.001)),.0029,piano)
 }
 if(inspect)refs.roof=root.children.slice(roofStart)
 const join=doors===2?.665:van?.47:swift?.566:.576
 for(const s of [-1,1]){
  const sideStart=root.children.length
  const rearEnd=solid&&!van?.913:swift?.845:retro?.872:van?.955:.889
  const hiddenGlass=shade&&!solid&&!retro
  const shoulderShape=q=>retro?.021*q*q:swift?.069*q*q:solid?.012*q:.043*q*q
  function frame(type,q){
   if(type===0)return .038+.006*q+.029*peakAt(q,.926,.121)+.007*peakAt(q,.069,.096)
   if(type===1)return rearEnd-shoulderShape(q)-(solid?.023:.058)*peakAt(q,.92,swift?.172:.115)-.021*peakAt(q,.081,.099)
   return (join-au(q)+.014*q)/(du(q)-au(q))
  }
  function windowAt(a,q,pad=0){
   const amp=sin(pi*sat(a))
   let pos=cab(s,a,q,pad)
   pos[1]+=archTop*amp*q**2
   return pos
  }
  // Body surrounds on four sides, with curved seals and narrow A-pillars.
  for(const [a,b,m] of [[0,.042,body],[.042,.073,piano],[.073,.883,glass],[.883,.921,piano],[.921,1,crown]]){
   patch(m,d(38,22,10),m===glass?d(12,7,5):2,(u,q)=>windowAt(u,mix(a,b,q)))
  }
  for(const [type,material] of [[0,shade&&swift?piano:body],[1,hiddenGlass?piano:body],[2,piano]]){
   patch(material,5,d(24,12,8),(a,q)=>{
    if(type===2)q=mix(.051,.922,q)
    const x=frame(type,q),u=type===0?mix(-.003,x,a):type===1?mix(x,1.003,a):x+(a-.5)*.117/((du(q)-au(q))*L)
    return windowAt(u,q,.004)
   })
  }
  if(!traffic){
   const chrome=!shade&&!solid&&!swift
   const lowerSeal=chrome?silver:piano
   path(lin(29,u=>windowAt(mix(frame(0,.066),frame(1,.066),u),.066,.007)),.008,lowerSeal)
   path(lin(25,u=>windowAt(mix(frame(0,.902),frame(1,.902),u),.902,.007)),.0075,piano)
   path(lin(23,q=>windowAt(frame(0,.066+q*.837),.066+q*.837,.008)),.009,piano)
   path(lin(24,q=>windowAt(frame(1,.066+q*.837),.066+q*.837,.008)),.0085,piano)
   path(lin(13,q=>windowAt(frame(2,.062+.831*q),.062+.831*q,.007)),.0038,gap)
   if((van||suv||spec.body==='estate')&&doors===4){
    const seam=van?.63:.745
    path(lin(16,q=>windowAt(seam+.037*q,.072+.82*q,.011)),.0135,piano)
   }
   if(van)path(lin(11,q=>windowAt(.133-.105*q,.071+.723*q,.011)),.0115,piano)
   const cutAt=[front+.009,join,...(doors===2?[]:[van?sillB-.017:mix(front,end,.803)])]
   for(const [idx,u] of cutAt.entries()){
    if(idx===0){
     let start=Math.max(sillA+.008,u)
     path(lin(25,q=>side(s,mix(start,u,q**3),mix(base+.076,deck(u)-.001,q),.0025)),.0033,gap)
    }else{
     const final=idx===2,start=final?sillB-.017:u-.004
     path(lin(31,q=>{
      const a=mix(start,u,final?smooth((q-.265)/.70)**1.39:q)-.013*sin(pi*q)**3*(final?1:0)
      return side(s,a,Math.max(lip(a)+.002,mix(base+.075,deck(u)-.004,q)),.0022)
     }),.0035,gap)
     if(final&&hiddenHandle){
      const xy=frame(1,.33)-.024
      patch(piano,5,8,(a,b)=>windowAt(xy+a*.038,.106+b*.407,.012))
      path(lin(7,q=>windowAt(xy+.021,.141+.301*q,.025)),.009,metal)
      continue
     }
     const gripU=u-.044,y=deck(gripU)-(swift?.116:.138)
     const grip=side(s,gripU,y,.002)
     oval(...grip,.009,.029,.084,trim)
     path(lin(14,q=>{
      const a=gripU+(.5-q)*.173/L
      return side(s,a,y+.008+.005*(q-.5),.008+.017*sin(q*pi))
     }),.0165,body)
     if(!lite){oval(...side(s,gripU+.013,y+.01,.033),.004,.003,.009,piano)}
    }
   }
   path(lin(32,q=>side(s,mix(sillA+.007,sillB-.023,q),base+.074,.003)),.003,gap)
   // A drawn shut-line around the charging door or filler cap.
   if(!lite&&s===(ev?1:-1)){
    const c=Math.min(.91,axles[1]+.067),h=.118,w=.152
    const y=deck(c)-(ev?.122:.138)
    if(lip(c)<y-h/2)path(lin(38,q=>{
     const x=cos(2*q*pi),z=sin(2*q*pi),power=retro?1:.36
     return side(s,c+Math.sign(x)*abs(x)**power*w*.5/L,y+Math.sign(z)*abs(z)**power*h*.5,.002)
    }),.0028,gap)
   }
  }
  if(inspect)refs.parts.push(...root.children.slice(sideStart))
  if(rail)path(lin(13,q=>roof(s*.814,.04+.91*q,.018+.043*(1-Math.pow(abs(2*q-1),8)))),.022,shade?piano:alloy)
  const mirrorStart=root.children.length
  const mirror=cab(s,.065,.123),mid=(spec.mirror&&spec.mirror>W+.08&&spec.mirror<W+.54?spec.mirror/2:half+.136)-.108
  const y=mirror[1]+.076,z=mirror[2]+.052
  path([mirror,[s*(mid-.083),y-.063,z-.008],[s*(mid-.034),y-.04,z]],.023,piano)
  const shell=(a,b,pad=0)=>{
   const q=2*pi*a,theta=(b-.5)*pi,rad=cos(theta),x=.11*cos(q)*rad
   return [s*(mid+x),y+.061*sin(theta)+.013*cos(q)*rad,z+.083*sin(q)*rad-.018*cos(q)*rad+pad]
  }
  if(rig)rig.mirror[s]=shell
  if(traffic)oval(s*mid,y,z,.11,.061,.083,contrast)
  else{
   patch(piano,24,7,(a,b)=>shell(a,b*.562))
   patch(shade?piano:contrast,24,6,(a,b)=>shell(a,.559+.441*b))
   path(lin(12,t=>shell(.789+.157*t,.523,-.003)),.004,ivory)
   patch(metal,18,3,(a,b)=>[s*(mid+.091*cos(a*2*pi)*b),y+.044*sin(a*2*pi)*b+.009*cos(a*2*pi)*b,z+.087-.021*b-.009*cos(a*2*pi)])
  }
  if(inspect)refs.parts.push(...root.children.slice(mirrorStart))
 }
 for(const rear of [false,true]){
  const screenStart=root.children.length
  const lo=rear?.114:.042,hi=rear?.886:.95
  patch(glass,d(25,14,8),d(9,7,5),(a,q)=>screen(rear,2*a-1,q))
  for(const s of [-1,1]){
   patch(rear&&shade?piano:body,3,9,(a,q)=>screen(rear,s*(1-a*(rear?.115:.064)),q,.005))
   patch(piano,1,9,(a,q)=>screen(rear,s*(1-(rear?.115:.064)-.026*a),q,.006))
  }
  for(const [a,b,m] of [[0,lo,piano],[hi,1,crown]])patch(m,16,2,(t,q)=>screen(rear,t*2-1,mix(a,b,q),.007))
  if(!lite){
   const poses=rear?[[0,.54]]:[[-.67,.04],[.15,.84]]
   for(const [x1,x2] of poses)path(lin(7,t=>screen(rear,mix(x1,x2,t),lo+.016+.03*t,.013)),.009,piano)
   if(rear)for(let k=1;k<9;k++)path(lin(9,t=>screen(true,1.613*t-.806,lo+.079*k,.003)),.0018,metal)
  }
  if(inspect&&rear)refs.glazing=root.children.slice(screenStart)
 }
 if(!lite&&!inspect){
  patch(tire,19,12,(x,b)=>{
   const f=(2*x-1)*.971
   const c=mix(front-.002-.027*(1-f*f),end+.003+.025*(1-f*f),b)
   return top(c,f,.006)
  })
  // Dark fabric seats visible behind the tinted windows.
  box(0,deck(.5)-.105,(front+end-1)*L*.5,W*.747,.155,L*(end-front)*.70,black,.052)
  box(0,deck(front)+.027,L*(front-.423),W*.789,.133,.323,black,.056)
  for(const s of [-1,1])for(const u of (coupe?[.615]:[.526,Math.min(.754,peakBack+.021)])){
   let x=s*W*.22,z=L*(u-.5),y=deck(u)
   box(x,y+.045,z,.449,.431,.143,black,.068).rotation.x=.219
   box(x,y+.262,z+.062,.254,.164,.128,tire,.054).rotation.x=.115
  }
  mesh(new T.TorusGeometry(.164,.019,7,23),black,W*.20,deck(front)+.033,L*(front-.354)).rotation.x=.46
 }
 const spoilerStart=root.children.length
 if(rig)rig.high=t=>screen(true,.69*(t-.5),.884,.019)
 if((end>.914||suv)&&!retro){
  patch(crown,17,4,(a,b)=>{
   let v=screen(true,1.967*(a-.5),1)
   return [v[0],v[1]-.027*b,v[2]+.145*b]
  })
  patch(piano,18,2,(a,b)=>{
   let v=screen(true,1.967*(a-.5),1);return [v[0],v[1]-.027-b*.025,v[2]+.145]
  })
  const high=a=>{let v=screen(true,.72*(a-.5),1);return [v[0],v[1]-.04,v[2]+.151]}
  if(rig)rig.high=high
  path(lin(10,high),.009,rig?rig.stop:red)
 }
 if(inspect)refs.glazing.push(...root.children.slice(spoilerStart))
 // Bumpers, recesses and lamps are projected onto the curved ends.
 for(const rear of [false,true]){
  const faceStart=root.children.length
  const u=rear?1:0,s=rear?1:-1
  function P(x,q,out=0){const turn=smooth((abs(x)-.677)/.367);return [x*width(u,q)+out*Math.sign(x)*turn*.724,base+(deck(u)-base)*q+bumperLift(u,q)+(top(u,x)[1]-deck(u))*q*q*q,zpos(u,x,q)+s*out*(1-.783*turn)]}
  if(rig)rig[rear?'rear':'front']=P
  const high=heights.length-1
  const faceSurface=patch(body,transverse,high,(a,b)=>P(a*2-1,heights[Math.round(high*b)]))
  for(let n=0;n<2;n++)joinEdges(faceSurface,wings[n],high,
   i=>i*(transverse+1)+(1-n)*transverse,i=>i*(stations+1)+u*stations)
  joinEdges(faceSurface,topSurface,transverse,i=>i+high*(transverse+1),i=>i*(stations+1)+u*stations,.81)
  function panel(x0,x1,y0,y1,m,out=.008,slant=0,squeeze=0){
   const n=Math.max(2,Math.ceil(abs(x1-x0)*d(18,11,7)))
   return patch(m,n,d(5,3,2),(a,b)=>P(mix(x0,x1,a)+(a-.5)*b*squeeze,mix(y0,y1,b)+slant*a,out))
  }
  function line(x0,y0,x1,y1,m,r=.0085,out=.017){
   path(lin(Math.min(25,Math.max(3,Math.floor(abs(x0-x1)*16))),q=>P(mix(x0,x1,q),mix(y0,y1,q),out)),r,m)
  }
  function lightRing(x,y,r,m,t=.008,depth=.025,a0=0,a1=2*pi){
   const o=P(x,y,depth)
   path(lin(d(32,22,12),q=>{let a=mix(a0,a1,q),dx=r*cos(a),dy=r*sin(a);return [o[0]+dx,o[1]+dy,o[2]-s*dx*x*.26]}),t,m)
  }
  // Sweep shaped sections across the true bumper curvature. Each knot gives
  // width, lower edge, upper edge. Compact grilles are recessed into bezels.
  function ribbon(dir,knots,m,out=.022,pad=0){
   const repeats=d(4,2,1)
   return patch(m,(knots.length-1)*repeats,d(6,3,2),(a,b)=>{
    const t=a*(knots.length-1),k=Math.min(knots.length-2,Math.floor(t)),p=knots[k],r=knots[k+1]
    return P(dir*mix(p[0],r[0],t-k),mix(mix(p[1],r[1],t-k),mix(p[2],r[2],t-k),b),out+sin(pi*b)*pad)
   })
  }
  function strip(dir,pts,m,r=.006,out=.028){
   for(let i=1;i<pts.length;i++)line(dir*pts[i-1][0],pts[i-1][1],dir*pts[i][0],pts[i][1],m,r,out)
  }
  function eyebrow(dir,x0,y0,x1,y1,m,r=.007,out=.036){
   path(lin(14,q=>P(dir*mix(x0,x1,q),mix(y0,y1,q)+.012*sin(pi*q),out)),r,m)
  }
  function wing(dir,y0,y1,length,to,m,pad=.022,illuminated=false){
   const point=(q,b,dist)=>{
    const u=rear?1-q*length:q*length,y=mix(base,deck(rear?1:0),mix(y0,y1,b))
    const pt=side(dir,u,mix(y,deck(u)-to,q**1.25),dist+.003*(1-q))
    const joint=P(dir,mix(y0,y1,b),pad)
    return pt.map((v,i)=>mix(joint[i],v,smooth(q*10)))
   }
   patch(m,d(18,9,5),4,(a,b)=>point(a,b,.006))
   if(!traffic){
    path(lin(20,t=>point(.907*t,.767,.01)),.005,illuminated?(rear?red:ivory):rear?lens:metal)
    path(lin(19,t=>point(t,.084,.009)),.0038,black)
   }
  }
  function beam(dir,x,y,w=.083,h=.053,shine=true){
   const pos=P(dir*x,y,.019)
   const tip=oval(...pos,w*.65,h*.68,.011,silver)
   tip.rotation.y=dir*s*(x*.20+.723*smooth((x-.71)/.29))
   const inset=oval(...P(dir*x,y,.027),w*.56,h*.624,.009,optics)
   inset.rotation.y=tip.rotation.y
   const bulb=oval(...P(dir*x,y,.036),w*.401,h*.395,.006,shine?lamp:alloy)
   bulb.rotation.y=tip.rotation.y
  }
  function ventMesh(extent,bottom,height,rows,n,out=.026){
   if(lite)return
   // Alternating folds give the grille a readable texture at oblique angles.
   const cell=extent/n
   for(let j=0;j<rows;j++){
    const y=bottom+(j+.5)*height/rows
    const pts=lin(n*4,k=>{
     const x=2*k-1,up=(Math.round(k*4*n)%2===0)===!!(j%2)
     return P(x*extent,y+height/rows*(up?.265:-.265),out+(up?.001:0))
    })
    path(pts,.0029,trim)
    if(!lite)patch(trim,n*4,1,(k,b)=>{
     const p=pts[Math.round(k*4*n)].slice();p[1]-=.004*b;p[2]-=s*.006*b
     return p
    })
   }
  }
  panel(-.998,.998,.006,suv||rear?.192:.084,black,.007,0,-.035)
  for(const dir of [-1,1]){
   const limit=rear?1-axles[1]-cut/L:axles[0]-cut/L
   const rise=rear?(solid?.258:.201):suv?.187:.084
   patch(black,2,5,(a,b)=>{const l=side(dir,u,base+(deck(u)-base)*b*rise,.007),r=P(dir*.958,rise*b,.013);return l.map((v,i)=>mix(v,r[i],a))})
   patch(black,15,4,(a,b)=>{
    const uu=rear?1-limit*a:limit*a
    return side(dir,uu,base+b*mix(rise*(deck(u)-base),suv?.094:.049,smooth(a)),.011)
   })
   if(!traffic){
    const dist=limit,cap=rear?.536:.553
    path(lin(17,a=>{
     const x=rear?1-a*dist:a*dist
     return side(dir,x,Math.max(lip(x)+.013,mix(base+(deck(u)-base)*cap,rad+.099,a)),.002)
    }),.0028,gap)
   }
  }
  line(-.838,.056,.838,.056,suv?metal:piano,.009,.012)
  let badgeY=rear?.642:.782,plateY=rear?.38:.423
  // Each atelier cuts its own optics into the same curved bumper surface.
  const orbit=style==='orbit',bridge=style==='bridge',twins=style==='halves'
  const sail=style==='sail',kite=style==='kite',tile=style==='tile',shell=style==='shell'
  if(!rear){
   const intake=ev?.53:solid?.71:.63
   const sill=solid?.166:.118
   for(const dir of [-1,1]){
    ribbon(dir,[[0,sill,.544],[intake*.77,sill+.017,.543],[intake,sill+.074,.434]],piano,.011)
    strip(dir,[[0,sill-.022],[intake*.77,sill-.005],[intake,sill+.052]],solid?alloy:metal,.011,.025)
    if(!lite)for(let k=0;k<3;k++){
     const x=.768+.045*k
     line(dir*x,.221+.01*k,dir*(x+.066),.364+.01*k,solid?piano:metal,.007,.013)
    }
   }
   if(!ev)ventMesh(.54,sill+.048,.289,4,19,.02)
   else{
    for(let k=0;k<2;k++)line(-.481,.19+.05*k,.481,.19+.05*k,trim,.006,.02)
   }
   for(const dir of [-1,1]){
    if(orbit){
     // Illuminated orbit with a rising tangent and twin satellite lenses.
     ribbon(dir,[[.237,.727,.82],[.572,.598,.956],[.84,.61,.963],[1,.76,.899]],piano,.013,.003)
     strip(dir,[[.26,.782],[.44,.835],[.546,.869]],lamp,.008,.031)
     lightRing(.702*dir,.783,.094,lamp,.011,.039)
     if(!traffic){
      lightRing(.702*dir,.783,.065,alloy,.006,.037)
      beam(dir,.702,.783,.076,.054)
      line(.883*dir,.82,.977*dir,.843,ivory,.009,.038)
     }
     wing(dir,.76,.899,.058,.096,piano,.013,true)
    }else if(bridge){
     ribbon(dir,[[.193,.594,.894],[.59,.578,.894],[.846,.572,.87],[1,.657,.777]],piano,.013)
     strip(dir,[[.267,.766],[.433,.853],[.781,.828],[.901,.768]],lamp,.011,.036)
     for(const k of [.41,.537,.664]){
      panel(dir*k,dir*(k+.068),.649,.751,optics,.022,.005)
      line(k*dir,.677,(k+.067)*dir,.682,ivory,.009,.034)
     }
     line(.836*dir,.65,.947*dir,.703,silver,.01,.035)
     wing(dir,.657,.777,.062,.141,piano)
    }else if(twins){
     ribbon(dir,[[.438,.62,.862],[.564,.517,.913],[.817,.512,.912],[.938,.606,.826]],piano,.015)
     for(const k of [.562,.73]){
      panel(k*dir,(k+.108)*dir,.615,.817,optics,.021)
      line(k*dir,.807,(k+.108)*dir,.807,lamp,.012,.034)
      if(!traffic)beam(dir,k+.054,.696,.045,.045)
     }
     strip(dir,[[.231,.737],[.412,.737],[.439,.771]],metal,.012,.021)
     line(.583*dir,.558,.815*dir,.558,ivory,.009,.026)
    }else if(sail){
     ribbon(dir,[[.412,.691,.751],[.6,.601,.944],[.794,.654,.938],[.888,.804,.843]],piano,.011)
     strip(dir,[[.482,.73],[.605,.891],[.776,.899],[.832,.837],[.57,.707]],lamp,.007,.027)
     beam(dir,.676,.794,.072,.054)
     line(.542*dir,.637,.702*dir,.661,silver,.007,.022)
    }else if(kite){
     ribbon(dir,[[.251,.691,.759],[.533,.611,.834],[.761,.732,.957],[1,.858,.914]],piano,.014)
     strip(dir,[[.329,.715],[.533,.675],[.79,.786],[.927,.879]],lamp,.009,.03)
     for(const k of [0,1])beam(dir,.571+.138*k,.768+.064*k,.068,.04)
     wing(dir,.849,.918,.073,.073,piano,.016,true)
    }else if(tile){
     for(const k of [0,1,2]){
      const x=.397+k*.171,y=.649+.025*k
      panel(x*dir,(x+.156)*dir,y-.033,y+.19,piano,.016,0,-.011*dir)
      panel((x+.036)*dir,(x+.12)*dir,y,y+.15,optics,.022)
      line((x+.038)*dir,y+.136,(x+.123)*dir,y+.136,lamp,.013,.031)
      line((x+.038)*dir,y+.025,(x+.123)*dir,y+.025,ivory,.006,.031)
     }
     line(.381*dir,.585,.926*dir,.659,metal,.009,.022)
    }else if(shell){
     ribbon(dir,[[.264,.673,.726],[.59,.612,.861],[.841,.763,.938],[1,.864,.913]],piano,.014,.004)
     for(let k=0;k<3;k++){
      const x=.378+k*.159
      eyebrow(dir,x,.701+.042*k,x+.126,.742+.052*k,lamp,.014,.041)
     }
     strip(dir,[[.44,.659],[.598,.649],[.839,.799]],alloy,.008,.029)
     wing(dir,.864,.915,.064,.053,piano)
    }else{
     ribbon(dir,[[.466,.712,.78],[.697,.546,.921],[.872,.658,.947],[1,.887,.92]],piano,.014)
     for(const k of [0,1]){
      const x=.525+.183*k
      strip(dir,[[x,.729-.107*k],[x+.173,.828+.061*k]],lamp,.012,.034)
     }
     if(!traffic)beam(dir,.704,.727,.065,.044)
     wing(dir,.877,.937,.068,.062,piano,.021,true)
    }
   }
   if(!traffic&&solid)for(const dir of [-1,1])oval(...P(.661*dir,.454,.012),.013,.013,.004,metal)
  }else{
   const lower=solid?.258:.201
   if(orbit||shell||kite){
    line(-.598,.804,.598,.804,lens,.015,.022)
    line(-.598,.806,.598,.806,red,.006,.03)
   }
   for(const dir of [-1,1]){
    const left=twins?.694:tile?.438:.401
    const baseLight=twins?.529:.706
    ribbon(dir,[[left,baseLight+.024,.868],[.737,baseLight-.049,.915],[.929,baseLight+.033,.896],[1,.8,.882]],lens,.016)
    wing(dir,.799,.882,twins?.037:swift?.112:.066,solid?.077:.122,lens,.016,true)
    if(orbit||sail){
     lightRing(.753*dir,.796,.081,red,.012,.042)
     line(dir*.445,.79,dir*.606,.79,ivory,.008,.031)
    }else if(twins){
     for(const x of [.754,.838])line(x*dir,.583,x*dir,.858,red,.013,.027)
     line(.752*dir,.535,.849*dir,.569,ivory,.006,.029)
    }else if(tile||shell){
     for(let i=0;i<3;i++){
      const x=.492+.137*i
      panel(x*dir,(x+.105)*dir,.755,.833,red,.031,shell?.055:.014)
     }
    }else{
     strip(dir,[[.449,.789],[.744,.859],[.888,.857]],red,.01,.032)
     strip(dir,[[.507,.747],[.706,.712],[.848,.761]],red,.008,.032)
     line(.848*dir,.828,.941*dir,.808,ivory,.006,.03)
    }
    strip(dir,[[.625,.985],[.602,.731],[.54,lower+.071],[0,lower+.071]],gap,.0035,.009)
    line(.729*dir,lower,.925*dir,lower+.046,lens,.012,.019)
    if(!lite)for(const x of [.427,.77])oval(...P(dir*x,lower+.097,.009),.012,.012,.003,trim)
   }
   panel(-.414,.414,.269,.508,body,.01,0,.074)
   if(!ev&&!traffic){
    oval(...P(.63,.105,.021),.066,.027,.039,silver)
    oval(...P(.63,.105,.038),.057,.022,.03,piano)
   }
  }
  if(!traffic){
   // An original, folded S in chrome on a graphite hub.
   const plate=P(0,badgeY,.036)
   oval(...plate,.077,.061,.014,piano)
   const f=rear?1:-1
   const ribbon=[[.045,.032],[-.016,.032],[-.042,.002],[.042,.002],[.016,-.029],[-.045,-.029]]
   for(let j=1;j<ribbon.length;j++){
    const end=([x,y])=>[plate[0]+x*f,plate[1]+y,plate[2]+s*.017]
    path([end(ribbon[j-1]),end(ribbon[j])],.007,silver)
   }
   const pos=P(0,plateY,.027)
   box(...pos,.553,.135,.039,piano,.011)
   textPlate(pos[0],pos[1],pos[2]+s*.021,.528,.112,'B  SD  404','#111726','#f9f9f9',!rear,true)
  }
  if(inspect&&rear){refs.tail=root.children.slice(faceStart);refs.face=P}
 }
 // Bake fixed parts by material for inexpensive turntable and driving renders.
 function combine(group){
  const blocks=new Map()
  for(const item of group.children.slice()){
   if(!item.isMesh||item.material.map)continue
   const m=item.material,g=item.geometry
   let b=blocks.get(m);if(!b)blocks.set(m,b={meshes:[],verts:0,indices:0})
   b.meshes.push(item);b.verts+=g.attributes.position.count;b.indices+=g.index?g.index.count:g.attributes.position.count
  }
  for(const [m,b] of blocks){
   if(b.meshes.length<2)continue
   const positions=new Float32Array(3*b.verts),normals=new Float32Array(3*b.verts),index=b.verts>65535?new Uint32Array(b.indices):new Uint16Array(b.indices)
   let n=0,k=0
   const v=new T.Vector3(),nm=new T.Matrix3()
   for(const item of b.meshes){
    item.updateMatrix();nm.getNormalMatrix(item.matrix)
    const g=item.geometry,p=g.attributes.position,a=g.attributes.normal
    for(let i=0;i<p.count;i++){
     v.fromBufferAttribute(p,i).applyMatrix4(item.matrix).toArray(positions,(i+n)*3)
     v.fromBufferAttribute(a,i).applyNormalMatrix(nm).toArray(normals,(i+n)*3)
    }
    const idx=g.index
    if(idx){for(let j=0;j<idx.count;j++)index[k++]=n+idx.array[j]}
    else for(let j=0;j<p.count;j++)index[k++]=n+j
    n+=p.count;group.remove(item)
   }
   const merged=new T.BufferGeometry()
   merged.setAttribute('position',new T.BufferAttribute(positions,3));merged.setAttribute('normal',new T.BufferAttribute(normals,3));merged.setIndex(new T.BufferAttribute(index,1))
   mesh(merged,m,0,0,0,group)
  }
 }
 const tread=tyre?clamp(tyre[1]/1000,.145,.255):clamp(W*.117,.177,.238)
 function wheel(){
  const group=new T.Group(),segments=d(64,28,18)
  function cylinder(x,r,h,m){
   const o=mesh(geo('c'+[r,h],()=>new T.CylinderGeometry(r,r,h,segments)),m,x,0,0,group)
   o.rotation.z=pi/2;return o
  }
  function ring(x,r,width,m){
   const o=mesh(geo('t'+[r,width],()=>new T.TorusGeometry(r,width,d(8,5,4),segments)),m,x,0,0,group);o.rotation.y=pi/2;return o
  }
  const face=tread*.5
  if(traffic){
   cylinder(0,rad,tread,tire);cylinder(face,rimRad,.011,metal);cylinder(face+.006,.092,.01,silver)
   return group
  }
  const tyreProfile=[[-.5,rimRad],[-.536,rad*.923],[-.447,rad*.988],[-.31,rad],[.31,rad],[.442,rad*.989],[.51,rad*.943],[.537,rad*.867],[.526,rimRad],[.427,rimRad*.944],[-.5,rimRad]]
  patch(tire,segments,tyreProfile.length-1,(q,k)=>{
   const [x,r]=tyreProfile[Math.round(k*(tyreProfile.length-1))]
   return [x*tread,r*sin(q*2*pi),r*cos(q*2*pi)]
  },group)
  cylinder(.002,rimRad*.998,tread*.62,piano)
  cylinder(face*.66,rimRad*.805,.011,metal)
  ring(face,rimRad,.009,alloy)
  if(!lite){
   ring(face+.008,rimRad+.009,.003,tire)
   ring(face*.72,rimRad*.711,.004,alloy)
   ring(face+.01,rad*.883,.0016,black)
   for(let j=-2;j<=2;j++)ring(j*.027,rad-.0015,.0029,black)
   box(face*.753,0,-rimRad*.62,.018,.106,.069,body,.007,group)
  }
  // Machined facets laid over a recessed barrel. Each spoke is specified
  // radially, with independent sweeping edges and a shallow concave dish.
  // A decorative cover over the base trim's pressed steel rim has
  // a different spoke pattern from the exposed alloy on higher trims.
  const covers={orbit:'wind',bridge:'forge',halves:'steel',sail:'heritage',kite:'split',tile:'blade',shell:'fan',slash:'split'}
  const signature=stamped?covers[style]:['split','fan','forge','blade','wind'][(brandCode+(spec.trim==='Nacht'?2:1))%5]
  const count=({wind:6,split:5,heritage:8,steel:9,fan:7,forge:5,blade:6})[signature]
  const step=2*pi/count
  const raised=(r,a,lift=0)=>[face-.007+.014*(r-.5)**2+.008*r+lift,r*rimRad*cos(a),r*rimRad*sin(a)]
  for(let i=0;i<count;i++){
   const angle=i*step+pi/2
   function facet(points,m,lift,bevel=false){
    const point=(a,b)=>{
     const x=b*(points.length-1),k=Math.min(points.length-2,Math.floor(x)),f=x-k,l=points[k],r=points[k+1]
     const angleL=mix(l[1],r[1],f),angleR=mix(l[2],r[2],f)
     return raised(mix(l[0],r[0],f),angle+step*mix(angleL,angleR,a),lift+(bevel?.004*(1-abs(a-.5)*2):0))
    }
    patch(m,bevel?2:1,points.length-1,point,group)
    if(!lite&&bevel){
     for(const a of [0,1])patch(metal,1,points.length-1,(x,b)=>{
      const p=point(a,b);p[0]-=.014*x;return p
     },group)
    }
   }
   if(signature==='split'){
    facet([[.136,-.412,.412],[.502,-.219,.283],[.75,-.29,.336],[1,-.304,.354]],metal,.006)
    for(const sign of [-1,1]){
     const a=sign>0?.067:.023
     facet([[.206,sign*.044,sign*.142],[.51,sign*.055,sign*.166],[.787,sign*.171,sign*.249],[.979,sign*(.159+a),sign*(.269+a)]],sign>0?silver:alloy,.011,true)
    }
   }else if(signature==='wind'){
    facet([[.141,-.392,.426],[.407,-.263,.408],[.71,-.274,.621],[1,-.122,.748]],piano,.009)
    facet([[.169,-.095,.132],[.436,-.131,.181],[.736,-.015,.376],[.951,.227,.552]],silver,.014,true)
    facet([[.451,-.286,-.206],[.762,-.133,-.055],[.937,-.059,.121]],alloy,.012,true)
    facet([[.859,.601,.713],[.981,.562,.747]],metal,.013)
   }else if(signature==='steel'||signature==='heritage'){
    facet([[.207,-.442,.452],[.496,-.264,.254],[.939,-.362,.393],[1,-.455,.443]],alloy,.008,true)
    facet([[.44,-.163,.169],[.889,-.197,.141]],silver,.013)
   }else{
    const skew=signature==='fan'?.216:signature==='blade'?-.241:.087
    facet([[.153,-.396,.427],[.379,-.223,.281],[.667,-.236+skew*.5,.356+skew*.5],[1,-.311+skew,.385+skew]],metal,.006,true)
    facet([[.184,-.251,.223],[.477,-.176,.062],[.79,-.205+skew,-.055+skew],[.974,-.274+skew,-.137+skew]],silver,.013,true)
    facet([[.34,.126,.189],[.664,.143+skew*.5,.241+skew*.5],[.994,.237+skew,.324+skew]],alloy,.01,true)
   }
  }
  cylinder(face+.002,rimRad*.248,.022,metal)
  cylinder(face+.015,rimRad*.159,.007,piano)
  ring(face+.019,rimRad*.141,.0023,silver)
  if(!lite){
   for(let j=0;j<5;j++){
    const a=2*pi*j/5
    cylinder(face+.013,.006,.007,piano).position.set(face+.013,rimRad*.203*cos(a),rimRad*.203*sin(a))
   }
   // Cut sidewall relief, shoulder blocks and diagonal sipes.
   const n=96
   patch(black,n*2,2,(a,b)=>{
    const l=Math.round(a*n*2),phase=(l%2?1:0),angle=(l+.52*b)*pi/n
    let r=rad*(.974+.025*b)+.0017*phase
    return [tread*(.465-.151*b),r*cos(angle),r*sin(angle)]
   },group)
   cylinder(face+.021,.009,.003,alloy)
  }
  combine(group);return group
 }
 const wheelGroup=wheel()
 for(const s of [-1,1])for(const a of axles){
  const group=wheelGroup.clone()
  group.position.set(s*(half-tread*.5-(retro?.034:solid?.021:.014)),rad,(a-.5)*L)
  if(s<0)group.rotation.z=pi
  group.userData.front=a===axles[0];group.userData.side=s
  root.add(group);wheels.push(group)
 }
 if(traffic){
  for(const group of wheels){
   group.updateMatrix()
   for(const m of group.children.slice()){m.applyMatrix4(group.matrix);root.add(m)}
  }
 }
 if(inspect){
  const shape={...p,base,roofY,deck,axles,rad,sillA,sillB,join,side,cab,lip,width,top,glass,black,piano,trim,archTop,screen}
  root.userData.inspect=window.showPanels(root,spec,shape,refs,body,combine)
 }
 combine(root)
 const used=new Set()
 root.traverse(o=>{if(o.isMesh){used.add(o.geometry);if(inspect)mats.add(o.material)}})
 for(const g of geos)if(!used.has(g))g.dispose()
 root.userData.wheels=wheels;root.userData.wheelRadius=rad
 root.userData.dimensions={length:L,width:W,height:H,wheelbase:B}
 root.userData.paint=value=>{body.color.copy(tcolor(value))}
 root.userData.dispose=()=>{
  root.userData.inspect?.dispose()
  for(const g of used)g.dispose()
  for(const m of mats){if(m.map)m.map.dispose();m.dispose()}
 }
 return root
}
window.makeCar=makeCar
})()
