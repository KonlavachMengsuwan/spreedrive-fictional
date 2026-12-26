/* Driver wheel models. The construction grid below uses millimetres. Each
   surface is baked into the same local space, with one mesh per material.
   Silhouettes, switch layouts and trim details are illustrative. */
;(()=>{
'use strict'
const T=THREE,pi=Math.PI,tau=2*pi
const {cos,sin,abs,pow,min,max,sqrt,sign}=Math
const mix=(a,b,t)=>a+(b-a)*t,clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
const gauss=(v,m,w)=>Math.exp(-((v-m)**2)/(w*w))
// Pad geometry, lower spoke, control bank, top and bottom clipping,
// grip radius and pad width. The centre carries the studio's folded S.
const designs={
 Lumori:  ['soft','wish','touch',144,135,18.3,72],
 Brannic: ['bridge','split','twin',148,141,18.2,76],
 Ostmere: ['squircle','deep','arrow',150,146,17.4,74],
 Talveri: ['round','open','knob',151,148,18.2,67],
 Kielwen: ['kite','fork','oval',140,132,18.7,74],
 Polvane: ['tile','open','wing',148,146,17.8,73],
 Jorven:  ['round','wish','pearl',149,143,17.6,69],
 Notenau: ['hex','split','glass',139,130,18.9,75]
}
function design(c){
 const trim=c.edition||c.trim,key=c.brand
 const sport=trim==='Nacht',deluxe=trim==='Spree'
 let [horn,leg,bank,top,bottom,r,h]=designs[key]||designs.Ostmere
 if(sport){bottom=Math.min(135,bottom);r=Math.min(19.6,r+.9)}
 if(c.body==='coupe'){h-=3;bottom-=4;top-=3}
 const paddles=c.gear!=='Manual'&&(sport||c.body==='coupe'||c.fuel==='Electric'&&deluxe)
 return {h,horn,leg,bank,top,bottom,r,sport,deluxe,paddles}
}
window.buildWheel=function(spec={},profile={}){
 const D=design(spec)
 const {h,horn,bank,leg,r,top,bottom,sport,deluxe}=D
 const group=new T.Group()
 group.name=(spec.brand||'')+' '+(spec.model||'')+' steering wheel'
 let seed=692
 function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 function cloth(perforate=false){
  const n=128,a=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const dx=(x+(y%32>=16?8:0))%16-8,dy=y%16-8
   const d=sqrt(dx*dx+dy*dy)
   const grain=158+55*(random()-.5)+23*sin(.5*x+sin(y*.43))*sin(y*.65)
   const offset=(y*n+x)*4,v=perforate&&d<4.2?(d<3.24?31:213):clamp(grain*1.225+18,0,254)
   a.set([v,v,v,255],offset)
  }
  const tex=new T.DataTexture(a,n,n,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
  return tex
 }
 const fine=cloth(),holes=cloth(true)
 const batches=[]
 function mat(name,color,roughness=.5,metalness=.1,opts={}){
  const material=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,vertexColors:true,...opts})
  const entry={material,pos:[],uv:[],col:[],faces:[]};batches.push(entry);return entry
 }
 const raw=mat('Underside','#12151a',.67,.04)
 const shadow=mat('Panel gaps','#07090b',.87,.01)
 const piano=mat('Piano black','#10141b',.19,.25,{envMapIntensity:.47})
 const rim=mat('Leather rim',horn==='tile'?'#42413f':horn==='bridge'?'#32353b':'#25282d',.487,.086,{map:fine,bumpMap:fine,bumpScale:.00024})
 const grip=mat('Side bolsters',horn==='tile'?'#3b3d3b':'#282b30',.527,.085,{map:holes,bumpMap:holes,bumpScale:.00039})
 const pad=mat('Pressed leather',bank==='touch'?'#434446':horn==='tile'?'#454544':horn==='kite'?'#3d4044':'#31343b',.62,.054,{map:fine,bumpMap:fine,bumpScale:.00028})
 const keycap=mat('Key rubber','#1d2025',.44,.07)
 const alloy=mat('Satin aluknobBankum','#bfc4c9',.31,.64)
 const chrome=mat('Polished edge','#e2e7ec',.145,.75)
 const smoked=mat('Dark chrome','#555e68',.29,.62)
 const accent=mat('Trim insert',horn==='hex'&&!sport&&!deluxe?'#c98658':profile.accent||'#bbbfc5',.39,.33)
 const thread=mat('Seam thread',sport||bank==='touch'||leg==='fork'?profile.accent||'#deae35':bank==='knob'?'#ded2ad':deluxe?'#969aa0':'#56595f',.68,.04)
 const ceramic=mat('Ceramic enamel','#e0e5e3',.34,.19)
 const blue=mat('Blue enamel','#2c76aa',.255,.29)
 const bright=mat('Illuminated controls','#edf4ff',.37,.11,{emissive:'#cbdcff',emissiveIntensity:.32})
 function vert(q,x,y,z,u=x/33,v=y/33,gain=1){
  q.pos.push(x*.001,y*.001,z*.001);q.uv.push(u,v);q.col.push(gain,gain,gain)
 }
 function patch(q,n,k,fn){
  const start=q.pos.length/3
  for(let j=0;j<=k;j++)for(let i=0;i<=n;i++){
   vert(q,...fn(i/n,j/k,i,j))
   if(i<n&&j<k){const a=start+j*(n+1)+i,c=a+n+1;q.faces.push(a,a+1,c,c,a+1,c+1)}
  }
 }
 function line(q,points,radius=.8,sides=6){
  const pos=points.map(a=>new T.Vector3(...a))
  const tangents=pos.map((p,i)=>pos[Math.min(i+1,pos.length-1)].clone().sub(pos[Math.max(i-1,0)]).normalize())
  const axes=tangents.map(t=>{
   let x=new T.Vector3(0,0,1).cross(t).normalize()
   if(x.length()<.1)x.set(1,0,0)
   return [x,new T.Vector3().crossVectors(t,x)]
  })
  patch(q,pos.length-1,sides,(a,c,i)=>{
   const p=pos[i],u=radius*cos(tau*c),v=radius*sin(tau*c),[x,y]=axes[i]
   return [p.x+u*x.x+v*y.x,p.y+u*x.y+v*y.y,p.z+u*x.z+v*y.z]
  })
 }
 function array(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n))}
 function oval(q,x,y,z,rx,ry,r=.8,ang=0,t0=0,t1=tau){
  line(q,array(max(12,Math.ceil(Math.abs(t1-t0)*6)),t=>{
   const a=mix(t0,t1,t),u=rx*cos(a),v=ry*sin(a)
   return [x+cos(ang)*u-sin(ang)*v,y+cos(ang)*v+sin(ang)*u,z]
  }),r,8)
 }
 function points(poly,round){
  let out=[]
  for(let i=0;i<poly.length;i++){
   const p=poly[i],next=poly[(i+1)%poly.length],prev=poly[(i-1+poly.length)%poly.length]
   function inward(v){const l=Math.min(.489,round/Math.hypot(v[0]-p[0],v[1]-p[1]));return [mix(p[0],v[0],l),mix(p[1],v[1],l)]}
   const a=inward(prev),b=inward(next)
   if(round===0)out.push(p)
   else out.push(...array(round>8?6:3,t=>[mix(mix(a[0],p[0],t),mix(p[0],b[0],t),t),mix(mix(a[1],p[1],t),mix(p[1],b[1],t),t)]))
  }
  return out
 }
 function ring(q,poly,cx,cy,tiers){
  const n=poly.length
  patch(q,n,tiers.length-1,(u,v,i,j)=>{
   const [f,z,g=1]=tiers[j],p=poly[i%n],x=mix(cx,p[0],f),y=mix(cy,p[1],f)
   let height=z,shade=g
   if(q===pad&&z>20){
    const yn=(y-cy)/h,zone=horn==='kite'?-.209:bank==='touch'?-.252:leg==='fork'?-.222:-.355
    if(pressed){
     const ridge=clamp((zone-yn)*9,0,1)
     shade*=1-.199*ridge+.097*gauss(yn,zone+.062,.083)+.066*yn
     height+=.93*gauss(yn,zone+.047,.098)-.84*ridge
    }else shade*=1+.163*yn
   }
   return [x,y,height,x/55,y/55,shade]
  })
 }
 function plate(q,poly,z,depth=5,round=4,bevel=1){
  const contour=points(poly,round),xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1])
  const cx=(min(...xs)+max(...xs))/2,cy=(min(...ys)+max(...ys))/2
  const k=1-Math.min(.31,bevel*2/Math.min(max(...xs)-min(...xs),max(...ys)-min(...ys)))
  const e=Math.min(depth*.68,bevel)
  ring(q,contour,cx,cy,[[.971,z-depth,.28],[1,z-e,.72],[(1+k)*.5,z-.15*e,.99],[k,z,1]])
  const path=contour.map(([x,y])=>new T.Vector2(mix(cx,x,k),mix(cy,y,k)))
  const start=q.pos.length/3
  for(const p of path){
   const t=(p.y-min(...ys))/Math.max(1,max(...ys)-min(...ys))
   const g=(q===trim||q===alloy||q===smoked)?.62+.57*t:.84+.185*t
   vert(q,p.x,p.y,z,p.x/36,p.y/36,g)
  }
  for(const face of T.ShapeUtils.triangulateShape(path,[]))q.faces.push(...face.map(a=>a+start))
 }
 function box(q,x,y,w,height,z,d=3,r=1.5,bevel=.6){
  const a=w/2,k=height/2
  plate(q,[[x-a,y-k],[x+a,y-k],[x+a,y+k],[x-a,y+k]],z,d,r,bevel)
 }
 function disc(q,x,y,z,rx,ry=rx,d=3){
  plate(q,array(36,u=>[x+rx*cos(u*tau),y+ry*sin(u*tau)]).slice(0,-1),z,d,0,min(d*.36,.8))
 }

 // Variable-section rim. Pinched thumb shelves, textured quadrants and a
 // closed hand-stitched channel follow the same bent centreline.
 const A=184.48-r
 function rimAt(a,t,extra=0){
  const u=cos(a),v=sin(a),limit=(v>0?top:bottom)+15
  const flatten=max(.005,A-limit)
  const cut=max(0,abs(A*v)-(A-2.17*flatten))/(2.17*flatten)
  const y=A*v-sign(v)*flatten*cut*cut
  const thumb=gauss(v,.297,.103),palm=gauss(v,-.28,.234)
  const w=r+extra+max(0,-cos(t))*((sport?11:8)*thumb+2.7*palm+3.1*gauss(v,.078,.147))
  const f=w*cos(t)
  const pad=sign(v)*min(.97,cut*cut)
  const x0=A*u+f*u*(1+abs(pad)*.058)
  const y0=y+f*v
  const z0=(v<0?1.6:0)*v+(.953*r+extra+2.2*thumb+1.5*palm)*sin(t)+2.5*thumb
  const occlusion=.27*gauss(v,-.086,.164)*max(0,-cos(t))+.21*gauss(u,0,.189)*max(0,-v)*max(0,-cos(t))
  return [x0,y0,z0,a*4.8,t*.533,.78+.22*sin(t)-occlusion]
 }
 const split=bank==='touch'?.048:bank==='knob'?.448:.759
 const low=horn==='kite'? .71:1.027
 const ranges=[[-low,split,true],[split,pi-split,false],[pi-split,pi+low,true],[pi+low,tau-low,false]]
 for(const [a0,a1,textured] of ranges){
  const n=Math.ceil((a1-a0)*34),fabric=textured&&(sport||deluxe||leg==='split'||horn==='soft')
  patch(fabric?grip:rim,n,32,(u,v)=>rimAt(mix(a0,a1,u),v*tau))
  patch(shadow,3,28,(u,v)=>rimAt(a0+(u-.5)*.009,v*tau,.267))
  patch(pad,2,28,(u,v)=>rimAt(a0+.008+.005*u,v*tau,.221))
 }
 const seam=pi-.497
 patch(shadow,182,2,(a,t)=>rimAt(a*tau,seam-.034+.068*t,.16))
 for(let i=0;i<165;i++){
  const a=i/165*tau
  if(abs(sin(a))<.171||leg!=='none'&&sin(a)<-.956)continue
  for(const s of [-1,1]){
   const at=(t,z)=>rimAt(a+t,seam+s*z,.52).slice(0,3)
   line(thread,[at(0,.098),at(.011,.013),at(.028,.099)],.374,4)
  }
 }
 if(sport||horn==='hex'){
  patch(accent,6,30,(u,v)=>rimAt(pi*.5+.053*(u-.5),tau*v,.35))
 }
 // A single canvas atlas holds all backlit key symbols and embossed labels.
 const ca=document.createElement('canvas'),ctx=ca.getContext('2d')
 ca.width=1024;ca.height=1024
 const map=new T.CanvasTexture(ca);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const ink=mat('Control legends','#ffffff',.54,.08,{map,emissiveMap:map,emissive:'#63758e',emissiveIntensity:.75,transparent:true,depthWrite:false,alphaTest:.14})
 let index=0
 function label(text,x,y,z,width,height,col='#eceff5'){
  const sx=(index%6)*168,sy=Math.floor(index/6)*92;index++
  ctx.save();ctx.translate(sx+84,sy+46)
  ctx.fillStyle=ctx.strokeStyle=col
  ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round'
  const draw={
   play:'M-40 -26L-4 0L-40 26ZM-4 -26L32 0L-4 26ZM43 -28V28',
   prev:'M40 -26L4 0L40 26ZM4 -26L-32 0L4 26ZM-43 -28V28',
   menu:'M-40 -23H40M-40 0H40M-40 23H40',
   back:'M-8 -22L-41 0L-8 22M-34 0H17Q40 0 40 27',
   up:'M-36 17L0 -19L36 17',down:'M-36 -17L0 19L36 -17',
   left:'M18 -32L-19 0L18 32',right:'M-18 -32L19 0L-18 32',
   voice:'M-13 3V-17Q-13 -32 0 -32Q13 -32 13 -17V3Q13 14 0 14Q-13 14 -13 3M-28 1Q-28 26 0 26Q28 26 28 1M0 26V38',
   phone:'M-34 -24L-21 -31L-8 -13L-16 -5Q-4 10 5 13L16 5L35 17L27 29Q3 35 -24 9Q-40 -8 -34 -24Z',
   vol:'M-45 -8H-27L-8 -24V24L-27 8H-45ZM9 -13Q26 0 9 13M21 -22Q51 0 21 22',
   lane:'M-28 -29L-42 32M28 -29L42 32M-21 7L-13 -10H13L21 7V22H-21ZM-21 9H21',
   cruise:'M-41 20A41 41 0 0 1 41 20M-6 14L21 -13M0 -20V-12M-24 -12L-17 -5M-38 4L-30 6M28 5H37',
   horn:'M-28 -7H-16L2 -21V21L-16 7H-28ZM16 -12L34 -21M16 0H37M16 12L34 21',
   star:'M0 -34L11 -11L35 -11L17 4L23 29L0 14L-23 29L-17 4L-35 -11L-11 -11Z'
  }[text]
  if(draw)ctx.stroke(new Path2D(draw))
  else if(text==='+'||text==='−'){ctx.fillRect(-42,-4,84,8);if(text==='+')ctx.fillRect(-3,-29,6,58)}
  else{
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='600 64px Arial,sans-serif'
   const measured=Math.max(.5,ctx.measureText(text).width)
   ctx.scale(147/measured,1);ctx.fillText(text,0,3)
  }
  ctx.restore()
  patch(ink,1,1,(u,v)=>[x+(u-.5)*width,y+(v-.5)*height,z,(sx+u*168)/1024,1-(sy+92-v*92)/1024])
 }
 const mirror=(s,arr)=>arr.map(([x,y])=>[x*s,y])
 const trim=horn==='hex'||sport||deluxe?accent:alloy
 const y0=bank==='touch'?-8:horn==='tile'?0:horn==='round'?-4:-5
 // Structural spokes flare into the grip. The airbag overlap hides the
 // root of each spoke while the outer end meets the inner arc of the rim.
 for(const s of [-1,1]){
  const panel=(m,points,...args)=>plate(m,mirror(s,points),...args)
  if(D.paddles){
   panel(raw,[[91,0],[94,61],[105,76],[117,72],[120,44],[115,-25]],-23,9,8,2)
   panel(smoked,[[103,44],[103,67],[112,67],[117,55],[114,43]],-21.8,3,4)
   label(s>0?'+':'−',109*s,57,-21,8,11)
  }
  panel(raw,[[32,19],[121,24],[145,29],[161,38],[164,-47],[140,-39],[118,-35],[49,-48]],9,31,13,6)
  if(leg==='fork'||leg==='wish'||leg==='open'||leg==='split'){
   const narrow=leg==='split'||leg==='open',e=narrow?16:21
   const frame=[[28,-32],[88,-24],[71,-59],[e+9,-142],[e+1,-158],[-2,-158],[-2,-139],[e-5,-134],[32,-94]]
   panel(leg==='fork'?raw:piano,frame,10,26,10,4)
  }
 }
 if(['open','fork','wish','split'].includes(leg)){
  const single=leg==='open'||leg==='split'
  const thick=leg==='wish'||bank==='twin'
  // U-channel bezel with rolled-out metal edges and a contrasting inset.
  const stations=[[82,-27],[70,-45],[56,-69],[40,-106],[30,-135],[22,-143],[0,-143]]
  const all=stations.concat(stations.slice(0,-1).reverse().map(([x,y])=>[-x,y]))
  const path=new T.CatmullRomCurve3(all.map(([x,y])=>new T.Vector3(x+(single?-5*sign(x):0),y,0)))
  function arc(u){
   const p=path.getPoint(u),t=path.getTangent(u)
   return [p.x,p.y,-t.y,t.x]
  }
  for(const [surface,prof] of [[piano,[[-12,-5],[-10,9],[-8,13],[-4,15],[0,13],[5,11],[6,-6]]],
   [trim,[[-2,11],[-1.28,15],[0,16.3],[2.5,16.4],[4.4,15.2],[5,13],[5.3,9]]]]){
   patch(surface,58,prof.length-1,(u,v,i,j)=>{
    const [x,y,nx,ny]=arc(u),[off,z]=prof[j],d=off*(thick?1.32:1)
    return [x+nx*d,y+ny*d,z+3.1*abs(2*u-1),x/38,y/38,.74+.33*abs(2*u-1)]
   })
  }
  if(thick||deluxe)line(chrome,array(48,u=>{const [x,y]=arc(u);return [x,y,16.62+3.1*abs(2*u-1)]}),.48)
  if(leg==='split'){
   for(const s of [-1,1])plate(smoked,mirror(s,[[46,-57],[54,-56],[25,-126],[16,-123]]),10,6,3)
  }
 }
 if(leg==='deep'||leg==='scoop'){
  plate(leg==='scoop'?trim:raw,[[-59,-35],[59,-35],[34,-155],[-34,-155]],13,24,12,4)
  plate(leg==='scoop'?smoked:trim,[[-49,-52],[49,-52],[28,-148],[-28,-148]],16,14,8,4)
  plate(leg==='scoop'?raw:piano,[[-42,-56],[42,-56],[21,-117],[-21,-117]],17,17,7,3)
 }
 if(leg==='strap'||leg==='fabric'){
  const fabric=leg==='fabric'
  box(fabric?raw:pad,0,-103,fabric?41:64,116,8,21,7,3)
  if(fabric)for(let i=-3;i<=3;i++)for(let j=0;j<13;j++){
   const x=i*4.9,y=-80-j*5+(i%2)*2
   line(i%2?smoked:thread,[[x-1.1,y-1.4,8.35],[x+1.1,y+1.4,8.35]],.61,4)
  }
  else{
   for(let j=0;j<13;j++)line(shadow,[[-27,-79-4.9*j,8.31],[27,-79-4.9*j,8.31]],.53,4)
   box(smoked,0,-144,59,5,11,7)
  }
 }

 // Sculpted multifunction switch banks, tactile rollers and legends.
 for(const s of [-1,1]){
  const panel=(m,points,...args)=>plate(m,mirror(s,points),...args)
  const text=(str,x,y,z,w=8,d=6)=>label(str,s*x,y,z,w*1.145,d*1.124)
  const cap=(q,x,y,w,height,z=24,d=5)=>box(q,s*x,y,w,height,z,d,2.1,.69)
  const dark=bank==='glass'||bank==='touch',silver=bank==='arrow'||bank==='wing'||bank==='touch'
  const wing=bank==='wing',pearl=bank==='pearl',touch=bank==='touch',arrow=bank==='arrow'
  const knobBank=bank==='knob'
  const inner=h-10

  const baseShape=wing?[[inner,22],[120,17],[152,5],[150,-28],[116,-38],[inner,-45]]:
   arrow?[[inner,20],[134,20],[158,-6],[135,-30],[inner,-38]]:
   pearl?[[inner,29],[123,19],[152,-8],[138,-32],[inner,-40]]:
   knobBank?[[inner,15],[137,11],[144,-37],[127,-41],[inner,-40]]:
   [[inner,22],[141,18],[152,-2],[149,-33],[inner,-39]]
  panel(silver?trim:shadow,baseShape,16,19,8,2.8)
  const innerShape=baseShape.map(([x,y])=>[mix(105,x,silver?.89:.96),mix(-8,y,arrow?.719:silver?.815:.929)])
  panel(dark||pearl?piano:raw,innerShape,19,7,5,1.8)
  function roller(x,y,width=15){
   cap(shadow,x,y,width+5,14,24)
   cap(smoked,x,y,width,10,26)
   for(let j=-width/2+1.3;j<width/2;j+=1.46)cap(alloy,x+j,y,.62,8,26.8,1.1)
   cap(chrome,x,y-4.1,width,1,26.4,1.4)
  }
  function keyAt(x,y,w,d,str,material=keycap,sw=8,sh=6){
   cap(material,x,y,w,d)
   text(str,x,y,24.38,sw,sh)
  }
  if(bank==='knob'){
   const cx=knobBank?105:103,cy=knobBank?-12:-5
   panel(keycap,[[inner+7,10],[134,8],[138,-25],[inner+4,-28]],21,4,5)
   disc(shadow,s*cx,cy,23,14)
   disc(smoked,s*cx,cy,24,11.8)
   disc(piano,s*cx,cy,25,10)
   roller(cx,cy,11)
   text('up',cx,cy+13,24.6,6,4)
   text('down',cx,cy-13,24.6,6,4)
   for(const [x,a,k] of [[83,'cruise','voice'],[127,'lane','play']]){
    text(s<0?a:k,x,cy+6,21.7,9,7)
    text(s<0?(x===83?'SET':'LIM'):x===83?'phone':'vol',x,cy-7,21.7,8,6)
   }
  }else if(wing){
   panel(keycap,[[inner+6,13],[104,10],[101,-30],[inner+5,-35]],22,5,4)
   for(let j=0;j<3;j++)text(s<0?['cruise','lane','LIM'][j]:['voice','phone','star'][j],88,5-j*14,22.7,8,6)
   keyAt(111,4,17,11,s<0?'+':'up')
   keyAt(111,-10,17,13,s<0?'RES':'OK',raw,10,6)
   keyAt(111,-23,17,11,s<0?'−':'down')
   panel(keycap,[[122,7],[142,0],[141,-21],[122,-26]],23,5,3.8)
   text(s<0?'SET':'back',132,-2,23.5,9,6)
   text(s<0?'back':'menu',132,-15,23.5,8,6)
  }else if(bank==='twin'){
   cap(piano,108,-6,72,41,20)
   for(let i=0;i<2;i++){
    const x=89+33*i
    text(s<0?['voice','star'][i]:['cruise','lane'][i],x,8,21,8,5.6)
    roller(x,-5,24)
    text(s<0?['phone','vol'][i]:['menu','back'][i],x,-19,21,9,5.6)
   }
   for(const x of [105,136]){text('+',x,1,21,4,4);text('−',x,-11,21,4,4)}
  }else if(pearl){
   cap(trim,109,-5,62,3.4,24)
   keyAt(94,4,21,14,s<0?'voice':'menu')
   keyAt(95,-16,23,17,s<0?'vol':'LIST',keycap,12,6)
   keyAt(118,-16,20,16,s<0?'phone':'SRC',keycap,10,6)
   roller(117,4,13)
   text(s<0?'−':'+',136,-11,20.2,6,6)
  }else if(touch){
   cap(piano,107,-8,64,36,21)
   for(let i=-1;i<=1;i++)for(let j of [-1,1]){
    let list=s<0?(j>0?['cruise','+','lane']:['LIM','−','SET']):(j>0?['prev','up','play']:['voice','down','menu'])
    text(list[1+i],108+20*i,-7+10*j,22,10,7)
   }
   cap(smoked,108,-7,51,.9,21.4,1)
  }else if(arrow){
   const capmat=sport?piano:keycap
   for(const [j,l,r] of [[-1,'cruise','back'],[0,'RES','up'],[1,'lane','menu']])keyAt(105+19*j,5,18,11,s<0?l:r,capmat,9,6)
   for(const [j,l,r] of [[-1,'−','left'],[0,'SET','OK'],[1,'+','right']])keyAt(105+19*j,-9,18,13,s<0?l:r,capmat,9,6)
   cap(alloy,104,-24,52,10,22,8)
   label(s<0?'−':'prev',88*s,-24,22.9,8,5,'#1c2226')
   label(s<0?'vol':'down',104*s,-24,22.9,9,5,'#1c2226')
   label(s<0?'+':'play',120*s,-24,22.9,9,5,'#1c2226')
  }else if(bank==='glass'){

   cap(piano,108,-7,68,42,21)
   keyAt(85,1,18,18,s>0?'back':'cruise',piano)
   keyAt(85,-18,18,17,s>0?'star':'lane',piano)
   keyAt(104,1,18,18,s>0?'OK':'RES',piano,9)
   keyAt(104,-18,18,17,s>0?'menu':'SET',piano,9)
   roller(128,-7,18)
   text(s>0?'up':'+',128,6,22,7,6)
   text(s>0?'down':'−',128,-21,22,7,6)
   cap(alloy,114,-7,1,34,22,1)
  }else{
   const cs=bank==='oval'?keycap:piano
   for(let j=0;j<2;j++){
    const y=2-17*j
    for(let i=0;i<3;i++){
     const a=s<0?[['right','up','left'],['phone','down','vol']]:[['lane','cruise','+'],['menu','SET','−']]
     keyAt(80+i*20,y,19,15,a[j][i],cs,8,6)
    }
   }
   text(s>0?'LIM':'voice',136,-6,20,8,6)
  }
 }
 // The horn pad is a domed multi-section loft with separate outer welting.
 const cy=y0+2
 const profiles={
  hex:[[-.42,.84],[.42,.84],[1,.21],[1,-.38],[.48,-.77],[-.48,-.77],[-1,-.38],[-1,.21]],
  bridge:[[-.6,.7],[.6,.7],[1,.31],[.82,-.44],[.45,-.84],[-.45,-.84],[-.82,-.44],[-1,.31]],
  tile:[[-.73,.71],[.73,.71],[1,.48],[1,-.41],[.76,-.72],[-.76,-.72],[-1,-.41],[-1,.48]],
  kite:[[-.49,.77],[.49,.77],[1,.22],[.91,-.36],[.36,-.87],[-.36,-.87],[-.91,-.36],[-1,.22]]
 }
 let contour
 if(profiles[horn])contour=points(profiles[horn].map(([x,y])=>[h*x,h*y+cy]),horn==='bridge'?18:horn==='kite'?23:horn==='hex'?16:24)
 else{
  const k=horn==='round'?1:horn==='soft'?.748:.659
  contour=array(64,t=>[sign(cos(t*tau))*abs(cos(t*tau))**k*h,cy+sign(sin(t*tau))*abs(sin(t*tau))**k*h*(horn==='round'?1:.81)]).slice(0,-1)
 }
 ring(raw,contour,0,cy,[[.632,-26,.34],[.98,-12,.57],[1.028,3,.78],[1.009,19,.842],[.992,21,.74]])
 ring(horn==='kite'||bank==='knob'?alloy:shadow,contour,0,cy,[[1.011,18],[1.017,22],[1.001,25],[.96,26]])
 const pressed=horn==='bridge'||horn==='hex'||horn==='kite'||horn==='tile'
 const tiers=pressed?[[.98,22,.48],[.984,28,.76],[.961,34,.97],[.847,40,1],[.79,42,.982],[.61,44,.968],[.4,45,1],[0,45,1]]:
  [[.978,22,.5],[.968,27,.786],[.924,34,.95],[.851,39,.986],[.743,42,1],[.626,44,1],[.41,45,1],[0,45,1]]
 ring(pad,contour,0,cy,tiers)
 if(horn==='round')oval(smoked,0,cy,40.5,h*.785,h*.785,.61)
 // The sport trim has two backlit thumb pads beneath the side spokes.
 if(sport){
  for(const dir of [-1,1]){
   const x=dir*99,y=-55
   box(raw,x,-41,18,26,12,16,6)
   disc(shadow,x,y,15,17,17,11)
   oval(accent,x,y,16,15.2,15.2,1.31)
   disc(keycap,x,y,17,13.9,13.9)
   label(dir===1?'MODE':'DRIVE',x,y,17.55,17,5.3)
  }
 }
 if(sport&&leg!=='none'&&leg!=='fabric'&&leg!=='strap'){
  box(piano,0,-140,23,10,19,4,1.2)
  label('SPORT',0,-140,19.5,15,6.6)
 }
 const ly=cy+(horn==='kite'?4:2)
 label('AIRBAG',0,cy-(horn==='kite'?.687:.563)*h,44.82,24,4.7,'#13161a')
 if(horn!=='round')for(const s of [-1,1])label('horn',s*h*.711,cy,43.98,8,6,'#16191d')

 // The same SpreeDrive signature as the bonnet and boot.
 disc(shadow,0,ly,46.6,23,23,3)
 disc(chrome,0,ly,48,21,21,2.4)
 disc(piano,0,ly,49,19.5,19.5,1.8)
 const ribbon=[[13,9],[-5,9],[-13,0],[13,0],[5,-9],[-13,-9]]
 for(let j=1;j<ribbon.length;j++){
  const pt=([x,y])=>[x,ly+y,50.5]
  line(chrome,[pt(ribbon[j-1]),pt(ribbon[j])],1.7,8)
 }
 map.needsUpdate=true
 for(const q of batches){
  if(!q.pos.length){q.material.dispose();continue}
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(q.pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(q.col,3))
  g.setIndex(q.faces);g.computeVertexNormals()
  const o=new T.Mesh(g,q.material)
  o.name=q.material.name;group.add(o)
 }
 return group
}
})()
