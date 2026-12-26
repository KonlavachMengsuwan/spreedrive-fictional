;(()=>{
'use strict'
const {links,N,neighbours,nearest,position,canvas,project,clamp}=BerlinRoads
const T=THREE,pi=Math.PI,cos=Math.cos,sin=Math.sin
function rand(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function city(scene,renderer,camera){
 const mobile=matchMedia('(pointer:coarse)').matches
 const lights=new T.HemisphereLight('#f0f7ff','#cabba9',1.68),sun=new T.DirectionalLight('#fff1d2',2.24)
 scene.add(lights,sun,sun.target)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?768:1536)
 Object.assign(sun.shadow.camera,{left:-36,right:36,top:39,bottom:-39,near:1,far:220})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.036;sun.shadow.bias=-.00015
 scene.fog=new T.FogExp2('#c8deed',.0036)
 const texture=(id,w,h,draw)=>{
  const c=canvas(w,h);draw(c.getContext('2d'),w,h)
  const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=Math.min(mobile?2:6,renderer.capabilities.getMaxAnisotropy());map.colorSpace=T.SRGBColorSpace
  return {map}
 }
 let grainSeed=1917248
 const grit=()=>((grainSeed=Math.imul(grainSeed,1664525)+1013904223>>>0)/4294967296)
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
 // Each façade repeats in bays of four windows over three storeys.
 function wall(type){
  let map=texture('facade',768,768,(c,w,h)=>{
   const glass=type===2,brick=type===3
   c.fillStyle=['#ebe1ce','#dfd8cc','#5a7584','#a96249','#a9a8a2'][type];c.fillRect(0,0,w,h)
   if(brick)for(let y=0;y<768;y+=8)for(let x=-(y%16?10:0);x<768;x+=20){
    c.fillStyle='rgba(55,22,17,'+(.03+grit()*.19)+')';c.fillRect(x+1,y+1,19,7)
   }
   for(let j=0;j<3;j++){
    c.save();c.translate(0,j*256)
    if(!glass){
     c.fillStyle='#594e4544';c.fillRect(0,0,w,3);c.fillRect(0,222,w,3)
     layer(c,0,225,w,27,['#fff8','#513f335d','#34281c00'])
     if(type===0)for(let i=0;i<256;i+=28){c.fillStyle='#40302a22';c.fillRect(0,i,w,1)}
    }
    for(let i=0;i<4;i++){
     c.save();c.translate(i*192,0)
     const x=glass?3:type===4?8:33,y=glass?4:type===4?63:36,a=192-x*2,b=glass?244:type===4?118:168
     if(!glass){
      c.fillStyle='rgba(53,40,31,.31)';c.fillRect(x-5,y-6,a+16,b+22)
      c.fillStyle=type===0?'#f8f2e7':'#dad5c9';c.fillRect(x-7,y-8,a+14,b+16)
      c.fillStyle='#4b4d55';c.fillRect(x-2,y-2,a+4,b+5)
     }
     layer(c,x,y,a,b,grit()<.12?['#a79c8c','#746856','#463526']:['#6e8798','#324757','#152735'])
     c.fillStyle=glass?'#c5dae941':'#ddded8aa'
     if(grit()>.45)c.fillRect(x+3,y+1,a-6,grit()*b*.71)
     c.fillStyle='#1b283466'
     for(let q=0;q<5;q++){let t=y+b*(.36+grit()*.5);c.fillRect(x+q*a/5,t,a/5,b+y-t)}
     c.fillStyle=glass?'#192d37':brick?'#362a25':'#ebe6dd'
     c.fillRect(x+a*.5-2,y,4,b);c.fillRect(x,y+b*.31,a,4)
     if(!glass&&type===0){
      c.fillStyle='#fcf6ef';c.fillRect(x-12,y+b+4,a+24,8)
      layer(c,x-10,y+b+12,a+23,14,['#40251980','#513d2800'])
     }
     layer(c,x,y,a,27,['#102233bc','#18283b00'])
     c.restore()
    }
    c.restore()
   }
   surface(c,w,h,17)
  }).map
  return map
 }
 const stores=['BÄCKEREI','KAFFEEHAUS','APOTHEKE','BUCHHANDLUNG','BISTRO','KIOSK']
 function storeTexture(){
  return texture('store',1024,1024,(c,w,h)=>{
   for(let i=0;i<6;i++){
    c.save();c.translate(0,i*h/6);c.scale(1,h/6/192)
    c.fillStyle=['#844937','#24443d','#782935','#263646','#93632c','#414534'][i];c.fillRect(0,0,1024,192)
    c.fillStyle='#fff0d7';c.font='bold 27px Manrope,sans-serif';c.textAlign='center';c.fillText(stores[i],512,35)
    for(let j=0;j<8;j++){
     let x=j*128+4;layer(c,x,48,120,136,['#17191c','#a57752','#353135'])
     c.fillStyle='#e2c89b';c.fillRect(x+38,58,50,5)
     if(j!==4&&j!==3)for(let z=0;z<3;z++){
      let y=110+z*28
      c.fillStyle='#453022';c.fillRect(x,y,120,5)
      for(let k=0;k<14;k++){c.fillStyle=['#997e66','#bb917a','#8e7152','#c6bd8b','#825548'][Math.floor(grit()*5)];let s=3+grit()*16;c.fillRect(x+5+k*8,y-s,6,s)}
     }
     c.fillStyle='#65869c5c';c.fillRect(x,48,120,136)
     c.fillStyle='#d5efff24';c.beginPath();c.moveTo(x+65,48);c.lineTo(x+118,48);c.lineTo(x+42,182);c.lineTo(x+1,182);c.fill()
    }
    c.restore()
   }
   surface(c,w,h,10)
  }).map
 }
 const leaves=texture('tree',512,768,(c,w,h)=>{
  const disc=(x,y,r,t)=>{c.fillStyle=t;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()}
  for(let i=0;i<23;i++){
   c.strokeStyle=['#534433','#4b3b32','#72553b'][i%3];c.lineWidth=7+grit()*5
   c.beginPath();c.moveTo(256,618);c.quadraticCurveTo(256,478,61+grit()*385,110+grit()*311);c.stroke()
  }
  layer(c,243,430,26,338,['#493f37','#7a6656','#342f29'],false)
  for(let i=0;i<270;i++){
   const a=grit()*6.28,dist=Math.sqrt(grit()),x=256+197*dist*cos(a),y=293+237*dist*sin(a),rad=21+grit()*38
   const shade=(1-y/640)*.5+(1-x/512)*.14+grit()*.38
   disc(x,y,rad*.72,'hsl(99,32%,'+(shade*24+9)+'%)')
   for(let k=0;k<90;k++){
    const t=grit()*pi*2,r=grit()*rad,lum=shade*36+grit()*16-sin(t)*r*.18
    disc(x+r*cos(t),y+r*sin(t),1+grit()*6,'hsl('+(82+grit()*31)+',35%,'+lum+'%)')
   }
  }
 }).map
 const grade=texture('grass',256,256,(c,w,h)=>{c.fillStyle='#93a66e';c.fillRect(0,0,w,h);surface(c,w,h,69)}).map
 const solid={side:T.DoubleSide,vertexColors:true}
 const basic=(color,options={})=>new T.MeshLambertMaterial({...solid,color,...options})
 const materials={
  base:basic('#cccccc'),street:basic('#70737a',{map:asphalt}),paving:basic('#bdb9ac',{map:paving}),
  paint:basic('#efefeb'),park:basic('#ebeecd',{map:grade}),water:basic('#477486'),
  trim:basic('#ffffff'),tree:basic('#ffffff',{map:leaves,alphaTest:.49}),
  shops:basic('#ffffff',{map:storeTexture()}),
  beam:new T.MeshBasicMaterial({...solid,color:'#fffde8'})
 }
 for(let i=0;i<5;i++)materials['wall'+i]=basic('#ffffff',{map:wall(i)})
 const named=[...new Set(links.filter(e=>e.rank>0&&e.name&&e.len>25).map(e=>e.name))]
 const labelIndex=new Map(named.map((s,i)=>[s,i]))
 const signs=[10,20,30,40,50,60,70,80],rows=32,columns=Math.ceil((named.length+signs.length)/rows)
 const atlas=texture('signs',columns*384,rows*80,(c,w,h)=>{
  for(let i=0;i<named.length+signs.length;i++){
   c.save();c.translate(Math.floor(i/rows)*384,(i%rows)*80)
   if(i<named.length){
    c.fillStyle='#18252e';c.fillRect(1,1,382,78);c.fillStyle='#fffef9';c.fillRect(5,5,374,70)
    c.fillStyle='#152024';c.textAlign='center';c.textBaseline='middle';c.font='800 38px Manrope, sans-serif'
    c.fillText(named[i],192,40,352)
   }else{
    c.translate(192,40);c.scale(4.8,1)
    c.fillStyle='#db331e';c.beginPath();c.arc(0,0,39,0,pi*2);c.fill()
    c.fillStyle='#fffef9';c.beginPath();c.arc(0,0,30,0,pi*2);c.fill()
    c.fillStyle='#11191e';c.textAlign='center';c.textBaseline='middle';c.font='800 40px Manrope, sans-serif'
    c.fillText(String(signs[i-named.length]),0,0,53)
   }
   c.restore()
  }
 }).map
 materials.sign=new T.MeshBasicMaterial({side:T.DoubleSide,map:atlas,alphaTest:.5})
 function sign(b,e,u,v,index,height,size,w){
  const [x,z]=position(e,u,v),a=-e.dz*w/2,d=e.dx*w/2
  const i=Math.floor(index/rows)/columns,j=1-(index%rows+1)/rows
  const f=1/columns,t=1/rows
  b.face('sign',[x-a,height,z-d,x+a,height,z+d,x+a,height+size,z+d,x-a,height+size,z-d],[0,1,2,0,2,3],[i,j,i+f,j,i+f,j+t,i,j+t])
 }
 const {map:smudge}=texture('shade',128,128,c=>{
  const g=c.createRadialGradient(64,64,3,64,64,64);g.addColorStop(0,'#000000ad');g.addColorStop(.55,'#0000006a');g.addColorStop(1,'#00000000')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 materials.shade=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.61,map:smudge,depthWrite:false})
 // Batches keep road detail and building walls to one draw per material per tile.
 const white=new T.Color('#ffffff'),palette=new Map()
 const tint=t=>!t?white:palette.get(t)||palette.set(t,new T.Color(t)).get(t)
 class Batch{
  constructor(){this.groups={}}
  face(k,v,idx,uv,color){
   const b=this.groups[k]??={verts:[],ids:[],uv:[],colors:[]}
   let start=b.verts.length/3,tx=tint(color)
   for(let i=0;i<v.length;i+=3){b.verts.push(v[i],v[i+1],v[i+2]);b.colors.push(tx.r,tx.g,tx.b)}
   for(let i of idx)b.ids.push(start+i)
   b.uv.push(...uv)
  }
  quad(k,v,tx=1,ty=1,color=null,v0=0){
   this.face(k,v,[0,1,2,0,2,3],[0,v0,tx,v0,tx,v0+ty,0,v0+ty],color)
  }
  strip(k,e,from,to,l,r,y,color,uv=1){
   const a=position(e,from,l),b=position(e,from,r),c=position(e,to,r),d=position(e,to,l)
   this.quad(k,[a[0],y,a[1],b[0],y,b[1],c[0],y,c[1],d[0],y,d[1]],1,uv,color)
  }
  poly(k,points,y,color,holes=[]){
   if(points.length<3)return
   const coords=[points,...holes].map(t=>t.map(p=>new T.Vector2(...p)))
   const tris=T.ShapeUtils.triangulateShape(coords[0],coords.slice(1)),p=coords.flat()
   this.face(k,p.flatMap(t=>[t.x,y,t.y]),tris.flat(),p.flatMap(t=>[t.x/5,t.y/5]),color)
  }
  bar(x,y,z,w,h,d,color,angle=0,k='trim'){
   const a=cos(angle)*w/2,b=sin(angle)*w/2,c=-sin(angle)*d/2,f=cos(angle)*d/2
   const p=[[x-a-c,z-b-f],[x+a-c,z+b-f],[x+a+c,z+b+f],[x-a+c,z-b+f]]
   for(let i=0;i<4;i++){const [x0,z0]=p[i],[x1,z1]=p[(i+1)%4]
    this.quad(k,[x0,y,z0,x1,y,z1,x1,y+h,z1,x0,y+h,z0],1,1,color)}
   this.quad(k,p.flatMap(t=>[t[0],y+h,t[1]]),1,1,color)
  }
  add(){
   const group=new T.Group()
   for(let [k,d] of Object.entries(this.groups)){
    let g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(d.verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(d.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(d.colors,3));g.setIndex(d.ids)
    g.computeVertexNormals();g.computeBoundingSphere()
    const o=new T.Mesh(g,materials[k]);o.castShadow=k.startsWith('wall')||['shops','trim','tree'].includes(k)
    o.receiveShadow=!['tree','shade'].includes(k);group.add(o)
   }
   scene.add(group);return group
  }
 }
 const land=window.berlinLandmarks?berlinLandmarks(scene,project):[]
 const ground=new Batch()
 ground.quad('paving',[-6000,-.11,-3300,6000,-.11,-3300,6000,-.11,3300,-6000,-.11,3300],2000,1100,'#dcdcdc')
 for(const [outline,...holes] of BERLIN.water)ground.poly('water',outline,-.066,null,holes)
 for(const shape of BERLIN.parks)ground.poly('park',shape,-.084)
 ground.add()
 const bins=new Map(),loaded=new Map(),step=320
 function bin(x,z){
  const k=Math.floor(x/step)*1000+Math.floor(z/step)
  if(!bins.has(k))bins.set(k,{b:[],r:[],t:[],s:[]})
  return bins.get(k)
 }
 const blocks=window.berlinBlocks?.({materials,mobile,texture,land})
 for(let b of blocks?.buildings||BERLIN.buildings){
  const [h,style,p]=b
  let x=0,z=0;for(let v of p){x+=v[0];z+=v[1]}x/=p.length;z/=p.length
  if(land.some(l=>Math.hypot(x-l.x,z-l.z)<l.radius))continue
  bin(x,z).b.push(b)
 }
 const junctions=berlinJunctions(scene,materials,mobile)
 for(const e of links)bin((e.x+e.X)/2,(e.z+e.Z)/2).r.push(e)
 for(let [x,z] of BERLIN.trees){
  const q=nearest(x,z)
  if(q&&q.d<q.edge.w/2+(q.edge.rank?1.86:.55))continue
  bin(x,z).t.push([x,z])
 }
 function building(batch,b,rng){
  if(blocks)return blocks.draw(batch,b,rng)
  const [h,style,points]=b
  let type=style||Math.floor(rng()*3)
  if(h>40)type=2
  if(h<6)type=4
  const tone=['#f0ebe6','#f8f7f5','#c1ccce','#d7d4cb','#d8c8b7','#e7d0ac'][Math.floor(rng()*6)]
  const facade='wall'+type
  const orient=points.reduce((sum,[x,z],i)=>{const [X,Z]=points[(i+1)%points.length];return sum+x*Z-z*X},0)>0?-1:1
  const shops=h>9&&type!==4&&type!==3&&rng()<.66
  let level=shops?3.9:0
  batch.poly('trim',points,h,'#676968')
  for(let i=0;i<points.length;i++){
   let [x,z]=points[i],[X,Z]=points[(i+1)%points.length],len=Math.hypot(X-x,Z-z)
   if(len<.15)continue
   const f=Math.max(1,Math.round(len/(type===2?2.45:3.25)))/4
   const store=shops&&len>6
   if(store){
    const j=Math.floor(rng()*6)
    batch.quad('shops',[x,-.15,z,X,-.15,Z,X,level,Z,x,level,z],orient*Math.max(1,Math.round(len/17)),.161,'#efeee9',j/6+.003)
   }
   const y=store?level:-.15
   batch.quad(len<1.6?'trim':facade,[x,y,z,X,y,Z,X,h,Z,x,h,z],f,Math.max(1,Math.round((h-y)/3.45))/3,tone)
   batch.quad('trim',[x,h,z,X,h,Z,X,h+.25,Z,x,h+.25,z],1,1,'#91908c')
  }
 }
 function street(b,e,rng){
  const r=e.w/2,l=e.len
  b.strip('paving',e,-1,l+1,-r-3.1,r+3.1,-.055,null,l/8)
  b.strip('street',e,-.28,l+.28,-r,r,0,null,l/15)
  if(l>28&&e.rank&&labelIndex.has(e.name)&&!e.bridge){
   const u=l*.24,v=r+2.01,[sx,sz]=position(e,u,v)
   const q=nearest(sx,sz)
   if(q&&q.d>r+.74){
    b.bar(sx,-.08,sz,.071,3.36,.071,'#485254')
    sign(b,e,u-.058,v,labelIndex.get(e.name),2.82,.48,2.38)
    const ix=signs.indexOf(e.speed)
    if(ix>=0&&l>38)sign(b,e,u-.066,v,named.length+ix,1.81,.85,.85)
    if(rng()<.49&&l>46){
     const [a,d]=position(e,u+4,r+2.49)
     b.bar(a,.39,d,1.95,.11,.52,'#836146',e.angle)
     const [c,f]=position(e,u+4,r+2.75)
     b.bar(c,.48,f,1.95,.5,.078,'#956f54',e.angle)
     for (let h of [-.7,.7]){
      const [x,z]=position(e,u+4+h,r+2.49)
      b.bar(x,-.06,z,.108,.48,.41,'#464d50',e.angle)
     }
    }
   }
  }
  const m=neighbours[e.a].size>2?Math.min(l*.32,5.4):0,M=neighbours[e.b].size>2?Math.min(l*.32,5.4):0
  for(let k of [-1,1]){
   const off=k*r
   b.strip('paint',e,m,l-M,off,off+k*.14,.016,'#cdcdca')
   if(l<10)continue
   if(e.bridge){
    const [x,z]=position(e,l/2,off+1.6*k)
    b.bar(x,0,z,l,.83,.26,'#787b79',e.angle)
   }
   if(e.rank&&l>18)for(let s=12;s<l-5;s+=35){
    let [x,z]=position(e,s,off+k*(e.w>=6.8?1.85:1.1))
    if(nearest(x,z).d<r-.15||Math.abs(s-l*.24)<2.3&&k>0)continue
    b.bar(x,-.1,z,.117,7.4,.129,'#454e52')
    let [X,Z]=position(e,s,off+k*.29)
    b.bar(X,7.16,Z,.115,.115,3.38,'#546066',e.angle)
    let [p,q]=position(e,s,off-k*1.35)
    b.bar(p,7.06,q,.43,.13,1.14,'#e1e2d5',e.angle,'beam')
   }
  }
  for(let i=1;i<e.lanes;i++){
   const off=-r+e.w*i/e.lanes
   const solid=!e.one&&e.lanes>2&&i*2===e.lanes
   for(let s=m;s<l-M-.2;s+=solid?10000:7.5)
    b.strip('paint',e,s,Math.min(l-M,solid?l:s+3.6),off-.069,off+.069,.019)
  }
  for(const [k,u] of [[e.a,0],[e.b,l]]){
   const [x,z]=N[k]
   if(neighbours[k].size>2||l>2&&neighbours[k].size===1){
    let pts=[]
    for(let q=0;q<14;q++)pts.push([x+r*cos(q*pi/7),z+r*sin(q*pi/7)])
    b.poly('street',pts,.005)
   }
  }
  if(neighbours[e.b].size===2){
   for(const v of neighbours[e.b]){
    if(v===e.a)continue
    let [x,z]=N[e.b],[xx,zz]=N[v]
    const delta=BerlinRoads.wrap(Math.atan2(zz-z,xx-x)-e.angle)
    if(Math.abs(delta)*r>.44){
     for(let q of [-1,1]){
      const v0=e.angle+q*pi/2
      b.poly('street',[[x,z],[x+r*cos(v0),z+r*sin(v0)],[x+r*cos(v0+delta),z+r*sin(v0+delta)]],.004)
     }
    }
   }
  }
  junctions.mark(b,e)
  // Paint shared-road bicycle reminders directly in the traffic lane.
  // The protected tracks already have their own distinct colour and icons.
  if(!e.rank&&!e.bridge&&e.speed<=30&&l>28){
   for(const q of e.one?[e]:[e,e.back]){
    for(let n=10;n<l-9;n+=36)b.strip('cycle',q,n,n+1.93,r-1.74,r-.66,.032)
   }
  }
 }
 function tree(b,x,z,h,rng){
  const w=h*(.51+rng()*.26),shade=['#dfda9d','#cfddbd','#a9c2a8','#d4cda2','#f6e5ad'][Math.floor(rng()*5)]
  const base=rng()*pi
  for(let i=0;i<3;i++){
   const a=base+i*pi/3,X=cos(a)*w*.5,Z=sin(a)*w*.5
   b.quad('tree',[x-X,-.12,z-Z,x+X,-.12,z+Z,x+X,h,z+Z,x-X,h,z-Z],1,1,shade)
  }
  const d=w*.57;b.quad('shade',[x-d,.041,z-d,x+d,.041,z-d,x+d,.041,z+d,x-d,.041,z+d])
 }
 function load(k){
  let v=bins.get(k);if(!v)return
  let b=new Batch(),rng=rand(481+k)
  for(const e of v.r)street(b,e,rng)
  for(const e of v.s)transit.draw(b,e)
  for(const o of v.b)building(b,o,rng)
  for(const t of v.t)tree(b,...t,8+rng()*9,rng)
  const g=b.add();loaded.set(k,g)
 }
 const {phase}=junctions
 const transit=berlinTransit({scene,mobile,bin})
 const people=berlinPeople({scene,mobile,phase})
 const motorists=berlinMotorists({scene,materials,mobile,phase})
 const climate=berlinClimate({scene,renderer,camera,materials,lights,sun,mobile,canvas})
 const empty={left:null,right:null,lead:null,gap:Infinity,speed:0,coach:'',careType:'',careLimit:Infinity,infraction:'',tramBell:false,tramDist:Infinity}
 const conflicts={left:null,right:null}
 const nearby={...empty,conflicts}
 function reset(){
  people.reset();motorists.reset();transit.reset()
  Object.assign(nearby,empty)
  conflicts.left=conflicts.right=null
 }
 function scan(x,z,h,state){
  const u=cos(h),v=sin(h),w=state.dim.width*.5,l=state.dim.length*.5
  const forward=state.reverse?-1:1,speed=state.velocity
  conflicts.left=conflicts.right=null
  let a=null,b=null,best=Infinity,lead=null,pace=0
  let coach='',careType='',careLimit=Infinity,priority=0,infraction=''
  let nextTurn=Infinity,road=state.edge,dist=-state.s
  for(const e of state.path||[]){
   if(dist>35)break
   if(BerlinRoads.wrap(e.angle-road.angle)>.48){nextTurn=dist;break}
   road=e;dist+=e.len
  }
  const decel=state.env?.kind==='snow'?1.68:state.env?.wet>.5?2.45:3.15
  const advise=(score,kind,hint,meters=Infinity,goal=0)=>{
   // The most important message wins. Always keep the safest speed cap.
   careLimit=Math.min(careLimit,Math.sqrt(goal*goal+2*decel*Math.max(0,meters)))
   if(score>priority){coach=hint;careType=kind;priority=score}
  }
  const firstRail=transit.holdPoint(state)
  if(firstRail<Infinity)advise(87,'tram','Tram crossing · Keep clear',firstRail)
  for(const list of [people.actors,motorists.actors,transit.actors])for(const q of list){
   const t=(q.x-x)*u+(q.z-z)*v,r=(q.z-z)*u-(q.x-x)*v
   const tram=q.kind==='tram'
   if(Math.abs(r)>(tram?56:17)||Math.abs(t)>80)continue
   const bike=q.kind==='bike',car=q.kind==='car'||tram,p=car?q.length*.5:bike?.94:.33,d=car?q.width*.5:.34
   const sa=sin(q.h-h),ca=cos(q.h-h),ac=Math.abs(ca),as=Math.abs(sa)
   const long=p*ac+d*as,wide=w+p*as+d*ac
   if((car||bike)&&t>-10-long&&t<l+.28&&Math.abs(r)>w+.2&&Math.abs(r)<(bike?7.3:5.9)){
    if(r>0){if(!b||bike)b=q}else if(!a||bike)a=q
    // Keep broad blind-spot warnings, but only penalise an actual overlap
    // or a road user closing into it. Turning rotates the search rectangle
    // over vehicles behind us on the street we just left.
    const side=r>0?'right':'left'
    const rear=t+long+l,closing=q.speed*ca-speed
    const abreast=rear>0||rear+1.6*closing>0
    const converging=r*sa<=0||Math.abs(r)<wide+1||ca>.88
    // A stationary car can still be in the first street as the
    // player's nose turns into the next. At that angle the warning
    // rectangle sweeps backwards over the tail of the queue.
    const queuedBehind=car&&q.speed<.15&&as>.3&&
      (t<-l||t<-.35&&Math.abs(r)>wide+.3)
    if(abreast&&converging&&!queuedBehind&&(!conflicts[side]||bike))conflicts[side]=q
   }
   if(tram&&t*forward>0){
    // Forecast when each articulated section reaches the conflict point.
    // Avoid yielding across an adjacent parallel track in the median.
    const arrival=as>.36&&q.speed>.1?-r/(sa*q.speed):Infinity
    const here=Math.abs(r)<wide+.13
    const cross=arrival>=0&&arrival<4.4
    const ahead=(cross?t+q.speed*ca*arrival:t)*forward
    const eta=ahead/Math.max(3,speed)
    if(as>.36&&ahead>l&&ahead<56&&(here||cross&&eta>arrival-1.6&&eta<arrival+2.6)){
     const gap=ahead-l-2.2
     advise(87,'tram','Tram crossing · Keep clear',gap-2)
     if((here||arrival<1.6)&&gap<best){best=gap;lead=q;pace=0}
    }else if(ac>.91&&Math.abs(r)<wide+.2&&t<43){
     advise(68,'tram',q.station?'Tram stop · Watch passengers':'Tram ahead · Keep distance')
    }else if(Math.abs(r)<9&&t<26&&as<.3&&(state.signal||nextTurn<24)){
     advise(42,'tram','Check tracks before turning')
    }
   }
   if(state.reverse&&t<0&&t>-22&&(bike||q.crossing)&&Math.abs(r)<11){
    const lateral=Math.abs(r)-wide
    const coming=r*sa<0&&lateral<q.speed*as*3.1
    if(lateral<.42||coming){
     // The manual emergency guard uses this gap even at a crawl.
     const gap=-t-long-l-.98
     advise(96,'rear',bike?'Cyclist behind · Stop':'Crossing behind · Stop',gap)
     if(gap<best){best=gap;lead=q;pace=0}
    }
   }
   if(q.midblock&&t*forward>0&&t*forward<53&&q.crossing&&Math.abs(r)<12){
    const roadAhead=Math.abs(r)<wide+.72||r*sa<0
    if(roadAhead)advise(91,'person',state.reverse?'Crossing behind · Stop':'Person crossing · Slow down',Math.abs(t)-l-3.1)
   }
   if(!state.reverse){
    const space=t-l-long,side=Math.abs(r)-wide,level=t>=-long-l
    // Only on a shared carriageway. Parallel separated roads can be very
    // close on the map, so compare road identities before applying §20.
    if(q.bus&&q.station&&level&&space<65&&ac>.91){
     const e=q.path[0],same=e&&e.id===state.edge.id
     const ahead=e&&space>0&&state.path?.slice(1,4).some(m=>m.id===e.id)
     if((same||ahead)&&(ca>0||!e.one)){
      const hold=space>0&&ca>0
      if(q.hazards&&q.station==='approach'&&ca>0){
       advise(69,'bus','Bus hazards · Stay behind',hold?space-3:Infinity,q.speed)
       if(!state.assist&&t>0&&space<-.25&&speed>q.speed+.35&&side>0&&q.wasAhead&&!q.loggedStop){
        infraction='Passed a bus on hazards';q.loggedStop=true
       }
      }else if(q.hazards&&q.station==='boarding'){
       // 1.25 m/s is a conservative in-game walking speed, not a legal
       // numerical cutoff. Give approaching traffic time to slow as well.
       advise(80,'bus','Bus hazards · Walking pace',space-2,1.25)
       if(!state.assist&&space<0&&speed>2.45&&side>0&&!q.loggedStop){
        infraction='Too fast past a stopped bus';q.loggedStop=true
       }
      }else if(q.station==='leaving'&&ca>0){
       advise(73,'bus','Make room for the bus',hold&&r>=0?space-3:Infinity,q.speed)
      }else if(q.station==='boarding'){
       advise(45,'bus','Bus stop · Watch passengers',space-2,4.2)
      }else if(ca>0)advise(23,'bus','Bus pulling in · Slow down',space-2,6)
     }
    }
    if(q.bus&&(space>.4||t<0))q.wasAhead=t>0
    if(bike&&ca>.84&&t>=-10&&space<36){
     const same=q.e?.id===state.edge.id,following=same||q.prev===state.edge||state.path?.slice(1,4).includes(q.e)
     const straight=same&&as<.19&&q.s>7&&q.e.len-q.s>7
     // Allow for the mirrors beyond the nominal body width.
     const clearance=side-.115
     if(following&&t>0&&q.shared&&r>-w&&clearance<1.55){
      // A bike in the same roadway needs more space than a bike on an
      // adjacent track. Hold behind on a narrow road, including a bridge.
      advise(62,'bike','Stay back · Need 1.5 m to pass',space>0?space-3:Infinity,q.speed)
      if(!state.assist&&straight&&t<1.2&&speed>q.speed+.5&&clearance<1.5&&q.fromBehind){
       infraction='Close pass · cyclist';q.fromBehind=false
      }
      if(space>1)q.fromBehind=true
     }else if(following&&q.shared&&t>0&&r>-w)advise(30,'bike','Cyclist · Leave at least 1.5 m')
     if(q.busBike&&t>-5&&space<36)advise(82,'bike',q.passing?'Cyclist passing bus · Hold back':'Cyclist behind bus · Wait',space>0?space-3:Infinity,q.speed)
     if(t<=0)q.fromBehind=false
     if(following&&r>w&&r<7.3&&(state.signal===1||nextTurn<27)){
      // For a same-direction cyclist continuing straight across a planned
      // right turn, let the bike clear first. Do not trap a stationary
      // rider behind the car or replace the traffic-light controller.
      const approaching=nextTurn<25&&q.speed>.6&&t>-8&&t<nextTurn+1.5&&
         (nextTurn-t)/q.speed<Math.max(4,nextTurn/Math.max(2,speed)+2)
      if(t<18||approaching)advise(77,'bike','Turning right? Yield to bike',approaching?nextTurn-5:Infinity)
     }else if(r>w&&r<6.2&&t>-6&&t<2.8&&speed>.4)advise(19,'bike','Cyclist on your right')
    }
   }
   if(!state.reverse&&car&&!tram&&as>.54&&t>1&&t<48&&Math.abs(r)<18&&r*sa<0&&q.speed>.8){
    // When the approaches converge, read traffic from either side. Use
    // the actual conflict point, avoiding parallel service roads.
    const arrival=-r/(sa*q.speed),dist=t+arrival*q.speed*ca
    if(arrival<3.6&&dist>l&&dist<40&&Math.abs(dist/Math.max(3,speed)-arrival)<1.9)
     advise(57,'junction',r<0?'Junction · Traffic from left':'Junction · Traffic from right',dist-l-2.6,3.8)
   }
   const along=t*forward
   if(along<=0)continue
   const vx=q.speed*ca*forward,vy=q.speed*sa
   const gap=along-long-l
   const uTime=Math.min(2.4,Math.max(0,gap/Math.max(1.8,speed-vx)))
   const crossing=r*vy<0&&Math.abs(r+vy*uTime)<wide+.42&&Math.abs(sa)>.35
   const close=Math.abs(r)<wide+(car?.045:.28)
   if(!close&&!crossing)continue
   // The rectangular projection overestimates the width of a waiting bicycle.
   // Check its actual tyre/handlebar envelope before treating a rider beside
   // the vehicle as a longitudinal obstacle at a tight turn.
   if(bike&&q.waiting&&Math.abs(r)>w+.4+as*.9)continue
   if(q.kind==='person'&&!q.crossing)continue
   if(car&&ca<-.7&&Math.abs(r)>wide-.14)continue
   if(gap<best){
    best=gap;lead=q;pace=Math.max(0,vx)
   }
  }
  if(infraction)careType=infraction.includes('cyclist')?'bike':'bus'
  Object.assign(nearby,{left:a,right:b,lead,gap:best,speed:pace,coach,careType,careLimit,infraction,
   tramBell:transit.tramBell,tramDist:transit.tramDist})
  return best
 }
 function update(x,z,h,time,dt,level,state){
  const u=Math.floor(x/step),v=Math.floor(z/step)
  const keys=new Set()
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   let k=(u+a)*1000+v+b
   const near=Math.hypot((u+a+.5)*step-x,(v+b+.5)*step-z)<(mobile?505:672)
   if(near){keys.add(k);if(!loaded.has(k))load(k)}
  }
  for(const [k,g] of loaded)if(!keys.has(k)){scene.remove(g);g.children.forEach(o=>o.geometry.dispose());loaded.delete(k)}
  for(const l of land){l.object.visible=Math.hypot(l.x-x,l.z-z)<(l.object.name.toLowerCase().includes('turm')?2100:1250)}
  const local=junctions.update(x,z,time,state.env)
  people.update(x,z,h,time,dt,level,state,local,motorists)
  transit.update(x,z,h,time,dt,level,state,[...motorists.actors,...people.actors])
  motorists.update(x,z,h,time,dt,level,state,[...people.actors,...transit.actors])
  climate.update(x,z,h,time,dt,state.env)
  blocks?.update(state.env)
  return scan(x,z,h,state)
 }
 return {update,reset,phase,nearby,land,materials,smudge,people,motorists,junctions,transit,dispose(){
  junctions.dispose();people.dispose();motorists.dispose();transit.dispose();climate.dispose()
  sun.shadow.dispose()
  for(let m of Object.values(materials)){m.map?.dispose();m.dispose()}
 }}
}
window.makeBerlinCity=city
})()
