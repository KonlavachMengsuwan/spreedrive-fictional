/*
 * Original low-poly Berlin architecture. Footprint centroids, orientation and heights
 * informed by OpenStreetMap contributors (ODbL, https://www.openstreetmap.org/copyright).
 * References for profiles, proportions and details:
 * https://en.wikipedia.org/wiki/Fernsehturm_Berlin
 * https://en.wikipedia.org/wiki/Brandenburg_Gate
 * https://en.wikipedia.org/wiki/Berlin_Victory_Column
 * https://en.wikipedia.org/wiki/Checkpoint_Charlie
 * https://www.zoo-berlin.de/de/aktuelles/alle-news
 * https://en.wikipedia.org/wiki/Berlin_Cathedral
 * https://en.wikipedia.org/wiki/Rotes_Rathaus
 * https://en.wikipedia.org/wiki/Berlin_Alexanderplatz_station
 */
;(() => {
'use strict'
window.berlinLandmarks = function(scene,project) {
  const T=window.THREE, pi=Math.PI, turn=pi*2, sin=Math.sin, cos=Math.cos
  const stone=0xe6d4ad, rim=0xf5e7cc, shade=0xb99f79, bronze=0x456f65, green=0x558a79
  const gold=0xffc33e, yellow=0xffe189, glass=0x344c60, soot=0x28353c, ivory=0xfaf5e9
  const sides=[-1,1], list=[], material=new T.MeshLambertMaterial({vertexColors:true})
  const matrix=new T.Matrix4(), normal=new T.Matrix3(), vec=new T.Vector3(), q=new T.Quaternion(), euler=new T.Euler()
  const cube=new T.BoxGeometry(), plane=new T.PlaneGeometry(), sphere=new T.SphereGeometry(1,8,6), cache=new Map()
  // All lettering and clock faces use one texture. Geometry is merged per landmark
  // so inactive groups can be hidden and the scene can be disposed of normally.
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=2048
  const ctx=canvas.getContext('2d'), labels=new Map()
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  const signs=new T.MeshLambertMaterial({map:atlas,alphaTest:.3,emissiveMap:atlas,emissive:0x49453c})
  function plaque(id,bg,fg,lines,font=76,family='Arial') {
    const n=labels.size, x=n%2*512,y=(n>>1)*256
    labels.set(id,[x,y])
    ctx.save()
    ctx.translate(x,y)
    if(typeof lines==='function') lines(ctx)
    else {
      ctx.fillStyle=bg;ctx.fillRect(0,0,512,256)
      ctx.fillStyle=fg;ctx.font='bold '+font+'px '+family;ctx.textAlign='center';ctx.textBaseline='middle'
      lines.forEach((s,i)=>ctx.fillText(s,256,130+(i-(lines.length-1)/2)*228/lines.length,474))
    }
    ctx.restore()
  }
  plaque('post','#403a33','#f6f2de',['US ARMY','CHECKPOINT'],90)
  plaque('sector','#f5ecd9','#272625',['YOU ARE LEAVING THE AMERICAN SECTOR','ВЫ ВЫЕЗЖАЕТЕ ИЗ АМЕРИКАНСКОГО СЕКТОРА','VOUS SORTEZ DU SECTEUR AMÉRICAIN','SIE VERLASSEN DEN AMERIKANISCHEN SEKTOR'],33)
  plaque('return','#f5ecd9','#272625',['YOU ARE ENTERING THE AMERICAN SECTOR','ВЫ ВЪЕЗЖАЕТЕ В АМЕРИКАНСКИЙ СЕКТОР','VOUS ENTREZ DANS LE SECTEUR AMÉRICAIN','SIE BETRETEN DEN AMERIKANISCHEN SEKTOR'],33)
  plaque('street','#f8f6e8','#282525',['Friedrichstraße'],127)
  plaque('zoo','#113e33','#fbd170',['ZOOLOGISCHER GARTEN'],130,'Georgia')
  plaque('station','#184278','white',['Alexanderplatz'],165)
  plaque('train','#354d57','#fef6e1',['Bahn'],124)
  plaque('hotel','#254053','#f2d394',['HOTEL'],145)
  plaque('clock',null,null,c=>{
    c.translate(256,128);c.scale(2,1);c.fillStyle='#efe2be'
    c.beginPath();c.arc(0,0,127,0,turn);c.fill()
    c.strokeStyle='#372f28';c.lineWidth=7;c.stroke()
    for(let i=0;i<60;i++){
      c.rotate(turn/60);c.fillStyle='#312e29';c.fillRect(-2,-114,i%5?2:6,i%5?8:23)
    }
    c.beginPath();c.moveTo(-53,-38);c.lineTo(0,0);c.lineTo(82,-47);c.stroke()
  })
  let group,base=new T.Matrix4(),colors=new Map(),plain,ink
  const batch=()=>({p:[],n:[],f:[],c:[],uv:[]})
  const unit=new T.Vector3(0,1,0), size=new T.Vector3()
  function emit(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,panel=null,quat=null) {
    const b=panel?ink:plain,offset=b.p.length/3, a=g.attributes
    matrix.compose(vec.set(x,y,z),quat||q.setFromEuler(euler.set(rx,ry,rz,'YXZ')),size.set(w,h,d)).premultiply(base)
    normal.getNormalMatrix(matrix)
    if(!colors.has(c)) colors.set(c,new T.Color(c))
    const color=colors.get(c)
    for(let i=0;i<a.position.count;i++) {
      vec.fromBufferAttribute(a.position,i).applyMatrix4(matrix)
      b.p.push(vec.x,vec.y,vec.z)
      vec.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal)
      b.n.push(vec.x,vec.y,vec.z)
      if(panel) b.uv.push((panel[0]+3+a.uv.getX(i)*506)/canvas.width,1-(panel[1]+253-a.uv.getY(i)*250)/canvas.height)
      else {
        const k=g===cube&&h>2?(a.position.getY(i)<0?.79:1.04):1
        b.c.push(color.r*k,color.g*k,color.b*k)
      }
    }
    const idx=g.index&&g.index.array
    if(idx) for(let i=0;i<idx.length;i++) b.f.push(offset+idx[i])
    else for(let i=0;i<a.position.count;i++) b.f.push(offset+i)
  }
  function finish(b,mat){
    if(!b.p.length)return
    const g=new T.BufferGeometry()
    const attr=(name,array,n=3)=>g.setAttribute(name,new T.Float32BufferAttribute(array,n))
    attr('position',b.p);attr('normal',b.n)
    if(b.c.length)attr('color',b.c)
    if(b.uv.length)attr('uv',b.uv,2)
    g.setIndex(b.f)
    g.computeBoundingSphere()
    const obj=new T.Mesh(g,mat)
    obj.receiveShadow=true;obj.castShadow=mat===material
    group.add(obj)
  }
  function site(name,lon,lat,angle,radius,draw) {
    const [x,z]=project(lon,lat)
    group=new T.Group();group.name=name
    group.position.set(x,0,z);group.rotation.y=angle*pi/180
    plain=batch();ink=batch()
    draw();finish(plain,material);finish(ink,signs)
    scene.add(group)
    list.push({object:group,x,z,radius})
  }
  function local(x,y,z,yaw,fn) {
    const before=base
    base=before.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
    fn()
    base=before
  }
  function radial(n,r,fn,start=0) {
    for(let i=0;i<n;i++) {
      const a=i*turn/n+start
      local(sin(a)*r,0,cos(a)*r,a,()=>fn(i))
    }
  }
  function box(c,x,y,z,w,h,d,rx,ry,rz){emit(cube,c,x,y,z,w,h,d,rx,ry,rz)}
  function oval(c,x,y,z,w,h,d,rx,ry,rz){emit(sphere,c,x,y,z,w,h,d,rx,ry,rz)}
  function cyl(c,x,y,z,r,h,t=r,n=16,rx,ry,rz) {
    const key=n+':'+(t/r).toFixed(4)
    if(!cache.has(key))cache.set(key,new T.CylinderGeometry(t/r,1,1,n))
    emit(cache.get(key),c,x,y,z,r,h,r,rx,ry,rz)
  }
  function beam(c,x,y,z,X,Y,Z,w,d=w) {
    vec.set(X-x,Y-y,Z-z)
    const len=vec.length()
    if(len>0)emit(cube,c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,len,d,0,0,0,null,q.setFromUnitVectors(unit,vec.normalize()))
  }
  function label(key,x,y,z,w,h,ang=0) {emit(plane,0xffffff,x,y,z,w,h,1,0,ang,0,labels.get(key))}
  function profile(x,z,n,bands) {
    for(let i=1;i<bands.length;i++) {
      const [y,r]=bands[i-1],[Y,R,c]=bands[i]
      cyl(c,x,(y+Y)/2,z,r,Y-y,R,n)
    }
  }
  function col(x,z,y,h,r,c=stone) {
    cyl(c,x,y+h*.489,z,r,h*.978,r*.84,12)
    cyl(shade,x,y+.07*h,z,r*1.08,.04*h,r,12)
    cyl(shade,x,y+.926*h,z,r,.038*h,r,12)
    cyl(rim,x,y+.956*h,z,r,.055*h,r*1.32,12)
    box(c,x,y+.986*h,z,r*2.7,.04*h,r*2.7)
  }
  // Faceted sphere, viewing deck, flared concrete shaft and red/white mast.
  site('Berliner Fernsehturm',13.4094215,52.5208202,0,42,()=>{
    profile(0,0,40,[[0,15.2],[15,11.8,0xcac9be],[68,9.9,0xdfdcd1],[160,7.4,0xe5e2d9],[195,7.1,0xf2eee3]])
    for(let j=0;j<12;j++) {
      const h=14+j*14.5,r=h<68?11.8-(h-15)*.0358:9.9-(h-68)*.027
      cyl(0xb8bbba,0,h,0,r+.12,.25,r+.12,40)
    }
    const sail=new T.BufferGeometry()
    sail.setAttribute('position',new T.Float32BufferAttribute([0,8.35,-7,-5,8,6,0,15,12,5,8,6],3))
    sail.setIndex([0,1,2,0,2,3])
    sail.computeVertexNormals()
    radial(14,20,()=>{
      box(0x56748a,0,3.8,1,9.3,7.6,8,0)
      box(ivory,0,4,5.08,.37,8,.35)
      box(0xd0cdc2,0,8.2,.3,10,.65,13)
      emit(sail,0xece9df,0,0,0,1,1,1)
      beam(ivory,-5,8,6,0,15,12,.95,.95)
      beam(ivory,5,8,6,0,15,12,.95,.95)
    })
    // The steel skin is panelled. A subtle alternating tint makes the facets visible in motion.
    const ball=new T.SphereGeometry(16,40,28).toNonIndexed(),a=ball.attributes.position
    ball.computeVertexNormals()
    const tint=[0xaab8c7,0xd1dde3,0xe7ebeb,0xbcc9d3,0xc3cfd5,0xf5f2e7]
    const start=plain.c.length
    emit(ball,ivory,0,207.5,0,1,1,1)
    for(let i=0;i<a.count;i+=3) {
      const c=new T.Color(tint[(i/3+Math.floor(i/45)*3)%6])
      for(let j=0;j<3;j++){
        const offset=start+(i+j)*3
        plain.c[offset]=c.r;plain.c[offset+1]=c.g;plain.c[offset+2]=c.b
      }
    }
    for(const [h,r] of [[203.5,16],[207.5,16.3]]){
      cyl(0x394d60,0,h,0,r,2.38,r,48)
      cyl(0xfaf7ef,0,h-1.22,0,r+.1,.33,r+.1,48)
      radial(48,r,()=>box(0xb4bfca,0,h,0,.24,2.45,.2))
    }
    profile(0,0,32,[[220,7.8],[225,8,0xb5babe],[226,8.6,ivory],[234,5.6,0x89969e],[245,4.7,0xb6b8b8],[249,4.4,ivory]])
    for(let i=0;i<5;i++)cyl(0xd5d8da,0,224+i*4.5,0,9-i*.65,.75,9-i*.65,32)
    for(let i=0;i<14;i++){
      const r=i<5?2.4:i<10?1.9:1.28
      cyl(i%2?ivory:0xe32c2e,0,249+(i+.5)*8.5,0,r,8.53,r,14)
    }
    cyl(0xe92c26,0,367,0,1.31,2,1.31,14)
  })
  // Six pairs of Doric columns and the east-facing Quadriga.
  site('Brandenburger Tor',13.3777025,52.5162748,96.51,35,()=>{
    box(0xaba395,0,.07,0,68,.14,13.2)
    const pillars=[-15.35,-9.5,-3.65,3.65,9.5,15.35]
    for(const x of pillars){
      for(const s of sides){
        col(x,5.2*s,.12,13.8,.91)
        for(let i=0;i<12;i++){
          const a=i*turn/12
          beam(0xd3be96,x+.9*sin(a),.45,s*5.2+.9*cos(a),x+.775*sin(a),12.8,s*5.2+.775*cos(a),.068)
        }
      }
      box(0xc9ae83,x,6.85,0,1.31,13.7,9.8)
      for(const s of sides) {
        box(0xac9473,x+s*.68,7.6,0,.1,3.8,6.9)
        box(stone,x+s*.76,7.6,0,.1,3.27,6.3)
      }
    }
    box(shade,0,14.01,0,33.5,.51,12.9)
    box(stone,0,15.15,0,33.3,2,12.47)
    box(rim,0,16.52,0,34,.81,13.1)
    box(shade,0,17.05,0,32.5,.35,12.23)
    box(stone,0,18.11,0,30,1.93,11.7)
    box(rim,0,19.1,0,30.6,.38,12)
    box(shade,0,19.59,0,11,.75,8)
    box(rim,0,20.07,0,11.55,.31,8.5)
    for(const s of sides) {
      for(let i=-9;i<=9;i++) {
        const x=i*1.72
        box(shade,x,15.34,6.29*s,.7,1.02,.18)
        for(let j=-1;j<2;j++)box(rim,x+j*.235,15.34,6.41*s,.11,1.02,.11)
      }
      box(shade,0,18.05,5.89*s,27.7,1.41,.2)
      for(let i=-17;i<=17;i++)oval(0xe0ceac,i*.76,18.09,6.01*s,.4,.58,.13,0,0,i%3*.55)
      for(let i=0;i<4;i++) for(const d of sides) col((17.3+i*4.34)*s,4.65*d,.15,9.86,.68)
      box(stone,24.3*s,10.48,0,16.4,1.1,11)
      box(rim,24.3*s,11.3,0,16.77,.54,11.44)
      box(0x858780,24.3*s,11.75,0,16,.47,10.9)
      box(0xd0b890,25.9*s,5.2,12.6,10.6,10.4,16.3)
      box(rim,25.9*s,10.3,12.6,11.1,.64,16.8)
      box(0x6a8278,25.9*s,11.05,12.6,10.9,.97,16.57)
      for(let i=-1;i<=1;i++){
        box(glass,25.9*s+i*3,4.25,20.82,1.7,5,.3)
        box(stone,25.9*s+i*3,4.25,21,.11,5,.12)
        box(rim,25.9*s+i*3,6.99,21,2.1,.37,.45)
      }
      for(const d of sides){
        const x=25.9*s+5.33*d
        box(rim,x,9.37,12.7,.61,.62,16.38)
        box(shade,x,.73,12.7,.61,1.46,16.38)
        for(let i=0;i<5;i++){
          const z=6.9+i*2.99
          box(glass,x,4.64,z,.19,4.31,1.81)
          box(stone,x+d*.12,4.64,z,.16,4.31,.1)
          box(stone,x+d*.12,5.62,z,.16,.12,1.83)
          box(rim,x+d*.14,6.93,z,.41,.42,2.19)
        }
      }
    }
    // Four sculpted horses, harness and chariot wheels in oxidised copper.
    for(const i of [-1.5,-.5,.5,1.5]) {
      local(i*1.8,20.2,i>0?.2:0,i*.085,()=>{
        oval(bronze,0,1.65,.7,.57,.65,1.18)
        oval(green,0,2.42,1.51,.45,.97,.52,.45)
        oval(bronze,0,3.17,2.01,.36,.48,.68,.39)
        for(const s of sides){
          beam(bronze,s*.36,1.66,-.08,s*.4,.26,-.46,.24)
          beam(bronze,s*.35,1.7,1.4,s*.39,.95,1.7+s*.28,.23)
          beam(bronze,s*.39,.95,1.7+s*.28,s*.38,.24,1.75+s*.34,.2)
          oval(bronze,s*.18,3.61,1.85,.1,.25,.13)
          beam(bronze,s*.42,2.9,1.88,s*.6,1.46,-1.9,.075)
        }
      })
    }
    for(const s of sides)cyl(bronze,s*1.16,21.04,-1.74,.81,.21,.81,16,0,0,pi/2)
    box(0x355d55,0,21.25,-1.82,2.14,.86,1.55)
    cyl(green,0,22.58,-1.69,.67,2.64,.35)
    oval(bronze,0,24.22,-1.69,.43,.48,.43)
    beam(bronze,-.1,23.5,-1.64,-1.08,23.12,-.97,.29)
    beam(bronze,.18,23.5,-1.64,1.13,23.83,-1.06,.29)
    cyl(bronze,1.13,23.51,-1.06,.089,4.83)
    box(bronze,1.13,25.01,-1.06,1.21,.23,.2)
    for(const s of sides)beam(bronze,1.13,25.65,-1.06,1.13+s*.91,26.01,-1.06,.31,.44)
  })
  // Großer Stern. The paving, stepped plinth, arcade and gilded shafts are separate tiers.
  site('Siegessäule',13.3501103,52.5145113,-100.66,35,()=>{
    const granite=0xa77865, red=0x875546
    cyl(0xabafa9,0,.06,0,29.7,.12,29.7,64)
    for(let i=0;i<8;i++)cyl(i%2?0xb6b4ae:0xc2bdb1,0,.23+i*.23,0,24-i*.39,.24,24-i*.39,64)
    for(let i=0;i<4;i++)box(granite,0,2.1+i*.265,0,20.9-i*.54,.28,20.9-i*.54)
    box(red,0,5.25,0,18.8,5.32,18.8)
    box(granite,0,8.1,0,19.5,.51,19.5)
    box(shade,0,8.58,0,19.92,.5,19.92)
    box(0xe2c494,0,9.12,0,20.12,.64,20.12)
    radial(4,9.48,i=>{
      box(0x653f33,0,6.35,0,12.7,2.53,.28)
      box(0x42554e,0,6.35,.2,12.17,2.13,.14)
      for(let j=-13;j<=13;j++){
        const x=j*.42
        box(0x56655a,x,6.1+sin(j)*.25,.33,.32,1.31+sin(j*3)*.33,.16,0,0,.17*sin(j))
        oval(0x677164,x+.08,6.9+sin(j)*.25,.34,.17,.19,.16)
      }
      if(!(i%2)){
        box(soot,0,3.54,.09,2.42,3.07,.26)
        box(granite,0,5.09,.24,2.99,.23,.55)
      }
    })
    profile(0,0,40,[[9.33,9.71],[9.9,9.46,rim],[10.13,9.46,shade],[10.57,6.61,0xbba78c],[14.67,6.61,0x966948],[14.85,9.26,shade],[15.51,9.26,stone],[15.81,9.69,rim],[16.22,8.76,shade],[16.71,7.1,stone],[17.04,5.5,shade],[17.93,4.76,rim],[18.58,4.72,shade]])
    radial(16,8.32,()=>col(0,0,9.95,4.85,.45,granite))
    radial(48,6.65,i=>box([0xc89359,0x877344,0x96604d,0xc09165][i%4],0,12.5,0,.65,2.71+sin(i)*.49,.12,0,0,sin(i)*.16))
    for(let i=0;i<4;i++) {
      const r=3.65-i*.2375,y=18.56+i*8.6
      cyl(stone,0,y+4.3,0,r,8.61,r-.24,32)
      if(i<3)radial(20,r-.025,()=>{
        cyl(gold,0,y+4.32,0,.246,6.73,.177,8,-.028)
        cyl(yellow,0,y+1.23,.08,.28,.5,.28,8)
        cyl(0xbd8530,0,y+7.61,-.08,.242,.4,.25,8)
      })
      else radial(12,r,()=>{
        box(0xcc9d51,0,y+4.25,0,.48,5.97,.11,-.028)
        box(yellow,0,y+5.88,0,.97,.56,.14)
      })
      cyl(shade,0,y+8.22,0,r+.05,.68,r+.18,32)
      cyl(0xefdaa7,0,y+8.52,0,r+.25,.38,r+.28,32)
    }
    profile(0,0,32,[[52.96,2.94],[53.8,3.91,stone],[54.1,4.31,shade],[54.7,4.54,rim],[55.2,4.47,stone],[55.64,3.36,shade],[56.68,3.33,stone],[57.21,3.53,rim],[57.76,2.63,shade],[58.41,2.21,gold]])
    radial(24,4.21,()=>box(0x7d7549,0,55.86,0,.09,1,.09))
    cyl(0xa88b51,0,56.38,0,4.3,.12,4.3,32)
    // Victoria's draped robe, outstretched pinions, staff and laurel wreath.
    local(0,58.4,0,0,()=>{
      cyl(gold,0,2.1,0,1.5,4.3,.7,12)
      oval(gold,0,4.8,0,.88,1.27,.64)
      oval(yellow,0,6.43,.17,.57,.72,.57)
      oval(gold,0,6.95,0,.74,.36,.78)
      for(const s of sides) {
        for(let i=0;i<6;i++) {
          const a=i/5
          beam(i%2?0xf9b133:yellow,s*.41,4.68,-.36,s*(1.9+2.7*a),2.3+5.28*a,-(2.6+a),.58,.72)
          beam(0xe2a729,s*(.22+i*.19),.39,.86,s*(.11+i*.09),4.3,.53,.2,.22)
        }
        beam(gold,s*1.01,4.52,-.65,s*4.44,7.53,-3.64,.72,.6)
      }
      beam(gold,-.64,5.37,.12,-2.62,6.97,1.19,.47)
      beam(gold,.64,5.25,.23,1.88,4.51,1.07,.49)
      beam(gold,1.9,.05,1.04,1.9,7.97,1.04,.18)
      box(yellow,1.9,7.43,1.04,.93,.19,.23)
      for(let i=0;i<16;i++){
        const a=i*turn/16
        oval(i%2?gold:yellow,-2.73+.67*cos(a),7.51+.67*sin(a),1.25,.22,.21,.15)
      }
    })
  })
  // A simplified period-style portrait on the tall marker beside the border post.
  for(const name of ['north','south'])plaque(name,null,null,c=>{
    c.scale(2,1)
    function rect(fill,x,y,w,h){c.fillStyle=fill;c.fillRect(x,y,w,h)}
    function disk(fill,x,y,w,h){
      c.beginPath();c.ellipse(x,y,w,h,0,0,turn);c.fillStyle=fill;c.fill()
    }
    const coat=name==='north'?'#415957':'#606248'
    rect('#bcb7aa',0,0,256,256);disk(coat,128,265,154,82)
    rect('#bf8461',102,144,52,60)
    disk('#d79d79',128,107,53,76);disk('#272622',128,55,59,32)
    rect('#362e2c',69,51,118,17)
    disk('#d8aa88',128,114,49,61)
    for(const s of sides) {
      disk('#584033',128+s*20,94,15,3);disk('#f1dcc7',128+s*20,104,11,4)
      disk('#47362f',128+s*19,104,4,4)
      rect('#af7c5e',128+s*47,106,5,21)
      rect('#d3ad58',126+s*68,216,7,17)
    }
    rect('#bd8260',123,107,7,23);rect('#9b5b4c',111,145,34,4)
    rect(coat,77,183,102,46);disk('#2b302d',128,226,11,23)
    if(name==='south'){disk(coat,128,31,86,34);rect('#2c312d',65,38,126,18);disk('#e5b654',128,40,8,7)}
  })
  site('Checkpoint Charlie',13.3903808,52.5074303,4.84,4.3,()=>{
    const trim=0x6a655b,board=0xe6e1d3
    box(0xa49a86,0,.1,0,2.84,.2,8.52)
    box(board,0,1.62,0,2.12,2.88,4)
    box(0x61574d,0,.31,0,2.19,.22,4.07)
    for(let i=0;i<13;i++)box(0xc8beaa,0,.49+i*.191,0,2.145,.021,4.018)
    box(0x424237,0,3.11,0,2.45,.16,4.32)
    box(ivory,0,3.23,0,2.59,.18,4.42)
    box(trim,0,3.359,0,2.49,.09,4.32)
    box(board,0,3.61,.27,.68,.5,.91)
    function windowFrame(x,y,z,w,h) {
      box(trim,x,y,z,w+.14,h+.14,.12)
      box(ivory,x,y,z+.03,w+.1,h+.08,.14)
      box(0x355364,x,y,z+.116,w,h,.05)
      box(0x58788b,x,y+h*.24,z+.15,w,h*.4,.031)
      box(ivory,x,y,z+.186,.047,h,.04)
      box(ivory,x,y+.015,z+.184,w,.037,.04)
      box(0xb7b09d,x,y-h*.5-.05,z+.19,w+.22,.06,.22)
    }
    for(const s of sides){
      local(0,0,2*s,s===1?0:pi,()=>{
        windowFrame(0,1.84,.01,1.53,1.21)
        box(0x3e382f,0,3.25,.25,2.27,.77,.1)
        label('post',0,3.25,.312,2.2,.72)
      })
      local(1.06*s,0,0,pi/2*s,()=>{
        windowFrame(-.64,1.84,0,2.14,1.21)
        box(trim,1.11,1.36,.046,.99,2.32,.08)
        box(board,1.11,1.36,.111,.87,2.2,.08)
        windowFrame(1.11,1.84,.132,.63,1.04)
        oval(0x6b5b42,1.45,1.11,.25,.06,.06,.046)
        for(let i=0;i<5;i++)box(i%2?ivory:0xb81918,0,.34+i*.18,.26,.14,.18,.14)
      })
      for(let i=0;i<6;i++)for(let j=0;j<4;j++) {
        const c=[0xbba784,0xa6936f,0xd4c19c][(i+j)%3]
        oval(c,(i-2.5)*.436+(j%2)*.08,.301+j*.174,s*(2.64-.065*j),.293,.134,.31,.05*i,.13*j,.025)
      }
    }
    cyl(0xa7a6a1,0,5.73,-3.67,.114,11.46,.105,9)
    box(0x596260,0,9.13,-3.67,2.21,3.42,.19)
    label('south',0,9.13,-3.562,2.11,3.32)
    label('north',0,9.13,-3.778,2.11,3.32,pi)
    cyl(0xb9b9b9,-1.02,3.82,1.05,.05,7.43,.046,8)
    oval(gold,-1.02,7.56,1.05,.09,.09,.09)
    for(let i=0;i<13;i++)box(i%2?ivory:0xbf2e34,-.03,7.42-i*.088,1.04,1.87,.089,.023)
    box(0x29466a,-.59,7.16,1.064,.8,.632,.039)
    for(let i=0;i<5;i++)for(let j=0;j<6;j++)box(ivory,-.91+j*.12,6.95+i*.114,1.09,.04,.043,.01)
    // Keep street furniture on the pavements, outside both lanes on Friedrichstraße.
    for(const s of sides) local(8.46*s,0,s*7.85,-s*.35,()=>{
      for(const n of sides)box(0x746451,1.35*n,2.11,0,.117,4.21,.132)
      box(trim,0,3.18,0,3,2.12,.14)
      label('sector',0,3.18,.081,2.9,2.01)
      label('return',0,3.18,-.081,2.9,2.01,pi)
      box(soot,0,4.78,0,.087,1.42,.111)
      box(soot,0,5.14,0,2.29,.49,.11)
      for(const n of sides)label('street',0,5.14,n*.071,2.23,.44,n>0?0:pi)
    })
  })
  // The elephant gate at Budapester Straße and the adjoining ticket pavilion.
  site('Zoo Berlin · Elefantentor',13.3397642,52.5056208,18.12,22,()=>{
    const red=0xbd3a27,brown=0x673b2c,slate=0x186253
    function roof(y,w,d) {
      box(brown,0,y-.31,0,w,.46,d)
      box(red,0,y-.036,0,w+.45,.24,d+.46)
      for(const s of sides) {
        for(let i=0;i<9;i++){
          const a=i/9,r=d*.5+.71
          const h=y+1.72*(1-a)**1.66
          box(i%2?slate:0x287464,0,h,s*r*(a+.06),w*(.76+.24*a)+.84,.36,r/9+.28,s*.36)
        }
        for(const n of sides){
          beam(yellow,0,y+.34,s*(d/2+.63),n*w*.38,y+.41,s*(d/2+.63),.14)
          beam(gold,n*w*.38,y+.41,s*(d/2+.63),n*(w/2+.93),y+1.12,s*(d/2+.91),.22)
          for(let j=0;j<4;j++){
            const t=j/4
            box(0x34735d,n*(w*.39+.53*j),y+.54+.65*t,s*(d/2+.24),.83,.41,.83,0,0,n*.3)
          }
          oval(gold,n*(w/2+.91),y+1.23,s*(d/2+.91),.19,.33,.19)
        }
        for(let i=-6;i<=6;i++)box(gold,i*w/14,y-.26,s*(d*.5+.04),.16,.19,.11)
      }
      box(slate,0,y+1.91,0,w*.89,.41,.56)
      box(gold,0,y+2.18,0,w*.94,.11,.5)
    }
    function elephant(x) {
      local(x,.28,0,0,()=>{
        const rock=0xa99e8f, light=0xc5b6a2
        box(shade,0,.05,0,2.47,.56,4.24)
        oval(rock,0,1.89,-.11,1.09,1.18,1.71)
        oval(light,0,2.36,1.11,.96,.91,.86)
        for(const s of sides){
          oval(rock,s*.84,2.18,.95,.48,.86,.37,0,s*.48)
          oval(soot,s*.55,2.5,1.79,.084,.093,.083)
          for(const d of sides)cyl(rock,s*.59,.93,d*.87,.41,1.39,.45,10)
          beam(ivory,s*.32,1.99,1.71,s*.5,1.47,2.24,.13)
          beam(ivory,s*.5,1.47,2.24,s*.56,1.44,2.46,.082)
        }
        oval(light,0,1.85,1.91,.336,.78,.28,-.29)
        oval(rock,0,1.07,2.09,.23,.61,.23)
        oval(light,0,.65,2.29,.22,.18,.42,.3)
        box(brown,0,3.05,-.21,2.07,.41,2.6)
        box(gold,0,3.39,-.21,2.14,.28,2.62)
      })
    }
    for(const s of sides){
      elephant(s*4)
      for(let j=0;j<4;j++) {
        const x=s*(4.4+j*3.1),z=-6.5-(j%2)*2.1,h=6.9+sin(j*3.6+s)*1.6
        cyl(0x65523d,x,h*.43,z,.24,h*.86,.15,7)
        oval(0x395b30,x,h-.72,z,3.11,3.17,3.15)
        oval(0x517937,x+.9,h+.67,z+.4,2.52,2.91,2.56)
        oval(0x496b36,x-1.11,h+.4,z+.9,2.25,2.39,2.24)
      }
      for(const j of sides) {
        cyl(red,4*s,5.81,j*.92,.29,4.16,.27)
        cyl(gold,4*s,4.12,j*.92,.38,.28,.35)
        beam(red,4*s,6.33,j*.92,2.61*s,7.69,j*.92,.33)
      }
      box(0xe4c49b,8.48*s,1.11,0,6.8,2.23,.68)
      box(slate,8.48*s,2.39,0,7,.37,1.17)
      box(red,4*s,7.36,0,2.3,.37,3.36)
    }
    box(red,0,7.09,0,8.39,.73,2.06)
    label('zoo',0,7.08,1.04,4.86,.7)
    roof(7.91,10.22,3.49)
    cyl(0x50342e,0,6.32,0,.056,1)
    oval(0xde4125,0,5.74,0,.54,.67,.54)
    cyl(yellow,0,5.07,0,.25,.2)
    for(let i=-11;i<=11;i++)box(0x22302f,i*.286,1.84,0,.063,3.67,.064)
    for(const y of [.36,2.91,3.35])box(soot,0,y,0,6.72,.1,.11)
    local(-11.1,0,-.6,0,()=>{
      box(0xe2c092,0,1.77,0,6.9,3.51,3.51)
      for(let i=-1;i<=1;i++){
        box(glass,2.1*i,2,1.8,1.72,1.68,.17)
        box(red,2.1*i,2.84,1.94,1.96,.21,.22)
      }
      roof(4.09,7.2,4.08)
    })
  })
  // Arched masonry openings shared by the Cathedral and Red Town Hall.
  const fan=new T.CircleGeometry(1,10,0,pi)
  function arch(x,y,z,w,h,trim,fill,mullion=true) {
    const r=w*.5, rise=h-r
    box(trim,x,y+rise*.5,z,w+.53,rise,.51)
    emit(fan,trim,x,y+rise,z+.25,r+.27,r+.27,1)
    box(fill,x,y+rise*.5,z+.28,w,rise,.26)
    emit(fan,fill,x,y+rise,z+.41,r,r,1)
    if(mullion) {
      box(trim,x,y+h*.47,z+.46,.17,h*.98,.12)
      box(trim,x,y+rise,z+.46,w,.18,.12)
    }
    box(trim,x,y,z+.23,w+.86,.37,.79)
  }
  site('Berliner Dom',13.4010841,52.5191263,-57.53,54,()=>{
    const rock=0xb7aa92, shadow=0x8c8272, white=0xd7d0bc, teal=0x427269
    box(shadow,0,1.44,0,79,2.88,64)
    box(rock,0,14.61,0,78,24,61)
    for(const s of sides) {
      box(rock,0,16.9,s*30,40,27.7,9.3)
      box(white,0,30.23,s*30,41.65,1.12,10.1)
      box(shadow,0,29.24,s*30,41.25,.84,9.75)
      local(0,0,s*34.7,s===1?0:pi,()=>{
        for(let i=0;i<8;i++)box(i%2?rock:white,0,.24+i*.37,4.62-i*.63,37,.47,1.81)
        for(let i=-1;i<=1;i++){
          const x=i*10.08
          arch(x,3.2,0,8.35,20.72,white,glass)
          box(0x513b33,x,6.6,.47,6.61,6.67,.24)
          for(const d of sides)box(0x825c40,x+1.54*d,6.4,.61,2.64,5.9,.26)
          box(white,x,10.26,.68,8.92,1.1,.38)
        }
        for(const i of [-16.1,-15,-5.1,5.1,15,16.1])col(i,1,3.08,22.26,.89,rock)
        box(white,0,25.72,.8,36.73,.89,3.58)
        box(rock,0,27.4,.8,35,2.43,2.59)
        box(white,0,29.13,.8,36,.94,3.51)
        for(let i=0;i<11;i++)box(shadow,-15+i*3,27.35,2.155,1.48,1.59,.18)
        for(const i of [-16,-10,0,10,16]){
          cyl(white,i,31.54,1.4,.91,3.48,.46)
          oval(white,i,33.59,1.4,.51,.63,.55)
        }
      })
      local(s*39.12,0,0,s*pi*.5,()=>{
        for(let i=-2;i<=2;i++)arch(i*7.54,4.5,0,5.03,16.54,white,glass)
        box(white,0,23,0,61.83,1.1,1.19)
      })
    }
    for(const y of [2.87,24,27.01,28])box(y===27.01?shadow:white,0,y,0,80.14,.91,63.26)
    box(teal,0,29.31,0,74.62,1.91,59.92)
    function cupola(x,z,y,r,h,segments,big){
      local(x,y,z,0,()=>{
        const shell=new T.SphereGeometry(1,segments,10,0,turn,0,pi/2)
        emit(shell,green,0,0,0,r,h,r)
        radial(segments/2,0,()=>{
          for(let i=0;i<8;i++){
            const a=i*pi/16,b=(i+1)*pi/16
            beam(teal,0,h*sin(a),r*cos(a),0,h*sin(b),r*cos(b),r*.025)
          }
        })
        profile(0,0,16,[[h*.963,r*.22],[h*1.04,r*.22,teal],[h*1.06,r*.236,green],[h*1.32,r*.171,glass],[h*1.35,r*.222,teal],[h*1.39,r*.20,green],[h*1.51,r*.087,teal]])
        radial(8,r*.185,()=>box(green,0,h*1.21,0,r*.045,h*.36,r*.049))
        oval(gold,0,h*1.52,0,r*.066,r*.066,r*.066)
        const ytop=h*1.52+r*.065
        if(big) {
          cyl(gold,0,ytop+3.46,0,.25,6.97,.23)
          box(yellow,0,ytop+4.7,0,4,.54,.42)
        } else cyl(gold,0,ytop+1.1,0,.14,2.26,.05)
      })
    }
    for(const s of sides) for(const d of sides) {
      const x=s*32.47,z=d*27.47
      local(x,0,z,0,()=>{
        box(rock,0,16.22,0,13.7,32.46,13.7)
        radial(4,6.86,()=>{
          arch(0,5,0,5.85,15.46,white,glass)
          for(const side of sides)col(side*5.45,.3,1.33,21.32,.68,white)
          arch(0,25.34,0,4.48,5,white,glass)
        })
        for(const y of [2.1,22.8,24.8,31.57,33.23])box(y===22.8?shadow:white,0,y,0,14.62,.97,14.62)
        cyl(rock,0,35,0,6.57,3,6.62)
        radial(8,6.31,()=>arch(0,34,0,2.4,6.88,white,glass,false))
        cyl(shadow,0,38.94,0,6.43,5.76,6.39)
        cyl(white,0,42.01,0,7.36,1.03,7.35)
        cupola(0,0,42.24,7.25,8.25,16,false)
      })
    }
    profile(0,0,32,[[25,24.74],[31.27,24.03,rock],[32.01,24.72,white],[46.09,21.1,shadow],[47.17,21.6,white],[48.17,21.53,shadow],[49.27,21.91,white],[49.93,19.61,teal]])
    radial(16,21.62,()=>{
      arch(0,33,.28,4.8,11.93,white,glass)
      col(4.14,.97,32.45,13.92,.59,white)
      col(-4.14,.97,32.45,13.92,.59,white)
    })
    cupola(0,0,49.57,19.88,26.36,32,true)
  })
  site('Rotes Rathaus',13.4085493,52.51828,-140.64,68,()=>{
    const brick=0xab4e35, trim=0xcf7350, dark=0x7d392d, top=0x4c564f
    box(brick,0,14.28,0,98,28.56,90)
    box(top,0,29.09,0,97,1.24,89)
    for(const y of [1.71,7.17,8.23,16.84,25.36,28.5])box(y===7.17?dark:trim,0,y,0,99.54,.59,91.46)
    radial(4,0,i=>{
      const z=i%2?49:45, span=i%2?45:49
      local(0,0,z,0,()=>{
        for(let j=-9;j<=9;j++){
          const x=j*span/10
          if(i===0&&Math.abs(x)<8)continue
          arch(x,1.92,.12,2.26,4.4,trim,glass,false)
          for(const y of [9.18,17.93])arch(x,y,.12,2.77,6.11,trim,glass)
          box(dark,x,26.97,.03,1.69,1.23,.52)
        }
        for(const s of sides){
          box(brick,s*(span-4.1),15,.32,9.3,30,.6)
          box(trim,s*(span-4.1),29.9,.32,10.8,.69,2.12)
          for(const n of sides)for(const y of [1.61,10.27,19.74])arch(s*(span-4.1)+n*1.99,y,.69,2.36,6.41,trim,glass)
        }
      })
    })
    local(0,0,32.37,0,()=>{
      box(brick,0,14.62,6.99,23.72,29.4,16.9)
      box(trim,0,29.22,6.99,24.54,.87,17.52)
      for(let j=-1;j<=1;j++){
        arch(j*6.99,.23,15.51,5.12,8.28,trim,soot,false)
        arch(j*6.99,11.27,15.51,4.91,7.07,trim,glass)
        arch(j*6.99,20.34,15.51,4.82,5.68,trim,glass)
      }
      box(brick,0,48.72,0,17.71,48.81,17.71)
      radial(4,8.93,()=>{
        for(const n of sides)box(trim,7.63*n,50.35,0,1.56,45.31,.86)
        for(let i=-2;i<=2;i++)arch(i*2.52,31.14,0,1.7,9.67,trim,dark,false)
        for(let i=-1;i<=1;i++)arch(i*4.41,43.53,0,3.22,10.4,trim,soot)
        cyl(dark,0,63.2,.23,5.35,.76,5.35,24,pi/2)
        label('clock',0,63.2,.66,9.86,9.86)
        for(let i=-4;i<=4;i++)box(trim,i*2.08,71.94,.37,.86,2.85,1.31)
      })
      for(const y of [30,42,55,57,69.8,73.32])box(y===55?dark:trim,0,y,0,19.23,.98,19.23)
      cyl(0x46534a,0,76.32,0,11.13,5.7,4.56,4,0,pi/4)
      cyl(0x382f2f,0,79.7,0,2.03,2,2.03,8)
      cyl(top,0,83.23,0,2.52,5.37,.37,8)
      cyl(soot,0,89.87,0,.161,8.27)
      oval(gold,0,94,0,.48,.48,.48)
      for(let i=0;i<3;i++)box([0xc7382f,ivory,0xc7382f][i],2.42,92.44-i*.77,0,4.86,.79,.07)
    })
  })
  site('Hochhaus am Alexanderplatz',13.4127596,52.5229555,-35.98,60,()=>{
    box(0x657988,0,5.83,10.31,126.6,11.66,54.97)
    for(let i=0;i<3;i++)box(0xe4ddca,0,3.8+i*3.86,10.31,127.6,.66,55.58)
    for(let i=-20;i<=20;i++)box(0xb9c2c3,i*3,5.87,37.91,.32,11.7,.32)
    box(0x607d94,0,69,0,41.64,116,18)
    for(let i=0;i<35;i++) {
      const y=12+i*3.34
      box(0x98b1c2,0,y,0,41.82,1.26,18.16)
      box(0xc5cfd7,0,y+.61,0,41.93,.19,18.27)
    }
    for(const s of sides) {
      for(let i=-10;i<=10;i++)box(0x98adbc,i*1.94,69,s*9.21,.17,115,.15)
      for(let i=-4;i<=4;i++)box(0xb0bcc4,s*21.05,69,i*1.96,.21,115,.28)
      box(0xd0d5d8,s*21.51,69,0,.91,116,6.32)
      box(0x8da1aa,s*22.05,69,0,.37,116,4.94)
      box(0x3e657d,0,128.52,s*9.09,42.17,5,.65)
      label('hotel',0,128.53,s*9.47,17.76,4.82,s>0?0:pi)
    }
    box(0xb3c3ca,0,127.97,0,41.73,3.48,17.92)
    box(0x3e586a,0,131.21,0,42.73,1.42,18.54)
    for(const s of sides)cyl(0xa6aca9,s*18,140,0,.23,16,.21,8)
  })
  plaque('zoostation','#ede4cc','#2e353c',['ZOOLOGISCHER GARTEN'],144)
  plaque('rail','#354d57','#fef6e1',['Gleis'],123)
  plaque('shops','#223344','white',['REISEZENTRUM'],147)
  // Two steel and glass station sheds, with an open viaduct at Alexanderplatz.
  function station(zoo) {
    const len=zoo?224:163,w=zoo?26:19.8
    const steel=zoo?0x436a63:0x566879, frame=0x94a9ac, pane=0x405e6e
    const hall=zoo?10.16:11.87
    box(0x645d54,0,6.77,0,len,1.45,w*2)
    box(0x85857c,0,7.66,0,len+.85,.59,2*w+.71)
    const stride=zoo?8:8.15
    for(let i=-Math.floor(len/stride/2)+1;i<=Math.floor(len/stride/2)-1;i++){
      const x=i*stride
      if(!zoo&&(Math.abs(x)>46||Math.abs(x)<17))continue
      for(const s of sides)box(0xb9b39f,x,3.04,s*(w-1.42),1.2,6.08,1.4)
    }
    for(const s of sides) {
      box(pane,0,hall,s*w,len,2*(hall-7.82),.43)
      for(let i=-Math.floor(len/stride/2);i<=Math.floor(len/stride/2);i++){
        const x=i*stride
        box(frame,x,hall,s*(w+.34),.28,2*(hall-7.79),.46)
        for(const d of sides)beam(steel,x,8,s*(w+.41),x+d*stride*.46,hall*2-7.86,s*(w+.41),.17)
      }
      box(steel,0,hall*2-7.81,s*w,len+.4,.51,1.61)
      for(let i=-1;i<=1;i++)box(steel,0,6.79+i*.65,s*(w+.13),len+.18,.21,.65)
    }
    function vault(z,r) {
      const h=hall*2-7.74,H=zoo?7.46:8.41
      for(let i=0;i<16;i++){
        const a=i*pi/16,b=(i+1)*pi/16
        const Z=z+r*cos(a),Y=h+H*sin(a),zz=z+r*cos(b),yy=h+H*sin(b)
        const slope=Math.atan2(Y-yy,zz-Z)
        box(i>4&&i<11?0x8b9fad:0x758087,0,(Y+yy)*.5,(Z+zz)*.5,len,.42,Math.hypot(Y-yy,Z-zz)+.08,slope)
        for(const s of sides){
          const x=s*len*.5
          beam(steel,x,Y,Z,x,yy,zz,.64)
          box(pane,x,(Y+yy)*.25+h*.5,(Z+zz)/2,.39,(Y+yy)*.5-h+.1,Math.abs(zz-Z)+.06)
          if(i>0)box(frame,x+s*.27,(Y+h)*.5,Z,.27,Y-h,.28)
        }
      }
      for(const s of sides){
        box(pane,s*len*.5,hall,z,.44,h-7.69,2*r)
        box(frame,s*(len*.5+.32),h,z,.31,.39,2*r)
      }
    }
    if(zoo){vault(-12.9,13.02);vault(12.9,13.02)}
    else vault(0,w)
    if(zoo) {
      box(0xbab39a,-15,3.21,1,169,6.42,50)
      for(const s of sides) {
        for(let i=-11;i<9;i++){
          local(i*8.46,0,1+25.15*s,s>0?0:pi,()=>{
            box(0x456272,0,2.84,0,7.86,5.68,.22)
            box(frame,0,2.79,.15,.21,5.58,.26)
            box(steel,0,4,.15,8.11,.16,.19)
            box([0x8c4d42,0x446876,0x956f40,0x527263][(i+12)%4],0,5.26,.28,7.84,.93,.36)
          })
        }
      }
      box(0x897d6d,-42,5.19,26.44,59.31,10.38,4)
      for(let i=-6;i<=6;i++){
        const x=-42+4.39*i
        box(pane,x,3.87,28.52,3.94,7.71,.54)
        box(frame,x,3.81,28.86,.15,7.52,.11)
        box(frame,x,4.03,28.89,3.99,.18,.13)
      }
      box(0xe7dcbf,-42,9.33,28.66,60,2.84,.77)
      label('zoostation',-42,9.4,29.08,39.4,2.33)
      box(0x5d706b,-42,6.08,30.01,62,.43,4.4)
      label('train',-67,9.45,29.09,2.46,2.46)
      label('rail',-16.31,9.45,29.09,3.22,2.46)
      cyl(0x5b594b,-42,14.31,26.2,3.31,.54,3.31,24,pi/2)
      label('clock',-42,14.31,26.53,6.06,6.06)
    } else for(const s of sides) {
      for(let i=-9;i<=9;i++) {
        if(Math.abs(i)===1||Math.abs(i)===7)continue
        local(i*8.15,0,s*(w-1.11),s>0?0:pi,()=>{
          box(0x9c5e40,0,3,0,8.16,6.01,2.3)
          arch(0,.15,1.23,6.94,5.55,0xd1936d,0x304754)
          box(steel,0,4.87,1.9,7.61,.24,1.41)
          if(i%4===0)label('shops',0,4.1,1.79,4.13,.77)
        })
      }
      for(const i of [-1,0,1]) {
        const x=i*51
        label('station',x,11.81,s*(w+.85),20.01,3.66,s>0?0:pi)
        label('train',x-s*12.69,11.81,s*(w+.85),3.7,3.7,s>0?0:pi)
      }
    }
  }
  site('Bahnhof Alexanderplatz',13.4112258,52.521487,-46.26,30,()=>station(false))
  site('Bahnhof Zoologischer Garten',13.3327088,52.507667,62.64,76,()=>station(true))
  return list
}
})()
