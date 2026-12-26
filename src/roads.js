;(()=>{
'use strict'
const {nodes:N,roads:R,names,origin,bounds}=BERLIN
const project=(lon,lat)=>[(lon-origin[0])*origin[2],(lat-origin[1])*origin[3]]
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const next=N.map(()=>[]),neighbours=N.map(()=>new Set()),links=[],cells=new Map()
const cell=(x,z)=>Math.floor(x/80)*1000+Math.floor(z/80)
const namesAt=new Array(N.length)
const places=[
 ['Alexanderplatz','Fernsehturm',1994,-533,966,.12,1961],
 ['Brandenburger Tor','Pariser Platz',-156,-31,1765,.74,1944],
 ['Tiergarten','Siegessäule',-2026,167,6993,.78,1173],
 ['Checkpoint Charlie','Friedrichstraße',703,954,5366,.24,1298],
 ['Zoologischer Garten','Hardenbergplatz',-3171,1018,3814,.25,3502],
 ['Museumsinsel','Berliner Dom',1423,-334,1594,.24,6752]
].map(([label,detail,x,z,start,ratio,end],id)=>({label,detail,x,z,start,ratio,end,id,target:R[end][0]}))
for(let j=0;j<R.length;j++){
 const [a,b,n,L,speed,rank,bridge]=R[j]
 const [x,z]=N[a],[X,Z]=N[b],len=Math.hypot(X-x,Z-z),angle=Math.atan2(Z-z,X-x)
 const lanes=Math.abs(L),one=L>0,w=lanes===1?4.7:Math.max(rank?7.2:6.8,lanes*(rank?3.48:3.26))
 const lane=one?(lanes===1?0:lanes%2===1?0:w/lanes*.5):w/lanes*.5
 const e={id:j,a,b,x,z,X,Z,n,name:names[n],lanes,speed,rank,bridge,len,w,one,lane,angle,dx:(X-x)/len,dz:(Z-z)/len,rev:false}
 links.push(e);next[a].push(e)
 if(!one){e.back={...e,a:b,b:a,x:X,z:Z,X:x,Z:z,dx:-e.dx,dz:-e.dz,angle:wrap(angle+Math.PI),rev:true};next[b].push(e.back)}
 neighbours[a].add(b);neighbours[b].add(a)
 if(e.name){namesAt[a]=e.name;namesAt[b]=e.name}
 for(let u=Math.floor((Math.min(x,X)-20)/80);u<=Math.floor((Math.max(x,X)+20)/80);u++)
 for(let v=Math.floor((Math.min(z,Z)-20)/80);v<=Math.floor((Math.max(z,Z)+20)/80);v++){
  const k=u*1000+v
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(e)
 }
}
function nearest(x,z,angle=null){
 let best=Infinity,item
 for(const e of cells.get(cell(x,z))||[]){
  const along=clamp((x-e.x)*e.dx+(z-e.z)*e.dz,0,e.len)
  const X=e.x+e.dx*along,Z=e.z+e.dz*along,d=Math.hypot(X-x,Z-z)
  let a=angle===null?0:Math.abs(wrap(e.angle-angle)),rev=!e.one&&a>Math.PI/2
  if(rev)a=Math.PI-a
  const cost=d+Math.min(a*1.1,2.1)
  if(cost<best){best=cost;item={edge:rev?e.back:e,s:rev?e.len-along:along,d,X,Z}}
 }
 return item
}
function options(e){
 const other=next[e.b].filter(q=>q.b!==e.a)
 return other.length?other:next[e.b]
}
// Dijkstra over directed street links. Penalise tight turns and surface changes.
function route(start,end){
 if(start.b===end)return []
 const dist=new Float64Array(N.length).fill(Infinity),prev=[],h=[]
 function push(pair){
  let j=h.length;h.push(pair)
  while(j>0){let a=(j-1)>>1;if(h[a][0]<=pair[0])break;h[j]=h[a];j=a}
  h[j]=pair
 }
 function pull(){
  const o=h[0],p=h.pop()
  if(h.length){let i=0
   while(i*2+1<h.length){
    let j=i*2+1;if(j+1<h.length&&h[j+1][0]<h[j][0])j++
    if(h[j][0]>=p[0])break
    h[i]=h[j];i=j
   }h[i]=p
  }
  return o
 }
 dist[start.b]=0;push([0,start])
 while(h.length){
  const [cost,e]=pull()
  if(e.b===end)break
  if(cost>dist[e.b])continue
  for(const q of next[e.b]){
   const angle=Math.abs(wrap(q.angle-e.angle))
   const t=cost+q.len*(1.15-.05*q.rank)+(q.b===e.a?1100:angle>2.05?55:angle>.56?12:0)+(e.n!==q.n?3.5:0)
   if(t<dist[q.b]){dist[q.b]=t;prev[q.b]=q;push([t,q])}
  }
 }
 const path=[]
 for(let j=end;j!==start.b&&prev[j];j=prev[j].a)path.push(prev[j])
 return path.reverse()
}
function position(e,s,lateral=e.lane){return [e.x+e.dx*s-e.dz*lateral,e.z+e.dz*s+e.dx*lateral]}
const length=(path,s=0)=>path.reduce((sum,e)=>sum+e.len,-s)
function guide(start,dest){
 const p=places[start],edge=links[p.start],s=edge.len*p.ratio
 const path=[edge,...(dest<0?[]:route(edge,places[dest].target))]
 return {edge,s,path,dist:length(path,s),point:position(edge,s)}
}
const distLabel=d=>d>=1000?(d/1000).toFixed(1)+' km':Math.max(0,Math.round(d))+' m'
const canvas=(w,h)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
let backdrop
function raster(){
 if(backdrop)return backdrop
 const [x,z,X,Z]=bounds,m=.42
 const img=canvas((X-x)*m,(Z-z)*m),ctx=img.getContext('2d')
 ctx.scale(m,m);ctx.translate(-x,-z)
 ctx.fillStyle='#192832';ctx.fillRect(x,z,X-x,Z-z)
 function shape(points){
  ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);ctx.closePath()
 }
 ctx.fillStyle='#224439'
 for(let p of BERLIN.parks){ctx.beginPath();shape(p);ctx.fill()}
 // Baked once at map resolution. Draw campuses as separate footprints,
 // preserving their height bands even at the tighter dashboard scale.
 const band=[[],[],[]]
 for(const [h,,outline] of BERLIN.buildings)band[h>29?2:h<11?0:1].push(outline)
 const small=window.BLOCKS
 if(small?.extra)for(let k=0;k<small.extra;k++){
  const row=small.footprints[k],outline=[]
  for(let i=4;i<row.length;i+=2)outline.push([row[i]*.1,row[i+1]*.1])
  band[0].push(outline)
 }
 ctx.strokeStyle='#1c2b35';ctx.lineWidth=1.6
 for(let j=0;j<3;j++){
  ctx.fillStyle=['#24343f','#2a3b47','#344651'][j]
  const outlines=band[j]
  for(let at=0;at<outlines.length;at+=200){
   ctx.beginPath()
   for(let p=at;p<Math.min(at+200,outlines.length);p++)shape(outlines[p])
   ctx.fill();ctx.stroke()
  }
 }
 ctx.fillStyle='#21576c'
 for(let p of BERLIN.water){ctx.beginPath();for(let ring of p)shape(ring);ctx.fill('evenodd')}
 ctx.lineCap=ctx.lineJoin='round'
 for(let i=0;i<4;i++){
  ctx.beginPath();for(const e of links)if(e.rank===i){ctx.moveTo(e.x,e.z);ctx.lineTo(e.X,e.Z)}
  ctx.strokeStyle=['#455761','#536977','#647983','#778c95'][i];ctx.lineWidth=[3.6,5.3,7,9][i];ctx.stroke()
 }
 return backdrop=img
}
// The overview shows the tram corridors. Keep the dashboard uncluttered
// and always draw the player's route above the tracks.
function drawTracks(ctx,x,z,w,h,d){
 const lines=window.TRACKS?.lines
 if(!lines?.length)return false
 ctx.save();ctx.beginPath()
 ctx.rect(bounds[0],bounds[1],bounds[2]-bounds[0],bounds[3]-bounds[1]);ctx.clip();ctx.beginPath()
 let visible=false
 const stops=[]
 for(const line of lines){
  ctx.moveTo(line[0][0],line[0][1])
  for(const [u,v,stop] of line){
   ctx.lineTo(u,v)
   if(Math.abs(x-u)<w*.5&&Math.abs(z-v)<h*.5){
    visible=true
    if(stop)stops.push([u,v])
   }
  }
 }
 if(visible){
  ctx.lineWidth=2/d;ctx.strokeStyle='#eda56cbf';ctx.stroke()
  ctx.beginPath()
  for(const [u,v] of stops){ctx.moveTo(u+3.4/d,v);ctx.arc(u,v,3.4/d,0,Math.PI*2)}
  ctx.fillStyle='#ffbc7b';ctx.fill()
 }
 ctx.restore()
 return visible
}
function drawMap(el,x,z,w,path,s,dir,large=false,target=-1,from=-1,backgroundOnly=false){
 const ctx=el.getContext('2d'),d=el.width/w,o=el.width/2,p=el.height/2
 const b=bounds
 ctx.fillStyle='#14232b';ctx.fillRect(0,0,el.width,el.height)
 ctx.save();ctx.translate(o,p);ctx.scale(d,d);ctx.translate(-x,-z)
 ctx.drawImage(raster(),b[0],b[1],b[2]-b[0],b[3]-b[1])
 if(backgroundOnly){ctx.restore();return}
 const tram=(large||w<330)&&drawTracks(ctx,x,z,w,el.height/d,d)
 if(path.length){
  ctx.lineJoin=ctx.lineCap='round'
  ctx.beginPath();ctx.moveTo(...position(path[0],s))
  for(let e of path)ctx.lineTo(e.X,e.Z)
  ctx.strokeStyle='#12211b';ctx.lineWidth=(large?12:10)/d;ctx.stroke()
  ctx.strokeStyle='#d3f579';ctx.lineWidth=(large?7:6)/d;ctx.stroke()
 }
 ctx.restore()
 if(tram&&w>4400){
  ctx.save()
  ctx.fillStyle='#11222df2';ctx.fillRect(10,10,152,42)
  ctx.strokeStyle='#efa96f';ctx.lineWidth=3
  ctx.beginPath();ctx.moveTo(24,31);ctx.lineTo(66,31);ctx.stroke()
  ctx.fillStyle='#ffbc7b';ctx.beginPath();ctx.arc(45,31,5,0,Math.PI*2);ctx.fill()
  ctx.fillStyle='#ffe0b6';ctx.font='bold 23px Manrope, sans-serif';ctx.textBaseline='middle'
  ctx.fillText('Tram',79,31)
  ctx.restore()
 }
 const labels=[],route=[]
 if(large&&path.length){
  // Sample the projected GPS line to put each label on the clearer side.
  let [u,v]=position(path[0],s)
  for(const e of path){
   const count=Math.ceil(Math.hypot(u-e.X,v-e.Z)*d/11)
   for(let j=1;j<=count;j++)route.push([o+d*(u+(e.X-u)*j/count-x),p+d*(v+(e.Z-v)*j/count-z)])
   u=e.X;v=e.Z
  }
 }
 for(const a of places){
  const aim=a.id===target,start=a.id===from
  const [mx,mz]=start&&path.length?position(path[0],s):aim&&path.length?N[path[path.length-1].b]:[a.x,a.z]
  const i=o+(mx-x)*d,j=p+(mz-z)*d
  if(!large&&!aim||a.id===6&&!aim||large&&(i<0||j<0||i>el.width||j>el.height))continue
  ctx.beginPath();ctx.arc(i,j,large?11:8,0,Math.PI*2);ctx.fillStyle=aim?'#d3f579':start?'#63dcff':'#e8eff5';ctx.fill();ctx.strokeStyle='#111f28';ctx.lineWidth=4;ctx.stroke()
  if(large){
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='bold 24px Manrope, sans-serif';ctx.lineWidth=7;ctx.lineJoin='round'
   const name=a.id===6?'Pinned stop':a.label,span=ctx.measureText(name).width*.5+12
   const x0=clamp(i+(a.id===5?-26:0),span,el.width-span)
   const preferred=[start?32:-29,-30,-30,38,38,39,j<70?40:-32][a.id]||-32
   let best=Infinity,at
   for(const [u,v] of [[x0,j+preferred],[x0,j-preferred],[i-span-17,j],[i+span+17,j]]){
    let cost=u<span||u>el.width-span||v<21||v>el.height-21?100:0
    if(tram&&w>4400&&u-span<169&&v<74)cost+=25
    if(u+span>el.width-285&&v>el.height-43)cost+=25
    for(const [px,pz] of route)if(Math.abs(px-u)<span&&Math.abs(pz-v)<19)cost++
    for(const [lx,lz,W] of labels)if(Math.abs(lx-u)<W+span&&Math.abs(lz-v)<34)cost+=90
    if(cost<best){best=cost;at=[u,v,span];if(!cost)break}
   }
   labels.push(at)
   ctx.strokeText(name,at[0],at[1]);ctx.fillText(name,at[0],at[1])
  }
 }
 if(!large){
  ctx.save();ctx.translate(o,p);ctx.rotate(dir)
  ctx.fillStyle='#fafdfd';ctx.strokeStyle='#15223a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(-13,-12);ctx.lineTo(-8,0);ctx.lineTo(-13,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
 }
}
const credit='<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>'
// The overview uses the same fixed scale as drawMap. Pins snap to a road node.
function allowPin(canvas,select,change){
 canvas.title='Choose a landmark or pin a street'
 canvas.style.cursor='crosshair'
 canvas.onclick=ev=>{
  const r=canvas.getBoundingClientRect()
  const x=(ev.clientX-r.left-r.width/2)*7700/r.width-455,z=(ev.clientY-r.top-r.height/2)*7700/r.width+130
  let best=Infinity,index=0
  for(let i=0;i<places.length&&i<6;i++){
   const a=places[i]
   if(select.querySelector('option[value="'+i+'"]')?.disabled)continue
   const d=Math.min(Math.hypot(x-a.x,z-a.z),Math.hypot(x-N[a.target][0],z-N[a.target][1]))
   if(d<best){best=d;index=i}
  }
  if(best<clamp(14*7700/r.width,85,200)){select.value=index;change();return}
  let choice=0;best=Infinity
  for(let i=0;i<N.length;i++){
   const d=(N[i][0]-x)**2+(N[i][1]-z)**2
   if(d<best){choice=i;best=d}
  }
  const [X,Z]=N[choice],label=namesAt[choice]||'Pinned street'
  places[6]={id:6,x:X,z:Z,label,detail:'Pinned stop',target:choice}
  let opt=select.querySelector('option[value="6"]')
  if(!opt){opt=document.createElement('option');opt.value=6;select.appendChild(opt)}
  opt.textContent='Pin · '+label;select.value=6;change()
 }
}
window.BerlinRoads={allowPin,N,links,next,neighbours,places,nearest,options,route,position,length,guide,distLabel,canvas,drawMap,project,clamp,wrap,credit,namesAt}
})()
