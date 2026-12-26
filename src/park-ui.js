;(()=>{
'use strict'
const {cos,sin,abs,min,max,round}=Math
// Keep legacy training records separate from results in the fixed bays.
const tag=(id,i,realistic)=>'spree.fiction.41.parking.'+(realistic?'fixed.':'')+'1.'+id+'.'+i
window.parkingBest=(id,i,realistic=false)=>{
 try{
  const score=Number(localStorage.getItem(tag(id,i,realistic)))
  return Number.isInteger(score)&&score>0&&score<=100?score:0
 }catch{return 0}
}
const metric=n=>n<1?round(n*100)+' cm':n.toFixed(1)+' m'
window.parkingSession=function(ui,scene,spec,dim,index,yard,physics,cockpit,bt){
 const T=THREE,{name,brief,obstacles,target,realistic}=yard
 const mode=realistic?'Realistic':'Training',bay=target.length.toFixed(2)+' × '+target.width.toFixed(2)+' m'
 const find=s=>ui.querySelector(s),el=k=>find('#bf-'+k),set=(k,v)=>{const a=el(k);if(a.textContent!==v)a.textContent=v}
 const ctrl=k=>find('[data-fb="'+k+'"]')
 const L=spec.length||dim.length,W=spec.width||dim.width
 const turnX=[physics.radius+physics.wb/2,yard.start.x-(realistic?.40:.65),-physics.radius+physics.wb/2][index]
 const counterAngle=Math.acos(1-(target.z-yard.start.z)/(2*physics.radius))
 ui.classList.add('pk-run')
 find('.bf-tool small').textContent=mode.toUpperCase()+'  /  0'+(index+1)
 find('.bf-view').setAttribute('aria-label','3D parking practice')
 find('.bf-map').innerHTML='<button data-fb="guide" title="Toggle projected path (G)" aria-label="Toggle projected path"><canvas width="600" height="380"></canvas><span class="pk-path-status"></span></button><div class="bf-to"><strong id="bf-dest">Nearest</strong><small id="bf-left"></small></div>'
 const map=find('.bf-map canvas'),ctx=map.getContext('2d')
 find('.bf-odo').innerHTML='<small>ALIGNMENT</small><strong id="bf-km"></strong>'+bt('guide','Toggle projected path (G)','Path')
 el('limit').textContent='P'
 ctrl('assist').hidden=ctrl('traffic').hidden=true
 ctrl('camera').insertAdjacentHTML('beforebegin',bt('slow','Precision speed (Shift)','Slow'))
 find('.bf-keys').innerHTML='W Move &nbsp; · &nbsp; S Brake &nbsp; · &nbsp; A / D Steer &nbsp; · &nbsp; Arrows Look &nbsp; · &nbsp; R Gear &nbsp; · &nbsp; Shift Slow &nbsp; · &nbsp; G Path &nbsp; · &nbsp; C View &nbsp; · &nbsp; P Pause'
 const dialog=find('.bf-dialog')
 dialog.innerHTML='<div class="pk-kicker">'+mode.toUpperCase()+' PARKING <i></i> '+bay+'</div>'+
  '<div class="trip-head"><h3 id="bf-pause"></h3><span id="bf-odometer"></span></div>'+
  '<p id="pk-intro"></p><div class="pk-fit"></div><div class="pk-results"></div>'+
  '<p class="note" id="pk-help"></p><div class="bf-buttons">'+
  bt('resume','Continue','Continue')+bt('next','Next exercise','Next exercise')+
  bt('restart','Try again','Try again')+bt('back','End parking','Finish')+'</div>'
 const rails=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(2*43*6*3),3)
 positions.setUsage(T.DynamicDrawUsage);rails.setAttribute('position',positions)
 const ribbon=new T.Mesh(rails,new T.MeshBasicMaterial({color:'#6ff7f2',side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false,toneMapped:false}))
 scene.add(ribbon);ribbon.frustumCulled=false;ribbon.renderOrder=5
 let held,impactAt,contacts,started,changes,done,lastBeep,slow=false,guide=!realistic,usedGuide=false,record,score,seconds,reading
 let latest=null
 function reset(){
  held=contacts=changes=score=seconds=0;lastBeep=impactAt=-10;done=started=false
  latest=null;usedGuide=false
  record=parkingBest(spec.id,index,realistic);reading=yard.check(yard.start.x,yard.start.z,yard.start.h)
  ctrl('slow').classList.toggle('bf-on',slow)
  ctrl('next').hidden=true;ctrl('resume').hidden=false;ctrl('restart').hidden=false
 }
 function switches(){
  find('.bf-odo button').classList.toggle('bf-on',guide)
  ctrl('slow').classList.toggle('bf-on',slow)
  ctrl('slow').setAttribute('aria-pressed',String(slow))
  for(const button of ui.querySelectorAll('[data-fb="guide"]'))button.setAttribute('aria-pressed',String(guide))
  find('.pk-path-status').textContent=guide?'Path on':'Path off'
  ribbon.visible=guide
 }
 reset();switches()
 function action(k){
  if(k==='slow')slow=!slow
  if(k==='guide')guide=!guide
  if(k==='gear'&&started)changes++
  switches()
 }
 function collision(t){
  if(t-impactAt>1){contacts++;cockpit.tone(140,.18,.1)}
  impactAt=t;held=0
 }
 const aligned=()=>reading.inside&&reading.angle<=8
 function step(x,z,h,v,dt,braking,moved){
  if(moved){started=true;usedGuide||=guide}
  if(started)seconds+=dt
  reading=yard.check(x,z,h)
  if(braking&&v===0&&aligned())held+=dt
  else held=0
  if(!started||held<.85||done)return false
  done=true
  const off=abs(reading.offset)/(max(.05,(target.width-W)/2)),along=abs(reading.along)/max(.05,(target.length-L)/2)
  score=max(1,round(100-15*off-9*along-reading.angle*2-contacts*12-max(0,changes-2)*2))
  if(score>record)try{localStorage.setItem(tag(spec.id,index,realistic),String(score))}catch{}
  latest={distance:0,parking:true,exercise:index,realistic,score,contacts,usedGuide,changes,
   seconds:round(seconds),offset:abs(reading.offset),angle:reading.angle,
   sideMargin:max(0,reading.side-abs(reading.offset)),endMargin:max(0,reading.endGap-abs(reading.along)),
   summary:mode+' · '+name+' · '+score+'/100 · '+contacts+' contact'+(contacts===1?'':'s')}
  cockpit.tone(988,.28,.09)
  return true
 }
 // Scale the body and its actual finishing angle into a plan of the bay.
 // Measurements are perpendicular to the lines. Mirrors are excluded.
 function plan(){
  const scale=min(144/target.length,68/target.width)
  const l=L*scale,w=W*scale,tl=target.length*scale,tw=target.width*scale
  const dx=80+reading.along*scale,dy=40+reading.offset*scale,a=reading.yaw*180/Math.PI
  return '<svg viewBox="0 0 160 80" aria-hidden="true">'+
   '<rect x="'+(80-tl/2)+'" y="'+(40-tw/2)+'" width="'+tl+'" height="'+tw+'" rx="2" fill="#263c39" stroke="#bce478" stroke-width="1.5"/>'+
   '<g transform="translate('+dx+' '+dy+') rotate('+a+')">'+
   '<rect x="'+(-l/2)+'" y="'+(-w/2)+'" width="'+l+'" height="'+w+'" rx="6" fill="#a5d6e8"/>'+
   '<rect x="'+(-l*.33)+'" y="'+(-w*.42)+'" width="'+(l*.58)+'" height="'+(w*.84)+'" rx="4" fill="#365465"/>'+
   '<rect x="'+(-l*.24)+'" y="'+(-w*.36)+'" width="'+(l*.34)+'" height="'+(w*.72)+'" rx="3" fill="#bedfeb"/>'+
   '<path d="M'+(l*.34)+' -4l4 4 -4 4" stroke="#203845" stroke-linecap="round" stroke-width="2.5" fill="none"/></g></svg>'
 }
 function summary(){
  dialog.classList.toggle('pk-career-done',done&&!!yard.career)
  set('pause',done?'Parked · '+name:name)
  set('odometer',done?score+' / 100':'Paused')
  find('#pk-intro').textContent=done?(score>record?'New personal best. ':'Best for this car · '+record+'/100. ')+
   (contacts?'Try again without contact.':usedGuide?'Clean finish with the path guide.':'Clean finish without the path guide.'):brief
  const fit=find('.pk-fit')
  fit.hidden=!done
  fit.innerHTML=done?plan()+'<div><small>Nearest side line</small><strong>'+metric(latest.sideMargin)+'</strong></div>'+
    '<div><small>Nearest end line</small><strong>'+metric(latest.endMargin)+'</strong></div>':''
  const results=[['Offset',metric(abs(reading.offset))],['Angle',reading.angle.toFixed(1)+'°'],['Time',round(seconds)+' s'],['Shifts',changes],['Contacts',contacts]]
  find('.pk-results').innerHTML=results.map(([label,value])=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>').join('')
  find('#pk-help').textContent=done?
   'Your score rewards centring and alignment. Each contact costs 12 points. Extra shifts after the first two cost 2 each. Margins exclude mirrors.':
   (realistic?'Every car uses this same space. ':'This space adapts to your car. ')+
   'Match the bay arrow, get all four corners inside and hold Brake or S. Tap the map or press G to toggle the path. Use Slow or hold Shift for precision.'
  ctrl('resume').hidden=done
  ctrl('next').hidden=!done||!!yard.career
  ctrl('restart').hidden=done&&!!yard.career
  const label=(button,text)=>{
   button.title=text;button.setAttribute('aria-label',text)
   button.querySelector('span').textContent=text
  }
  label(ctrl('next'),index===2?'Reverse bay':'Next exercise')
  label(find('.bf-buttons [data-fb="back"]'),done?(yard.career?'Continue':'Finish'):'Leave parking')
  find('.bf-popup').scrollTop=0
 }
 // Project the leading corners of the body at the current wheel angle, in either gear.
 function prediction(x,z,h,reverse,angle){
  const k=Math.tan(angle)/physics.wb,dir=reverse?-1:1,edges=[[],[]]
  let hit=false,warning=Infinity,n=0
  for(let i=0;i<=42;i++){
   const p=physics.advance(x,z,h,i*.15*dir,k)
   const c=cos(p.h),s=sin(p.h),u=p.x+c*L*.5*dir,v=p.z+s*L*.5*dir
   for(let j=0;j<2;j++){
    const lateral=W*(j-.5)
    const points=edges[j]
    points.push({x:u-s*lateral,z:v+c*lateral,c,s})
    if(i>0){
     for(const a of [0,1,2,2,1,3]){
      const q=points[a<2?i-1:i],b=(a%2?1:-1)*.025
      positions.setXYZ(n++,q.x-q.s*b,.067,q.z+q.c*b)
     }
    }
   }
   if(i&&yard.check(p.x,p.z,p.h).hit){warning=i*.15;hit=true;break}
  }
  positions.needsUpdate=true;rails.setDrawRange(0,n)
  ribbon.material.color.set(warning<.75?'#ff785f':warning<2?'#ffce64':'#6ff7f2')
  return {edges,hit,warning}
 }
 function draw(x,z,h,reverse,angle,t,v){
  const p=prediction(x,z,h,reverse,angle)
  const {clearance}=reading
  if(p.warning<=1.65&&v>.02&&t-lastBeep>min(.72,.12+p.warning*.37)){
   lastBeep=t;cockpit.tone(p.warning<.6?1120:865,.115,.055)
  }
  const C=ctx,w=map.width,H=map.height
  const span=max(15,abs(target.x-x)+8,(abs(target.z-z)+7.1)*w/H)
  C.setTransform(1,0,0,1,0,0);C.fillStyle='#192e38';C.fillRect(0,0,w,H)
  C.translate(w/2,H/2);C.scale(w/span,w/span);C.translate(-(x+target.x)/2,-(z+target.z)/2)
  const box=(o,fill,edge,arrow)=>{
   C.save();C.translate(o.x,o.z);C.rotate(o.h)
   C.beginPath();C.roundRect(-o.length/2,-o.width/2,o.length,o.width,o.kind==='kerb'?.02:.24)
   C.fillStyle=fill;C.fill()
   if(edge){C.strokeStyle=edge;C.lineWidth=.085;C.stroke()}
   if(arrow){
    C.strokeStyle=arrow;C.lineWidth=.14;C.lineCap='round';C.lineJoin='round'
    C.beginPath();C.moveTo(-.64,0);C.lineTo(.65,0);C.moveTo(.12,-.45);C.lineTo(.65,0);C.lineTo(.12,.45);C.stroke()
   }
   C.restore()
  }
  for(const o of obstacles)box(o,o.kind==='car'?'#526874':'#91a7ad',o.kind==='car'?'#728892':null)
  box(target,aligned()?'#668c43':'#425837','#d2fa78','#d2fa78')
  if(guide)for(const e of p.edges){
   C.beginPath();for(const a of e)C.lineTo(a.x,a.z)
   C.strokeStyle='#7edee6';C.lineWidth=.12;C.stroke()
   if(p.hit){let b=e.at(-1);C.beginPath();C.arc(b.x,b.z,.18,0,7);C.fillStyle='#ff8567';C.fill()}
  }
  box({x,z,h,width:W,length:L},t-impactAt<.8?'#ff9b80':'#f5f8fc','#fff','#143649')
  for(const j of [-1,1]){
   C.save();C.translate(x,z);C.rotate(h);C.translate(physics.wb*.5,j*W*.51);C.rotate(angle)
   C.fillStyle='#69d7ed';C.fillRect(-.38,-.095,.76,.19);C.restore()
  }
  C.resetTransform()
  set('dest',p.warning<1.6?(reverse?'Behind':'Ahead'):'Nearest')
  set('left',metric(p.warning<1.6?p.warning:clearance))
  el('left').style.color=clearance<.18||p.warning<.6?'#ff9174':clearance<.42||p.warning<1.6?'#ffce64':''
 }
 function hud(x,z,h,reverse,v,angle,t,notice){
  draw(x,z,h,reverse,angle,t,v)
  const ok=aligned(),close=Math.hypot(reading.offset,reading.along)<2.7
  let text=index===1?'Back between the cars and straighten up':index===2?'Park nose in, facing the kerb':'Park with the nose facing the aisle'
  const firstLeg=index===2?turnX-x:x-turnX
  if(!guide&&!started)text=(reverse?'Reverse':'Drive')+' · Tap map for path'+(matchMedia('(pointer:coarse)').matches?'':' (G)')
  if(guide&&(reverse===(index!==2))&&abs(z-yard.start.z)<.38&&abs(h)<.16&&firstLeg>-.65){
   if(firstLeg>(index===1?.08:.38))text=(reverse?'Back straight ':'Drive straight ')+metric(firstLeg)+(started?' · Then turn right':reverse?' · W or Reverse':' · W or Drive')
   else text=angle>physics.lock*.90?'Hold right · Move slowly':'Steer fully right · Move slowly'
  }else if(guide&&index===1&&reverse&&h<-.14&&z<target.z+.2){
   text=-h<counterAngle-.10?'Curve right towards the gap':'Steer left to straighten up'
  }else if(guide&&index!==1&&reading.angle<15&&!close)text='Straighten the wheels · Follow the bay'
  if(close){
   // The axis with the largest overshoot tells the driver what to correct.
   if(reading.angle>8)text='Straighten up · '+round(reading.angle)+'° off'
   else if(abs(reading.along)-reading.endGap>abs(reading.offset)-reading.side)
    text=(reading.along>0?'Reverse ':'Drive forward ')+metric(abs(reading.along))+' to centre'
   else text='Centre the car · '+metric(abs(reading.offset))+' too far '+(reading.offset>0?'right':'left')
  }
  if(notice)text=notice
  if(reading.inside&&reading.angle>90)text='Face the other way · Follow the bay arrow'
  if(ok)text=held?'Hold brake · '+min(100,round(held/.85*100))+'%':'In position · Hold S or Brake to finish'
  set('road',done?'Parked':name);set('hint',text);set('arrow',ok?'✓':reverse?'R':'D')
  set('speed',String(round(v*3.6)));set('km',round(reading.angle)+'° off')
  el('arrow').className=t-impactAt<.8?'red':''
 }
 return {reset,step,collision,hud,summary,action,get clearance(){return reading.clearance},get slow(){return slow},get done(){return done},get report(){return latest}}
}
})()
