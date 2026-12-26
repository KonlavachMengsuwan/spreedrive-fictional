/* SpreeDrive — real-time mirrors. Called immediately after the main camera pass.
   Three rear-looking cameras feed small GPU textures. No canvas copies or pixel reads. */
;(() => {
 'use strict'
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
 const glassVertex=`
  varying vec2 uvGlass;
  void main(){
    uvGlass=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
 const glassFragment=`
  varying vec2 uvGlass;
  uniform sampler2D reflection;
  uniform vec2 pixels;
  uniform float radius,wing;
  void main(){
    vec2 p=uvGlass-.5;
    vec2 q=abs(p)*pixels-.5*pixels+radius;
    float dist=length(max(q,vec2(0.)))+min(max(q.x,q.y),0.)-radius;
    if(dist>.5)discard;
    // The cameras face backward. Invert U so physical left is screen left.
    // The side mirrors are slightly convex, with gentler compression in the centre.
    vec2 st=p*vec2(-1.,1.);
    st*=1.+wing*.115*(dot(st,st)-.5);
    vec3 c=texture2D(reflection,st+.5).rgb;
    float edge=smoothstep(.04,.44,dot(p,p));
    c=c*vec3(.895,.988,1.035)*(1.-.19*edge)+vec3(.009,.018,.024);
    c+=vec3(.016,.022,.028)*smoothstep(.42,.96,uvGlass.y);
    gl_FragColor=vec4(c,1.-smoothstep(-.85,.35,dist));
    #include <colorspace_fragment>
  }`
 function installMirrors(root,renderer,scene,player,spec={}){
  const T=window.THREE
  const body=player.children.find(c=>c.userData?.dimensions)
  const size=body?.userData.dimensions||spec
  const width=clamp(Number(size.width)||1.79,1.3,2.4)
  const length=clamp(Number(size.length)||4.25,2.2,6)
  const height=clamp(Number(size.height)||1.51,1.13,2.43)
  const guided=root.classList.contains('dd-mode')
  const compact=window.matchMedia('(pointer:coarse)').matches
  let mode=0,dirty=true,disposed=false,prevTime=-1,prevGear=null,prevMood=null,prevDriver=null
  const overlay=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.1,10)
  eye.position.z=2
  const glass=new T.PlaneGeometry(1,1)
  const layer=document.createElement('div')
  layer.className='sd-mirrors';layer.hidden=true
  layer.setAttribute('aria-hidden','true')
  root.insertBefore(layer,root.querySelector(':scope > .bf-top,:scope > .dd-top')||null)
  const mirrors=[0,-1,1].map(side=>{
   const shell=document.createElement('div')
   shell.className='sd-mirror sd-'+(side===0?'rear':side<0?'left':'right')
   layer.appendChild(shell)
   const camera=new T.PerspectiveCamera(26,3,.052,guided?470:2660)
   const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false,
    minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,colorSpace:T.SRGBColorSpace})
   target.texture.name='Vehicle mirror '+side
   const material=new T.ShaderMaterial({
    uniforms:{reflection:{value:target.texture},pixels:{value:new T.Vector2()},radius:{value:12},wing:{value:Math.abs(side)}},
    vertexShader:glassVertex,fragmentShader:glassFragment,
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false
   })
   const quad=new T.Mesh(glass,material)
   quad.frustumCulled=false;overlay.add(quad)
   return {side,shell,camera,target,quad,last:-Infinity}
  })
  // Reflow only when a HUD element changes size. Do not query layout every frame.
  const obstructions=Array.from(root.querySelectorAll(
   '.drv-panel,.bf-top>*,.bf-map,.bf-speed,.bf-navigate,.bf-odo,.bf-touch>div,.dd-top>*,.dd-route,.dd-gauge,.dd-tip,.dd-status,.dd-touch>div'
  ))
  const observer=new ResizeObserver(()=>{dirty=true})
  observer.observe(root);obstructions.forEach(el=>observer.observe(el))
  function place(m,x,y,w,h){
   w=Math.round(w);h=Math.round(h);x=Math.round(x);y=Math.round(y)
   const frame=Math.round(clamp(h*.063,3,7))
   const r=Math.round(clamp(h*(m.side?.32:.235),7,36))
   const {shell,target,camera,quad}=m
   shell.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;--rim:'+frame+'px;--curve:'+r+'px'
   const cap=m.side?(compact?156:212):(compact?292:392)
   const scale=Math.min(1.3,renderer.getPixelRatio(),cap/w)
   target.setSize(Math.max(32,Math.round(w*scale)),Math.max(14,Math.round(h*scale)))
   quad.position.set(x+w*.5,eye.top-y-h*.5,0)
   quad.scale.set(w,h,1)
   quad.material.uniforms.pixels.value.set(w,h)
   quad.material.uniforms.radius.value=r
   camera.aspect=w/h
   m.last=-Infinity
  }
  function layout(){
   const rect=root.getBoundingClientRect(),W=rect.width,H=rect.height
   if(W<1||H<1)return false
   Object.assign(eye,{left:0,right:W,top:H,bottom:0});eye.updateProjectionMatrix()
   const panel=root.querySelector('.drv-panel')
   if(panel&&!obstructions.includes(panel)){obstructions.push(panel);observer.observe(panel)}
   const boxes=obstructions.map(el=>{
    const b=el.getBoundingClientRect()
    return {l:b.left-rect.left,r:b.right-rect.left,t:b.top-rect.top,b:b.bottom-rect.top,w:b.width,h:b.height}
   }).filter(b=>b.w>1&&b.h>1)
   const tiny=H<500, portrait=W<600&&H>W
   const gap=tiny?5:8
   const border=clamp(.015*W,6,24)
   const desired=Math.round(Math.min(portrait?W*.53:Math.max(194,W*.248),H*.489,366))
   const aspect=tiny?3.37:portrait?3.1:3.34
   const top=Math.max(gap,Math.min(border,...boxes.map(b=>b.t).filter(t=>t>=0)))
   // Locate a continuous gap near the upper centre, or use the next available row.
   // This accommodates translated button labels, the parking map, and phone cutouts.
   let choice=null
   const candidates=[top,...boxes.map(b=>b.b+gap).filter(y=>y<H*.47)]
   for(const y of candidates){
    let spaces=[[border,W-border]]
    for(const b of boxes){
     if(b.b+gap<=y||b.t-gap>=y+desired/aspect)continue
     const next=[]
     for(const [a,d] of spaces){
      if(a<b.l-gap)next.push([a,Math.min(d,b.l-gap)])
      if(d>b.r+gap)next.push([Math.max(a,b.r+gap),d])
     }
     spaces=next
    }
    for(const [a,d] of spaces){
     const w=Math.min(desired,d-a)
     if(w<Math.min(desired*.59,142))continue
     const x=clamp((W-w)*.5,a,d-w)
     const score=(desired-w)*1.61+Math.abs(x+w*.5-W*.5)*.81+y
     if(!choice||score<choice.score)choice={x,y,w,score}
    }
   }
   const {x,y,w}=choice||{x:(W-desired)/2,y:Math.min(126,H*.27),w:desired}
   const h=Math.round(w/aspect)
   place(mirrors[0],x,y,w,h)
   if(mode===2){
    // Side mirrors stay paired. A short landscape phone may need smaller housings
    // below the minimap or a small inward offset beside it.
    const preferred=Math.round(Math.min(portrait?W*.221:Math.max(109,W*.145),H*.30,198))
    const inset=Math.ceil(clamp(W*.011,5,21)),level=H*(portrait?.455:!tiny&&root.classList.contains('in-seat')?.41:.50)
    const obstacles=boxes.concat({l:x,t:y,r:x+w,b:y+h+5})
    const margins=[inset,...obstacles.flatMap(b=>[b.r+gap,W-b.l+gap]).filter(d=>d>=inset&&d<W*.29)]
    let best=null
    for(const scale of [1,.93,.84,.74,.64]){
     const sw=Math.round(preferred*scale),sh=Math.round(sw/1.82)
     if(sw<54)continue
     for(const edge of margins){
      if(edge+sw>W*.4)continue
      const occupied=obstacles.filter(b=>(b.r>edge-gap&&b.l<edge+sw+gap)||(b.r>W-edge-sw-gap&&b.l<W-edge+gap))
      const candidates=[level-sh*.5,...occupied.flatMap(b=>[b.b+gap,b.t-gap-sh])]
      for(const row of candidates){
       if(row<gap||row+sh>H-gap||occupied.some(b=>row<b.b+gap-.1&&row+sh>b.t-gap+.1))continue
       const score=(preferred-sw)*1.95+(edge-inset)*.84+Math.abs(row+sh*.5-level)
       if(!best||score<best.score)best={score,edge,row,sw,sh}
      }
     }
    }
    const {edge,row,sw,sh}=best||{edge:inset,row:level-preferred*.27,sw:preferred,sh:preferred*.55}
    place(mirrors[1],edge,row,sw,sh)
    place(mirrors[2],W-edge-sw,row,sw,sh)
   }
   dirty=false
   return true
  }
  function setMode(n){
   if(disposed)return
   mode=n===2?2:n===1?1:0
   root.classList.toggle('sd-has-mirrors',!!mode)
   layer.hidden=!mode
   for(const m of mirrors){
    m.quad.visible=Boolean(mode&&(mode===2||!m.side))
    m.shell.hidden=!m.quad.visible
    m.last=-Infinity
   }
   dirty=true
  }
  function capture(m,state){
   const {side,camera,target}=m,{x,z,h,reverse,time}=state
   const fx=Math.cos(h),fz=Math.sin(h)
   // Physical right is (-fz,fx). Each wing looks past its own rear corner.
   const lateral=side?(width*.50+.103)*side:0
   const front=side?length*.042:-length*(reverse?.48:.31)
   const eyeY=side?Math.max(.92,height*.725):height*(reverse?.751:.879)
   camera.position.set(x+fx*front-fz*lateral,eyeY,z+fz*front+fx*lateral)
   const out=side*(reverse?.371:.349)
   const pitch=side?(reverse?.277:.105):(reverse?.211:.063)
   const dx=-fx*Math.cos(out)-fz*Math.sin(out),dz=-fz*Math.cos(out)+fx*Math.sin(out)
   camera.lookAt(camera.position.x+dx,eyeY-Math.tan(pitch),camera.position.z+dz)
   const hfov=side?(reverse?66:58):(reverse?83:66)
   camera.fov=2*Math.atan(Math.tan(hfov*Math.PI/360)/camera.aspect)*180/Math.PI
   camera.updateProjectionMatrix()
   // The centre camera looks through the back window. The wing cameras retain the
   // real bodywork in the inner sliver of the mirror, including in first-person mode.
   player.visible=!!side
   if(body)body.visible=!!side
   renderer.setRenderTarget(target)
   renderer.render(scene,camera)
   m.last=time
  }
  function render(state){
   if(disposed||mode===0)return
   const {time,reverse,weather,driver}=state
   if(prevDriver!==driver){prevDriver=driver;dirty=true}
   if(dirty&&!layout())return
   const force=time<prevTime||reverse!==prevGear||weather!==prevMood
   prevTime=time;prevGear=reverse;prevMood=weather
   let due=null,max=1
   const refresh=[]
   for(const m of mirrors){
    if(!m.quad.visible)continue
    if(force||m.last===-Infinity){refresh.push(m);continue}
    const hz=m.side?(reverse?16:12):(reverse?25:mode===1?24:20)
    const score=(time-m.last)*hz
    if(score>=max){max=score;due=m}
   }
   // Stagger the three feeds. Reuse existing targets on frames with no feed due.
   if(!refresh.length&&due)refresh.push(due)
   const auto=renderer.autoClear
   try{
    if(refresh.length){
     const oldTarget=renderer.getRenderTarget(),fog=scene.fog
     const density=fog?.density
     const shadow=renderer.shadowMap,wasAuto=shadow.autoUpdate,needed=shadow.needsUpdate
     const oldWorld=scene.matrixWorldAutoUpdate,visible=player.visible,shown=body?.visible
     try{
      // The main camera already computed all world matrices and directional shadows.
      scene.matrixWorldAutoUpdate=false
      shadow.autoUpdate=false;shadow.needsUpdate=false
      renderer.autoClear=true
      // The practice street starts only 40 m behind the spawn point. Blend its
      // far edge into the skyline, relaxing to normal haze as the car moves.
      if(guided&&fog?.isFogExp2)fog.density=Math.max(density,1.86/(40+Math.max(0,-state.z)))
      for(const m of refresh)capture(m,state)
     }finally{
      renderer.setRenderTarget(oldTarget)
      player.visible=visible
      if(body)body.visible=shown
      if(guided&&fog?.isFogExp2)fog.density=density
      scene.matrixWorldAutoUpdate=oldWorld
      shadow.autoUpdate=wasAuto;shadow.needsUpdate=needed
     }
    }
    renderer.autoClear=false
    renderer.render(overlay,eye)
   }finally{renderer.autoClear=auto}
  }
  function dispose(){
   if(disposed)return
   disposed=true;observer.disconnect();layer.remove()
   root.classList.remove('sd-has-mirrors')
   for(const m of mirrors){m.target.dispose();m.quad.material.dispose()}
   glass.dispose()
  }
  return {setMode,render,dispose}
 }
 window.installMirrors=installMirrors
})()
