/*
 * Original cabin palettes. Each line describes a unique instrument panel,
 * centre console, vent cut, material and gauge accent for one chassis.
 */
;(() => {
'use strict'
const rows=`
Lumori Fenn | panorama twin landscape hex fabric 83ffe3
Lumori Leucht | high mono wide slit paint ffdf71
Lumori Nivaal | tower pano portrait vertical light 98e9c6
Lumori Wellin | joined mono wide hex satin b595ff
Brannic Kabel | integrated twin landscape rect dark e8af6d
Brannic Hochgrat | panorama twin wide slit wood 97caff
Brannic Deck | tablet mono landscape hex paint ff935f
Brannic Lotse | joined dials landscape rect wood daa46d
Ostmere Takt | tablet mono landscape vertical fabric 78d8ff
Ostmere Fracht | integrated dials wide slit satin 92d3d8
Ostmere Linde | tower pano portrait vertical light 73e9bc
Ostmere Nettoir | tablet twin landscape round fabric 79c6f2
Talveri Kip | integrated dials landscape round paint ff9777
Talveri Mondu | tablet twin landscape hex light e8c0f1
Talveri Fabel | joined retro wide round wood f3ce91
Talveri Divoir | tablet dials wide round paint f596a9
Kielwen Wolke | joined pano wide rect fabric b4dbf8
Kielwen Bogen | integrated twin wide slit satin c1b2ff
Kielwen Glint | high pilot landscape hex dark f6b374
Kielwen Elwing | high mono landscape slit satin a3c2ff
Polvane Kamm | tablet dials landscape vertical dark d5e46d
Polvane Varrow | joined pano landscape rect paint 9de4ed
Polvane Stock | tower mono portrait hex satin e7c98a
Polvane Steg | panorama twin landscape vertical carbon d3e671
Jorven Arie | tower twin portrait vertical paint a6ccfe
Jorven Eiland | panorama twin wide slit wood fdba92
Jorven Kuppel | integrated dials wide rect fabric a5dbff
Jorven Nadel | joined pano landscape hex satin 7dc3c5
Notenau Fluss | high pilot wide slit fabric d0e997
Notenau Klinge | high pilot wide hex carbon ff847a
Notenau Scholle | integrated mono landscape round paint ffdd92
Notenau Feder | tablet twin wide rect carbon ffa276
`
// Fold accents and punctuation only for lookup. Display names keep their spelling.
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
const definitions=new Map(rows.trim().split('\n').map(line=>{
  const [key,shape]=line.split(' | ')
  const [layout,cluster,media,vent,trim,tint]=shape.split(' ')
  return [norm(key),{key,layout,cluster,media,vent,trim,accent:'#'+tint}]
}))
const eyeOffset={city:.346,hatch:.337,saloon:.338,estate:.34,coupe:.302,suv:.356,mpv:.399,van:.434}
const heightDefault={city:1.51,hatch:1.46,saloon:1.45,estate:1.48,coupe:1.27,suv:1.61,mpv:1.7,van:1.82}
window.interiorProfile=function interiorProfile(spec={}) {
  const title=((spec.brand||'')+' '+(spec.model||'')).trim()
  const base=definitions.get(norm(title))
  const p={...(base||{key:title||'Touring',layout:'tablet',cluster:'twin',media:'landscape',vent:'rect',trim:'dark',accent:'#90caf1'})}
  const grade=spec.edition||spec.trim||''
  const height=Number(spec.height)||heightDefault[spec.body]||1.5
  p.seat=Math.round(Math.max(.9,Math.min(1.54,height-(eyeOffset[spec.body]||.35)))*100)/100
  p.hud=p.layout==='high'&&p.cluster==='mono'
  // The Kiez trim keeps the family palette. Spree and Nacht use
  // contrasting materials and accent colours across gauges and upholstery.
  if(grade==='Spree'){
    p.trim='light'
    p.accent='#67d6ed'
  }
  if(grade==='Nacht'){
    p.trim='carbon'
    p.accent='#ff796d'
  }
  p.matched=!!base;return p
}
})()
