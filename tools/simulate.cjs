/*
 * SpreeDrive · fictional fleet. Each line is a hand-set game chassis, not
 * a market listing. No network access or external data is used.
 * Regenerate with node tools/simulate.cjs; --check verifies a saved export.
 */
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const root = path.resolve(__dirname, '..')
const slug = name => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')
const seedFor = s => [...s].reduce((n,c) => (n * 31 + c.codePointAt(0)) >>> 0, 7)
const round = n => +n.toFixed(1)
const cm = n => +n.toFixed(2)


// Name / chassis / engines in trim order / main dimensions in cm (L W H) /
// base kg / boot litres / base kW / budget in hundreds of game euros / seats.
// The shapes here are tuned to interact with the fixed practice spaces.
const lineup=`
Lumori Fenn        short    EEE  394 174 148 1120 325  76 162 5
Lumori Leucht      mini     EEE  362 168 153  980 230  59 136 4
Lumori Nivaal      cross    EEE  419 180 158 1260 410  86 178 5
Lumori Wellin      tourer   EEE  456 182 151 1335 540 102 206 5
Brannic Kabel      high     LPH  448 184 169 1435 495  99 207 5
Brannic Hochgrat   long     PHB  472 188 176 1550 585 111 209 7
Brannic Deck       cross    PDH  423 179 164 1295 420  92 191 5
Brannic Lotse      tourer   PDH  461 183 156 1380 570  90 197 5
Ostmere Takt       tall     PDE  465 189 185 1535 710  92 209 5
Ostmere Fracht     tall     DEE  479 191 190 1615 785 101 222 5
Ostmere Linde      carrier  PHB  454 184 176 1460 605  96 205 7
Ostmere Nettoir    compact  LPH  426 180 155 1290 435  81 173 5
Talveri Kip        mini     PHE  354 165 149  940 210  56 123 4
Talveri Mondu      cross    HHE  411 177 157 1255 355  83 178 5
Talveri Fabel      notch    HHB  448 181 146 1320 420  89 189 5
Talveri Divoir     coupe    PPH  402 176 131 1075 175  98 213 2
Kielwen Wolke      compact  HBE  431 179 149 1255 385  88 186 5
Kielwen Bogen      notch    PHE  463 183 143 1375 425 105 205 5
Kielwen Glint      coupe    EEE  414 181 133 1190 195 119 231 2
Kielwen Elwing     high     EEE  445 183 164 1395 465  94 197 5
Polvane Kamm       long     PPH  468 187 175 1530 550 107 220 7
Polvane Varrow     short    PPE  401 175 147 1110 295  75 153 5
Polvane Stock      carrier  LDH  462 186 174 1380 615  90 196 7
Polvane Steg       high     DHH  438 185 167 1415 455  96 195 5
Jorven Arie        short    HHE  408 177 145 1165 315  82 164 5
Jorven Eiland      tourer   HBB  468 184 152 1395 575 110 210 5
Jorven Kuppel      notch    PDH  458 185 147 1415 470  96 197 5
Jorven Nadel       compact  EEE  424 178 146 1235 365  80 176 5
Notenau Fluss      cross    PHE  415 179 162 1220 385  84 179 5
Notenau Klinge     coupe    PPP  420 183 130 1110 160 121 236 2
Notenau Scholle    mini     LPH  369 169 156  985 245  63 137 4
Notenau Feder      high     HBE  454 185 165 1435 485  93 204 5
`
const fuels = {E:'Electric', P:'Petrol', H:'Hybrid', B:'Plug-in hybrid', D:'Diesel', L:'LPG'}
const trims = ['Kiez','Spree','Nacht']
const bodies = {mini:'city',short:'hatch',compact:'hatch',cross:'suv',high:'suv',long:'suv',tourer:'estate',notch:'saloon',carrier:'mpv',tall:'van',coupe:'coupe'}
const layout = new Map()
for(const line of lineup.trim().split('\n')){
  const [brand,model,shape,engines,...values]=line.trim().split(/\s+/)
  const name=brand+' '+model
  assert(!layout.has(name) && values.length===8 && bodies[shape], name)
  assert(engines.length===trims.length && [...engines].every(x=>fuels[x]))
  layout.set(name, {shape, engines, dimensions:values.map(Number)})
}
function simulate(name, tier) {
  const {shape, engines, dimensions} = layout.get(name)
  const [L,W,H,weight,litres,kw,cost,seats] = dimensions
  const body=bodies[shape]
  const [brand,model]=name.split(' ')
  const seed = seedFor(name)
  const trim = trims[tier]
  const id = 'sim-'+slug(name)+'-'+slug(trim)
  const code = engines[tier], fuel = fuels[code]
  const electric = code==='E', plug = code==='B', chargeable = electric || plug
  const hybrid = code==='H', diesel = code==='D'
  const manual = !chargeable && !hybrid && (tier===0 || shape==='coupe')
  // Some Nacht variants trade extra mass and a bigger budget for range.
  const tourBattery = electric && tier===2 && ['compact','high'].includes(shape)
  // Each family has a base price and fixed upgrades between trims.
  const fee = {P:0,L:300,D:800,H:1700,E:3300,B:3600}
  const price = cost*100 + fee[engines[0]] + [0,2800,5700][tier] + (tourBattery ? 4000 : 0)
  const length=L/100,width=W/100,height=H/100
  const wheelbase = cm(length*(body==='city'?.66:body==='van'?.65:.625))
  const turn = round(wheelbase*2.7 + 3.55 + (seed%9)*.06 + .1*tier)
  const packSpace = seats>2 && plug ? 40 : 0
  const boot = litres - packSpace
  const mass = weight + (seed%17-8)*5 + tier*25 + (tourBattery ? 90 : 0) + {P:0,L:45,D:65,H:90,E:245,B:230}[code]
  const payload = 140 + seats*65 + (body==='van'?165:0)
  const power = kw + (seed>>>6)%13 + [0,14,34][tier] + {P:0,L:0,D:2,H:9,E:20,B:32}[code]
  const zero = round(3.2 + .49*mass/power - (electric?.7:0))
  const speed = 5*Math.round((113+.73*power-(electric?18:0))/5)
  const doors = seats===2 ? 2 : body==='saloon' ? 4 : 5
  const tyreWidth = (body==='city'?175:width>=1.82?215:195)+10*tier
  const rim = (body==='city'?15:width>=1.82?17:16)+tier
  // The six game engines use a simplified consumption model. Battery range
  // follows the generated usable energy and rate in kWh per 100 km.
  const use = round((3.1 + mass*.002 + (height-1.5)*1.3 + [.05,-.22,.19][tier])
                    * {P:1,L:1.24,D:.81,H:.74,E:2.55,B:1.98}[code])
  const standard = unlock => tier>=unlock?'Standard':'Optional'
  const result = {
    simulated:true,id,brand,model,trim,edition:trim,
    body,doors,seats,price,fuel,
    drive:shape==='coupe'||(electric && seed%3===0)?'Rear':tier===2&&shape==='high'?'All-wheel':'Front',
    gear:electric?'Single-speed':manual?'Manual':'Automatic',gears:electric?1:manual?6:7,
    power,ps:Math.round(power*1.36),torque:5*Math.round((power*(electric?2.36:diesel?2.55:1.85)+30)/5),
    zero,speed,use,city:round(use*(chargeable?.84:1.18)),suburban:round(use*.92),
    rural:round(use*.9),fast:round(use*(chargeable?1.26:1.08)),
    length,width,height,mirror:cm(width+.23),wheelbase,turn,boot,mass,payload,maxmass:mass+payload,
    tyre:tyreWidth+'/'+(60-tier*5)+' R'+rim,
    ac:standard(0),limit:standard(0),hill:standard(0),dab:standard(0),phone:standard(0),
    led:standard(1),alloy:standard(1),park:standard(1),nav:standard(1),rain:standard(1),lane:standard(1),
    aeb:standard(1),citybrake:standard(1),crash:standard(1),signs:standard(2),walker:standard(2),
    acc:standard(2),blind:standard(2),beam:standard(2),usb:standard(2),paintPrice:tier===2?'Standard':450
  }
  if (seats>2) {
    result.foldseats = result.isofix = standard(0)
    result.fold = 5*Math.round((boot + length*width*height*67)/5)
  }
  if (!electric) {
    result.cyl = power<100?3:4
    result.cc = result.cyl * (power<125?400:500)
    result.tank = shape==='mini'?35:shape==='long'?60:45
  }
  if (chargeable) {
    const net = plug?14+tier*2:36 + Math.round((weight-980)/55) + seed%7 + tier*9 + (tourBattery ? 22 : 0)
    result.net = net
    result.gross = net+4
    result.range = Math.round(net*100/use)
    result.urban = Math.round(net*100/result.city)
    result.charge = plug?'AC 11':'AC 11 · DC '+(75+30*tier)
    result.ccsCable = standard(0)
    result.houseCable = standard(1)
    if (plug) {
      result.extra = round(1.7 + mass/1500)
      result.depleted = round(use*.52)
    } else {
      result.heat = standard(1)
      result.v2l = standard(2)
      if (seed%4===0) result.v2g = standard(2)
    }
  }
  return result
}

const cars = []
for (const name of layout.keys()) {
  const versions = trims.map((_,i)=>simulate(name,i))
  for (const [i,c] of versions.entries()) {
    assert(c.price>0 && c.price<=35000 && (!i || c.price>versions[i-1].price),c.id)
    assert(c.length>c.wheelbase && c.width<c.mirror && c.turn>2*c.wheelbase,c.id)
    assert(c.boot>0 && (c.seats===2 || c.fold>c.boot),c.id)
    assert(c.power>0 && c.zero>0 && c.use>0 && Object.values(c).every(v=>typeof v!=='number'||Number.isFinite(v)),c.id)
    cars.push(c)
  }
}
assert.equal(new Set(cars.map(c=>c.id)).size,cars.length)
assert.deepEqual(new Set(cars.map(c=>c.fuel)),new Set(Object.values(fuels)))
const output = path.join(root,'data','cars.json')
const json = '[\n'+cars.map(c=>JSON.stringify(c)).join(',\n')+'\n]\n'
if (process.argv.includes('--check')) {
  assert(fs.readFileSync(output,'utf8')===json, 'Run node tools/simulate.cjs to refresh the fictional garage.')
} else {
  fs.mkdirSync(path.dirname(output), {recursive:true})
  fs.writeFileSync(output,json)
}
console.log(cars.length+' simulated trims, '+layout.size+' designs, '+new Set(cars.map(c=>c.brand)).size+' makes.')
