/* Embedded engine recordings, plus motor, intake, tyre and wind layers.
   All sources run on the game clock. Context creation is by user gesture. */
;(()=>{
'use strict'
const clamp=x=>Math.max(0,Math.min(1,x))
function create(spec,provided){
 const ctx=provided||new (window.AudioContext||window.webkitAudioContext)()
 const gain=ctx.createGain(),filter=ctx.createBiquadFilter(),bus=ctx.createDynamicsCompressor()
 filter.type='lowpass';filter.frequency.value=5000;filter.Q.value=.18
 bus.threshold.value=-14;bus.knee.value=8;bus.ratio.value=5
 gain.gain.value=0;gain.connect(filter);filter.connect(bus);bus.connect(ctx.destination)
 const ev=spec.fuel==='Electric',hybrid=/hybrid/i.test(spec.fuel),diesel=spec.fuel==='Diesel'
 const voice=(node,level=0)=>{
  const g=ctx.createGain();g.gain.value=level;node.connect(g);g.connect(gain);return g.gain
 }
 const set=(p,v,t=.055)=>p.setTargetAtTime(v,ctx.currentTime,t)
 const tone=(freq,wave='sine')=>{
  const o=ctx.createOscillator();o.type=wave;o.frequency.value=freq
  const amp=voice(o);o.start();return {amp,hz:o.frequency}
 }
 const noise=(hz,q)=>{
  const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),x=b.getChannelData(0)
  for(let i=0;i<x.length;i++)x[i]=Math.random()*2-1
  const o=ctx.createBufferSource(),f=ctx.createBiquadFilter()
  o.buffer=b;o.loop=true;f.type='bandpass';f.frequency.value=hz;f.Q.value=q
  o.connect(f);o.start();return {amp:voice(f),hz:f.frequency}
 }
 const tyres=noise(550,.73),wind=noise(153,.55),intake=noise(265,1.3),wetRoad=noise(3100,.7)
 const motor=tone(90),inverter=tone(340),sub=tone(45,'triangle'),trans=tone(180)
 const mixes=[]
 const ready=Promise.all((ev?[]:window.SOUNDS).map(async (s,i)=>{
  const bytes=Uint8Array.from(atob(s),x=>x.charCodeAt(0))
  const b=await ctx.decodeAudioData(bytes.buffer)
  if(ctx.state==='closed')return
  const o=ctx.createBufferSource();o.buffer=b;o.loop=true
  mixes[i]={pitch:o.playbackRate,amp:voice(o)};o.start()
 })).catch(()=>{})
 function bell(){
  for(const beat of [0,.28])for(const [hz,l] of [[990,.044],[1530,.032],[2480,.009]]){
   const o=ctx.createOscillator(),t=ctx.currentTime+beat,a=voice(o)
   o.frequency.value=hz;a.setValueAtTime(.0001,t);a.linearRampToValueAtTime(l,t+.007)
   a.exponentialRampToValueAtTime(.0001,t+.77);o.start(t);o.stop(t+.8)
  }
 }
 const ratios=[402,260,184,139,112,93,79,67]
 const maxGear=Math.max(2,Math.min(ratios.length,Number(spec.gears)||6))
 let gear=0,last=-1,shift=-1,ring=-10,rang=false,rpm=820
 function update(t,v,gas,reverse,wet,inside,tram=false,brake=0){
  if(t<last){last=shift=ring=-10;gear=0;rang=false}
  if(t-last<.022)return
  const dt=Math.min(.13,t-last);last=t
  const drive=clamp(Number(gas)||0)*(1-clamp(Number(brake)||0))
  const kmh=Math.abs(v)*3.6,speed=clamp(kmh/67)
  if(tram&&!rang&&t-ring>4.5){bell();ring=t}
  rang=tram
  if(reverse)gear=0
  if(!ev&&!reverse&&t-shift>.66){
   const raw=ratios[gear]*v
   if(gear<maxGear-1&&raw>(diesel?2150:2620)+drive*900){gear++;shift=t}
   else if(gear>0&&raw<1240){gear--;shift=t}
  }
  const moving=clamp(v/2.5),load=drive*(.35+.65*moving)*(t-shift<.18?.36:1)
  const idle=diesel?770:835,shaft=ratios[gear]*v
  const target=Math.min(5600,Math.max(idle,shaft, idle+load*(1-moving)*1350))
  rpm+=(target-rpm)*(1-Math.exp(-dt*11))
  const combustion=ev?0:hybrid?clamp((kmh-20)/12+drive*1.1-.55):1
  const motorLevel=(ev?1:hybrid?1-combustion*.78:0)*moving
  const f=rpm/30*(diesel?.93:1)
  const blend=clamp((rpm-1570)/1650+load*.34),level=(.26+load*.42+moving*.12)*combustion
  if(mixes[0]){set(mixes[0].pitch,f/71);set(mixes[0].amp,level*Math.sqrt(1-blend))}
  if(mixes[1]){set(mixes[1].pitch,f/105);set(mixes[1].amp,level*Math.sqrt(blend))}
  set(sub.hz,Math.max(26,f));set(sub.amp,level*(diesel?.093:.061))
  set(intake.hz,172+f*2.35);set(intake.amp,combustion*(.022+load*.12))
  set(motor.hz,86+v*19.5);set(motor.amp,motorLevel*(.015+.044*load+.017*brake))
  set(inverter.hz,310+v*34);set(inverter.amp,motorLevel*(.002+.008*load))
  set(trans.hz,215+v*60);set(trans.amp,reverse?.034*moving:0)
  set(tyres.hz,300+speed*470);set(tyres.amp,(.166+.07*wet)*speed**.73)
  set(wind.amp,.24*speed*speed);set(wetRoad.amp,.09*wet*speed)
  set(filter.frequency,inside?1700:5500,.17)
 }
 function enable(on){if(on&&ctx.state==='suspended')ctx.resume().catch(()=>{});set(gain.gain,on?.76:0,.04)}
 return {ctx,ready,enable,update,get gear(){return gear+1},get rpm(){return rpm}}
}
window.DriveSound={create}
})()
