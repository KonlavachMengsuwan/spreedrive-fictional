/* Footprints, heights, roof shapes and street-facing details for the Berlin map.
   Additional map data © OpenStreetMap contributors (ODbL 1.0).
   The ground floors, apartments and trim are original architectural studies. */
;(()=>{
'use strict'
const {abs,min,max,round,floor,hypot}=Math
const plaster=['#f1e8d8','#fff8ee','#e3c894','#c5ccbe','#cdcfca','#e9c6a9','#f6dfc4','#efede3','#e6dbb9','#d5d4cb','#d0d5c9']
const panels=['#b9e3ea','#f6f7f0','#b1cbc7','#e8d2be','#c9e6ff','#f0dfa9']
const metal=['#555958','#998570','#ece9df','#e3dfd9','#8b8c89','#d2d5ce','#e8e4da','#f7f5ea','#938574','#dbe1de','#758392']
const cornice=['#e6decb','#f2edd9','#dfcfb3','#e0dcd1']
const tile=['#9c5342','#6e6c6d','#87473e','#51555c','#796052','#615d5a']
const awnings=['#bd4b36','#27665b','#315671','#de9e3b','#7a3a47','#355849']
const shopTint=['#f6eaec','#fff6da','#bde5f0','#c6eee1','#f8eaca']
function decor(texture,mobile){
 const map=texture('portals',mobile?512:1024,mobile?512:1024,(c,w,h)=>{
  c.scale(w/1024,h/1024)
  const r=(colour,x,y,w,h)=>{c.fillStyle=colour;c.fillRect(x,y,w,h)}
  const grad=(x,y,w,h,...cols)=>{
   const g=c.createLinearGradient(x,y,x,y+h)
   cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));r(g,x,y,w,h)
  }
  // Four recessed entries, with glazed transoms, intercom, mail slots and lit lobby.
  for(let j=0;j<4;j++){
   c.save();c.translate(j*256,0)
   const paint=['#365952','#713a2e','#394355','#6c7163'][j],pale=['#ece4d7','#fcdec1','#a8b5bd','#f2e5d7'][j]
   r('#35343a',0,0,256,512);r(pale,3,7,250,503)
   for(let y=0;y<510;y+=70)r('#302e301c',4,y,248,3)
   r('#433934',16,22,224,489);r('#232324',25,31,206,479)
   r(paint,31,48,192,456)
   grad(38,56,178,61,'#232a30','#86684a','#ffc878')
   for(let x=45;x<204;x+=30)r(paint,x,53,6,66)
   for(const x of [38,132]){
    grad(x,132,84,252,'#313b44','#9a7660','#544337','#163042')
    r('#e2f5ff3d',x+2,138,52,242)
    for(let i=0;i<4;i++)r('#f3e7d8aa',x+7,313+i*15,71,2)
    if(j!==2){
     r(paint,x+39,131,5,254)
     for(let i=0;i<2;i++)r(paint,x,217+i*85,86,5)
    }
    r('#0004',x,395,84,91);r(paint,x+7,399,71,81);r('#fff1',x+7,399,71,4)
    r('#dfc284',x+(x<100?74:6),288,5,54)
   }
   r('#171b22',225,240,21,54);for(let y=244;y<292;y+=9)r('#d7d3bf',229,y,12,4)
   grad(21,30,216,60,'#131418ab','#13141800')
   r('#a79a89',7,492,242,22);r('#c6bcab',5,492,246,5)
   c.restore()
  }
  // One quad per forged balustrade. Openwork leaves the windows behind it visible.
  for(let i=0;i<=36;i++){
   const x=i*1024/36
   r('#344350',x,528,i%6===0?9:5,191);r('#899395',x,529,2,188)
   if(i%3===0){r('#273743',x+7,600,17,26);r('#636f70',x+8,601,15,2)}
  }
  for(const y of [521,557,694,714]){r('#23323b',0,y,1024,10);r('#889296',0,y,1024,3)}
  for(const x of [154,418,697]){
   r('#723522',x,650,138,56);r('#bf6648',x-4,642,146,12)
   for(let j=0;j<32;j++){
    const u=x+6+(j*47%128),v=638-(j*37%38)
    r(j%2?'#344625':'#476329',u,v,9,646-v)
    if(j%3===1)r(j%2?'#de492b':'#f99260',u,v-3,10,9)
   }
  }
  r('#fff6de',0,742,1024,282)
  for(let x=0;x<1024;x+=128)r('#fff',x,742,62,282)
  for(let x=0;x<1024;x+=128)r('#807878',x+62,742,66,282)
  grad(0,742,1024,282,'#3f292750','#8b8f8c00','#ffe2d726')
 }).map
 return new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true,map,alphaTest:.47})
}
function blocks({materials,mobile,texture}){
 const meta=window.BLOCKS||{},heights=meta.height||{},lift=meta.lift||{},profile=meta.features||[]
 const buildings=BERLIN.buildings.map(([height,style,p],i)=>[
  heights[i]||height,style,p,lift[i]||0,profile[i]||0,i])
 for(const row of meta.footprints||[]){
  const p=[]
  for(let i=4;i<row.length;i+=2)p.push([row[i]*.1,row[i+1]*.1])
  buildings.push([row[0]*.1,row[1],p,row[2]*.1,row[3],buildings.length])
 }
 materials.wallStreet=decor(texture,mobile)
 // Pale sky and concrete reflections keep curtain walls legible in shade.
 materials.wall2.color.multiplyScalar(1.38)
 const nearest=BerlinRoads.nearest
 function draw(batch,b){
  const [h,style,points,base,tag,id]=b
  if(h<=base+.08)return
  let seed=Math.imul(id+1,1580030173)
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=a=>a[floor(rng()*a.length)]
  let type=style||pick([0,1,1,2,3,4])
  if(type===1&&rng()<.35)type=0
  if(h>40)type=2
  const family=(id*7)%11,commercial=type===2
  // Alternate masonry, ribbon windows and full-height glazing along commercial streets.
  if(commercial&&h<=64)type=[0,2,4,2,2,2,1,2,4,2,2][family]
  if(tag>=10)type=tag>=20?2:3
  const tone=pick(type===2?panels:plaster),rim=pick(cornice),roof=pick(tile)
  const n=points.length,y0=base||-.15
  let area=0,cx=0,cz=0,axis=0,longest=0
  for(let i=0;i<n;i++){
   const [x,z]=points[i],[X,Z]=points[(i+1)%n],d=hypot(X-x,Z-z)
   area+=x*Z-z*X;cx+=x;cz+=z
   if(d>longest){longest=d;axis=i}
  }
  if(!area)return
  cx/=n;cz/=n
  const orient=area>0?-1:1,canopy=style===5
  const arc=tag%10
  // The mapped height includes the roof. Keep the ridge there, with an eave below.
  let pitch=!canopy&&h-y0>=6&&n<=10&&abs(area)>65&&
   (arc>1||(!arc&&type<2&&rng()<.45))?min(arc===3?8:3.3,(h-y0)*.24):0
  if(pitch)for(let i=0;i<n;i++){
   const [x,z]=points[i],[X,Z]=points[(i+1)%n]
   if(((X-x)*(cz-z)-(Z-z)*(cx-x))*orient>.1){pitch=0;break}
  }
  const cap=h-pitch,facade=h-y0<3?'trim':'wall'+type
  if(!pitch)batch.poly('trim',points,h,canopy?'#51626a':type===2?'#838689':'#726f6c')
  // Roof machinery and recessed sky lounges add a skyline at low viewing angles.
  if(!pitch&&commercial&&h>17&&abs(area)>490&&n<=15){
   const angle=Math.atan2(points[axis][1]-points[(axis+1)%n][1],points[axis][0]-points[(axis+1)%n][0])
   const width=min(14,longest*.46),depth=min(7,abs(area)*.13/longest)
   const top=h>=54?2.45:1.55
   if(depth>2){
    batch.bar(cx,h,cz,width,top,depth,'#606d71',angle)
    batch.bar(cx,h+top,cz,width+.24,.19,depth+.2,metal[family],angle)
    if(!mobile&&id%3===0)batch.bar(cx,h+top+.19,cz,.095,3.8,.095,'#798488')
   }
  }
  if(base>0)batch.poly('trim',points,base,'#535459')
  // Project each roof edge onto a shorter ridge for hipped street roofs.
  const [a,d]=points[axis],[A,D]=points[(axis+1)%n],dx=(A-a)/longest,dz=(D-d)/longest
  function crown(x,z){
   const f=arc===3?0:((x-cx)*dx+(z-cz)*dz)*.63
   return [cx+f*dx,h,cz+f*dz]
  }
  let doors=false
  for(let i=0;i<n;i++){
   let [x,z]=points[i],[X,Z]=points[(i+1)%n]
   const length=hypot(X-x,Z-z)
   if(length<.1)continue
   if(canopy){
    batch.quad('trim',[x,base,z,X,base,Z,X,h,Z,x,h,z],1,1,'#9b9e9c')
    if(n<=8||i%3===0)batch.bar(.94*x+.06*cx,0,.94*z+.06*cz,.21,base,.21,'#485862')
    continue
   }
   if(pitch)batch.quad('trim',[x,cap,z,X,cap,Z,...crown(X,Z),...crown(x,z)],1,1,roof)
   const tx=(X-x)/length,tz=(Z-z)/length,nx=-tz*orient,nz=tx*orient
   function quad(k,u,v,y,Y,l,r,c,U=1,V=1,v0=0){
    const x1=x+tx*u,z1=z+tz*u,x2=x+tx*v,z2=z+tz*v
    batch.quad(k,[x1+nx*l,y,z1+nz*l,x2+nx*l,y,z2+nz*l,x2+nx*r,Y,z2+nz*r,x1+nx*r,Y,z1+nz*r],U,V,c,v0)
   }
   let front=false,room=0
   if(!base&&length>=5.2){
    const mx=(x+X)*.5,mz=(z+Z)*.5
    const q=nearest(mx,mz)
    if(q){
     room=q.d-q.edge.w/2
     front=room>1&&room<38&&((q.X-mx)*nx+(q.Z-mz)*nz)>q.d*.66
    }
   }
   const shop=front&&cap>7.5&&length>7&&type!==4&&type!==3&&rng()<(commercial?.88:.37)
   const ground=shop?3.9:y0
   const bays=max(1,round(length/(type===2?2.45:3.25))),floors=max(1,round((cap-ground)/3.45))
   quad(length<1.6?'trim':facade,0,length,ground,cap,0,0,tone,bays/4,floors/3)
   const level=(cap-ground)/floors
   // Architectural fins and spandrels in the same batched trim geometry as the roofs.
   if(type===2&&length>=4.8&&floors>1){
    const c=metal[family]
    if(family%2===1&&length>7){
     const every=max(1,Math.ceil(bays/(mobile?10:17)))
     const span=family===7?.44:.24
     for(let j=0;j<bays;j+=every){
      const u=length*j/bays
      quad('trim',u,u+span,ground,cap,.11,.11,c)
      if(!mobile&&front)quad('trim',u+span,u+span,ground,cap,0,.11,'#484e4d')
     }
    }
    const step=max(family===7?4:family%2?2:1,Math.ceil(floors/(mobile?7:12)))
    for(let k=step;k<floors;k+=step){
     const y=ground+k*level,w=family===7?.65:.27
     quad('trim',0,length,y-w,y+.1,.036,.036,c)
    }
    quad('trim',0,length,cap-.66,cap+.04,.07,.07,c)
    if(!shop&&ground<.1)quad('trim',0,length,-.1,.42,.045,.045,c)
   }
   if(!front)continue
   // Street-side relief shares the ordinary building batches and streams with them.
   if(cap>6){
    quad('trim',0,length,cap-.32,cap+.11,.12,.12,rim)
    quad('trim',0,length,cap-.32,cap-.32,.01,.12,'#8b8679')
    quad('trim',0,length,cap+.11,cap+.11,0,.12,roof)
   }
   if(shop){
    const j=floor(rng()*6),count=max(1,round(length/17))
    quad('shops',0,length,y0,ground,0,0,pick(shopTint),orient*count,.16,j/6+.003)
    // Projected canvas shop shades and a slim valance.
    if(room>3&&rng()<.72){
     const paint=pick(awnings)
     for(let k=0;k<count;k++){
      const u=length*(k+.07)/count,v=length*(k+.93)/count
      quad('wallStreet',u,v,2.7,3.05,1.14,.02,paint,1,.26,.004)
      quad('wallStreet',u,v,2.51,2.7,1.14,1.14,paint,1,.05,.004)
      quad('trim',u,v,2.49,2.53,1.15,1.15,rim)
     }
    }
   }else if(!doors&&cap>3.1){
    const height=min(3.35,level-.12),w=min(1.13,.42*length/bays),u=length/bays*(floor((bays-1)/2)+.5)
    const col=floor(rng()*4)*.25
    batch.face('wallStreet',[u-w,u+w,u+w,u-w].flatMap((t,j)=>[
     x+tx*t+nx*.053,j<2?-.096:height,z+tz*t+nz*.053]),[0,1,2,0,2,3],
     [col+.002,.502,col+.248,.502,col+.248,.998,col+.002,.998])
    quad('trim',u-w-.1,u+w+.1,height-.08,height,.32,.32,rim)
    quad('trim',u-w-.1,u+w+.1,height,height,0,.32,rim)
    quad('trim',0,length,-.14,.22,.036,.036,'#807870')
    doors=true
   }
   if(!commercial&&type<2&&room>2.65&&floors>2&&length>8&&length<54&&rng()<.51){
    const w=length/bays*.84
    for(const j of (bays>6&&!mobile?[1,bays-1]:[floor(bays/2)])){
     const u=length*j/bays-w,v=u+2*w
     for(let k=1;k<min(floors,mobile?4:6);k++){
      const y=ground+level*k+.04
      quad('trim',u,v,y,y,.02,1.07,rim)
      quad('trim',u,v,y-.18,y,1.07,1.07,rim)
      quad('wallStreet',u,v,y,y+.98,1.02,1.02,null,1,.199,.295)
      if(!mobile)for(let t of [u,v])quad('trim',t-.03,t+.03,y+.93,y+.93,.02,1.04,'#374750')
     }
    }
   }
  }
 }
 return {buildings,draw,update(env){
  materials.wallStreet.emissive.set('#15151c').multiplyScalar(env?.night||0)
 }}
}
window.berlinBlocks=blocks
})()
