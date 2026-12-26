;(()=>{
'use strict'
const icons=[
 ['left','Q','Left indicator','M11 4 2 12l9 8v-5h10V9H11z'],
 ['both','H','Hazard lights','M12 3 2 20h20zM12 9v4m0 3v.2'],
 ['right','E','Right indicator','M13 4l9 8-9 8v-5H3V9h10z'],
 ['mirror','V','Cycle mirrors','M4 6h16l2 10H2zM12 3v3m-6 7 3-3m2 3 3-3']
]
window.driverControls=function(root,renderer,scene,player,paint,spec,body,physics,isPaused,getAudio,parking=false,centerOutside=null){
 const lights=body?vehicleLights(body,spec):null
 const panel=document.createElement('div')
 panel.className='drv-panel'
 panel.innerHTML=icons.map(([id,key,title,path])=>'<button type="button" data-lamp="'+id+'" title="'+title+' ('+key+')" aria-label="'+title+' ('+key+')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg><kbd>'+key+'</kbd></button>').join('')+'<div class="drv-rack"><i></i></div>'
 root.append(panel)
 // The standard gamepad mapping exposes analogue triggers and a left stick.
 const pad={axis:0,gas:0,brake:0}
 let previous=0,unavailable=false,tilt=0
 function readPad(action){
  if(unavailable)return
  let device
  try{device=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard')}
  catch{unavailable=true}
  if(!device){
   previous=tilt=pad.axis=pad.gas=pad.brake=0;return
  }
  const input=device.axes[0]||0,mag=Math.min(1,Math.max(0,(Math.abs(input)-.115)/.885))
  pad.axis=Math.sign(input)*mag*(.38+.62*mag)
  const trigger=i=>Math.max(0,((device.buttons[i]?.value||0)-.025)/.975)
  pad.gas=trigger(7);pad.brake=trigger(6)
  const mask=device.buttons.reduce((n,b,i)=>b.pressed?n|1<<i:n,0),changed=mask&~previous
  previous=mask
  if(changed&16)press(0)
  if(changed&32)press(2)
  if(changed&8)press(3)
  if(changed&1)action('gear')
  if(changed&4)action('camera')
  if(Math.abs(input)>.65&&Math.sign(input)!==tilt){
   tilt=Math.sign(input);action(tilt<0?'left':'right')
  }else if(Math.abs(input)<.3)tilt=0
 }
 let seat=null,throttle=0,pedal=0
 // Keyboard look uses its own axes. Sample them on the simulation clock so
 // the car controls, keyboard repeat rate and display refresh are independent.
 const arrows=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let horizontal=0,vertical=0
 const pan={yaw:0,pitch:0}
 function clearPan(){
  arrows.clear()
  horizontal=vertical=pan.yaw=pan.pitch=0
 }
 function recenter(){
  clearPan()
  seat?.recenter()
  centerOutside?.()
 }
 function axis(value,minus,plus,dt){
  const target=Number(arrows.has(plus))-Number(arrows.has(minus))
  if(reduced)return target
  const step=dt*(target?2.45:3.3)
  return value+Math.max(-step,Math.min(step,target-value))
 }
 const ease=v=>v*Math.abs(v)*(3-2*Math.abs(v))
 function advancePan(dt){
  // Keep short taps visible even if both key events fall between frames.
  for(const [code,press] of arrows){
   press.remaining-=dt
   if(!press.held&&press.remaining<=0)arrows.delete(code)
  }
  horizontal=axis(horizontal,'ArrowLeft','ArrowRight',dt)
  vertical=axis(vertical,'ArrowUp','ArrowDown',dt)
  pan.yaw=ease(horizontal)*1.48
  pan.pitch=ease(vertical)*(vertical<0?.35:.49)
 }
 // Orbit both the eye and its direction around the same point on the car.
 // The unmodified chase pose is computed by each mode again on the next frame.
 const pivot=new THREE.Vector3(),offset=new THREE.Vector3(),right=new THREE.Vector3(),up=new THREE.Vector3(0,1,0)
 function panOutside(camera,x,y,z){
  if(!pan.yaw&&!pan.pitch)return
  pivot.set(x,y,z)
  offset.copy(camera.position).sub(pivot)
  const elevation=Math.atan2(offset.y,Math.hypot(offset.x,offset.z))
  const tilt=Math.max(.055-elevation,Math.min(1.525-elevation,pan.pitch))
  right.set(1,0,0).applyQuaternion(camera.quaternion)
  offset.applyAxisAngle(right,-tilt).applyAxisAngle(up,-pan.yaw)
  camera.position.copy(pivot).add(offset)
  camera.rotateX(-tilt)
  camera.rotateOnWorldAxis(up,-pan.yaw)
 }
 const mirrors=installMirrors(root,renderer,scene,player,spec)
 const buttons=[...panel.querySelectorAll('button')],marker=panel.querySelector('i')
 let signal=0,phase=0,lit=false,turned=false,clock=0,manualView=false,cam=-1,view=-1,lastRack=-99
 const turn=(n)=>{signal=signal===n?0:n;phase=0;lit=false;turned=false;clock=0;paintSignals()}
 function tone(freq,duration,vol=.035){
  const ctx=getAudio()
  if(!ctx||ctx.state!=='running')return
  const o=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  o.type=duration<.05?'triangle':'sine';o.frequency.value=freq
  gain.gain.setValueAtTime(vol,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  o.connect(gain);gain.connect(ctx.destination);o.start();o.stop(t+duration+.01)
 }
 function setMode(n){
  view=n;mirrors.setMode(n)
  const title=['Mirrors off','Rear mirror','All mirrors'][n]+' · V to cycle'
  buttons[3].title=title;buttons[3].dataset.mode=n;buttons[3].setAttribute('aria-label',title)
  buttons[3].setAttribute('aria-pressed',String(n>0))
 }
 function camera(mode){
  if(mode===cam)return
  clearPan();cam=mode
  if(cam===1&&!seat)seat=makeSeat(root,renderer,scene.environment,spec,paint,isPaused)
  seat?.show(cam===1)
  if(!manualView)setMode(mode===1||parking?2:matchMedia('(max-width:760px),(max-height:500px)').matches?0:1)
 }
 function press(i){
  if(isPaused())return
  if(i===3){manualView=true;setMode((view+1)%3)}
  else turn([-1,2,1][i])
 }
 function paintSignals(){
  buttons.slice(0,3).forEach((b,i)=>{
   const chosen=signal===[-1,2,1][i]
   b.setAttribute('aria-pressed',String(chosen))
   b.classList.toggle('pulse',lit&&(chosen||signal===2))
  })
 }
 function key(e){
  if(e.ctrlKey||e.altKey||e.metaKey||isPaused()||e.target.matches?.('input,select,textarea,[contenteditable]'))return
  if(e.code.startsWith('Arrow')||e.code==='Home'){
   e.preventDefault()
   if(!e.repeat){
    if(e.code==='Home')recenter()
    else arrows.set(e.code,{held:true,remaining:.12})
   }
   return
  }
  if(e.repeat)return
  const i=icons.findIndex(a=>e.code==='Key'+a[1]);if(i===-1)return
  e.preventDefault();press(i)
 }
 buttons.forEach((b,i)=>b.onclick=()=>press(i))
 const release=e=>{
  const press=arrows.get(e.code)
  if(press)press.held=false
 }
 window.addEventListener('keydown',key,true)
 window.addEventListener('keyup',release,true)
 function update(dt,distance,angle,brake,reverse,weather,input=0,lamps=false){
  advancePan(dt)
  throttle=input;pedal=brake
  if(signal){
   phase=(phase+dt)%.74
   if(signal!==2){
    if(signal*angle>Math.min(.11,physics.lock*.24))turned=true
    if(turned&&Math.abs(angle)<.044&&Math.abs(distance)>.0001)clock+=dt
    else clock=0
    if(clock>.22)turn(0)
   }
   const next=signal!==0&&phase<.37
   if(lit!==next){lit=next;paintSignals();tone(lit?1140:780,.039,.068)}
  }
  lights?.update({dt,distance,steer:angle,brake,reverse,left:lit&&(signal===-1||signal===2),right:lit&&(signal===1||signal===2),night:lamps||weather===2})
  const rack=Math.round(angle/physics.lock*46)
  if(rack!==lastRack){marker.style.left=(50+rack)+'%';lastRack=rack}
 }
 function reset(){clearPan();seat?.recenter();turn(0);marker.style.left='50%';lastRack=0}
 function dispose(){seat?.dispose();window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',release,true);lights?.dispose();mirrors.dispose();panel.remove()}
 reset()
 return {get signal(){return signal},get look(){return cam===1?seat?.look||0:0},pad,readPad,camera,update,reset,dispose,tone,
  panOutside,clearPan,recenter,
  position:(camera,state)=>seat.frame(camera,state,pan),
  render:state=>{
   if(state.driver)seat.render({...state,throttle,brake:pedal,lock:physics.lock,left:lit&&(signal===-1||signal===2),right:lit&&(signal===1||signal===2)})
   const lookingAway=state.driver&&(Math.abs(pan.yaw)>.62||Math.abs(pan.pitch)>.23)
   root.classList.toggle('drv-looking',lookingAway)
   if(!state.shoulder&&!lookingAway)mirrors.render(state)
  }}
}
})()
