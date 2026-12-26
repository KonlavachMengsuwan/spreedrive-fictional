/* SpreeDrive — original simulator instruments and centre displays.
   All gauges use live driving inputs. No inferred RPM, range, charge or fuel readings. */
;(()=>{
'use strict'
const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
const ink='#070c14',white='#f6fbff',muted='#a9bace',green='#4ff9a3',red='#ff5a4a',amber='#ffb764'
const clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
const distance=m=>m>=1000?(m/1000).toFixed(2)+' km':Math.floor(m)+' m'
function surface(w,h,ratio){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=Math.round(w/ratio)
 const W=h*ratio,H=h,c=canvas.getContext('2d',{alpha:false})
 c.scale(w/W,canvas.height/H)
 const texture=new THREE.CanvasTexture(canvas)
 texture.colorSpace=THREE.SRGBColorSpace
 texture.anisotropy=4
 texture.generateMipmaps=true
 texture.minFilter=THREE.LinearMipmapLinearFilter
 const col=(x,y,X,Y,...colors)=>{
  const g=c.createLinearGradient(x,y,X,Y)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function fill(color){c.fillStyle=color;c.fill()}
 function stroke(color,width=1){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function box(x,y,w,h,color,r=0){
  if(w<=0||h<=0)return
  if(r>0){c.beginPath();c.roundRect(x,y,w,h,r);fill(color)}
  else{c.fillStyle=color;c.fillRect(x,y,w,h)}
 }
 function label(t,x,y,size,color=white,weight=700,align='center',max=W){
  c.font=weight+' '+size+'px Manrope,Arial,sans-serif'
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
  c.fillText(String(t),x,y,max)
 }
 function path(pts,color,width=0){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  if(width)stroke(color,width);else{c.closePath();fill(color)}
 }
 function ring(x,y,r,color,width=0,start=0,end=tau){
  if(r<=0||end<=start)return
  c.beginPath();c.arc(x,y,r,start,end)
  if(width)stroke(color,width);else fill(color)
 }
 function at(x,y,k,fn,angle=0){c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);fn();c.restore()}
 function sign(x,y,r,n){
  if(!n)return
  ring(x,y,r,white);ring(x,y,r*.849,'#f73337',r*.248)
  label(n,x,y+r*.018,r*.96,ink,800,'center',r*1.35)
 }
 function arrow(x,y,d,b,color=green){
  if(!b)return
  at(x,y,1,()=>{c.scale(d,1);c.shadowBlur=14;c.shadowColor=color;path([18,0,0,-15,0,-7,-17,-7,-17,7,0,7,0,15],color)})
 }
 function turn(x,y,d,k,color){
  at(x,y,k,()=>{
   c.lineCap=c.lineJoin='round'
   if(!d){path([0,17,0,-16,-13,-3,0,-16,13,-3],color,6);return}
   c.scale(d,1);path([-11,17,-11,-6,16,-6,6,-16,16,-6,6,4],color,6)
  })
 }
 return {c,canvas,texture,W,H,col,box,ring,label,path,at,sign,arrow,turn}
}
function displayCluster(a,profile,spec,accent){
 const {c,W,H,col,box,ring,label,path,at,sign,arrow}=a
 const X=W/2,kind=profile.cluster||'twin',loadBar=spec.body==='van'||spec.body==='mpv'||spec.body==='suv'
 const hud=profile.hud||W/H>4.5
 const sweep=profile.layout==='panorama'||spec.body==='estate',marks=spec.body==='coupe'||profile.layout==='integrated'&&!sweep
 const step=(x,y,w,h,value,color,n=18)=>{
  const gap=3
  for(let i=0;i<n;i++)box(x+w*i/n,y,w/n-gap,h,i<Math.ceil(value*n)?color:'#303c4b',2)
 }
 const drive=(x,y,n,font=31)=>label(n?'R':'D',x,y,font,n?amber:green,800)
 function digits(s,x,y,size,max=W){
  const over=s.limit>0&&s.speed>s.limit
  label(s.speed,x,y,size,over?'#ff785f':white,800,'center',max)
 }
 function lane(s,x,y,k){
  at(x,y,k,()=>{
   const base=col(0,-95,0,90,'#84cbff00','#3b5f7566','#395d8b15')
   path([-145,95,-16,-90,16,-90,145,95],base)
   for(const side of [-1,1]){
    path([side*27,-68,side*134,93],accent+'94',3)
    for(let i=0;i<5;i++){
      const pct=((i+s.trip*.11)%5)/5
      const t=pct*pct,u=Math.min(1,t+.04+.068*t)
      path([side*(16+t*81),-73+169*t,side*(16+u*81),-73+169*u],white,1.3+4*t)
    }
   }
   at(0,32,.89,()=>{
    box(-48,-24,96,60,'#0a111c',19)
    path([-43,10,-37,-20,-28,-36,28,-36,37,-20,43,10],col(0,-36,0,10,'#ecfbff','#6b7b92','#202d42'))
    path([-32,-16,-26,-30,26,-30,32,-16],col(0,-30,0,-16,'#46617d','#101a28'))
    box(-44,-14,88,37,col(0,-14,0,25,'#c9d8e6','#607488','#232e40'),9)
    box(-41,-7,82,9,'#171d25',3)
    for(const d of [-1,1])box(d*33-7,-11,14,18,s.brake>.03?'#ff8378':'#e73840',4)
    box(-13,8,26,8,'#e1e9fa',1.8)
   },s.angle*.33)
  })
 }
 // Keep the precision marks and bezels in a static layer; only the needles move.
 const backdrop=document.createElement('canvas')
 backdrop.width=a.canvas.width;backdrop.height=a.canvas.height
 const gaugeSpan=1.48*pi,start=pi*.76
 const dialW=Math.min(W*.174,133)
 const lx=X-W*.302,rx=X+W*.302,cy=H*.507
 const analog=kind==='dials',digital=kind==='twin'
 function dial(x,isSpeed){
  at(x,cy,dialW/130,()=>{
   const full=c.createRadialGradient(0,-12,8,0,0,130)
   full.addColorStop(0,analog?'#26303b':'#1a304a');full.addColorStop(.71,'#111a26');full.addColorStop(1,'#050a0e')
   ring(0,0,130,full)
   if(analog){
    ring(0,0,130,col(0,-130,0,130,'#fcfcff','#63707d','#121a25','#a9b2b9'),7)
    ring(0,0,124,'#536171',2)
   }else{
    ring(0,0,127,'#475873',1.5)
    ring(0,0,121,accent+'44',10,start,start+gaugeSpan)
    ring(0,0,119,accent,2,start,start+gaugeSpan)
    ring(0,0,79,'#475c6e',1)
   }
   const count=isSpeed?8:6
   for(let j=0;j<=count*5;j++){
    const u=j/(count*5),theta=start+u*gaugeSpan,p=cos(theta),q=sin(theta)
    const major=j%5===0,outer=analog?117:112,inner=outer-(major?14:7)
    const tint=!isSpeed&&u<.33?red:major?white:'#9fb3cc'
    path([p*inner,q*inner,p*outer,q*outer],tint,major?3.3:1.55)
    if(major){
     const n=isSpeed?j*4:j<10?['100','50'][j/5]:j===10?'0':(j-10)*5
     label(n,p*85,q*85,18,tint,700)

    }
   }
   if(!isSpeed){
     ring(0,0,120,red,4,start,start+gaugeSpan*.331)
     label('PEDAL',0,42,16,muted)
   }else label('km/h',0,50,18,muted)
   if(!analog){
    ring(0,0,71,col(0,-71,0,71,'#a8def019','#58a4ff03','#87e4fc19'))
    if(sweep)ring(0,0,114,accent+'55',6,start,start+gaugeSpan)
    if(marks)for(let k=0;k<6;k++)ring(0,0,115,accent,2,start+gaugeSpan*(.786+k*.034),start+gaugeSpan*(.802+k*.034))
   }
  })
 }
 function needle(x,value){
  at(x,cy,dialW/130,()=>{
   const t=start+clamp(value)*gaugeSpan
   if(!analog)ring(0,0,121,accent,7,start,t)
   at(0,0,1,()=>{
    c.shadowBlur=7;c.shadowColor=analog?red:accent
    path([-10,-4,115,-1,116,1,-10,4],analog?red:accent)
    path([15,-1,115,0,15,1],white)
   },t)
   ring(0,0,13,col(0,-11,0,11,'#758da4','#1d2632'))
   ring(0,0,9,'#121822')
  })
 }
 if(kind!=='none'){
  box(0,0,W,H,col(0,0,0,H,'#0a111e','#07101e','#04060a'))
  if(analog||digital){
   if(sweep&&digital){
    box(0,0,W,H,col(0,0,0,H,'#061123','#0e2446','#040d19'))
    for(let i=0;i<5;i++){
      const y=H*.819+i*6
      for(const d of [-1,1])path([X+d*X,y-38,X+d*(rx-X-48),y,X+d*75,y-3],i===0?accent+'c4':accent+'3d',2)
    }
   }else if(marks){
    for(const d of [-1,1])path([X+d*171,14,X+d*86,46,X+d*86,230,X+d*169,298],'#4291b942',4)
   }
   dial(lx,false);dial(rx,true)
   box(X-59,H*.735,118,2,'#48627b')
  }else if(kind==='retro'){
   box(0,0,W,H,col(0,0,W,H,'#111527','#102745','#17132d'))
   for(let j=0;j<14;j++)path([W*.45,H-j*19,W*.6,H*.64-j*11,W,H*.64-j*11],'#668ac729',2)
   for(let j=0;j<16;j++)path([W*.37+j*W*.041,H,W*.58+j*W*.025,0],'#668ac721',2)
   for(let i=0;i<4;i++)path([W*.04+i*20,42,W*.04+15+i*20,42,W*.04+i*20,65,W*.04-15+i*20,65],i===3?white:accent)
  }else if(kind==='pilot'){
   for(const d of [-1,1])for(let i=0;i<3;i++){
    const x=X+d*W*(.447-.017*i)
    path([x-d*112,48,x,75,x-d*98,261],i===2?accent:'#344c61',i===2?5:3)
   }
   path([X-88,22,X-56,43,X+56,43,X+88,22],'#7293ac',2)
  }else if(kind==='pano'){
   box(0,0,W,H,col(0,0,W,H,'#0a1326','#163459','#0b1831','#061526'))
   for(const d of [-1,1])for(let i=0;i<5;i++)path([X+d*W*.49,H*.825-i*18,X+d*W*.332,H*.182-i*5,X+d*W*.15,H*.182-i*5],i===0?accent:'#8cbccd39',2)
  }
  backdrop.getContext('2d').drawImage(a.canvas,0,0)
 }
 return function draw(s){
  if(kind==='none')return
  c.drawImage(backdrop,0,0,W,H)
  const brake=clamp(s.brake),push=clamp(s.throttle)
  const t=distance(s.trip)
  if(hud){
   box(0,0,W,H,'#02080c')
   label(t,W*.063,165,65,muted,700,'left',W*.178)
   sign(W*.311,155,72,s.limit)
   digits(s,X,140,188,W*.221)
   label('km/h',X,261,40,muted)
   drive(W*.697,154,s.reverse,126)
   label(s.road,W*.947,158,51,white,750,'right',W*.171)
   box(W*.053,271,W*.165,14,'#2d363e')
   box(W*.053,271,W*.165*push,14,accent)
   box(W*.782,271,W*.165,14,'#2d363e')
   box(W*.782,271,W*.165*brake,14,red)
  }else if(analog||digital){
   needle(lx,brake>.02?(1-brake)/3:(1+2*push)/3)
   needle(rx,s.speed/160)
   label(Math.round(100*Math.max(brake,push))+'%',lx,cy+dialW*.506,dialW*.143,brake>.03?red:accent)
   if(brake>.03)label('BRAKE',lx,cy+dialW*.78,dialW*.12,red,800)
   if(s.limit)sign(X-25,58,24,s.limit)
   drive(s.limit?X+25:X,58,s.reverse,36)
   digits(s,X,136,104,W*.219)
   label('km/h',X,204,23,muted)
   label(t,X,269,21,muted)
  }else if(kind==='retro'){
   const k=W*.246
   digits(s,k,142,151,W*.353)
   label('km/h',k,226,25,muted)
   drive(W*.474,105,s.reverse,38)
   sign(W*.474,163,26,s.limit)
   lane(s,W*.745,138,Math.min(1,W/752))
   step(W*.051,261,W*.38,19,brake>.03?brake:push,brake>.03?red:accent,21)
   label(brake>.03?'BRAKE':'DRIVE',W*.051,298,15,muted,800,'left')
   label(t,W*.421,298,16,white,700,'right')
   label(s.road,W*.74,270,24,white,750,'center',W*.41)
  }else if(kind==='pilot'){
   for(const d of [-1,1])for(let i=0;i<19;i++){
    const x=X+d*(W*.383-i*4.63),y=81+i*9.1
    const u=d<0?s.speed/160:Math.max(push,brake)
    path([x,y,x-d*41,y+1,x-d*45,y+7,x-d*4,y+6],i>=19-u*19?d>0&&brake>.03?red:accent:'#31445c')
   }
   digits(s,X,126,126,W*.32);label('km/h',X,205,23,muted)
   sign(X-W*.205,150,30,s.limit);drive(X+W*.205,149,s.reverse,44)
   label(t,X,265,24,white)
   label('km/h',W*.152,26,18,muted);label(brake>.03?'BRAKE':'DRIVE',W*.846,26,18,muted)
  }else if(kind==='pano'){
   digits(s,W*.256,145,113,W*.222)
   label('km/h',W*.256,218,23,muted)
   lane(s,X,151,Math.min(.83,W/935))
   drive(W*.742,135,s.reverse,76)
   label(t,W*.742,217,23,white)
   sign(X,56,25,s.limit)
   step(W*.071,269,W*.3,11,brake,red)
   step(W*.629,269,W*.3,11,push,accent)
   label('BRAKE',W*.071,295,15,muted,800,'left')
   label('DRIVE',W*.929,295,15,muted,800,'right')
  }else{
   if(loadBar)step(W*.075,60,W*.85,20,brake>.03?brake:push,brake>.03?red:accent,26)
   digits(s,X,loadBar?147:129,128,W*.35)
   label('km/h',X,loadBar?232:216,25,muted)
   sign(W*.196,146,40,s.limit);drive(W*.805,147,s.reverse,67)
   box(W*.08,256,W*.84,2,'#30445b')
   label(t,W*.085,282,23,white,700,'left')
   label(s.road,W*.915,282,22,muted,700,'right',W*.56)
  }
  const signalY=analog||digital?55:kind==='retro'?59:kind==='pano'?64:30
  arrow(X-W*.103,signalY,-1,s.left);arrow(X+W*.103,signalY,1,s.right)
  a.texture.needsUpdate=true
 }
}
function displayMedia(a,profile,spec,accent){
 const {c,W,H,col,box,ring,label,path,at,sign,arrow,turn}=a
 const X=W*.5,round=profile.media==='round',portrait=profile.media==='portrait',radio=profile.media==='radio'
 const centre=profile.cluster==='none'||round,short=W/H<=1.17
 const top=centre?H*(round?.319:.278):radio?H*.07:H*.135
 const bottom=H*(round?.788:radio?.764:.812)
 const band=bottom-top
 const pad=round?W*.089:W*.033
 const val=(value,suffix)=>+value>0?Number(value).toFixed(2)+suffix:'—'
 const brand=String(spec.brand||'SpreeDrive'),model=String(spec.model||'')
 const vehicle=(brand+' '+model).trim()
 const tabNames=['Navigation','Handling','Vehicle']
 function tabs(current){
  const y=round?H*.843:(H+bottom)*.5
  const gap=W*(round?.179:radio?.29:.294)
  const k=round?1.13:radio?.961:short?1.06:1.21
  if(!round)box(pad,bottom+1,W-2*pad,1,'#577188')
  for(let i=0;i<3;i++){
   const x=X+(i-1)*gap,active=i===current,color=active?accent:'#a8b8c5'
   box(x-gap*.463,y-21*k,gap*.926,42*k,active?accent+'22':'#00000000',21*k)
   if(active&&!round)box(x-gap*.22,bottom+1,gap*.44,3.8,accent,2)
   const txt=round?'':tabNames[i]
   const ix=x-(txt?gap*.309:0)
   at(ix,y,short&&!round?Math.min(k,gap/166):k,()=>{
    c.lineJoin=c.lineCap='round'
    if(i===0)path([-11,12,0,-13,11,12,0,6],color)
    if(i===1){
      ring(0,0,12,color,3);ring(0,0,3.4,color)
      path([-11,-3,0,0,11,-3],color,3);path([0,0,0,11],color,3)
    }
    if(i===2){
     path([-13,6,-13,-2,-9,-9,9,-9,13,-2,13,6,-13,6],color,2.7)
     path([-11,-2,11,-2],color,2.7)
     for(const d of [-1,1]){box(d*9-1.6,6,3.2,5,color,1);ring(d*8,2,1.8,color)}
    }
   })
   if(txt)label(txt,x+gap*.108,y,Math.min(27,gap*.139),active?white:muted,active?800:650,'center',gap*.606)
  }
 }
 function header(s){
  if(centre){
   const y=H*(round?.186:.118)
   const size=H*(round?.17:.176)
   if(round){
    ring(X,H*.50,H*.483,accent+'77',5,pi*.995,tau+.021)
    for(let i=0;i<46;i++){
     const t=pi*(1+i/45)
     path([X+cos(t)*H*.466,H*.50+sin(t)*H*.466,X+cos(t)*H*.452,H*.50+sin(t)*H*.452],i<46*s.throttle?accent:'#6f8ba8',3)
    }
   }
   label(s.speed,X,y,size,s.limit>0&&s.speed>s.limit?red:white,800,'center',W*.314)
   label('km/h',X,y+size*.641,H*.039,muted)
   label(s.reverse?'R':'D',X-W*(round?.224:.321),y,H*.068,s.reverse?amber:green,800)
   sign(X+W*(round?.224:.32),y,H*.053,s.limit)
   arrow(X-W*.175,y+size*.595,-1,s.left);arrow(X+W*.175,y+size*.595,1,s.right)
   if(!round)box(pad,top-5,W-pad*2,2,'#3b4e60')
  }else if(!radio){
   const y=top*.5
   label('BERLIN',pad,y,20,accent,800,'left',W*.215)
   at(X-38,y,.81,()=>{
    if(s.weather===1){
     ring(-7,-3,6,muted);ring(0,-6,8,muted);ring(8,-3,6,muted)
     for(const i of [-1,0,1])path([i*8+1,6,i*8-2,12],accent,3)
    }else if(s.weather===2){
     ring(-2,0,11,white);ring(3,-4,10,'#0c1826')
    }else{
     ring(0,0,8,accent);for(let i=0;i<8;i++){const j=pi*i/4;path([11*cos(j),11*sin(j),15*cos(j),15*sin(j)],accent,2.4)}
    }
   })
   label(s.env?.label||['Clear','Rain','Night'][s.weather]||'',X+18,y,18,muted,650,'center',100)
   label(s.env?.clock||clock(s.time),W-pad,y,20,white,700,'right')
  }
 }
 function road(s,x,y,w,h){
  c.save()
  c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y)
  const night=s.weather===2,wet=s.weather===1
  box(0,0,w,h,col(0,0,0,h,night?'#100930':wet?'#29354d':'#1f487e',night?'#84465d':wet?'#476479':'#548fbf','#233644','#0c1929'))
  if(!wet){
   const r=h*.082
   c.save();c.shadowColor=night?'#b7b9ff':'#fff3be';c.shadowBlur=17;ring(w*.235,h*.17,r,night?'#c5d2ec':'#ffce87');c.restore()
  }
  if(wet)for(let i=0;i<47;i++){
   const x=(i*.4179%1)*w,y=((s.time*1.35+i*.149)%1)*h
   path([x,y,x+2,y+9],'#d4eaff60',1.8)
  }
  for(let j=0;j<21;j++){
   const k=h*(.05+.087*(1+sin(j*3.1)))
   const u=(j/20)*w
   box(u,h*.42-k,w*.055,k,'#091625')
   for(let p=0;p<4;p++)for(let q=0;q<4;q++)if((q+j+p)%3===1)box(u+3+p*w*.011,h*.427-k+q*k*.218,w*.0066,2.5,night?'#ffe3a2':'#b4deef84')
  }
  const u=w*.66
  box(u-h*.007,h*.025,h*.014,h*.4,'#a0b7cb')
  ring(u,h*.156,h*.046,'#a0b7cb');box(u-h*.044,h*.16,h*.089,h*.012,'#223045')
  path([w*.46,h*.41,w*.54,h*.41,w*.94,h,w*.06,h],col(0,h*.4,0,h,'#314760','#172635'))
  for(const d of [-1,1]){
   path([w*(.5+d*.027),h*.415,w*(.5+d*.43),h],muted,2)
   for(let j=0;j<8;j++){
    const u=((j+s.trip*.14)%8)/8,t=u*u,v=t+.067*u
    path([w*(.5+d*.318*t),h*(.41+.6*t),w*(.5+d*.318*v),h*(.41+.6*v)],white,1+3*u)
   }
  }
  path([w*.493,h*.414,w*.507,h*.414,w*.612,h,w*.388,h],accent+'94')
  at(w*.50,h*.71,Math.min(w,h)*.0019,()=>{path([0,-44,44,32,0,20,-44,32],white);path([0,-23,23,20,0,12,-23,20],ink)})
  c.restore()
 }
 function mapPanel(s,x,y,w,h){
  c.save();c.beginPath();c.roundRect(x,y,w,h,round?28:17);c.clip()
  box(x,y,w,h,'#162837')
  if(s.map?.width&&s.map.height){
   const im=s.map,k=s.parking?Math.min(w/im.width,h/im.height):Math.max(w/im.width,h/im.height)
   c.drawImage(im,x+(w-im.width*k)*.5,y+(h-im.height*k)*.5,im.width*k,im.height*k)
   if(!s.parking){
    const t='© OpenStreetMap contributors'
    box(x+w*.379,y+h-22,w*.63,22,'#06101ad6')
    label(t,x+w*.975,y+h-11,13,white,650,'right',w*.57)
   }
  }else road(s,x,y,w,h)
  c.restore()
 }
 function navigation(s){
  const place=s.road||(s.parking?'Parking':'Berlin')
  const prompt=s.parking?(Number.isFinite(s.clearance)?'Nearest  '+Math.max(0,s.clearance).toFixed(2)+' m':'Parking practice'):(s.hint||'Continue ahead')
  const lead=s.parking?'P':null
  function cue(x,y,k){
   ring(x,y,k,accent)
   if(lead)label(lead,x,y,k*1.41,ink,800)
   else turn(x,y,s.turn,k*.031,ink)
  }
  if(short){
   const y=top+band*.163
   cue(pad+31,y,25)
   const start=pad+73,textW=W-2*pad-74
   label(place,start,y-12,26,white,800,'left',textW)
   label(prompt,start,y+16,20,muted,650,'left',textW)
   const edge=round?W*.092:pad
   mapPanel(s,edge,top+band*.319,W-2*edge,band*.641)
  }else{
   const width=W*(radio?.475:.376),inset=pad+4
   if(radio){
    cue(inset+33,top+band*.43,32)
    label(place,inset+84,top+band*.31,36,white,800,'left',width-inset-95)
    label(prompt,inset+84,top+band*.55,26,muted,650,'left',width-inset-95)
    label(distance(s.trip)+'   ·   '+clock(s.time),inset+6,top+band*.84,17,accent,700,'left')
   }else{
    cue(inset+37,top+band*.205,37)
    label(s.parking?'PARKING':s.map?'NAV':'GUIDED',inset+88,top+band*.205,20,accent,800,'left',width-inset-100)
    label(place,inset,top+band*.487,34,white,800,'left',width-inset-15)
    const promptWidth=width-inset-16
    c.font='650 23px Manrope,Arial,sans-serif'
    const words=String(prompt).split(' ')
    let first=words.shift()||''
    while(words.length&&c.measureText(first+' '+words[0]).width<=promptWidth)first+=' '+words.shift()
    label(first,inset,top+band*(words.length?.64:.68),23,muted,650,'left',promptWidth)
    if(words.length)label(words.join(' '),inset,top+band*.733,22,muted,650,'left',promptWidth)
    label(distance(s.trip),inset,top+band*.894,23,accent,750,'left')
   }
   mapPanel(s,width,top+5,W-width-pad,band-18)
  }
 }
 function handling(s){
  const center=top+band*.504
  const a=clamp(s.angle,-1,1)
  const degrees=Math.round(a*180/pi)
  const v=degrees===0?'0°':Math.abs(degrees)+'° '+(degrees<0?'L':'R')
  at(X,center,Math.min(band/257,W/493),()=>{
    for(const d of [-1,1]){
     box(-44,66*d-4,88,8,'#718497',3)
     for(const e of [-1,1])at(e*45,d*66,1,()=>{
      box(-12,-25,24,50,d<0?accent:'#74899f',6)
      for(let j=-1;j<2;j++)box(j*6-1,-23,2,46,'#121d2970')
     },d<0?a:0)
    }
    box(-27,-103,54,203,col(-27,0,27,0,'#2c4059','#8298ad','#324359'),18)
    box(-24,-71,48,121,'#102236',14)
    box(-23,-35,46,74,'#3c5066',11)
    box(-18,77,36,6,red,2)
    box(-19,-87,38,5,white,2)
    ring(0,0,38,'#0c1826');ring(0,0,37,accent,2)
    label(v,0,0,22,white,800,'center',61)
   })
  for(const d of [-1,1]){
   const u=d<0?s.brake:s.throttle,tint=d<0?red:accent
   const x=X+d*W*(short?.267:.286)
   const r=Math.min(W*.135,band*.365)
   ring(x,center,r,'#253446',r*.132,pi*.76,pi*2.24)
   ring(x,center,r,tint,r*.132,pi*.76,pi*(.76+1.48*clamp(u)))
   for(let i=0;i<=10;i++){
    const t=pi*(.76+i*.148),dx=cos(t)*r,dy=sin(t)*r
    path([x+dx*.79,center+dy*.79,x+dx*.88,center+dy*.88],muted,2)
   }
   label(Math.round(u*100)+'%',x,center-r*.03,r*.52,white,800,'center',r*1.38)
   label(d<0?'Brake':'Drive',x,center+r*.616,r*.251,tint,800)
  }
 }
 function vehiclePage(s){
  const area=W-2*pad
  const body=['suv','van','mpv','estate'].includes(spec.body)
  const q=spec.body==='coupe'||spec.body==='saloon'
  const rise=body?52:q?35:43
  const trim=spec.edition||spec.trim||spec.fuel||'Berlin'
  const topName=short?top+band*.108:top+band*.132
  const cx=short?X:W*.297
  const textWidth=short?W*.658:W*.463
  label(vehicle,cx,topName,short?27:33,white,800,'center',textWidth)
  label(trim,cx,topName+31,19,muted,650,'center',textWidth)
  if(!radio)at(cx,top+band*(short?.53:.687),Math.min(area*(short?.66:.461)/286,band*(short?.33:.44)/98),()=>{
    c.shadowColor=accent;c.shadowBlur=9
    const tail=body?96:q?32:83,deck=body?125:q?88:115
    path([-143,16,-141,-5,-127,-13,-86,-19,-53,-rise+5,-30,-rise+1,tail,-rise,deck,-20,137,-13,144,0,141,16,121,22,-119,23],col(0,-rise,0,23,accent,'#63798f','#132134'))
    c.shadowBlur=0
    path([-74,-23,-47,-rise+5,-1,-rise+5,-4,-23],ink)
    path([4,-23,7,-rise+5,tail-8,-rise+5,deck-9,-23],ink)
    path([-79,-13,-73,14,54,14,75,-12],'#14233270',1.8)
    path([0,-19,0,13],'#142332aa',1.7)
    for(const d of [-1,1])box(d*31,-12,9,2,white,1)
    box(-135,-11,28,5,white,2)
    box(124,-16,15,12,red,2)
    box(-53,16,112,3,accent)
    for(const d of [-1,1]){
     const x=d*91
     ring(x,18,24,ink);ring(x,18,17,'#a8b7cc',3)
     for(let j=0;j<5;j++)at(x,18,1,()=>path([0,2,2,-15],muted,3),j*tau/5)
     ring(x,18,4,white)
    }
   })
  const dims=[['Length',val(spec.length,' m')],['Width',val(spec.width,' m')],['Height',val(spec.height,' m')]]
  if(short){
   dims.forEach(([name,v],i)=>{
    const x=X+(i-1)*W*.239
    label(name,x,top+band*.779,16,muted)
    label(v,x,top+band*.892,23,accent,800)
   })
  }else{
   if(radio)label(distance(s.trip)+'   ·   '+clock(s.time),cx,top+band*.72,24,accent,750)
   const lines=radio?dims:dims.concat([['Trip',distance(s.trip)]])
   lines.forEach(([name,v],i)=>{
    const y=top+band*(i+.54)/lines.length
    label(name,W*.601,y,26,muted,650,'left')
    label(v,W-pad,y,30,accent,800,'right')
    if(i<lines.length-1)box(W*.601,y+band/lines.length*.48,W*.36,1,'#59728170')
   })
  }
 }
 return s=>{
  const shade=s.weather===2?'#050a14':'#0e2031'
  box(0,0,W,H,col(0,0,W,H,shade,'#07111d','#112232'))
  if(round){
   const g=c.createRadialGradient(X,H*.5,H*.33,X,H*.5,H*.5)
   g.addColorStop(0,'#00000000');g.addColorStop(1,accent+'47');box(0,0,W,H,g)
  }
  header(s)
  if(s.mode===1)handling(s)
  else if(s.mode===2)vehiclePage(s)
  else navigation(s)
  tabs(s.mode)
  a.texture.needsUpdate=true
 }
}
function makeDisplays(spec={},profile={}){
 const kind=profile.cluster||'twin',media=profile.media||'landscape'
 const ca=clamp(Number(profile.clusterAspect)||2.45,1.1,5.9)
 const ma=clamp(Number(profile.mediaAspect)||({portrait:.81,round:1,square:1,wide:2.25,radio:3.3}[media]||1.65),.5,4.6)
 const hex=String(profile.accent||'')
 let accent=/^#[0-9a-f]{6}$/i.test(hex)?hex:'#70d9ff'
 if(/^#[0-9a-f]{3}$/i.test(hex))accent='#'+Array.from(hex.slice(1),s=>s+s).join('')
 if(parseInt(accent.slice(1,3),16)+parseInt(accent.slice(3,5),16)+parseInt(accent.slice(5,7),16)<236)accent='#72ccff'
 const gauge=surface(kind==='none'?16:1024,320,ca)
 const info=surface(ma<1?576:ma===1?768:896,media==='round'?600:ma<1?654:media==='radio'?246:425,ma)
 const gauges=displayCluster(gauge,profile,spec,accent)
 const centre=displayMedia(info,profile,spec,accent)
 const s={speed:0,throttle:0,brake:0,angle:0,limit:0,reverse:false,left:false,right:false,weather:0,trip:0,time:0,road:'Berlin',hint:'',turn:0,parking:false,clearance:Infinity,mode:0,map:null}
 let last=0,prevCluster=-1,prevMedia=-1,oldMode=-1
 function update(state={}){
  const changed=key=>key in state&&s[key]!==state[key]
  const critical=changed('left')||changed('right')||changed('limit')||changed('reverse')||changed('weather')||changed('parking')
  const road=changed('road')||changed('hint')||changed('mode')||changed('turn')||changed('map')
  const speed=Math.max(0,Math.round(Number(state.speed??s.speed)||0))
  const speedChange=s.speed!==speed
  Object.assign(s,state)
  s.speed=speed;s.time=Number(s.time)||0;s.trip=Math.max(0,Number(s.trip)||0)
  const t=s.time
  if(t<last){prevCluster=-1;prevMedia=-1}
  if(critical||speedChange||t-prevCluster>=.05||t===0){gauges(s);prevCluster=t}
  const tick=s.mode===1?.06:s.mode===2?.33:.105
  if(critical||road||s.mode!==oldMode||t-prevMedia>=tick||t===0||kind==='none'&&speedChange){centre(s);prevMedia=t}
  oldMode=s.mode;last=t
 }
 update()
 return {cluster:gauge.texture,media:info.texture,update}
}
window.makeDisplays=makeDisplays
})()
