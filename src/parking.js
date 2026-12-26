/* Fictional Berlin practice courts. The collision model uses catalogue body
 * dimensions in metres. The heading turns clockwise in the X/Z ground plane. */
;(() => {
'use strict'
const pi=Math.PI,turn=pi*2,cos=Math.cos,sin=Math.sin,abs=Math.abs
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b)),sides=[-1,1]
const fleet=['Fenn','Kabel','Kip','Wellin','Leucht','Fluss'].map((m,i)=>({
 ...CARS.find(c=>c.model===m), paint:['#869ba8','#b2855e','#b23436','#e1e3df','#2c6363','#344762'][i]
}))
// These are fictional course dimensions, in metres. Only the training bays
// adapt to the selected body. Fixed exercises use identical scenery and poses.
const fixed=[[5.30,2.60],[6.90,2.35],[5.20,2.42]]
function parkingBay(spec,id,realistic=false) {
  if(realistic){
    const [length,width]=fixed[id]
    return {length,width}
  }
  const L=Number(spec.length)||4.25,W=Number(spec.width)||1.81,parallel=id===1
  const length=parallel?Math.max(6.52,L+2.59):Math.max(5.16,L+(id===0?.97:.76))
  const width=parallel?Math.max(2.34,W+.52):id===0?Math.max(2.8,W+1.02):Math.max(2.45,W+.62)
  return {length,width}
}
window.parkingBay=parkingBay
window.parkingLayout=exercise
function exercise(spec,id,realistic=false) {
  const L=Number(spec.length)||4.25,W=Number(spec.width)||1.81,parallel=id===1
  const {length,width}=parkingBay(spec,id,realistic)
  const target={x:0,z:parallel?3.2:7.3,h:[-pi/2,0,pi/2][id],length,width}
  const start=[{x:7.8,z:.6,h:0},{x:length/2+2.2,z:.65,h:0},{x:-9,z:-2.95,h:0}][id]
  const name=['Reverse bay','Parallel parking','Tight forward bay'][id]
  const brief=[
    'Reverse into the green bay on your right. Finish facing the aisle.',
    'Back into the green space on your right. Finish parallel to the kerb, facing your original direction.',
    'Drive into the narrow green bay ahead on your right. Finish facing the kerb.'
  ][id]
  const minZ=-5.15,maxZ=parallel?4.51:10.47,edge=21
  const obstacles=[],cars=[],slots=[target]
  function parked(x,z,h,i) {
    const data=fleet[i],item={x,z,h,width:data.width,length:data.length,kind:'car'}
    obstacles.push(item)
    cars.push({item,i})
    return item
  }
  if(parallel) {
    for(const s of sides) {
      let x=length*.5+.14
      for(const i of (s<0?[3,4,0]:[1,2,5])) {
        const c=parked(s*(x+fleet[i].length*.5),3.2,0,i)
        x+=c.length+.96
      }
    }
    for(const [x,i] of [[-16,5],[-10.6,4],[8.8,0],[14.5,2]])parked(x,-3.86,pi,i)
  } else {
    for(const s of sides) {
      const row=s<0?[5,2,0,4,3,1]:[3,1,4,5,0,2]
      for(let j=0;j<6;j++) {
        const x=s*(width*.5+2.64*(j+.5))
        slots.push({x,z:target.z,h:target.h,length:5.46,width:2.64})
        if(j===3)continue
        const i=row[j]
        parked(x,7.36+sin(j)*.14,j%3===2?pi*.5:-pi*.5,i)
      }
    }
  }
  const boundary=(x,z,h,length)=>obstacles.push({x,z,h,length,width:.32,kind:'kerb'})
  for(const s of sides)boundary(s*(edge+.16),(minZ+maxZ)/2,pi/2,maxZ-minZ+.64)
  for(const z of [minZ-.16,maxZ+.16])boundary(0,z,0,edge*2)
  const blockers=obstacles.filter(o=>o.kind==='car').map(o=>({...o,c:cos(o.h),s:sin(o.h),a:o.length/2,b:o.width/2}))
  const tx=cos(target.h),tz=sin(target.h)
  // Exact distance between convex rectangles. After separating-axis rejection,
  // the closest pair contains a corner of one and a segment of the other.
  function check(x,z,h) {
    const c=cos(h),s=sin(h),a=L/2,b=W/2
    const left=edge-abs(x)-abs(c)*a-abs(s)*b
    const end=Math.min(z-minZ,maxZ-z)-abs(s)*a-abs(c)*b
    let clearance=Math.min(left,end),reason=clearance<=0?'Kerb':''
    for(const o of blockers) {
      if(clearance<=0) break
      const dx=x-o.x,dz=z-o.z
      const range=clearance+a+b+o.a+o.b
      if(abs(dx)>range||abs(dz)>range)continue
      const C=c*o.c+s*o.s,S=s*o.c-c*o.s
      const u=dx*o.c+dz*o.s,v=dz*o.c-dx*o.s
      const p=-dx*c-dz*s,q=dx*s-dz*c
      const gap=Math.max(abs(u)-o.a-a*abs(C)-b*abs(S),abs(v)-o.b-a*abs(S)-b*abs(C),
        abs(p)-a-o.a*abs(C)-o.b*abs(S),abs(q)-b-o.a*abs(S)-o.b*abs(C))
      if(gap<=1e-8){clearance=0;reason='Parked car';break}
      if(gap>=clearance)continue
      let nearest=clearance*clearance
      for(const i of sides)for(const j of sides) {
        const U=Math.max(0,abs(u+i*a*C-j*b*S)-o.a),V=Math.max(0,abs(v+i*a*S+j*b*C)-o.b)
        const P=Math.max(0,abs(p+i*o.a*C+j*o.b*S)-a),Q=Math.max(0,abs(q-i*o.a*S+j*o.b*C)-b)
        nearest=Math.min(nearest,U*U+V*V,P*P+Q*Q)
      }
      clearance=Math.sqrt(nearest)
    }
    const offset=(z-target.z)*tx-(x-target.x)*tz,along=(x-target.x)*tx+(z-target.z)*tz
    const cs=abs(c*tx+s*tz),sn=abs(s*tx-c*tz)
    const yaw=Math.atan2(s*tx-c*tz,c*tx+s*tz),angle=abs(yaw)*180/pi
    const hit=clearance<=0
    // Signed margins include the swept corners at the current vehicle angle.
    const side=width/2-a*sn-b*cs,endGap=length/2-a*cs-b*sn
    const inside=!hit&&abs(offset)<=side+1e-7&&abs(along)<=endGap+1e-7
    return {hit,inside,offset,along,angle,yaw,side,endGap,clearance:Math.max(0,clearance),reason}
  }
  return {start,target,name,brief,obstacles,check,cars,slots,edge,minZ,maxZ}
}
window.parkingGround=function(scene,renderer,spec,exerciseIndex=0,realistic=false) {
  const T=window.THREE, exerciseId=clamp(exerciseIndex|0,0,2)
  const {start,target,name,brief,obstacles,check,cars,slots,edge,minZ,maxZ}=exercise(spec,exerciseId,realistic)
  const end=(minZ+maxZ)*.5,depth=maxZ-minZ
  const mobile=typeof matchMedia!=='undefined'&&matchMedia('(pointer:coarse)').matches
  let seed=812258+exerciseId*1004
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=a=>a[Math.floor(random()*a.length)]
  const world=new T.Group()
  world.name='Berlin parking practice'
  scene.add(world)
  const oldFog=scene.fog,oldBackground=scene.background,oldShadow=renderer.shadowMap.enabled,oldType=renderer.shadowMap.type
  const sky=new T.Color(),fog=new T.FogExp2(0xc5d5e0,.008)
  scene.fog=fog;scene.background=sky
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const sunlight=new T.DirectionalLight('#fff0d6',2.24),fill=new T.HemisphereLight('#edf4ff','#ccb396',1.68)
  sunlight.position.set(-15,31,-16)
  sunlight.target.position.set(0,0,end)
  sunlight.castShadow=true
  sunlight.shadow.mapSize.setScalar(mobile?1024:2048)
  Object.assign(sunlight.shadow.camera,{left:-27,right:27,top:21,bottom:-21,near:1,far:90})
  sunlight.shadow.camera.updateProjectionMatrix()
  sunlight.shadow.normalBias=.018;sunlight.shadow.bias=-.00015
  world.add(fill,sunlight,sunlight.target)
  const textures=new Set(),mats=new Set(),geos=new Set(),staticMeshes=new Map(),painted=new Map()
  function material(props={},kind=T.MeshLambertMaterial) {
    const m=new kind(props);mats.add(m);return m
  }
  function shade(color) {
    if(!painted.has(color))painted.set(color,material({color}))
    return painted.get(color)
  }
  function texture(w,h,draw) {
    const board=document.createElement('canvas');board.width=w;board.height=h
    draw(board.getContext('2d'),w,h)
    const t=new T.CanvasTexture(board);t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobile?2:6
    textures.add(t);return t
  }
  function noise(c,w,h,amount) {
    const px=c.getImageData(0,0,w,h),a=px.data
    for(let i=0;i<a.length;i+=4) {
      const v=(random()+random()-1)*amount
      a[i]+=v;a[i+1]+=v;a[i+2]+=v
    }
    c.putImageData(px,0,0)
  }
  function gradient(c,x,y,w,h,colors,horiz=false) {
    const g=c.createLinearGradient(x,y,x+(horiz?w:0),y+(horiz?0:h))
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    c.fillStyle=g;c.fillRect(x,y,w,h)
  }
  function stamp(c,text,x,y,size,color,weight=700,max=999) {
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.font=weight+' '+size+'px Arial, sans-serif';c.fillText(text,x,y,max)
  }
  function mesh(g,m,x=0,y=0,z=0,cast=true,receive=true) {
    const o=new T.Mesh(g,m)
    o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=receive
    world.add(o);geos.add(g);return o
  }
  const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,10),sheet=new T.PlaneGeometry()
  const dummy=new T.Object3D()
  // Hardware instancing for repeated architecture, signs, street furniture and trees.
  function stamp3(g,m,x,y,z,w,h,d,yaw=0,pitch=0,roll=0,cast=true) {
    const mat=typeof m==='number'||typeof m==='string'?shade(m):m
    const key=g.id+':'+mat.id+':'+cast
    let q=staticMeshes.get(key)
    if(!q){q={g,mat,cast,poses:[]};staticMeshes.set(key,q)}
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d)
    dummy.rotation.set(pitch,yaw,roll,'YXZ');dummy.updateMatrix()
    q.poses.push(dummy.matrix.clone())
  }
  function box(m,x,y,z,w,h,d,yaw=0,pitch=0,roll=0){stamp3(cube,m,x,y,z,w,h,d,yaw,pitch,roll)}
  function pole(m,x,y,z,r,h,roll=0,pitch=0){stamp3(cylinder,m,x,y,z,r,h,r,0,pitch,roll)}
  function face(m,x,y,z,w,h,yaw=0,cast=false,pitch=0){stamp3(sheet,m,x,y,z,w,h,1,yaw,pitch,0,cast)}
  function flat(m,x,y,z,w,d,yaw=0){face(m,x,y,z,w,d,yaw,false,-pi/2)}
  function finish() {
    for(const {g,mat,cast,poses} of staticMeshes.values()) {
      const o=new T.InstancedMesh(g,mat,poses.length)
      for(let i=0;i<poses.length;i++)o.setMatrixAt(i,poses[i])
      o.castShadow=cast;o.receiveShadow=true
      world.add(o);geos.add(g)
    }
    staticMeshes.clear()
  }
  // Road weathering, patched seams, iron covers and stall markings share one map.
  const roadMap=texture(2048,exerciseId===1?512:1024,(c,w,h)=>{
    c.fillStyle='#62666a';c.fillRect(0,0,w,h)
    for(let i=0;i<3300;i++){
      const x=random()*w,y=random()*h,s=1+random()*29
      c.fillStyle=random()>.5?'#1820300b':'#eef7f809'
      c.beginPath();c.ellipse(x,y,s*2.7,s,random()*pi,0,turn);c.fill()
    }
    for(let i=0;i<450;i++){
      const y=random()*h
      c.fillStyle='#08132204';c.fillRect(random()*w-400,y,200+random()*800,1+random()*6)
    }
    for(let i=0;i<18;i++) {
      let x=random()*w,y=random()*h
      c.strokeStyle='#14171a47';c.lineWidth=random()*1.41+.6
      c.beginPath();c.moveTo(x,y)
      for(let j=0;j<21;j++) {x+=random()*14-3;y+=random()*12-5;c.lineTo(x,y)}
      c.stroke()
    }
    c.save();c.scale(w/(2*edge),h/depth);c.translate(edge,-minZ)
    for(let i=0;i<70;i++){
      c.strokeStyle='#12191c07';c.lineWidth=.11+random()*.13
      c.beginPath();c.arc(random()*41-20,6+random()*4,5+random()*6,-2.89,-.59);c.stroke()
    }
    for(const z of [minZ,maxZ-.29]){
      c.fillStyle='#55585a';c.fillRect(-21,z,42,.29)
      for(let i=-21;i<21;i+=.42) {
        c.fillStyle=pick(['#888886','#8b8b8a','#8e8d88','#848586'])
        c.fillRect(i+.013,z+.014,.394,.26)
      }
      for(let i=-18;i<20;i+=12) {
        c.fillStyle='#282a2b';c.fillRect(i,z+.02,.55,.25)
        c.fillStyle='#5e6060';for(let j=0;j<9;j++)c.fillRect(i+.02+j*.059,z+.039,.022,.21)
      }
    }
    for(const [x,z] of [[-13.2,1.3],[11,-1.34]]) {
      c.save();c.translate(x,z)
      for(const [r,fill] of [[.44,'#4e4e4c'],[.412,'#83807c'],[.354,'#292929'],[.327,'#504e4c']]){
        c.fillStyle=fill;c.beginPath();c.arc(0,0,r,0,turn);c.fill()
      }
      for(let i=0;i<20;i++) {
        c.rotate(turn/20);c.fillStyle='#252424';c.fillRect(-.013,.217,.026,.072)
        c.fillStyle='#73706b';c.fillRect(-.01,.12,.02,.046)
      }
      c.restore()
    }
    c.strokeStyle='#e2dfd3';c.lineWidth=.087
    if(exerciseId!==1){
      for(const k of slots) {
        const w=k.width/2,L=k.length/2
        c.beginPath();c.moveTo(k.x-w,k.z-L);c.lineTo(k.x-w,k.z+L);c.lineTo(k.x+w,k.z+L);c.lineTo(k.x+w,k.z-L);c.stroke()
        c.fillStyle='#e6e2d6'
        for(const s of sides)c.fillRect(k.x+s*w-.22,k.z-L-.025,.44,.092)
        if(k!==target) {
          c.save();c.translate(k.x,k.z-L+.46);c.rotate(pi)
          stamp(c,String(17+Math.round(k.x/2.64)),0,0,.365,'#e1ddcbd1',700)
          c.restore()
        }
      }
    } else {
      c.setLineDash([.54,.48])
      for(const z of [target.z-target.width/2,minZ+2.35]){
        c.beginPath();c.moveTo(-20.45,z);c.lineTo(20.45,z);c.stroke()
      }
      c.setLineDash([])
      for(const s of sides){
        const x=s*target.length/2
        c.fillStyle='#eae7db';c.fillRect(x-.04,target.z-target.width/2,.083,target.width)
      }
    }
    for(const s of sides) {
      c.save();c.translate(s*19.7,.3);c.rotate(-s*pi/2)
      c.strokeStyle='#f3efdc';c.lineWidth=.12;c.beginPath()
      for(let i=-3;i<=3;i++){
        c.moveTo(i*1.04,-.76);c.lineTo(i*1.04-.64,0);c.lineTo(i*1.04,.76)
      }
      c.stroke();c.restore()
    }
    c.restore()
    gradient(c,0,0,w,h,['#0f141f58','#14202a00','#14202a00','#14202a00','#14202a5d'])
    noise(c,w,h,32)
  })
  const asphalt=material({map:roadMap,roughness:.92,metalness:.015,envMapIntensity:.22},T.MeshStandardMaterial)
  flat(asphalt,0,.03,end,edge*2,depth)
  const mark=texture(288,640,(c,w,h)=>{
    c.fillStyle='#b8ff6d33';c.fillRect(0,0,w,h)
    c.strokeStyle='#dafe86';c.lineWidth=8;c.strokeRect(4,4,w-8,h-8)
    for(const i of [0,1])for(const j of [0,1]) {
      c.save();c.translate(i*w,j*h);c.scale(1-2*i,1-2*j)
      c.beginPath();c.moveTo(6,76);c.lineTo(6,6);c.lineTo(68,6)
      c.lineWidth=14;c.strokeStyle='#e8ffaa';c.stroke();c.restore()
    }
    c.strokeStyle='#edffbf';c.lineJoin='round';c.lineCap='round';c.lineWidth=13
    c.beginPath();c.moveTo(93,117);c.lineTo(144,70);c.lineTo(195,117);c.stroke()
    stamp(c,'P',144,344,122,'#edffbf',800)
    c.strokeStyle='#e3ffae';c.lineWidth=7;c.beginPath();c.arc(144,338,83,0,turn);c.stroke()
  })
  flat(material({map:mark,transparent:true,depthWrite:false,toneMapped:false},T.MeshBasicMaterial),
    0,.039,target.z,target.width,target.length,-pi/2-target.h)
  const radial=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,4,64,64,63)
    for(const [t,a] of [[0,1],[.48,.9],[.74,.44],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const shadow=material({map:radial,transparent:true,depthWrite:false,color:0x101419,opacity:.77},T.MeshBasicMaterial)
  // Reuse the game's traffic mesh builder. Bake static parked vehicles into
  // shared meshes, preserving body colours, wheels, normals and glass.
  const wheelTrim=material({map:texture(128,128,c=>{
    c.translate(64,64)
    function disk(r,color){c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,turn);c.fill()}
    disk(63,'#d7d9d9');disk(58,'#30373f');disk(49,'#494c4d')
    for(let i=0;i<10;i++){
      c.rotate(turn/10)
      c.beginPath();c.moveTo(-5,12);c.lineTo(-2,59);c.lineTo(9,58);c.lineTo(5,13)
      c.fillStyle=i%2?'#b3b6b9':'#e2e4e6';c.fill()
    }
    disk(18,'#bfc4c9');disk(9,'#454e5a')
  }),alphaTest:.5})
  const dryCars=new Map(),paintBuckets=Array.from({length:6},()=>[])
  for(const {item:o,i} of cars) {
    if(!dryCars.has(i)){
      const style=fleet[i],model=window.makeCar(style,style.paint,'traffic')
      dryCars.set(i,model)
    }
    const model=dryCars.get(i),yaw=-pi/2-o.h
    model.position.set(o.x,.052,o.z);model.rotation.y=yaw;model.updateMatrixWorld(true)
    // Keep opposite ends of the court cullable in the close-up mirror cameras.
    const section=o.x<-6?0:o.x>6?4:2
    model.traverse(n=>{
      if(!n.isMesh)return
      const m=n.material
      paintBuckets[section+(m.roughness<.3?1:0)].push({g:n.geometry,transform:n.matrixWorld.clone(),color:m.color})
    })
    for(const hub of model.userData.wheels){
      const side=hub.userData.side,pt=hub.position.clone()
      pt.x=side*(o.width*.5+.002)
      pt.applyMatrix4(model.matrixWorld)
      const span=model.userData.wheelRadius*1.23
      face(wheelTrim,pt.x,pt.y,pt.z,span,span,(side<0?pi:0)-o.h)
    }
    flat(shadow,o.x,.044,o.z,1.6*o.width,1.33*o.length,yaw)
  }
  const paintMats=[false,true].map(polished=>material({vertexColors:true,side:T.DoubleSide,
    roughness:polished?.255:.65,metalness:polished?.39:.18,envMapIntensity:polished?.67:.21},T.MeshStandardMaterial))
  function parkedMesh(parts,mat) {
    let count=0,size=0
    for(const {g} of parts){count+=g.attributes.position.count;size+=(g.index||g.attributes.position).count}
    if(!count)return
    const v=new T.Vector3(),n=new T.Matrix3(),pos=new Float32Array(count*3),normal=new Float32Array(count*3)
    const rgb=new Float32Array(count*3),index=count<65536?new Uint16Array(size):new Uint32Array(size)
    let off=0,k=0
    for(const {g,transform,color} of parts){
      n.getNormalMatrix(transform)
      const p=g.attributes.position
      for(let j=0;j<p.count;j++) {
        const i=(off+j)*3
        v.fromBufferAttribute(p,j).applyMatrix4(transform).toArray(pos,i)
        v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(n).toArray(normal,i)
        color.toArray(rgb,i)
      }
      const src=g.index?.array
      if(src)for(let j=0;j<src.length;j+=3) {
        const A=src[j],B=src[j+1],C=src[j+2]
        // Omit empty triangles where patches meet the wheel arch.
        const a=A*3,b=B*3,c=C*3,arr=p.array
        if((arr[a]===arr[b]&&arr[a+1]===arr[b+1]&&arr[a+2]===arr[b+2])||
           (arr[c]===arr[b]&&arr[c+1]===arr[b+1]&&arr[c+2]===arr[b+2])||
           (arr[a]===arr[c]&&arr[a+1]===arr[c+1]&&arr[a+2]===arr[c+2]))continue
        index[k++]=off+A;index[k++]=off+B;index[k++]=off+C
      }
      else for(let j=0;j<p.count;j++)index[k++]=off+j
      off+=p.count
    }
    const merged=new T.BufferGeometry()
    for(const [key,data] of [['position',pos],['normal',normal],['color',rgb]])merged.setAttribute(key,new T.BufferAttribute(data,3))
    merged.setIndex(new T.BufferAttribute(index.subarray(0,k),1))
    mesh(merged,mat)
    parts.length=0
  }
  paintBuckets.forEach((parts,i)=>parkedMesh(parts,paintMats[i%2]))
  for(const actor of dryCars.values())actor.userData.dispose()
  dryCars.clear()
  const paving=texture(512,512,(c,w,h)=>{
    c.fillStyle='#747373';c.fillRect(0,0,w,h)
    for(let i=0;i<16;i++)for(let j=-1;j<8;j++){
      const x=j*64+i%2*32,y=i*32
      c.fillStyle='#cac7bf';c.fillRect(x+.6,y+.8,62.9,30.6)
      c.fillStyle=pick(['#b9b8b2','#aea99f','#b7b3a9','#bdb8ae','#b4b1a9'])
      c.fillRect(x+1.6,y+1.6,61.4,29.3)
    }
    noise(c,w,h,36)
  })
  paving.wrapS=paving.wrapT=T.RepeatWrapping
  paving.repeat.set(16,12)
  const walk=material({map:paving})
  flat(walk,0,-.015,end,88,66)
  for(const k of obstacles.filter(o=>o.kind==='kerb')){
    box(0x9d9b94,k.x,.08,k.z,k.length,.21,.32,-k.h)
    const n=Math.floor(k.length/.94)
    for(let i=0;i<n;i++) {
      const t=(i+.5)*k.length/n-k.length/2
      box(0xc9c6be,k.x+cos(k.h)*t,.173,k.z+sin(k.h)*t,k.length/n-.021,.053,.312,-k.h)
    }
  }
  function pavement(width,height){
    const tex=paving.clone();tex.repeat.set(width/4.2,height/4.2);tex.needsUpdate=true
    textures.add(tex);return material({map:tex})
  }
  const pad=pavement(78,18),entrance=pavement(18,depth+.64)
  for(const s of sides) {
    flat(pad,0,.157,s>0?maxZ+9.32:minZ-9.32,78,18)
    flat(entrance,s*(edge+9.32),.157,end,18,depth+.64)
  }
  // Painted Altbau façades, red brick workshops and street-level shop windows.
  const buildings=[],shopfronts=[]
  for(let t=0;t<3;t++) {
    const wall=texture(768,768,(c,w,h)=>{
      c.fillStyle=['#e3cfaa','#af6750','#d3d5ca'][t];c.fillRect(0,0,w,h)
      if(t===1)for(let y=0;y<h;y+=7)for(let x=y%2?-9:0;x<w;x+=18){
        c.fillStyle='rgba(72,34,21,'+(random()*.29+.08)+')';c.fillRect(x+.6,y+.5,16.9,5.9)
      }
      for(let j=0;j<4;j++) {
        const y=j*192
        if(t!==1)for(let k=0;k<8;k++){
          c.fillStyle='#50463724';c.fillRect(0,y+k*24,w,.9)
          c.fillStyle='#ffffff45';c.fillRect(0,y+k*24+1,w,.92)
        }
        gradient(c,0,y,w,20,['#1419243d','#38281c00'])
        if(t!==1){
          c.fillStyle='#f8edd3';c.fillRect(0,y+179,w,4)
          gradient(c,0,y+183,w,8,['#594c398a','#38281c00'])
        }
        for(let i=0;i<5;i++){
          const x=i*153.6+29,glass=t===1?'#392f29':'#ede7d7'
          const lit=random()<.22
          c.fillStyle='#281c1b65';c.fillRect(x-8,y+28,107,148)
          c.fillStyle=t===1?'#76442e':'#f6edd8';c.fillRect(x-6,y+22,108,142)
          c.fillStyle='#534d47';c.fillRect(x-1,y+27,98,133)
          gradient(c,x+3,y+30,91,126,lit?['#c09354','#8e6940','#353334']:['#7c909c','#46617a','#25303a'])
          for(let k=0;k<6;k++){
            c.fillStyle='#181e2980'
            const f=random()*31
            c.fillRect(x+3+15*k,y+122-f,15,34+f)
          }
          if(random()<.53){
            c.fillStyle=lit?'#eee0a1a1':'#bacbd157'
            c.fillRect(x+3,y+30,91,17+random()*54)
          }
          c.fillStyle=glass
          for(const n of [0,1,2])c.fillRect(x+2+n*44.5,y+29,3,128)
          c.fillRect(x+1,y+65,95,4)
          if(t===1)c.fillRect(x+1,y+113,94,4)
          c.fillStyle=t===1?'#c0886d':'#fff4de';c.fillRect(x-10,y+162,115,7)
          gradient(c,x-10,y+169,115,10,['#3d292075','#312c2300'])
          if(t===0){
            c.fillStyle='#f7edcf';c.fillRect(x-12,y+15,120,7)
            gradient(c,x-12,y+22,120,12,['#35240f8a','#382c1600'])
          }
        }
      }
      noise(c,w,h,21)
    })
    buildings.push(material({map:wall,emissiveMap:wall}))
  }
  const shopNames=['KAFFEE   MITTE','BUCHHANDLUNG','BÄCKEREI','BLUMEN & BLATT','FAHRRADWERK','ATELIER  27']
  for(let i=0;i<6;i++) {
    const store=texture(768,224,(c,w,h)=>{
      c.fillStyle='#373631';c.fillRect(0,0,w,h)
      const base=['#23524b','#334558','#964b30','#425740','#6b342f','#384449'][i]
      c.fillStyle=base;c.fillRect(0,0,w,55)
      stamp(c,shopNames[i],384,29,25,'#fff0cf',700)
      for(let j=0;j<7;j++) {
        const x=110*j+4
        gradient(c,x,58,102,161,['#1a2024','#5b4638','#a77c51','#322e28'])
        c.fillStyle='#edcb96';c.fillRect(x+21,77,59,3.8)
        if(j===3){
          c.fillStyle='#2c271f';c.fillRect(x+5,57,6,155);c.fillRect(x+91,57,6,155)
          c.fillStyle='#ffedd2';c.fillRect(x+56,92,28,16)
          c.fillStyle='#42342a';c.fillRect(x+8,137,23,4)
        } else {
          for(let row=0;row<3;row++){
            const Y=136+row*32
            c.fillStyle='#362920';c.fillRect(x+3,Y,96,5)
            for(let k=0;k<12;k++) {
              const h=7+random()*18
              c.fillStyle=pick(['#c48f58','#d7c292','#707461','#e5c986','#944c32'])
              c.fillRect(x+4+k*8,Y-h,7,h)
            }
          }
        }
        gradient(c,x,58,102,161,['#bbdbec52','#5c85a637','#2836477f'])
        c.beginPath();c.moveTo(x,62);c.lineTo(x+62,62);c.lineTo(x,156);c.fillStyle='#e3f2ff19';c.fill()
      }
      noise(c,w,h,9)
    })
    shopfronts.push(material({map:store,emissiveMap:store}))
  }
  const zinc=0x46525b,trim=0xe6d9c0,cream=0xf6ebd0,iron=0x344442,oak=0x966340,red=0x9f4f3c
  const canopies=[0x376f62,0x394b60,0xac583a,0x39634f,0x80483e,0x4c585c]
  function building(x,z,yaw,t,i) {
    const w=15.4,H=14.1+(i%3)*1.51,front=4.32
    const X=(a,b)=>x+cos(yaw)*a+sin(yaw)*b,Z=(a,b)=>z-sin(yaw)*a+cos(yaw)*b
    const bar=(m,a,y,b,l,h,d,pitch=0)=>box(m,X(a,b),y,Z(a,b),l,h,d,yaw,pitch)
    const panel=(m,a,y,b,l,h)=>face(m,X(a,b),y,Z(a,b),l,h,yaw)
    const stone=t===1?red:trim
    bar(stone,0,(H+front)*.5,-4,w-.025,H+front,7.99)
    bar(zinc,0,H+front+.19,-3.96,w+.08,.45,8.74)
    bar(iron,0,H+front+1.12,-4,w-.17,1.56,6.6)
    bar(stone,-4.76,H+front+2.06,-3.22,.91,2.77,.91)
    bar(zinc,-4.76,H+front+3.46,-3.22,1.11,.22,1.11)
    panel(buildings[t],0,front+H*.5,.019,w-.035,H)
    panel(shopfronts[i%6],0,2.27,.022,w-.28,4.18)
    bar(stone,0,4.47,.19,w,.26,.54)
    bar(cream,0,4.63,.19,w,.11,.73)
    bar(zinc,0,.26,.18,w,.33,.41)
    for(const s of sides) {
      bar(stone,s*7.52,2.37,.19,.38,4.55,.61)
      bar(stone,s*7.52,H*.5+front,.086,.32,H,.28)
      bar(canopies[i%6],s*4.15,3.05,.82,5.54,.12,1.84,.184)
      bar(canopies[i%6],s*4.15,2.88,1.68,5.55,.29,.12)
      bar(cream,s*4.15,2.76,1.743,5.5,.044,.032)
      if(t!==1)for(let floor=0;floor<3;floor++) {
        const y=front+H*(floor+.038)/4,a=s*3.08
        bar(cream,a,y,.46,2.81,.16,1.21)
        bar(zinc,a,y+.95,1.01,2.72,.083,.086)
        for(let j=-5;j<=5;j++)bar(iron,a+j*.258,y+.53,1.014,.042,.85,.042)
        for(const side of sides)bar(zinc,a+side*1.3,y+.95,.53,.069,.083,1.04)
        if(random()<.53) {
          bar(0x5c4d43,a,y+.69,1.1,1.73,.34,.26)
          bar(0x52632d,a,y+.93,1.1,1.82,.21,.33)
        }
      }
    }
  }
  for(const s of sides){
    for(let j=-2;j<=2;j++){
      const i=(j+5+exerciseId+(s===1?2:0))%6
      building(15.4*j,s<0?minZ-9.46:maxZ+9.46,s<0?0:pi,[0,1,2,0,2,1][i],i)
    }
    for(let j=-1;j<=1;j++){
      const i=(j+4+exerciseId+(s>0?1:0))%6
      building(s*(edge+9.5+abs(j)*.05),end+j*15.4,s<0?pi/2:-pi/2,i%3,i)
    }
  }
  // Existing traffic models have unmarked plates. Add a small fictional
  // two-letter city plate as a range cue when reversing between bumpers.
  const plate=material({map:texture(256,64*cars.length,(c,w,h)=>{
    c.fillStyle='#eeeae1';c.fillRect(0,0,w,h)
    c.fillStyle='#234d96';c.fillRect(0,0,29,h)
    for(let i=0;i<cars.length;i++){
      stamp(c,'D',15,i*64+45,24,'#fcfcfc')
      stamp(c,'B   SD  '+(231+i*46),143,i*64+33,39,'#1c2528',700,211)
    }
  })})
  const plateGeo=new T.BufferGeometry(),plateCorners=[],plateUVs=[],plateIndices=[]
  cars.forEach(({item:o},i)=>{
    for(const s of sides){
      const t=(o.length/2-.022)*s,c=cos(o.h),r=sin(o.h)
      const start=plateCorners.length/3
      for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        plateCorners.push(o.x+t*c+a*.255*s*r,.52+b*.0615,o.z+t*r-a*.255*s*c)
        plateUVs.push(.5+.498*a,1-(i+.5-.48*b)/cars.length)
      }
      plateIndices.push(start,start+1,start+2,start,start+2,start+3)
    }
  })
  plateGeo.setAttribute('position',new T.Float32BufferAttribute(plateCorners,3))
  plateGeo.setAttribute('uv',new T.Float32BufferAttribute(plateUVs,2))
  plateGeo.setIndex(plateIndices);plateGeo.computeVertexNormals()
  mesh(plateGeo,plate,0,0,0,false)
  const bark=0x574332
  const rootShade=material({map:radial,transparent:true,depthWrite:false,color:0x28251c,opacity:.38},T.MeshBasicMaterial)
  const foliage=texture(512,512,(c,w,h)=>{
    for(let i=0;i<280;i++){
      const a=i/280*turn,r=Math.sqrt(random()),x=w*.5+cos(a)*r*209,y=h*.5+sin(a)*r*204
      const light=(1-r)*12-y/25+random()*14
      c.fillStyle='hsl(105,30%,'+(18+light)+'%)'
      c.beginPath();c.arc(x,y,18+random()*13,0,turn);c.fill()
      for(let j=0;j<79;j++) {
        const angle=random()*turn,d=Math.sqrt(random())*38,off=sin(angle)*d
        c.fillStyle='hsl('+(79+random()*25)+',41%,'+(22+light-off*.29+random()*17)+'%)'
        c.beginPath();c.ellipse(x+d*cos(angle),y+off,1+random()*5,2+random()*5,angle,0,turn);c.fill()
      }
    }
  })
  const leaves=material({map:foliage,alphaTest:.47,side:T.DoubleSide})
  const grate=0x454947
  function tree(x,z,h) {
    flat(rootShade,x,.168,z,5.01,5.01)
    box(grate,x,.174,z,1.9,.05,1.9)
    for(let j=-6;j<=6;j++)box(0x6a6b63,x+j*.13,.204,z,.061,.035,1.7)
    pole(bark,x,h*.3,z,.18,h*.6)
    for(let i=0;i<5;i++) {
      const a=i*turn/5,s=sin(a),c=cos(a)
      stamp3(cylinder,bark,x+.69*s,h*.48,z+.69*c,.091,h*.323,.091,a,.62)
      face(leaves,x+s*.84,h*.665+random()*.57,z+c*.84,h*.57,h*.641,a,true,-.19)
    }
    face(leaves,x,h*.74,z,h*.67,h*.56,0,true,.39)
    face(leaves,x,h*.74,z,h*.67,h*.56,pi*.5,true,.39)
    face(leaves,x,h*.858,z,h*.61,h*.63,.33,true,-pi/2)
    face(leaves,x,h*.686,z,h*.78,h*.75,.85,true,-pi/2)
  }
  for(const side of sides) {
    // Keep the near side of the overhead camera clear at the target.
    const z=side<0?minZ-4.04:maxZ+5.48
    for(const i of [-2,-1,0,1,2]) {
      if(side>0&&i===0)continue
      tree(i*8.92+(side>0?0:-1.9),z,6.6+random()*(side>0?1.12:2.9))
    }
    for(const d of sides)tree(side*(edge+3.11),end+5.73*d,8.33)
  }
  function bench(x,z,s) {
    flat(shadow,x,.17,z,3.15,1.26)
    for(const i of sides){
      box(iron,x+i*.81,.38,z,.088,.47,.58)
      box(iron,x+i*.81,.66,z+s*.24,.08,1.09,.075)
    }
    for(let j=-1;j<=1;j++) {
      box(oak,x,.61,z+j*.181,2.04,.066,.164)
      box(oak,x,.953+j*.167,z+s*.243,2.04,.136,.07)
    }
    pole(iron,x+1.75,.87,z,.048,1.46)
    pole(0xe46c24,x+1.75,.844,z,.24,.63)
    pole(iron,x+1.75,1.17,z,.245,.054)
  }
  for(const s of sides) {
    const z=s===1?maxZ+1.92:minZ-1.92
    bench(7.31*s,z,s);bench(-13.81*s,z,s)
    for(let j=-2;j<=2;j++) {
      const x=s*(edge+.77),Z=end+j*1.57
      pole(iron,x,.665,Z,.088,1.04)
      pole(cream,x,1.08,Z,.093,.122)
    }
  }
  const parking=material({map:texture(208,280,(c,w,h)=>{
    c.fillStyle='#edf2e8';c.fillRect(0,0,w,h)
    c.fillStyle='#15549d';c.fillRect(6,6,w-12,h-12)
    stamp(c,'P',104,147,225,'#f4f7ed',700)
  })})
  const permit=material({map:texture(384,134,(c,w,h)=>{
    c.fillStyle='#f4f3e7';c.fillRect(0,0,w,h)
    c.strokeStyle='#262d30';c.lineWidth=8;c.strokeRect(4,4,w-8,h-8)
    stamp(c,'mit Parkschein',w*.5,h*.5,46,'#232a2f',700,w-18)
  })})
  for(const x of [-16.95,exerciseId===1?5.25:1.95,16.33]) {
    const z=maxZ+.84,yaw=pi+sin(x)*.21
    pole(zinc,x-.048*sin(yaw),1.71,z-.048*cos(yaw),.047,3.24)
    box(zinc,x,3.03,z,.75,1,.065,yaw)
    face(parking,x+.04*sin(yaw),3.03,z+.04*cos(yaw),.734,.99,yaw)
    box(zinc,x,2.33,z,.77,.31,.06,yaw)
    face(permit,x+.04*sin(yaw),2.33,z+.04*cos(yaw),.76,.299,yaw)
  }
  // Overhead luminaires and pools of warm light. Only two street lamps cast
  // dynamic light on the cars, keeping the draw cost predictable on phones.
  const lampShade=material({color:0xf9eed2},T.MeshBasicMaterial)
  const lampGlow=material({map:radial,color:0xffcd86,transparent:true,opacity:.26,depthWrite:false,blending:T.AdditiveBlending},T.MeshBasicMaterial)
  const halo=material({map:radial,color:0xffebc3,transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending},T.SpriteMaterial)
  const lamps=[]
  for(const s of sides)for(const d of sides) {
    const x=(s===1?14.36:12.41)*d,z=s===1?maxZ+.81:minZ-.81
    pole(iron,x,3.98,z,.08,7.82)
    pole(zinc,x,.88,z,.146,1.56)
    box(iron,x,7.85,z-.94*s,.14,.15,2.01)
    box(zinc,x,7.83,z-1.95*s,.69,.19,1.04)
    box(lampShade,x,7.71,z-1.95*s,.57,.062,.93)
    const lamp=new T.Sprite(halo)
    lamp.scale.set(2.07,1.73,1);lamp.position.set(x,7.61,z-1.95*s)
    world.add(lamp)
    flat(lampGlow,x,.036,z-4.91*s,12.42,12.42)
    if(d===s){
      const light=new T.PointLight(0xffcc89,0,20,1.85)
      light.position.set(x,7.36,z-1.96*s);world.add(light);lamps.push(light)
    }
  }
  const headlights=new T.SpotLight(0xfff6d8,0,25,.708,.77,1.81)
  world.add(headlights,headlights.target)
  // Soft cloud gradients and distant stars use view-space rays so the same sky
  // appears in the main view, mirror cameras and overhead driving camera.
  const skyShader=material({
    uniforms:{high:{value:new T.Color()},low:{value:new T.Color()},mood:{value:0}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 high,low;
      uniform float mood;
      float rnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float haze(vec2 v){
        vec2 i=floor(v),f=fract(v);
        f=f*f*(3.-2.*f);
        return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+vec2(1.)),f.x),f.y);
      }
      void main(){
        vec3 dir=normalize(ray);
        float k=max(dir.y,0.);
        vec3 tint=mix(low,high,pow(k,.57));
        vec2 p=2.8*dir.xz/(.12+k);
        float cloud=haze(p)*.65+haze(p*2.13)*.26+haze(p*4.82)*.09;
        float a=smoothstep(.57,.84,cloud)*smoothstep(.02,.53,k);
        tint=mix(tint,low,a*.69);
        if(mood>1.5)tint+=vec3(.39)*step(.9992,rnd(floor(dir.xy*344.)))*k;
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
      }`
  },T.ShaderMaterial)
  const vault=mesh(new T.SphereGeometry(1,16,12),skyShader,0,0,0,false,false)
  vault.frustumCulled=false;vault.renderOrder=10
  const drops=mobile?800:1700,falling=new T.BufferGeometry(),rainArray=new Float32Array(drops*6)
  const baseHeight=new Float32Array(drops)
  for(let i=0;i<drops;i++) {
    const n=i*6,x=random()*46-23,z=random()*23-11.5+end
    baseHeight[i]=random()*13
    rainArray[n]=x;rainArray[n+2]=z;rainArray[n+3]=x+.051;rainArray[n+5]=z+.037
  }
  geos.add(falling)
  falling.setAttribute('position',new T.BufferAttribute(rainArray,3).setUsage(T.DynamicDrawUsage))
  const rain=new T.LineSegments(falling,material({color:0xd9ecfc,transparent:true,opacity:.33,depthWrite:false},T.LineBasicMaterial))
  rain.frustumCulled=false
  world.add(rain)
  finish()
  let previous=-1,disposed=false
  function update(x,z,h,time=0,weather=0) {
    if(disposed)return
    if(previous!==weather) {
      previous=weather
      const night=weather===2,wet=weather===1
      const low=[0xeaf0f6,0xc0cddb,0x243450][weather],high=[0x4a8cc7,0x67788c,0x060c20][weather]
      sky.set(low);fog.color.set(low);fog.density=wet?.017:night?.015:.008
      skyShader.uniforms.high.value.set(high);skyShader.uniforms.low.value.set(low);skyShader.uniforms.mood.value=weather
      sunlight.color.set(night?0xbbccff:wet?0xf9fcff:0xffecd0)
      sunlight.intensity=night?.48:wet?.54:2.29
      fill.intensity=night?.94:wet?1.98:1.75
      fill.color.set(night?0xa9ccff:wet?0xd4e8ff:0xf1f9ff)
      fill.groundColor.set(night?0x9b8987:0xd7bfa6)
      asphalt.roughness=wet?.28:night?.55:.96
      asphalt.color.set(wet?0x8c979e:night?0xb7bdca:0xffffff)
      asphalt.envMapIntensity=wet?.28:.12
      lamps.forEach(light=>{light.intensity=night?102:wet?13:0})
      lampGlow.opacity=night?.184:0
      halo.opacity=night?.4:wet?.123:0
      lampShade.color.set(night?0xffefb5:0xb8b8b2)
      for(const m of buildings)m.emissive.set(night?0x504539:0)
      for(const m of shopfronts)m.emissive.set(night?0xffd49b:wet?0x625746:0x37291b)
      headlights.intensity=night?61:wet?20:0
      rain.visible=wet
    }
    const front=(Number(spec.length)||4.25)*.5
    headlights.position.set(x+cos(h)*front,.79,z+sin(h)*front)
    headlights.target.position.set(x+cos(h)*(front+8),.05,z+sin(h)*(front+8))
    if(rain.visible){
      const shift=((time*11.2)%13+13)%13
      for(let i=0;i<drops;i++){
        const y=(baseHeight[i]+13-shift)%13
        rainArray[i*6+1]=y;rainArray[i*6+4]=y+.36
      }
      falling.attributes.position.needsUpdate=true
    }
  }
  function dispose() {
    if(disposed)return
    disposed=true
    world.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
    sunlight.shadow.dispose()
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())
    scene.remove(world)
    if(scene.fog===fog)scene.fog=oldFog
    if(scene.background===sky)scene.background=oldBackground
    renderer.shadowMap.enabled=oldShadow;renderer.shadowMap.type=oldType
  }
  update(start.x,start.z,start.h,0,0)
  return {start,target,name,brief,obstacles,check,realistic:Boolean(realistic),update,dispose,materials:{shade:shadow}}
}
})()
