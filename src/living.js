;(()=>{
'use strict'
const {abs,min,max}=Math
const choices={clear:['Clear','M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0'],
 rain:['Rain','M6 14a4 4 0 0 1-.5-8A6 6 0 0 1 17 7a4 4 0 0 1 1 7M7 17l-2 4m8-4-2 4m8-4-2 4'],
 storm:['Heavy rain','M5 14a4 4 0 0 1 0-8A6 6 0 0 1 17 7a4 4 0 0 1 2 7M13 10l-4 6h5l-3 6M5 17l-2 4m17-4-2 4'],
 fog:['Fog','M6 11a4 4 0 0 1 .5-7 6 6 0 0 1 10.5 2 4 4 0 0 1 2 5M3 14h13m2 0h3M5 18h16M3 22h12'],
 snow:['Snow','M12 1v22M3 6l18 12M3 18 21 6M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4m15 9-4 1 1 4M3 14l4 1-1 4m15-9-4-1 1-4']}
const icon=d=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const moon='M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z'
const clock=h=>[Math.floor(h*60+.00001)/60|0,Math.floor(h*60+.00001)%60].map(n=>String(n).padStart(2,'0')).join(':')
const ramp=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
function atmosphere(){
 const env={hour:13.25,kind:'clear',rate:1,auto:false}
 const cycle=['clear','rain','storm','rain','fog','clear','snow','fog']
 let elapsed=0,index=0
 function set(kind,h=env.hour){
  env.hour=h;env.kind=kind;index=max(0,cycle.indexOf(kind));elapsed=0
  advance(0)
 }
 function advance(dt){
  env.hour=(env.hour+env.rate*dt/3600)%24
  if(env.auto&&(elapsed+=dt)>=45){elapsed-=45;index=(index+1)%cycle.length;env.kind=cycle[index]}
  const {kind,hour}=env
  env.night=max(ramp((6.75-hour)/1.5),ramp((hour-17.5)/1.5))
  env.rush=max(ramp(1-abs(hour-8)/2),ramp(1-abs(hour-17)/2.5))
  env.wet=({clear:0,rain:.78,storm:1,fog:.19,snow:.33})[kind]
  env.weather=env.night>.56?2:kind==='clear'?0:1
  env.precip=kind==='rain'||kind==='storm'||kind==='snow'
  env.label=kind!=='clear'?choices[kind][0]:env.night>.56?'Night':hour>=17&&hour<=18.5?'Sunset':hour>=5.8&&hour<7.15?'Dawn':'Clear'
  env.clock=clock(hour)
 }
 const presets=[['clear',13.25],['rain',13.25],['clear',22],['clear',17+55/60],['storm',20],['fog',7],['snow',9]]
 let quick=0
 function next(){quick=(quick+1)%presets.length;set(...presets[quick])}
 set('clear')
 return {env,set,next,advance}
}
function panels(ui,sky,actions){
 const {env}=sky,find=s=>ui.querySelector(s)
 ui.classList.add('living')
 find('.bf-tool small').textContent='LIVING BERLIN'
 find('.bf-tool').insertAdjacentHTML('beforeend','<button data-fb="conditions" title="Time and weather (T)" aria-label="Time and weather (T)">'+icon('M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2')+'<span></span></button>')
 find('.bf-odo').innerHTML='<small>TRIP</small><strong id="bf-km"></strong><button data-fb="report" title="Journey report (J)">'+icon('M3 21h18M6 17v-6m6 6V3m6 14V8')+'Report</button>'
 find('.bf-keys').textContent='W / S  Pedals  ·  A / D  Steer  ·  Arrows  Look  ·  Q / E  Signal  ·  Z / X  Shoulder  ·  T  Weather  ·  J  Report  ·  M  Map  ·  P  Pause'
 const side=(key,sign)=>'<button data-look="'+sign+'" title="Check '+(sign<0?'left':'right')+' shoulder ('+key+')" aria-label="Check '+(sign<0?'left':'right')+' shoulder" aria-pressed="false">'+icon('M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M'+(sign<0?'6 2 2 5l5 1':'18 2l4 3-5 1'))+'<kbd>'+key+'</kbd></button>'
 const panel=find('.drv-panel')
 panel.insertAdjacentHTML('afterbegin',side('Z',-1))
 panel.insertAdjacentHTML('beforeend',side('X',1))
 ui.insertAdjacentHTML('beforeend','<div class="lv-check" hidden></div>')
 const peek=find('.lv-check'),left=find('[data-look="-1"]'),right=find('[data-look="1"]')
 for(const [btn,dir] of [[left,-1],[right,1]]){
  btn.onpointerdown=e=>{btn.setPointerCapture(e.pointerId);actions.peek(dir)}
  btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=()=>actions.release(dir)
  btn.onclick=e=>{if(!e.detail){actions.peek(dir);actions.release(dir)}}
 }
 const dialog=find('.bf-dialog')
 const tabs=['Route map','Conditions','Journey report']
 const map=document.createElement('div')
 map.className='lv-route'
 for(const n of dialog.querySelectorAll(':scope>.trip-map,:scope>.field,:scope>.note'))map.append(n)
 map.querySelector('.note').textContent='Tap to pin a destination. Drive with WASD. Hold the arrow keys to look around and release to recenter. Q and E signal. Hold Z or X to check over your shoulder. The roads, traffic and signal plans are simplified for play.'
 const bar=find('.bf-buttons')
 bar.before(map)
 map.insertAdjacentHTML('beforebegin','<div class="lv-tabs">'+tabs.map((t,i)=>'<button data-tab="'+i+'">'+t+'</button>').join('')+'</div>')
 map.insertAdjacentHTML('afterend','<div class="lv-settings" hidden>'+
 '<div class="lv-sun"><div><small>SIMULATED TIME</small><output></output></div><div class="lv-cycle"><span></span></div></div>'+
 '<input aria-label="Time of day" type="range" min="0" max="1439" step="1" class="lv-slider"><div class="lv-hours">'+[[0,'00:00'],[360,'06:00'],[720,'12:00'],[1075,'Sunset'],[1439,'23:59']].map(([m,t])=>'<button data-min="'+m+'">'+t+'</button>').join('')+'</div>'+
 '<div class="lv-weather">'+Object.entries(choices).map(([k,[name,d]])=>'<button data-kind="'+k+'">'+icon(d)+name+'</button>').join('')+'</div>'+
 '<div class="lv-options"><label>Time speed<select aria-label="Time speed"><option value="0">Fixed</option><option value="1">Real time</option><option value="12">12×</option><option value="60">60×</option><option value="240">240×</option></select></label>'+
 '<label><input type="checkbox"> Change weather every 45 s</label></div>'+
 '<p class="note">The clock controls the sun, street lights and rush hours. Rain and snow reduce grip. The weather button cycles through seven scenes.</p></div>'+
 '<div hidden class="jr-panel lv-report"></div>')
 const slider=find('.lv-slider'),rate=find('.lv-options select'),auto=find('.lv-options input')
 const panes=[map,find('.lv-settings'),find('.lv-report')]
 const tabList=[...ui.querySelectorAll('[data-tab]')],weathers=[...ui.querySelectorAll('[data-kind]')]
 const clockButton=find('[data-fb=conditions] span'),weatherButton=find('[data-fb=weather]')
 const weatherText=weatherButton.querySelector('span')
 const sun=find('.lv-sun output'),disc=find('.lv-cycle span')
 const titles=['Berlin · Trip map','Time & weather','Journey report']
 weatherButton.title='Cycle scenes · T for conditions';weatherButton.setAttribute('aria-label','Cycle scenes · T for conditions')
 let label='',current=0
 function sync(){
  if(clockButton.textContent!==env.clock)clockButton.textContent=env.clock
  if(label!==env.label){
   label=env.label
   weatherText.textContent=label==='Heavy rain'?'Storm':label
   weatherButton.querySelector('svg').outerHTML=icon(label==='Night'?moon:choices[env.kind][1])
  }
 }
 function edit(){
  sync()
  slider.value=Math.floor(env.hour*60+.00001)
  rate.value=env.rate;auto.checked=env.auto;sun.textContent=env.clock
  disc.style.left=(env.hour/24*100)+'%'
  weathers.forEach(b=>b.setAttribute('aria-pressed',String(env.kind===b.dataset.kind)))
 }
 function draw(){edit();actions.preview()}
 slider.oninput=()=>{sky.set(env.kind,+slider.value/60);draw()}
 rate.onchange=()=>{env.rate=+rate.value}
 auto.onchange=()=>{env.auto=auto.checked}
 for(const b of ui.querySelectorAll('[data-min]'))b.onclick=()=>{sky.set(env.kind,+b.dataset.min/60);draw()}
 for(const b of weathers)b.onclick=()=>{sky.set(b.dataset.kind);draw()}
 function open(tab){
  current=tab;find('.bf-popup').classList.toggle('editing',tab===1)
  find('#bf-pause').textContent=titles[tab]
  panes.forEach((v,i)=>{v.hidden=i!==tab;tabList[i].setAttribute('aria-pressed',String(i===tab))})
  if(tab===1)edit()
  if(tab===2)berlinJourney.display(panes[2],actions.report())
  find('.bf-popup').scrollTop=0
 }
 tabList.forEach((b,i)=>b.onclick=()=>open(i))
 let old=''
 function observe(nearby,direction,signal){
  sync()
  const a=nearby.left,b=nearby.right
  const key=[a?.kind,b?.kind,direction,signal,a?.bus,b?.bus].join()
  if(key===old)return
  old=key
  for(const [btn,dir,q] of [[left,-1,a],[right,1,b]]){
   btn.classList.toggle('occupied',!!q)
   btn.setAttribute('aria-pressed',String(dir===direction))
   ui.classList.toggle(dir<0?'lv-left':'lv-right',!!q)
  }
  const side=direction||(signal===1&&b?1:signal===-1&&a?-1:0)
  const q=side<0?a:b
  peek.hidden=!side
  peek.classList.toggle('risk',!!q)
  if(side)peek.textContent=(side>0?'Right':'Left')+' shoulder'+(q?' · '+berlinJourney.titleOf(q)+' alongside':' · Checking')
 }
 sync()
 return {sync,open,observe,get tab(){return current}}
}
window.LivingBerlin={atmosphere,panels}
})()
