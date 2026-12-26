// Planar, rear-axle bicycle model. SI units. Heading is clockwise from world +X.
;(()=>{
'use strict'
const {abs,min,max,sin,cos,tan,atan,sqrt,exp,sign}=Math
const clip=(v,l,h)=>max(l,min(h,v))
const approach=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
function physics(spec,dim=spec){
 const wb=+spec.wheelbase||+dim.wheelbase||2.62,width=+spec.width||+dim.width||1.8
 const track=width-.21,diameter=+spec.turn||wb*2.7+3.75
 // Approximate the quoted turning circle by the outer front tyre's path.
 const radius=max(wb*1.08,sqrt(max(0,(diameter/2)**2-wb**2))-track/2)
 const lock=atan(wb/radius)
 const ev=spec.fuel==='Electric',mass=spec.mass||1450,power=spec.power||85
 const sprint=clip(spec.zero||11*(.065*mass/power)**.61,3,33)
 const drag=.5*1.22*(spec.height||1.5)*width*.83*(spec.body==='suv'?.34:.29)/mass
 const knee=clip(power*1000/(mass*(ev?4.8:4.15)),8,19)
 const shape=v=>1/Math.sqrt(1+(v/knee)**2)*(ev?1:1-.23*exp(-v*.51))
 let scale=0
 for(let i=0;i<100;i++)scale+=(1/3.6)/shape((i+.5)/3.6)
 scale/=max(2.6,sprint-(ev?.11:.19))
 let wheel=0,throttle=0,pedal=0,bend=0,load=0,roll=0
 function clear(){wheel=throttle=pedal=bend=load=roll=0}
 function step(dt,v,input){
  const wet=input.wet,parking=input.parking,slow=input.slow,rev=input.reverse
  const pressure=input.hard?1:clip(+input.brake||0,0,1),stop=pressure>0
  const gas=stop?0:clip(+input.gas||0,0,1)
  throttle=approach(throttle,gas,gas?(ev?11:6.5):19,dt)
  pedal=approach(pedal,stop?(input.hard?1:pressure*(parking?.43:.69)):0,input.hard?23:stop?12:18,dt)
  const cap=parking?(slow?.8:rev?1.8:2.2):rev?5.4:min((spec.speed||140)/3.6,26)
  // Smooth torque rise and low-speed pedal mapping. Lift-off blends to a stop.
  const rollOff=.12+drag*v*v+(ev?.94:.29)*min(1,v/2.5)
  const freeAccel=scale*shape(v)-drag*v*v*min(1,v/27.78)
  const drive=parking?min(freeAccel,slow?.86:rev?1.26:1.55):rev?min(freeAccel,2.1):freeAccel
  const grip=input.snow?3.12:wet?5.65:8.7
  const engine=stop?0:min(drive,grip*(spec.drive==='Front'?.74:.87))*throttle
  const demand=engine-(1-throttle)*rollOff-pedal*grip
  let accel=clip(demand,-grip,grip)
  if(v>cap)accel=min(accel,-min(2,(v-cap)*4))
  let speed=max(0,min(max(v,cap),v+dt*accel))
  if((stop&&speed<.055)||(!gas&&speed<.012&&throttle<.03))speed=0
  // Rate-limited rack. Inputs are progressively less sensitive at road speed.
  const roadSpeed2=max(0,v*v-10)
  const aim=clip(input.axis||0,-1,1)*lock/(1+.032*roadSpeed2)
  const returning=!aim||sign(aim)!==sign(wheel)
  const rate=lock*(returning?1.72+min(2,v*.21):1.23+min(.9,v*.07))
  wheel+=clip((aim-wheel)*(1-exp(-(returning?11:8)*dt)),-rate*dt,rate*dt)
  if(abs(wheel)<.00025&&!aim)wheel=0
  // Relaxation and finite tyre grip limit lateral acceleration under heavy braking.
  const desired=tan(wheel)/wb/(1+roadSpeed2*(wet?.0015:.00083))
  const lateral=sqrt(max(.18*grip*grip,grip*grip-accel*accel))/max(.1,v*v)
  bend=approach(bend,clip(desired,-lateral,lateral),v<3?48:wet?6.5:9,dt)
  const distance=(v+speed)*.5*dt*(rev?-1:1)
  load=approach(load,clip((speed-v)/max(.000001,dt),-8,6)*(rev?-1:1),8,dt)
  roll=approach(roll,clip(v*v*bend,-8,8),7,dt)
  return {speed,distance,throttle,angle:wheel,curvature:bend,brake:max(pedal,stop?.4:0,ev&&!gas&&v>2?.26:0),pitch:load*.004,roll:roll*.004}
 }
 function advance(x,z,h,distance,curvature){
  const dh=distance*curvature
  const mid=h+dh*.5,ds=abs(dh)<1e-5?distance:2*sin(dh*.5)/curvature
  return {x:x+ds*cos(mid)+wb*.5*(cos(h+dh)-cos(h)),z:z+ds*sin(mid)+wb*.5*(sin(h+dh)-sin(h)),h:h+dh}
 }
 return {step,advance,clear,wb,lock,radius,diameter,track}
}
window.drivePhysics=physics
})()
